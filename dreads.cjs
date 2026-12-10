'use strict';
const stats={
 52964:{hp:1,repair:0,alpha:.90,cycle:12000,tracking:.8,optimal:60000,ewar:['entityEnergyNeutralizerFalloff',30000,1000]},
 52965:{hp:1,repair:0,alpha:.85,cycle:12000,ewar:['entityTargetPaint',105000,30]},
 52966:{hp:1.30,repair:0,alpha:.75,cycle:12000,tracking:1,optimal:35000,ewar:['entitySensorDampen',20000,-30]},
 52967:{hp:.85,repair:0,alpha:1.10,cycle:12000,tracking:.6,optimal:75000}
};
let enabled=true;
function configure(prefs){enabled=prefs.rebalancedDreads!==false;}
function nativeConfig(e){return e?.nativeNpc&&e.flashpointRole==='enemyDread'&&e.flashpointInstanceID?stats[e.typeID]:undefined;}
function config(e){return enabled?nativeConfig(e):undefined;}
function karura(e){return !!config(e)&&Number(e.typeID)===52965;}
function weapon(e,s,less=false){const c=config(e);if(!s||!nativeConfig(e)||(!c&&!less)||s.bfDreadAdjusted)return s;
 const duration=c?.cycle||Number(s.durationMs)||12000;
 const total=Object.values(s.rawShotDamage||{}).reduce((a,b)=>a+Math.max(0,Number(b)||0),0);
 const alpha=(c&&total>0? (38530.8/5.25)*c.alpha/total:1)*(less?.5:1);
 const out={...s,bfDreadAdjusted:true,durationMs:duration*(less?.5:1),damageMultiplier:(Number(s.damageMultiplier)||1)*alpha,rawShotDamage:Object.fromEntries(Object.entries(s.rawShotDamage||{}).map(([k,v])=>[k,v*alpha]))};
 if(c?.tracking!=null&&Number.isFinite(s.trackingSpeed))out.trackingSpeed=s.trackingSpeed*c.tracking;
 if(c?.optimal!=null&&Number.isFinite(s.optimalRange))out.optimalRange=Math.min(s.optimalRange,c.optimal);
 return out;
}
const missileCache=new Map();
function missile(e,a,charge,less){if(!charge?.typeID)throw Error('OBS Karura: Scourge XL Cruise Missile missing from type registry');
 const cached=missileCache.get(Number(e.typeID));if(cached&&cached.charge===charge.typeID&&cached.less===less)return structuredClone(cached.value);
 a=typeof a==="function"?a():a;
 const multiplier=Number(a[64]??1), rawShotDamage={em:Number(a[114]||0)*multiplier,thermal:Number(a[118]||0)*multiplier,kinetic:Number(a[117]||0)*multiplier,explosive:Number(a[116]||0)*multiplier};
 if(!Object.values(rawShotDamage).some(v=>v>0))throw Error('OBS Karura: no native hull damage');
 const value=weapon(e,{family:'missileLauncher',sourceKind:'npcEntityMissile',moduleID:0,moduleTypeID:0,chargeTypeID:charge.typeID,chargeGroupID:charge.groupID,chargeCategoryID:charge.categoryID||8,chargeName:charge.name,durationMs:Number(a[51])||12000,damageMultiplier:multiplier,rawShotDamage,maxVelocity:7000,flightTimeMs:15000,explosionRadius:500,explosionVelocity:150,damageReductionFactor:.882,damageReductionSensitivity:5.5,approxRange:105000,launchModules:[0]},less);missileCache.set(Number(e.typeID),{charge:charge.typeID,less,value});return structuredClone(value);
}
function ewar(e,existing,create){const c=config(e);if(!c?.ewar)return existing;const [name,range]=c.ewar;const entry=create(name);if(!entry?.moduleItem||!entry.definition)throw Error('OBS dread missing native EWAR effect '+name);entry.moduleItem.bfDreadEwar=true;entry.moduleItem._npcHostileEffectiveRangeMeters=range;return [...existing.filter(x=>x.definition?.family!==entry.definition.family && !(Number(e.typeID)===52966 && x.definition?.family==="stasisWebifier")),entry];}
function activation(e,item,map,def,effect,duration,range,falloff,discharge){const c=config(e);if(!c?.ewar||!item?.bfDreadEwar)return;const [,meters,strength]=c.ewar;duration.value=10000;range.value=meters;falloff.value=0;discharge.value=0;for(const id of def.strengthAttributeIDs||[def.strengthAttributeID])if(id)map[id]=strength;
 for(const spec of def.moduleModifierSpecs||[]) if(spec.sourceAttributeID)map[spec.sourceAttributeID]=strength;
 if(def.signatureResolutionAttributeID)map[def.signatureResolutionAttributeID]=0;
}
function selfModules(e,entries){return config(e)?entries.filter(x=>!["armorRepair","shieldBoosting","structureRepair","fueledArmorRepair","fueledShieldBoosting"].includes(x.definition?.family)):entries;}
module.exports={configure,selfModules,stats,config,karura,weapon,missile,ewar,activation};
