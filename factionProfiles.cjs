'use strict';
const profiles=[
 {base:54009,dread:52964,shieldShare:.20,shield:['em','thermal','kinetic','explosive'],armor:['thermal','kinetic','explosive','em'],attack:['em','thermal']},
 {base:54036,dread:52965,shieldShare:.80,shield:['em','thermal','explosive','kinetic'],armor:['explosive','em','thermal','kinetic'],attack:['kinetic','thermal']},
 {base:54063,dread:52966,shieldShare:.25,shield:['em','explosive','thermal','kinetic'],armor:['explosive','em','kinetic','thermal'],attack:['thermal','kinetic']},
 {base:54090,dread:52967,shieldShare:.65,shield:['kinetic','explosive','thermal','em'],armor:['explosive','kinetic','thermal','em'],attack:['explosive','kinetic']}
];
const profileByType=new Map();for(const p of profiles){profileByType.set(p.dread,p);for(let i=0;i<=8;i++)profileByType.set(p.base+i,p);}
const types=['em','thermal','kinetic','explosive'];
const cache=new WeakMap();
const approved={54017:{shield:[0,20,55,75],armor:[60,35,45,50]},54044:{shield:[35,50,60,55],armor:[45,50,70,10]},54070:{shield:[0,55,75,20],armor:[50,70,50,10]},54098:{shield:[55,50,35,50],armor:[80,50,25,10]}};
let verbose=false, enabled=false, retail=false;
function configure(prefs){verbose=prefs.verbose===true;enabled=prefs.rebalancedDreads===true;retail=prefs.enhancedNpcPopulation===true;}
const grid=r=>Math.round(r*20)/20;
const resonance=x=>x==null||!Number.isFinite(Number(x))?1:Math.min(1,Math.max(1e-6,Number(x)));
const ids={shield:[271,274,273,272],armor:[267,270,269,268]};
function profile(e){if(!enabled||!e?.nativeNpc || !e.flashpointInstanceID || !e.flashpointKey || ['friendlyDread','lobbyFriendly','werpost','pylon','observatory'].includes(e.flashpointRole))return null;const t=Number(e.typeID);return profileByType.get(t)||null;}
// Lower resonance means stronger resistance. Never create new base resistance above 95%
// or more than ten percentage points above the strongest native resistance.
function floorFor(values){return Math.max(.05,Math.min(...values)-.10);}
function resist(p,values,layer){const v=types.map(k=>resonance(values[k])).sort((a,b)=>b-a);const floor=Math.ceil(floorFor(v)*20-1e-9)/20;
 const q=v.map(r=>Math.max(.05,grid(r)));for(let i=1;i<4;i++)if(q[i]>=q[i-1])q[i]=q[i-1]-.05>=floor-1e-9?grid(q[i-1]-.05):q[i-1];
 return Object.fromEntries(p[layer].map((k,i)=>[k,q[i]]));}
// Base-only overrides: native active dogma modifiers run afterwards.
function baseOverrides(e,existing,raw){
 const p=profile(e);if(!p||e.bfProfileVersion!==2)return existing;
 let overrides=cache.get(e);if(!overrides){
 const a={...raw(),...existing};const shield=Number(a[263]??e.shieldCapacity??0),armor=Number(a[265]??e.armorHP??0);
 if(!(Number.isFinite(shield)&&Number.isFinite(armor)&&shield>=0&&armor>=0&&shield+armor>0))throw Error("OBS faction profile missing valid base HP for type "+e.typeID);
 const hp=require("./dreads.cjs").config(e)?.hp??1;
 const total=(shield+armor)*hp, sh=total*p.shieldShare, ar=total-sh;
 overrides={263:sh,265:ar};
 const exact=approved[Number(e.typeID)];
 for(const [layer,keys] of Object.entries(ids)){const r=resist(p,Object.fromEntries(types.map((k,i)=>[k,resonance(a[keys[i]])])),layer);types.forEach((k,i)=>overrides[keys[i]]=exact?grid(1-exact[layer][i]/100):r[k]);}
 if(!exact) ensureOverall(p,overrides,sh,ar,Number(overrides[9]??a[9])||0,[113,110,109,111].map(k=>resonance(a[k])),Object.fromEntries(Object.entries(ids).map(([layer,keys])=>[layer,floorFor(keys.map(k=>resonance(a[k])))])));
 cache.set(e,overrides);
 }
 return {...existing,...overrides};
}
function ensureOverall(p,a,shield,armor,hull,hullRes,floors){
 const dominant=p.shieldShare>.5?'shield':'armor',other=dominant==='shield'?'armor':'shield';const dk=ids[dominant],ok=ids[other],dh=dominant==='shield'?shield:armor,oh=other==='shield'?shield:armor;
 const best=types.indexOf(p[dominant][0]);const hullCost=i=>hull/Math.max(1e-9,hullRes[i]);const cost=dh/a[dk[best]]+oh/a[ok[best]]+hullCost(best);let factor=1;
 for(let i=0;i<4;i++){if(i===best)continue;const need=cost*1.001-oh/a[ok[i]]-hullCost(i);if(need>0)factor=Math.min(factor,dh/(a[dk[i]]*need));}
 if(factor<1)for(let i=0;i<4;i++)if(i!==best)a[dk[i]]=Math.min(a[dk[i]],Math.max(Math.ceil(floors[dominant]*20-1e-9)/20,Math.floor(a[dk[i]]*factor*20+1e-9)/20));
}
function initial(scene,e,slot,equipment){if(!profile(e))return;
 // Migrate existing slots on materialization; preserve condition fractions.
 slot.bfProfileVersion=2;
 e.bfProfileVersion=slot.bfProfileVersion;
 if(e.bfProfileVersion===2){const condition=e.conditionState;const result=scene.refreshShipEntityDerivedState(e,{broadcast:false});if(result?.success===false)throw Error('OBS faction base refresh failed: '+result.errorMsg);e.conditionState=condition; if(verbose){let mix=null;try{mix=damageMix(e,equipment());}catch(_){}console.log("[Better Flashpoints] NPC profile",JSON.stringify({id:e.itemID,type:e.typeID,attributes:liveAttributes(e),damageMix:mix}));}}
}
function outgoing(e,v){const p=profile(e);if(!p||e.bfProfileVersion!==2||!v)return v;const amounts=types.map(k=>Math.max(0,Number(v[k])||0));const total=amounts.reduce((a,b)=>a+b,0);if(!total)return v;const share=Math.min(.8,Math.max(.6,Math.max(...amounts)/total));const out={em:0,thermal:0,kinetic:0,explosive:0};out[p.attack[0]]=total*share;out[p.attack[1]]=total-out[p.attack[0]];return out;}
function liveAttributes(e){const a=e.passiveDerivedState?.attributes||{};const out={263:e.shieldCapacity,265:e.armorHP,9:e.structureHP};for(const id of [...ids.shield,...ids.armor,113,110,109,111])out[id]=Number.isFinite(Number(a[id]))?Number(a[id]):1;return out;}
function damageMix(e,equipment){const sum={em:0,thermal:0,kinetic:0,explosive:0};const snapshots=equipment.getNpcWeaponModules(e).map(m=>equipment.buildNpcWeaponModuleSnapshot(e,m));snapshots.push(equipment.getNpcEntityMissileWeaponSource(e));for(const s of snapshots){if(!s?.rawShotDamage||!(s.durationMs>0))continue;const v=outgoing(e,s.rawShotDamage);for(const k of types)sum[k]+=Math.max(0,Number(v[k])||0)/s.durationMs;}const total=Object.values(sum).reduce((a,b)=>a+b,0);return total?types.map(k=>sum[k]/total):null;}
function info(scene,session,args,equipment){const viewer=scene?.getShipEntityForSession(session);const e=scene?.getEntityByID(Number(args?.[0]));if(!viewer||!profile(e)||Number(e.typeID)!==Number(args?.[1])||Number(viewer.dungeonCurrentInstanceID)!==Number(e.flashpointInstanceID))return null;const a=liveAttributes(e);let mix=null;try{mix=damageMix(e,equipment);}catch(err){if(verbose)console.log('[Better Flashpoints] NPC damage info',err.message);}const c=require("./dreads.cjs").config(e);const extra=[];
 if(c){try{const eq=equipment;const w=eq.getNpcEntityMissileWeaponSource(e)||eq.getNpcWeaponModules(e).map(m=>eq.buildNpcWeaponModuleSnapshot(e,m)).find(Boolean);if(w){extra.push(["OBS weapon cycle",(w.durationMs/1000)+" s"],["OBS raw volley",Object.values(w.rawShotDamage).reduce((x,y)=>x+y,0).toFixed(1)]);if(w.family==="missileLauncher")extra.push(["Weapon","XL Cruise missile"],["Missile velocity",w.maxVelocity+" m/s"],["Flight time",w.flightTimeMs/1000+" s"],["Missile range",w.approxRange/1000+" km"],["Explosion radius",w.explosionRadius+" m"],["Explosion velocity",w.explosionVelocity+" m/s"],["Damage reduction exponent",String(w.damageReductionFactor)]);else extra.push(["Tracking",String(w.trackingSpeed)],["Optimal",w.optimalRange/1000+" km"],["Falloff",w.falloff/1000+" km"]);}extra.push(["Tank","Buffer; no active local repairs"]);if(c.ewar)extra.push(["Special EWAR",c.ewar[0]==="entityEnergyNeutralizerFalloff"?"100 GJ/s neutralizer":c.ewar[0]==="entityTargetPaint"?"+30% target painter":"30% sensor dampening"],["EWAR optimal",c.ewar[1]/1000+" km"]);}catch(err){if(verbose)console.log("[Better Flashpoints] dread info",err.message);}}
 return [{type:'dict',entries:Object.entries(a).map(([k,v])=>[Number(k),v])},mix,extra];}
function lobbyDamage(a,t,v){if(!retail||!a?.nativeNpc||!t?.nativeNpc||!a.flashpointInstanceID||a.flashpointInstanceID!==t.flashpointInstanceID||!v)return v;const enemy=e=>String(e.flashpointKey||'').startsWith('lobby:') && e.flashpointRole!=='lobbyFriendly';const friendly=e=>e.flashpointRole==='lobbyFriendly';const factor=enemy(a)&&friendly(t)?2: friendly(a)&&enemy(t)?.5:1;return factor===1?v:Object.fromEntries(Object.entries(v).map(([k,n])=>[k,n*factor]));}
function patch(s,rel,path){if(!['services/observatoryFlashpoint/flashpointRuntime.js','space/runtime/scene/shipDerivedState.js','space/runtime/targetDamageApplication.js','space/runtime/missileEntity.js','services/dogma/dogmaService.js'].includes(rel))return s;s=s.replace(/\r\n/g,'\n');const h='require('+JSON.stringify(path)+')';const replace=(a,b)=>{if(s.split(a).length!==2)throw Error('OBS faction profile anchor missing: '+rel+' '+a);s=s.replace(a,b);};
 if(rel==='services/observatoryFlashpoint/flashpointRuntime.js'){replace('  slot.entityID = entity.itemID;','  try { '+h+'.initial(scene,entity,slot,()=>require("../../space/npc/npcEquipment")); } catch (error) {\n    const cleanup = remove(scene, entity);\n    if (cleanup?.success === false) throw new Error("OBS faction initialization and cleanup failed: " + error.message + "; " + (cleanup.errorMsg || "unknown"));\n    throw error;\n  }\n  slot.entityID = entity.itemID;');}
 if(rel==='space/runtime/scene/shipDerivedState.js'){replace('        baseAttributeOverrides,','        baseAttributeOverrides: '+h+'.baseOverrides(entity,baseAttributeOverrides,()=>require("../../../services/fitting/liveFittingState").getTypeDogmaAttributes(entity.typeID)),');}
 if(rel==='space/runtime/targetDamageApplication.js'){replace('  if (resolvedShotDamage === null) return { damageResult: null, destroyResult: null };','  if (resolvedShotDamage === null) return { damageResult: null, destroyResult: null };\n  if (!breacherTick && options.incursionWeaponKind !== "launcher") resolvedShotDamage = '+h+'.outgoing(attackerEntity,resolvedShotDamage);\n  resolvedShotDamage = '+h+'.lobbyDamage(attackerEntity,targetEntity,resolvedShotDamage);');}
 if(rel==='services/dogma/dogmaService.js'){replace('  Handle_CreateNewbieShip(args, session) {','  Handle_BetterFlashpointsNpcInfo(args, session) { return '+h+'.info(spaceRuntime.getSceneForSession(session),session,args,require("../../space/npc/npcEquipment")); }\n  Handle_CreateNewbieShip(args, session) {');}
 if(rel==='space/runtime/missileEntity.js'){replace('    missileSnapshot: { ...weaponSnapshot, flashpointDamageMultiplier:','    missileSnapshot: { ...weaponSnapshot, rawShotDamage: '+h+'.outgoing(attackerEntity,weaponSnapshot.rawShotDamage), flashpointDamageMultiplier:');}
 return s;}
module.exports={lobbyDamage,configure,info,liveAttributes,damageMix,profiles,profile,resist,baseOverrides,initial,outgoing,patch};
