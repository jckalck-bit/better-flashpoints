'use strict';
const {profile}=require('./factionProfiles.cjs');
const limits=[{neut:5,burstSeconds:6,optimal:8000,falloff:4000,web:30,paint:15,damp:15,disrupt:10,ecm:2},{neut:15,burstSeconds:12,optimal:16000,falloff:8000,web:45,paint:25,damp:25,disrupt:20,ecm:4},{neut:20,burstSeconds:18,optimal:20000,falloff:10000,web:50,paint:30,damp:30,disrupt:25,ecm:5},{neut:30,burstSeconds:24,optimal:30000,falloff:15000,web:60,paint:35,damp:35,disrupt:30,ecm:6}];
function limit(e){const p=profile(e);if(!p||Number(e.typeID)===p.dread)return null;const i=Number(e.typeID)-p.base;return limits[i<=2?0:i<=5?1:i===6?2:3];}
function cap(map,id,max){if(id==null||!Number.isFinite(Number(map[id])))return;const v=Number(map[id]);map[id]=Math.sign(v)*Math.min(Math.abs(v),max);}
function hostile(e,map,definition,effect,duration,reach){const l=limit(e);if(!l)return;const f=definition.family;let max;
 if(f==='energyNeutralizer'){max=l.neut*Math.max(1,duration)/1000;for(const id of definition.strengthAttributeIDs||[definition.strengthAttributeID])cap(map,id,max);reach.range.value=Math.min(reach.range.value,l.optimal);reach.falloff.value=Math.min(reach.falloff.value,l.falloff);return;}
 if(f==='stasisWebifier')max=l.web;else if(f==='targetPainter')max=l.paint;else if(f==='sensorDampener')max=l.damp;else if(f==='trackingDisruptor'||f==='guidanceDisruptor')max=l.disrupt;else if(f==='warpScrambler'||f==='warpDisruptor'){cap(map,105,2);cap(map,2509,2);return;}else return;
 cap(map,definition.strengthAttributeID,max);for(const spec of [...(definition.moduleModifierSpecs||[]),...(definition.chargeModifierSpecs||[])])cap(map,spec.sourceAttributeID,max);
}
// Allocate the ship-wide sustained budget proportionally among active neuts.
const budgets=new WeakMap();
function aggregateNeut(e,state,amount,nowMs){const l=limit(e);if(!l)return amount;const rate=x=>Math.max(0,Number(x.hostileStrengthValue)||0)*1000/Math.max(1,Number(x.durationMs)||1);let total=rate(state);for(const x of e.activeModuleEffects?.values()||[]){if(x!==state&&x.hostileFamily==='energyNeutralizer'&&x.moduleID!==state.moduleID)total+=rate(x);}const desired=Math.max(0,Math.min(amount,Math.max(0,Number(state.hostileStrengthValue)||0)))*Math.min(1,l.neut/Math.max(l.neut,total));
 const now=Number(nowMs);if(!Number.isFinite(now))return 0;
 // Fixed hull-size burst credit; independent of executing module and transitions.
 const capacity=l.neut*l.burstSeconds;
 let b=budgets.get(e);if(!b){b={at:now,credit:capacity};budgets.set(e,b);}
 b.credit=Math.min(capacity,b.credit+l.neut*Math.max(0,now-b.at)/1000);b.at=Math.max(b.at,now);
 const applied=Math.min(desired,b.credit);b.credit-=applied;return applied;}
function jammer(e,map){const l=limit(e);if(l)for(const id of [238,239,240,241])cap(map,id,l.ecm);}
function patch(s,rel,p){if(!['space/modules/hostileModuleRuntime.js','space/modules/jammerModuleRuntime.js'].includes(rel))return s;s=s.replace(/\r\n/g,'\n');const h='require('+JSON.stringify(p)+')';const anchor=rel.includes('hostile')?'  const moduleModifierEntries = buildHostileModifierEntries(\n    moduleAttributes,':'  const jammerStrengthBySensorType = Object.freeze({';if(s.split(anchor).length!==2)throw Error('OBS EWAR anchor missing: '+rel);s=s.replace(anchor,(rel.includes('hostile')?'  '+h+'.hostile(entity,moduleAttributes,definition,effectRecord,rawDurationMs,{range:rangeResolution,falloff:falloffResolution});\n':'  '+h+'.jammer(entity,moduleAttributes);\n')+anchor);if(rel.includes('hostile')){const a='const appliedAmount = Math.min(previousTargetChargeAmount, requestedAmount);';if(s.split(a).length!==2)throw Error('OBS aggregate neut anchor missing');s=s.replace(a,'const appliedAmount = Math.min(previousTargetChargeAmount, '+h+'.aggregateNeut(entity,effectState,Math.min(previousTargetChargeAmount,requestedAmount),nowMs));');}return s;}
module.exports={limit,hostile,jammer,aggregateNeut,patch};
