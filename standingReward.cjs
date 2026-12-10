"use strict";
// Persist a separate leg at receipt creation; delivery remains supported even
// if the setting is disabled before recovery. Never change native leg fingerprints.
function patch(source, enabled) {
  let s=source.replace(/\r\n/g,"\n");
  function replace(from,to){if(s.split(from).length!==2)throw Error("Better Flashpoints: unsupported standing reward anchor");s=s.replace(from,to);}
  if(enabled) replace('    receipt.participants.push({ characterID, gross, taxProfile, legs });', '    if (recipients.length <= 30) legs.push({ id: `${id}:${characterID}:bf-faction-standing`, kind: "bfFactionStanding", ownerID: characterID, amount: 0.01, state: "pending" });\n    receipt.participants.push({ characterID, gross, taxProfile, legs });');
  replace('  if (leg.kind === "standing") {','  if (leg.kind === "standing" || leg.kind === "bfFactionStanding") {');
  replace('applyStandingChanges(leg.ownerID, [{ ownerID: OWNER_ID,','applyStandingChanges(leg.ownerID, [{ ownerID: leg.kind === "bfFactionStanding" ? 500026 : OWNER_ID,');
  return s;
}
module.exports={patch};
