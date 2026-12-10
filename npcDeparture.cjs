"use strict";
let bonus, native, log;
const departures=new Map();
const departureIDs=new Map();
function track(e,d){departures.set(e,d);const id=String(e.itemID);departureIDs.set(id,(departureIDs.get(id)||0)+1);}
function untrack(e){if(!departures.delete(e))return;const id=String(e.itemID),n=departureIDs.get(id);if(n>1)departureIDs.set(id,n-1);else departureIDs.delete(id);}
const scheduler=require("./scheduler.cjs");
const delay=e=>e.flashpointRole==="friendlyDread"||e.flashpointRole==="enemyDread"||Number(e.groupID)===485?20000:({25:3000,420:4000,26:5000,419:7000,27:9000}[Number(e.groupID)]||({frigate:3000,destroyer:4000,cruiser:5000,battlecruiser:7000,battleship:9000}[e.bfHullClass]||5000));
function configure(b,n,l){bonus=b;native=n;log=l;}
function strength(source,state,value){
 if(!["stasisWebifier","targetPainter"].includes(state?.hostileFamily)||bonus(source).mult<=1)return value;
 return state.hostileFamily==="stasisWebifier"?Math.max(-100,2*value):2*value;
}
function replace(s,a,b){if(s.split(a).length!==2)throw Error("Better Flashpoints npcDeparture native anchor missing: "+a);return s.replace(a,b);}
function patchHostile(s,p){return replace(s,'modifierValue: roundNumber(toFiniteNumber(effectState && effectState.hostileStrengthValue, 0), 6),','modifierValue: roundNumber(require('+JSON.stringify(p)+').strength(sourceEntity,effectState,toFiniteNumber(effectState && effectState.hostileStrengthValue, 0)), 6),');}
function patchRuntime(s,p){
 const h='require('+JSON.stringify(p)+')';
 s=replace(s,'function reconcileActors(scene, instance, root, state) {','function reconcileActors(scene, instance, root, state) {\n  if(state.phase === "completed") for(const entity of all(scene,instance)) if(entity.nativeNpc && state.slots[entity.flashpointKey]?.status !== "dead") '+h+'.depart(scene,entity);');
 s=replace(s,'if (entity) remove(scene, entity);','if (entity && !(state.phase === "completed" && slot.status !== "dead" && entity.nativeNpc && '+h+'.depart(scene,entity))) remove(scene, entity);');
 s=replace(s,'if (latest.lifecycleState !== state.phase) dungeon().setLifecycleState(instance.instanceID, state.phase, { nowMs, durable: true });','if (latest.lifecycleState !== state.phase) { dungeon().setLifecycleState(instance.instanceID, state.phase, { nowMs, durable: true }); if(state.phase === "completed") '+h+'.hideBeacon(scene,instance); }');
 s=replace(s,'for (const entity of all(scene, instance)) {\n    if (entity.flashpointRole === "lobbyFriendly") {','for (const entity of all(scene, instance)) {\n    if ('+h+'.departing(entity) || (state.slots[entity.flashpointKey]?.warpIngress && !state.slots[entity.flashpointKey]?.warpArrived)) continue;\n    if (entity.flashpointRole === "lobbyFriendly") {');
 return s;
}
function patchCleanup(s,p){s=replace(s.replace(/\r\n/g,"\n"),'function removeMaterializedContentEntity(scene, entity, options = {}) {','function removeMaterializedContentEntity(scene, entity, options = {}) {\n  if (entity && require('+JSON.stringify(p)+').departing(entity)) return {success:true};');
 const h='require('+JSON.stringify(p)+')';
 s=replace(s,'for (const entityIDText of nativeControllerEntityIDs) {\n    const entityID = toSafeCleanupNumber(entityIDText);','for (const entityIDText of nativeControllerEntityIDs) {\n    const entityID = toSafeCleanupNumber(entityIDText);\n    if ('+h+'.protectsID(entityID)) continue;');
 s=replace(s,'for (const itemID of inventoryItemIDs) {\n    const item = findItemById(itemID);','for (const itemID of inventoryItemIDs) {\n    if ('+h+'.protectsID(itemID)) continue;\n    const item = findItemById(itemID);');
 s=replace(s,'for (const itemID of storedInventoryItemIDs) {\n    const storedItem = findItemById(itemID);','for (const itemID of storedInventoryItemIDs) {\n    if ('+h+'.protectsID(itemID)) continue;\n    const storedItem = findItemById(itemID);');
 return s;
}
function hideBeacon(scene,instance){
 const id=Number(instance.metadata?.siteID),e=scene.getEntityByID(id);
 if(e?.isGlobal && e.groupID===310)scene.removeStaticEntity(id,{broadcast:true});
}
function departing(e){return departures.has(e);}
function protectsID(id){return departureIDs.has(String(id));}
function request(e,d){
 d.lastAttempt=Date.now();d.attempts++;
 const result=d.scene.warpDynamicEntityToPoint(e,d.point,{stopDistance:0,ignoreWarpDisruptionField:true,preserveDungeonContext:true,forceImmediateStart:true});
 if(result?.success)d.requested=true;
 else log('NPC departure refused: '+result?.errorMsg);
}
function depart(scene,e){
 if(departures.has(e))return true;
 const npc=native('space/npc/npcService'), runtime=native('space/npc/npcRuntime');
 const start={...e.position},point={x:start.x+149597870700,y:start.y,z:start.z};
 const d={scene,start,point,at:Date.now(),due:Date.now()+delay(e),lastAttempt:0,attempts:0,cleanupAttempts:0,requested:false};
 track(e,d);
 runtime.deactivateNpcControllerCombat(e.itemID);
 npc.pauseNpcController(e.itemID,'flashpoint-completed');
 scene.clearAllTargetingForEntity?.(e,{notifySelf:true});
 e.flashpointSieged=false; e.flashpointSiegeMultiplier=1;
 if(!native("space/destiny/simulation/warpPhase").isEntityInActiveWarp(e)&&!scene.hasQueuedWarpOrder?.(e))request(e,d);
 schedule();
 return true;
}
function schedule(){if(!departures.size){scheduler.cancel("departures");return;}scheduler.schedule("departures",Math.min(...Array.from(departures.values(),d=>d.due)),sweep);}
function sweep(){
 const now=Date.now();
 for(const [e,d] of departures){
  if(d.due>now)continue;
  if(d.scene.getEntityByID(e.itemID)!==e){untrack(e);continue;}
  try{
   const active=native('space/destiny/simulation/warpPhase').isEntityInActiveWarp(e),queued=d.scene.hasQueuedWarpOrder?.(e);
   const moved=Math.hypot(e.position.x-d.start.x,e.position.y-d.start.y,e.position.z-d.start.z)>1000000;
   if((d.requested&&moved&&!active&&!queued)||now-d.at>120000||(!active&&!queued&&d.attempts>=3)){
    untrack(e);
    const result=native('services/dungeon/dungeonUniverseSiteService').flashpointPorts.remove(d.scene,e,{broadcast:true,suppressWreck:true,suppressBounty:true,suppressStandings:true});
    if(result?.success===false&&d.scene.getEntityByID(e.itemID)===e){
     if(++d.cleanupAttempts<3){track(e,d);d.due=now+5000;}
     else {native("space/runtime").removeDynamicEntity(d.scene.systemID,e.itemID,{broadcast:true,suppressWreck:true,suppressBounty:true,suppressStandings:true});log("NPC departure native fallback");}
    }
   }else{if(!active&&!queued&&now-d.lastAttempt>=5000)request(e,d);d.due=now+5000;}
  }catch(error){log(error.message);if(++d.cleanupAttempts>=3)untrack(e);else d.due=now+5000;}
 }
 schedule();
}
module.exports={configure,strength,patchHostile,patchRuntime,patchCleanup,hideBeacon,depart,departing,protectsID,sweep};
