"use strict";
const seen=new WeakMap();
function engage(scene,e,room,players,npc,registry,verbose=false){
 const c=registry.getControllerByEntityID(e.itemID);
 if(!c)return;
 const previous=seen.get(e);
 const fresh=!previous||previous.controller!==c;
 if(fresh||c.controllerPaused||c.controllerLifecycleState==="materialized_paused"){
  c.behaviorOverrides={...c.behaviorOverrides,autoAggro:true,autoActivateWeapons:true,aggressionRangeMeters:250000,leashRangeMeters:250000,autoAggroTargetClasses:["player"],allowTargetSwitching:true,allowPodKill:false};
  c.manualOrder=null;
  require("./fleetUtilities.cjs").home(c,room);
  npc.activateNpcController(e.itemID,scene.getCurrentSimTimeMs());
 }
 let nearest=null,nearestDistance=Infinity,preferred=false,validCount=0;
 for(const p of players){if(Math.hypot(p.position.x-room.x,p.position.y-room.y,p.position.z-room.z)>250000)continue;validCount++;if(p.itemID===c.preferredTargetID)preferred=true;const distance=Math.hypot(p.position.x-e.position.x,p.position.y-e.position.y,p.position.z-e.position.z);if(distance<nearestDistance){nearest=p;nearestDistance=distance;}}
 if(!preferred){c.preferredTargetID=nearest?.itemID||0;if(c.preferredTargetID)npc.scheduleNpcController(e.itemID,scene.getCurrentSimTimeMs());}
 if(fresh||Date.now()-(previous?.logged||0)>10000){
  if(verbose)console.log("[Better Flashpoints] dread combat",e.itemID,c.controllerLifecycleState,c.preferredTargetID,c.nextThinkAtMs,validCount);
  seen.set(e,{controller:c,logged:Date.now()});
 }
}
function withinHome(c,p){const h=c?.homePosition;return Boolean(h&&p?.position&&Math.hypot(p.position.x-h.x,p.position.y-h.y,p.position.z-h.z)<=250000);}
module.exports={engage,withinHome};
