"use strict";
// Extend the native Agency cache, not the scene/sensor overlay.
function patch(source) {
  source=source.replace(/\r\n/g,"\n");
  function replace(anchor,value){if(!source.includes(anchor))throw Error("Unsupported OBS Agency cache anchor: "+anchor);source=source.replace(anchor,value);}
  replace('  combatAnomalies: new Set([ARCHETYPES.combatSites]),','  combatAnomalies: new Set([ARCHETYPES.combatSites]),\n  combatAnomaliesObs: new Set([ARCHETYPES.combatSites]),');
  replace('      if (!archetypeSet.has(hydrated.archetypeID)) {', `      const obsCombat = bucketKey === "combatAnomaliesObs" && summary.templateID === "evejs:observatory-flashpoint" && Number(require("../../space/worldData").getSolarSystemByID(hydrated.solarSystemID)?.regionID) === 10000070;
      if (!obsCombat && !archetypeSet.has(hydrated.archetypeID)) {`);
  // Keep the original invasion archetype in all other native buckets. The combat
  // card uses the combat archetype only for presentation (name and description
  // still resolve using the original dungeon ID).
  replace('entriesBySystem.get(hydrated.solarSystemID).push(hydrated);','entriesBySystem.get(hydrated.solarSystemID).push(obsCombat ? {...hydrated, archetypeID: ARCHETYPES.combatSites} : hydrated);');
  replace('      const changeType = normalizeText(change && change.changeType, "").toLowerCase();',`      const changeType = normalizeText(change && change.changeType, "").toLowerCase();
      if ((change.before?.templateID === "evejs:observatory-flashpoint" || change.after?.templateID === "evejs:observatory-flashpoint") &&
          ((changeType === "created" || changeType === "removed") ? (isCacheSummaryEligible(change.before) || isCacheSummaryEligible(change.after)) : doesSummaryTopologyChangeMatter(change.before, change.after))) {
        queueObsAgencyInvalidation();
      }`);
  replace('function ensureCacheListener() {',`let obsAgencyInvalidationQueued = false;
function queueObsAgencyInvalidation() {
  if (obsAgencyInvalidationQueued) return;
  obsAgencyInvalidationQueued = true;
  setImmediate(() => {
    obsAgencyInvalidationQueued = false;
    const world = require("../../space/worldData");
    for (const session of require("../chat/sessionRegistry").getSessions()) {
      const systemID = Number(session._space?.systemID || session.solarsystemid2 || session.solarsystemid || 0);
      if (Number(world.getSolarSystemByID(systemID)?.regionID) !== 10000070) continue;
      try { session.sendNotification("OnBetterFlashpointsAgencyChanged", "charid", []); } catch (_) {}
    }
  });
}
function ensureCacheListener() {`);
  replace('  Handle_GetCombatAnomalyInstances() {','  Handle_GetCombatAnomalyInstances(_args, session) {');
  replace('  Handle_GetCombatAnomaliesCount() {','  Handle_GetCombatAnomaliesCount(_args, session) {');
  const bucket = 'Number(require("../../space/worldData").getSolarSystemByID(Number(session?._space?.systemID || session?.solarsystemid2 || session?.solarsystemid || 0))?.regionID) === 10000070 ? "combatAnomaliesObs" : "combatAnomalies"';
  replace('return buildGroupedEntryDict("combatAnomalies");','return buildGroupedEntryDict('+bucket+');');
  replace('return buildGroupedCountDict("combatAnomalies");','return buildGroupedCountDict('+bucket+');');
  source += "\nmodule.exports.refreshObsAgency = function(){ ensureCacheListener(); invalidateCache(); queueObsAgencyInvalidation(); };\n";
  return source;
}
module.exports={patch};
