"use strict";
const REGION_ID=10000070;
const EMPIRES=["amarr","caldari","gallente","minmatar"];
function scaleRewards(policy) {
  // Only new receipts use this table. Native receipts and wallet recovery are unchanged.
  for(let n=5;n<15;n++) policy.iskByPlayerCount[n]=Math.round(2250000000/n);
}
function activeSystems(sessions, world, systems) {
  const valid=new Set(systems), found=new Set();
  for(const session of sessions.getSessions()){
    const id=sessions.resolveSessionCharacterID(session);
    if(!id || sessions.findSessionByCharacterID(id)!==session) continue;
    const system=Number(session.solarsystemid2 ?? session.solarsystemid ?? session._space?.systemID);
    if(valid.has(system)) found.add(system);
  }
  return [...found];
}
const topology=new WeakMap();
function nearbySystems(world, systems, origins) {
  let adjacency=topology.get(world);if(!adjacency){adjacency=new Map();topology.set(world,adjacency);}
  const neighbors=id=>{if(!adjacency.has(id))adjacency.set(id,world.getStargatesForSystem(id).map(g=>Number(g.destinationSolarSystemID||world.getStargateByID(g.destinationID)?.solarSystemID)));return adjacency.get(id);};
  const allowed=new Set(systems), seen=new Set(origins), queue=origins.map(id=>[id,0]);
  for(let i=0;i<queue.length;i++){
    const [id,depth]=queue[i];
    if(depth===2) continue;
    for(const next of neighbors(id)){
      if(allowed.has(next) && !seen.has(next)){seen.add(next);queue.push([next,depth+1]);}
    }
  }
  return [...seen].sort((a,b)=>a-b);
}
function choose(pool,rng){return pool[Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length)))];}
function chooseSystem(slot,systems,nearby,rng){
  return choose(rng()<(slot===2?0.5:0.8)&&nearby.length?nearby:systems,rng);
}
function chooseEmpire(rng){return choose(EMPIRES,rng);}
function expiredUnvisited(instance,now,sessions,runtime,warp,grouped){
 const state=instance.spawnState?.observatoryFlashpoint;
 const born=Number(instance.timers?.createdAtMs);
 if(!Number.isFinite(born)||now-born<10800000||state?.bfVisitedAtMs||state?.pocketStartedAtMs||state?.failureAtMs)return false;
 for(const session of (grouped?grouped().get(Number(instance.solarSystemID))||[]:sessions.getSessions())){
  if(Number(session.solarsystemid2 ?? session.solarsystemid ?? session._space?.systemID)!==Number(instance.solarSystemID))continue;
  const scene=runtime.getSceneForSession(session),ship=scene?.getShipEntityForSession(session);
  if(!ship)continue;
  if(Number(ship.dungeonCurrentInstanceID)===Number(instance.instanceID)||warp.isEntityInActiveWarp(ship))return false;
  const pos=scene.getEntityByID(Number(instance.metadata?.siteID))?.position||instance.position;
  if(pos&&ship.position&&Math.hypot(pos.x-ship.position.x,pos.y-ship.position.y,pos.z-ship.position.z)<=250000)return false;
 }
 return true;
}
function groupSessions(sessions){const groups=new Map();for(const session of sessions.getSessions()){const id=Number(session.solarsystemid2 ?? session.solarsystemid ?? session._space?.systemID);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(session);}return groups;}
function transformUniverse(source,helperPath) {
  let s=source.replace(/\r\n/g,"\n");
  function replace(from,to){
    if(s.split(from).length!==2) throw new Error("Better Flashpoints: unsupported native universe hook");
    s=s.replace(from,to);
  }
  replace('const REGION_ID = 10000070;', 'const smart = require('+JSON.stringify(helperPath)+');\nconst REGION_ID = 10000070;');
  replace('    const active = instances.filter', '    let grouped; const stale = instances.filter(i=>i.templateID===TEMPLATE_ID && !isTerminal(i) && smart.expiredUnvisited(i,nowMs,require("../chat/sessionRegistry"),require("../../space/runtime"),require("../../space/destiny/simulation/warpPhase"),()=>grouped ||= smart.groupSessions(require("../chat/sessionRegistry"))));\n    if(stale.length){dungeon.purgeInstances(stale.map(i=>i.instanceID),{source:"better-flashpoints-unvisited-expired"});instances=dungeon.listInstancesByFamily("observatory_flashpoint",{full:true});}\n    const active = instances.filter');
  replace('const created = [];','const created = [];\n    const origins = active.length < SITE_COUNT ? smart.activeSystems(require("../chat/sessionRegistry"), world, systems) : [];\n    const nearby = origins.length ? smart.nearbySystems(world, systems, origins) : [];');
  replace('for (let slot = 0; slot < SITE_COUNT; slot += 1) {','for (let slot = 0; origins.length && slot < SITE_COUNT; slot += 1) {');
  const start=s.indexOf('      const excluded = new Set(active.map');
  const end=s.indexOf('      const birthID = dungeon.peekNextInstanceID();',start);
  if(start<0||end<0||!s.slice(start,end).includes('options.excludeSystemID')) throw new Error("Better Flashpoints: unsupported placement hook");
  s=s.slice(0,start)+'      const solarSystemID = smart.chooseSystem(slot, systems, nearby, random);\n'+s.slice(end);
  replace('const empire = require("./flashpointCatalog").chooseEmpire(solarSystemID, random);','const empire = smart.chooseEmpire(random);');
  return s;
}
module.exports={groupSessions,expiredUnvisited,REGION_ID,scaleRewards,activeSystems,nearbySystems,chooseSystem,chooseEmpire,transformUniverse};
