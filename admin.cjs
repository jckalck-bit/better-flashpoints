"use strict";
const TEMPLATE="evejs:observatory-flashpoint";
function patchGate(source){
  const signature=/function buildKillableStructureEntity\s*\(instance,\s*siteEntity,\s*encounterPlan,\s*spawnEntry,\s*context\s*=\s*\{\}\s*\)\s*\{/;
  const match=signature.exec(source);
  if(!match) throw Error("Unsupported gate structure builder signature");
  const start=match.index+match[0].length;
  const end=source.indexOf("\nfunction ",start);
  const body=source.slice(start,end<0?undefined:end);
  if(/\b(?:const|let|var)\s+template\b/.test(body)) return source;
  // Bind the missing lexical name even on older native variants whose
  // structure-radius expression differs from the supplied archive.
  return source.slice(0,start)+"\n  const template = context.template || dungeonAuthority.getTemplateByID(instance.templateID);\n"+source.slice(start);
}
function status(b){
  return b.mult>1 ? `OBS fleet scaling ACTIVE — ${b.count} pilots; damage, local/remote repairs and remote capacitor transfer +${((b.mult-1)*100).toFixed(1)}%; application +${(b.app*100).toFixed(1)}%; web and painter effectiveness +100%.` :
    `OBS fleet scaling inactive${b.count===undefined?"":` — ${b.count} eligible pilots`}. Requires 5–15 eligible fleet pilots in the same OBS pocket.`;
}
function command(native,prefs,bonus,session,raw){
  const action=raw.trim().split(/\s+/).slice(1).join(" ").toLowerCase();
  if(!action||action==="status"){
    const ship=native("space/runtime").getSceneForSession(session)?.getShipEntityForSession(session);
    return prefs.fleetScaling===false?"OBS fleet scaling is disabled in settings.":status(bonus(ship));
  }
  if(!["spawn","reset","update"].includes(action)) return "Usage: /obs status | /obs spawn | /obs reset | /obs update";
  if(!native("services/chat/commands/commandAccess").hasStaffDebugRole(session)) return "OBS spawn/reset/update require a staff/admin role.";
  const refresh=()=>{const service=native("services/dungeon/dungeonInstanceCacheMgrService");if(typeof service.refreshObsAgency!=="function")return false;service.refreshObsAgency();return true;};
  if(action==="update")return refresh()?"OBS Agency refresh requested.":"OBS Agency integration disabled.";
  const universe=native("services/observatoryFlashpoint/flashpointUniverse");
  const dungeon=native("services/dungeon/dungeonRuntime");
  const active=dungeon.listInstancesByFamily("observatory_flashpoint",{full:true}).filter(i=>i.templateID===TEMPLATE&&!universe.isTerminal(i));
  if(action==="reset"){
    const ids=new Set(active.map(i=>Number(i.instanceID)));
    const runtime=native("space/runtime");
    for(const s of native("services/chat/sessionRegistry").getSessions()){
      const scene=runtime.getSceneForSession(s),ship=scene?.getShipEntityForSession(s);
      if(!ship) continue;
      if(ids.has(Number(ship.dungeonCurrentInstanceID))) return "OBS reset refused: at least one pilot is inside an active site.";
      for(const i of active){
        if(Number(i.solarSystemID)!==Number(s._space?.systemID||s.solarsystemid2||s.solarsystemid)) continue;
        if(native("space/destiny/simulation/warpPhase").isEntityInActiveWarp(ship)) return "OBS reset refused: a pilot is in warp in an affected system. Retry after landing.";
        const p=scene.getEntityByID(Number(i.metadata?.siteID))?.position||i.position;
        if(p&&ship.position&&Math.hypot(p.x-ship.position.x,p.y-ship.position.y,p.z-ship.position.z)<=60000) return "OBS reset refused: a pilot is near an active site.";
      }
    }
    const result=dungeon.purgeInstances([...ids],{source:"better-flashpoints-reset"});
    const replacement=universe.reconcile();
    refresh();
    return `OBS reset: removed ${result.removedCount}/${ids.size} active sites; spawned ${replacement.created.length} replacements. Completed sites and loot were not targeted.`;
  }
  const systemID=native("services/chat/commands/commandSessionLocation").getSessionCurrentSolarSystemID(session);
  if(!universe.isPochven(systemID)) return "OBS spawn requires a Pochven solar system.";
  const slots=new Set(active.map(i=>i.metadata?.flashpointPlacement?.slot));
  let slot=0;
  while(slots.has(slot))slot++;
  if(slot>3||active.length>=4) return "OBS spawn refused: maximum one additional manual site is already active.";
  const all=dungeon.listInstancesByFamily("observatory_flashpoint",{full:true});
  const generation=1+Math.max(0,...all.filter(i=>i.metadata?.flashpointPlacement?.slot===slot).map(i=>Number(i.metadata.flashpointPlacement.generation)||0));
  const birth=dungeon.peekNextInstanceID(),siteID=8500000000000+birth;
  const seed=`observatory-flashpoint:${slot}:${generation}:${systemID}:${birth}`;
  const random=native("common/random").random;
  const empire=require("./scaling.cjs").chooseEmpire(random);
  const position=native("services/exploration/signatures/signaturePlacement").buildAnchorRelativeSignaturePlacement([],seed).position;
  const instance=dungeon.createInstance({templateID:TEMPLATE,solarSystemID:systemID,nowMs:Date.now(),durable:true,siteKey:seed,lifecycleState:"active",siteFamily:"observatory_flashpoint",siteKind:"anomaly",siteOrigin:"observatory_flashpoint",position,runtimeFlags:{universeSeeded:true,universePersistent:true,observatoryFlashpoint:true},ownership:{visibilityScope:"public"},metadata:{siteID,label:"Observatory Flashpoint",empire,flashpointPlacement:{slot,generation,regionID:10000070,manual:true}}});
  return `OBS spawned in current system: ${empire}, instance ${instance.instanceID}.`;
}
module.exports={patchGate,status,command};
