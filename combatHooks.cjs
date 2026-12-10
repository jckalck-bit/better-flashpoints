"use strict";
function hostile(e){return Boolean(e?.nativeNpc && e.flashpointRole==="enemyDread" && e.flashpointInstanceID && [52964,52965,52966,52967].includes(Number(e.typeID)));}
const dread=require("./dreads.cjs");
function weapon(e,s,less){return dread.weapon(e,s,less);}
function landed(state){const slot=state.slots?.["enemy-dread"];return slot?.bfLandedAtMs ?? null;}
function recordLanding(slot,now,verbose=false){if(slot.key==="enemy-dread" && (!slot.warpIngress||slot.warpArrived) && slot.bfLandedAtMs==null){slot.bfLandedAtMs=now;if(verbose)console.log("[Better Flashpoints] dread landed",slot.entityID,slot.typeID,now,"first siege",now+30000);}}
function report(event,e,t,data){if(!hostile(e))return;try{console.log("[Better Flashpoints] "+event,JSON.stringify({attacker:e.itemID,type:e.typeID,instance:e.flashpointInstanceID,siege:e.flashpointSiegeMultiplier,target:t?.itemID,targetType:t?.typeID,signature:t?.signatureRadius,velocity:t?.velocity,shield:t?.shieldCapacity,armor:t?.armorHP,attributes:Object.fromEntries([267,268,269,270,271,272,273,274,552].map(k=>[k,t?.passiveDerivedState?.attributes?.[k]])),condition:t?.conditionState,...data}));}catch(_){}}
function fitting(e,t,get){if(!hostile(e))return undefined;try{return get().map(m=>m.typeID);}catch(_){return undefined;}}
function replace(s,a,b){if(s.split(a).length!==2)throw Error("Beta15 native anchor missing: "+a);return s.replace(a,b);}
function patch(s,rel,p,prefs){
 if(!["services/observatoryFlashpoint/flashpointModel.js","services/observatoryFlashpoint/flashpointClient.js","services/observatoryFlashpoint/flashpointRuntime.js","space/runtime/weaponSnapshot.js","space/npc/npcEquipment.js","space/combat/laserTurrets.js","space/runtime/targetDamageApplication.js","space/runtime/missileEntity.js"].includes(rel))return s;
 s=s.replace(/\r\n/g,"\n");
 const h='require('+JSON.stringify(p)+')';
 if(prefs.enhancedNpcPopulation!==false && rel==="services/observatoryFlashpoint/flashpointModel.js"){
  s=replace(s,'function siege(state, config, nowMs) {','function siege(state, config, nowMs) {\n  const landedAtMs='+h+'.landed(state); if(landedAtMs==null)return {active:false,cycle:0,super:false};');
  s=replace(s,'nowMs - state.dreadStartedAtMs - (config.timers.firstSiegeMs || 30000)','nowMs - landedAtMs - 30000');
 }
 if(prefs.enhancedNpcPopulation!==false && rel==="services/observatoryFlashpoint/flashpointClient.js"){
  s=replace(s,'function siegeTimers(state, config, nowMs) {','function siegeTimers(state, config, nowMs) {\n  const landedAtMs='+h+'.landed(state);');
  s=s.replace(/state\.dreadStartedAtMs/g,'landedAtMs').replace('landedAtMs + config.timers.firstSiegeMs','landedAtMs + 30000');
 }
 if(prefs.enhancedNpcPopulation!==false&&rel==="services/observatoryFlashpoint/flashpointRuntime.js"){
  s=replace(s,'    tag(entity, instance, slot);','    tag(entity, instance, slot);\n    '+h+'.recordLanding(slot,sceneClocks.get(scene) ?? Date.now(),'+(prefs.verbose===true)+');');
  if(prefs.verbose===true)s=replace(s,'    if (changed) {','    if (changed) {\n      '+h+'.report("siege",entity,null,{active,factor,cycle:enemy.cycle,super:enemy.super,nowMs});');
 }
 if((prefs.rebalancedDreads!==false||prefs.lessAlpha===true)&&rel==="space/runtime/weaponSnapshot.js" ){
  s=replace(s,'return buildCachedWeaponModuleSnapshot(entity, moduleItem, snapshotOptions);','return '+h+'.weapon(entity,buildCachedWeaponModuleSnapshot(entity, moduleItem, snapshotOptions),'+(prefs.lessAlpha===true)+');');
 }
 if((prefs.rebalancedDreads!==false||prefs.lessAlpha===true)&&rel==="space/npc/npcEquipment.js" ){
  for(const [name,args] of [['buildNpcWeaponModuleSnapshot','entity,moduleItem,options'],['getNpcEntityMissileWeaponSource','entity'],['getNpcWeaponModules','entity'],['getNpcHostileModules','entity'],['getNpcSelfModules','entity']]){
   s=replace(s,'function '+name+'(','function bfOriginal_'+name+'(');
   const d='require('+JSON.stringify(require('path').join(require('path').dirname(p),'dreads.cjs'))+')';
   let body;
   if(name==='getNpcWeaponModules')body='return '+d+'.karura(entity)?[]:bfOriginal_'+name+'(entity);';
   else if(name==='getNpcSelfModules')body='return '+d+'.selfModules(entity,bfOriginal_'+name+'(entity));';
   else if(name==='getNpcHostileModules')body='return '+d+'.ewar(entity,bfOriginal_'+name+'(entity),name=>{const effect=getEffectTypeRecord(getEffectIDByNames(name));return effect?{moduleItem:buildNpcSyntheticHullEffectModuleItem(entity,effect,0,{slotBase:1900}),effectName:effect.name,definition:hostileModuleRuntime.resolveHostileDefinition(effect)}:null;});';
   else if(name==='getNpcEntityMissileWeaponSource')body='if('+d+'.karura(entity)){const charge=require("../../services/inventory/itemTypeRegistry").resolveItemByName("Scourge XL Cruise Missile",{exactOnly:true}).match;return '+d+'.missile(entity,()=>getTypeAttributeMap(entity.typeID),charge,'+(prefs.lessAlpha===true)+');}return '+h+'.weapon(entity,bfOriginal_'+name+'(entity),'+(prefs.lessAlpha===true)+');';
   else body='return '+h+'.weapon(entity,bfOriginal_'+name+'('+args+'),'+(prefs.lessAlpha===true)+');';
   s+='\nfunction '+name+'('+args+'){'+body+'}\n';
  }
 }
 if(prefs.verbose===true){
  if(rel==="space/combat/laserTurrets.js"){
   s=replace(s,'function resolveTurretShot(','function bfOriginal_resolveTurretShot(');
   s+='\nfunction resolveTurretShot(p={}){const result=bfOriginal_resolveTurretShot(p);'+h+'.report("turret",p.attackerEntity,p.targetEntity,{weapon:p.weaponSnapshot,result});return result;}\n';
  }
  if(rel==="space/runtime/targetDamageApplication.js")s=replace(s,'  if (damageResult.success && incursionBefore) {','  '+h+'.report("applied damage",attackerEntity,targetEntity,{raw:shotDamage,resolved:resolvedShotDamage,actual:getAppliedDamageAmount(damageResult),flashpointMultiplier,whenMs,fitting:'+h+'.fitting(attackerEntity,targetEntity,()=>require("./entityDogmaView").getEntityRuntimeFittedItems(targetEntity))});\n  if (damageResult.success && incursionBefore) {');
  if(rel==="space/runtime/missileEntity.js")s=replace(s,'  const weaponDamageResult = applyWeaponDamageToTarget(','  '+h+'.report("missile impact",attackerEntity,targetEntity,{weapon:missileEntity.missileSnapshot,impact:impactResult});\n  const weaponDamageResult = applyWeaponDamageToTarget(');
 }
 return s;
}
module.exports={hostile,weapon,landed,recordLanding,report,fitting,patch};
