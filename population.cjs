"use strict";
// Recovered OBS budgets, proxy role prices and selection weights (not retail rosters).
const roles=["interceptor","ewar-frigate","logistics-frigate","cruiser","ewar-cruiser","battlecruiser","logistics","secondary-battleship","battleship"];
const cost=[39,63,65,65,70,100,132,264,195];
const offset=[2,0,1,4,5,6,3,7,8];
const bases={amarr:54009,caldari:54036,gallente:54063,minmatar:54090};
const weights={lobby:[5,3,2,8,7,30,5,10,30],pocket:[5,3,2,10,5,30,5,10,30]};
const budgets={lobby:[120],friendly:[100]};
function random(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};}
function fill(state,config,kind,points,serial){
 const rng=random(state.empire+":"+state.createdAtMs+":"+kind+":"+serial);
 const friendly=kind==="friendly", lobby=kind==="lobby"||friendly;
 const template=friendly?config.lobbyFriendly:config.waveSets[state.empire][lobby?"lobby":"initial"];
 const costs=friendly?[39,65]:cost;
 const ws=friendly?[20,80]:weights[lobby?"lobby":"pocket"];
 const scale=config.populationCostScale||.25;
 const priced=costs.map((c,i)=>({i,c:Math.max(1,Math.round(c*scale)),w:ws[i]}));
 const result=[];let remaining=points;
 while(true){
  let available=priced.filter(x=>x.c<=remaining);
  if(!available.length)break;
  if(!friendly && result.length<2){const heavy=available.filter(x=>[5,7,8].includes(x.i));if(heavy.length)available=heavy;}
  let roll=rng()*available.reduce((s,x)=>s+x.w,0);
  const pick=available.find(x=>(roll-=x.w)<0)||available.at(-1);
  const base=template[friendly?pick.i:0], i=result.length;
  const role=friendly?"lobbyFriendly":roles[pick.i];
  result.push({...base,key:kind+":"+serial+":"+i,role,count:1,typeID:friendly?base.typeID:bases[state.empire]+offset[pick.i],pointCost:pick.c,
   positionOffset:{x:base.positionOffset.x+Math.cos(i*2.4)*Math.min(18000,3000+i*400),y:base.positionOffset.y+Math.sin(i*2.4)*Math.min(18000,3000+i*400),z:base.positionOffset.z}});
  remaining-=pick.c;
 }
 return result;
}
const WAVES=[[6,0,1,3],[5,1,1,2],[7,7,2,2],[7,4,2,3]];
const classes=["frigate","cruiser","battlecruiser","battleship"];
const ranks={frigate:1,destroyer:2,cruiser:3,battlecruiser:4,battleship:5};
function killPoints(row){return ranks[row?.hullClass||row?.role]||0;}
function guardPoints(s){let n=0;for(const r of Object.values(s.slots))if(r.status==="dead"&&(r.key.startsWith("initial:")||r.key.startsWith("reinforcement:")))n+=killPoints(r);return n;}
function install(model,scale){
 const native={...model}; const fresh=s=>s.population?.version===11;
 const cfg=(s,c)=>s.policy||c;
 const projections=new WeakMap();
 function empty(c,e){let byEmpire=projections.get(c);if(!byEmpire){byEmpire=new Map();projections.set(c,byEmpire);}if(!byEmpire.has(e))byEmpire.set(e,{...c,waveSets:{...c.waveSets,[e]:{...c.waveSets[e],initial:[],reinforcement:[],dreadReinforcements:[[],[]],postDread:[]}}});return byEmpire.get(e);}
 function entrance(s,c){
  const serial=s.population.entranceSerial++;
  for(const kind of ["lobby","friendly"]){
   const prefix=kind==="friendly"?"lobby-friendly":"lobby";
   const entries=fill(s,c,kind,budgets[kind][0],serial);
   for(const row of native.expand(entries,prefix,c.entryRoomKey,kind))s.slots[row.key]=row;
  }
  s.population.entranceActive=serial;
 }
 function observe(s,c,now){
  const serial=s.population.entranceActive;
  const rows=Object.values(s.slots).filter(r=>r.roomKey===c.entryRoomKey);
  const enemy=rows.filter(r=>r.key.startsWith("lobby:lobby:"+serial+":"));
  const friendly=rows.filter(r=>r.key.startsWith("lobby-friendly:friendly:"+serial+":"));
  if(enemy.length&&enemy.every(r=>r.status==="dead"))s.populationGateCleared=true;
  if(s.entrancePauseUntilMs==null&&[enemy,friendly].some(g=>g.length&&g.every(r=>r.status==="dead"))){
   s.entrancePauseUntilMs=now+300000;
  }
  if(s.entrancePauseUntilMs!=null&&now>=s.entrancePauseUntilMs){
   for(const r of rows)r.status="dead";
   entrance(s,c);delete s.entrancePauseUntilMs;
  }
 }
 function wave(s,c,i,now){
  const prefix=["initial","reinforcement","dread-wave:1","post-dread"][i];
  if(s.population["wave"+(i+1)])return;
  s.population["wave"+(i+1)]=true;
  const template=c.waveSets[s.empire].initial[0];
  let ordinal=0;
  for(let j=0;j<4;j++)for(let k=0;k<WAVES[i][j];k++){
   const role=classes[j],n=ordinal++;
   const offset={x:template.positionOffset.x+Math.cos(n*2.4)*(6000+n*500),y:template.positionOffset.y+Math.sin(n*2.4)*(6000+n*500),z:template.positionOffset.z};
   const entry={...template,key:role+":"+k,count:1,role,hullClass:role,typeID:bases[s.empire]+(j===0?(k<[2,2,3,3][i]?0:2):[0,4,6,8][j]),positionOffset:offset};
   const row=native.expand([entry],prefix,c.roomKey,role)[0];
   if(i===3){row.spawnAfterMs=now+n*2000;row.warpIngress=true;}
   s.slots[row.key]=row;
  }
 }
 function dread(s,c,now){
  if(s.phase!=="guards"||!s.population.wave2)return;
  const points=guardPoints(s);if(points<s.guardPointTarget)return;
  native.startDread(s,empty(c,s.empire),now);
  const r=s.slots["enemy-dread"],o=c.structures.observatory.positionOffset;
  r.positionOffset={x:o.x||0,y:(o.y||0)+2000,z:o.z||0};r.warpIngress=true;
  s.guardKillPoints=points;s.failureAtMs??=now+(c.timers.failureMs||2700000);
 }
 model.initial=(c,e,now)=>{
  c=structuredClone(c);c.populationCostScale=scale;
  const s=native.initial(c,e,now);s.slots={};s.population={version:11,entranceSerial:0};entrance(s,c);return s;
 };
 model.enterPocket=(s,c,now)=>{
  if(!fresh(s)||s.phase!=="lobby")return native.enterPocket(s,c,now);
  c=cfg(s,c);s=native.enterPocket(s,empty(c,s.empire),now);s.policy=c;
  s.guardPointTarget=require("node:crypto").randomInt(25,36);s.guardKillPoints=0;s.reinforcementTriggered=true;
  wave(s,c,0,now);return s;
 };
 model.damage=(s,key,c)=>fresh(s)?s:native.damage(s,key,c);
 model.kill=(original,key,c,now,p)=>{
  if(!fresh(original))return native.kill(original,key,c,now,p);
  c=cfg(original,c);const policy={...empty(c,original.empire),dreadTriggerKills:Infinity};
  const s=native.kill(original,key,policy,now,p);
  if(s===original)return s;
  if(s.phase==="guards"){
   s.guardKillPoints=guardPoints(s);
   const bs=Object.values(s.slots).filter(r=>r.key.startsWith("initial:")&&r.hullClass==="battleship");
   if(bs.length&&bs.every(r=>r.status==="dead"))s.wave2AtMs??=now+2000;
   dread(s,c,now);
  }
  observe(s,c,now);return s;
 };
 model.advance=(original,c,now)=>{
  if(!fresh(original))return native.advance(original,c,now);
  c=cfg(original,c);const s=native.advance(original,empty(c,original.empire),now);
  if(native.terminal(s))return s;
  observe(s,c,now);
  if(s.phase==="guards"&&s.wave2AtMs!=null&&now>=s.wave2AtMs){wave(s,c,1,now);dread(s,c,now);}
  if(["dread","observatory"].includes(s.phase)&&s.wave3AtMs!=null&&now>=s.wave3AtMs)wave(s,c,2,now);
  if(s.phase==="observatory"&&Number(s.slots.observatory?.conditionState?.shieldCharge)<=0)wave(s,c,3,now);
  return s;
 };
}
module.exports={install,fill,budgets,cost,roles,killPoints,guardPoints,WAVES};
