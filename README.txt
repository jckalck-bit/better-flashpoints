Better Flashpoints 0.1.1 — stable
Promoted from beta 27 without gameplay changes. Compatible target: EveJS 261130.2.

Beta 27: Shared deadline scheduler, fleet/pocket cached scaling (5–15), event coalescing 500 ms and 10 s fallback, Agency reset/update, departure delays and bounded retries, topology and missile caching. Module charges unchanged. Live validation required.

Beta26: runtime optimization; no intended balance or settings changes. Retired lobby slots are pruned only after actor reconciliation; native persistence and deterministic RNG retained.

Beta 22 (EveJS 261130.2)
- Normalize hostile dread raw volley before native siege; fixed configured cycles, Less Alpha halves both.
- Room 1 NPC-versus-NPC only: Empire damage x2, Trig damage x0.5; provisional live balance.
- Restore beta17 native buff slot, scoped tooltip provider and instance attribute getter.
- Migrate old faction profile slots on materialization, preserving condition fractions.
- Live client and encounter validation required.

Beta 21 (EveJS 261130.2)
- Rebalanced Dreads toggle: Revelation 65%, Karura 55%, Moros 75%, Naglfar 100% native raw volley; minimum cycles 12/12/12/15 seconds. HP 90/85/100/75%; no active local repairs when enabled. Less alpha remains independent (half volley and cycle).
- All nine boolean settings default OFF. Existing saved preferences are preserved by launcher updates. Missing boolean settings are treated as OFF. Numerical defaults are unchanged.
- Raw volley targets assume retail-equivalent native damage; live validation required.
- Existing NPC Show Info, buff icon and encounter migration issues remain pending.

Beta 16: preload beta15 patch export before installing compile hook; restrict interception to native server source. No gameplay changes.

Beta 15 changes (EveJS 261130.2)
- Less alpha (default off): hostile OBS dread weapon damage and weapon
  cycle duration both halved, including hull missiles and fitted weapons.
  Sustained theoretical DPS, tracking, application and siege factors remain
  unchanged. Allied Zirnitra and other NPCs are excluded.
- First siege starts 30 seconds after actual landing, with synchronized client
  timers. Previously landed sites without the timestamp start a new grace
  period on first reconciliation.
- Grouped Triglavian tooltip explicitly implements both native hover entry
  points and replaces only stale mod buttons. Native buffs are untouched.
- Verbose logging includes dread landing, siege changes, turret rolls and
  application, missile impacts and actual applied damage, target fitting
  and defensive attributes. Disabled by default.
- Existing beta14 options and site behavior retained. Offline checks passed;
  live EVE client hover, timing and combat still need confirmation.

Beta 14 changes (EveJS 261130.2)
- Custom Triglavian button has its own controller and live native-layout tooltip.
  It bypasses unrelated tactical/dot effect lookups, reads only the mod's dbuff
  entries, and does not replace native shield/armor/skirmish/mining tooltips.
- Enemy dread controller waits for actual warp arrival, retries interrupted
  ingress, clears stale manual orders and wakes into native weapon/target AI.
  Same-site, same-room players within 250 km of the arrival anchor may be
  considered even across a capital AI bubble-ID boundary; native validity,
  lock rules, range and weapon activation still apply. Verbose logs include
  the native acquisition decision and candidate validity.
- Surviving NPCs are disarmed, protected from scene and stored-site teardown,
  and sent through native warp movement (with retries). They are removed
  after departure; a 120-second failsafe cleans up stuck NPCs without loot.
- Existing beta13 wave, geometry, reward, smart-spawn and other settings retained.
- Offline regression checks and native transformation syntax audit passed.
  Live in-client rendering, lock/fire and visible warp-off require gameplay
  confirmation. Disable the previous version and restart server and clients;
  reset test sites using /obs reset when no players are running one.

Beta 13 changes (EveJS 261130.2)
- Dedicated Triglavian command-burst-style slot, native defensive button subclass and
  separate hint provider; no global tooltip method replacements. Restart clients.
- Fleet scaling counts both rooms of the same site and internal gate transit.
- Second-room NPC combat home is the gate arrival anchor; leash 250 km.
- Dread arrival chooses one of two front-side positions above the site plane, with
  500 m clearance beyond combined model radii. Native warp and attack activation.
- Public beacon retained; synthetic objective beacons suppressed, real gate retained.
- Existing waves, reward and smart-spawn options unchanged.
- Offline source and state tests passed; live client rendering, targeting and movement
  remain to be confirmed. Disable the old mod, restart server and clients, use /obs reset
  when no pilots are running a site to start fresh.

Beta 12 changes (EveJS 261130.2)
- Native grouped buff tooltip: no shared tooltip panel override.
- Fleet scaling doubles web and painter strength; web capped at 100% reduction before native falloff/resistance/stacking.
- Dread warp destination clears Observatory and dread radii by 2 km; combat activated after arrival.
- Completion attempts native NPC warp departure; refused warps fall back to cleanup, timeout 120 seconds.
- Public entry anchor uses native Celestial Beacon presentation (10645), scanner metadata retained.
- Restart all clients and reset sites to test. Live rendering and movement not verified.

Better Flashpoints 0.1.0-beta11 — EveJS 261130.2
Install as a launcher loader mod; disable/remove previous Better Flashpoints versions and restart.
Use /obs reset with no pilots inside or near active sites to replace old fixed-wave encounters.
Settings: Enable, Fleet scaling, Fleet Reward Scaling, Smart spawn, Enhanced NPC Population,
NPC point cost scale (0.10–1.00, default 0.25), OBS reward multiplier (0.00–100.00), Verbose.
Independent toggles; new sites snapshot enhanced population policy. Existing enhanced sites retain
their persisted slots and continue under enhanced logic while the population toggle is enabled.

Point budget system: recovered OBS spawner component budgets, proxy role costs shared by all
four empire EDENCOM variants. Weighted selection uses native elite faction hull IDs.
Lobby enemy 120 initial / 180 active, allied Triglavian 100 / 120, 45–75s refill.
Pocket guards 240 / 240, dread phase 270 / 540, observatory phase 225 / 450.
Dread and observatory refill every 60–100s; guards refill every 45–75s. Entrance fleets refill throughout the encounter; either faction wiped triggers a shared 120–180s break. Both replenish afterward, retaining survivors; no missed waves accumulate. Original enemy formation clearance permanently unlocks the gate. Existing oversized fleets shrink through losses; reset for immediate fresh populations.
Caps represent living fleet points per group, not a claim about retail's private server logic. Existing enhanced sites use the new logic automatically.
Default cost scale 0.25 makes 39-point interceptor cost 10, 195-point battleship cost 49.
Role weights and costs are estimates, not a measured retail roster. Lower cost = more ships.
Dreadnought and friendly Zirnitra remain singleton native actors.
Fleet scaling: 5–21 eligible same-fleet pilots in the same site, damage and local/remote
repair multiplier 22/N; application +2% per missing pilot capped at 30%.
Primary shield or armor HP +50%, nonstacking-penalty Dogma modifier. Native pylon effects
remain separate and multiply damage. HUD uses a dedicated Triglavian slot delivered at login. Never uses native overcharge ID 2103. Exact full values also available via /obs status.
Client artwork and tooltip rendering need live-client validation.
Reward scaling: 5–14 participants can receive 2.25b total direct ISK with scaling ON;
reward multiplier applies independently to native direct ISK and 250 SSD at base.
1.50 gives 3.375b direct ISK for 15 pilots plus 375 SSD (1.125b at 3m/unit), total 4.5b.
Existing paid receipts are not changed. Reset old sites before testing changed loot settings.
Smart spawn retains 80/80/50 two-jump preferences, no active pilots = no automatic spawn,
same-system placements allowed with smart spawn enabled, immediate respawn on completion.
All four empire selections independently 25%, including manual spawns.
Gate: template bound in native structure builder; OBS gate remains reusable; combat pocket
starts on actual room arrival rather than first gate claim.
Chat:
 /obs status — active bonus and eligibility
 /obs spawn — staff/admin, current Pochven system, up to one additional manual site
 /obs reset — staff/admin, clears nonterminal unoccupied OBS sites, reconciles automatic spawns.
Validation: source-level native model, isolated preload fixtures, launcher manifest and ZIP
integrity. Full live server/client simulation, actual HUD artwork and multi-client gate
activation must still be verified in deployment.

Beta8: native entry Beacon (10645), stable scene content key. Guard progression: frigates 1, cruisers 2, battlecruisers 3, battleships 5; target is the initial formation point sum, persisted per encounter. Dread distance 5–15 km from observatory center, OBS only. Existing oversized pocket fleets shrink by attrition; reset unoccupied sites for fresh populations.

Beta 9:
- Restores native environment props by removing the exact-prop beacon injection.
- Promotes the native site anchor to system visibility while active; uses native occupied-site teardown path to withdraw it on completion without purging the pocket.
- Filters terminal OBS from anomaly provider and requests scanner delta on completion.
- Heavy hull selection bias, initial budget 400, later budgets unchanged. Guard progression uses weighted native counter (1/3/4/5 for frigate/cruiser/battlecruiser/battleship; no separate destroyer role in current roster).
- Offline native model tests passed for four empires; live overview, scanner, scenery and tooltip are not validated.

Beta 10: automatically delivers the companion through the reviewed 261130.2 login initializer. No client archive writes. Separate slot, eight presentation IDs, dynamic values and late HUD creation support. Restart server and fully restart clients after updating. Native fallback only if the initializer anchor is absent. Live client execution not verified.


Beta11 encounter: reset old OBS instances before testing. Existing earlier-version
instances do not migrate to the four-wave state machine.
Entrance: one group per side; when either side is eliminated, wait 300 seconds,
remove survivors and start a fresh fight. Gate stays unlocked after clearance.
Pocket: W1 6 frigates, 1 battlecruiser, 3 battleships. W2 5 frigates, 1 cruiser,
1 battlecruiser, 2 battleships, 2 seconds after last W1 battleship dies.
Frigate/destroyer/cruiser/battlecruiser/battleship = 1/2/3/4/5 points.
Fixed 25–35 point trigger per instance; no extra guard waves. Dread scheduled
after W2 exists; native warp ingress to 2 km above the observatory.
W3 7 frigates, 7 cruisers, 2 battlecruisers, 2 battleships, 10 seconds after
dread arrival. W4 7 frigates, 4 cruisers, 2 battlecruisers, 3 battleships,
staggered native warp ingress on shield depletion. No replacement waves.
The client companion supplies authoritative guard-point progress and renders
all fleet buffs in one dedicated Triglavian icon. Native pylon icon is untouched.
Requires client relog after server restart. Live client verification pending.

Beta 17 changes: native-style independent OBS buff HUD;
regional Agency discovery; second-room EWAR frigates 2/2/3/3 with remaining
frigates interceptors; native hostile/jammer activation hull-size EWAR caps;
separate faction shield/armor resonance hierarchies and tank ratios (20/80,
80/20, 25/75, 65/35 shield/armor); faction outgoing damage redistribution.
Dominant-layer competing resonances may be reduced to enforce the intended
best pure damage type across shield and armor. Hull resistances unchanged.
Raw HP and raw damage are conserved; effective HP can change. Live generated
Dogma, Docker startup and client rendering still require verification.

Beta 17 audit corrections:
- OBS faction base dogma overrides cached per NPC; native active effects apply afterwards. Existing materialized slots retain their original tank; new slots persist a profile version in the existing encounter state. Overall ammo ranking includes hull EHP, not active repairs or regeneration.
- Outgoing damage preserves raw sum and allocates 60–80% primary / 20–40% secondary.
- Neutralizers share the hull-size sustained budget across active modules.
- Agency widening limited to Pochven OBS, native filters retained, bounded initialization retries.
- Removed duplicate tick-driven fleet feedback scan; retained existing one-second fallback for exit cleanup.
- Offline: 64 boolean configuration combinations compiled 13 selected native modules with stubbed imports; full source compilation passed in two configurations. Not a live server test.

Beta 18:
- Approved representative battleship base shield/armor profiles use 5% increments.
  Other hostile OBS hulls retain native-derived resistance spread on the same grid.
  Existing beta17 profile slots migrate on rematerialization; older unprofiled
  slots remain native. Reset OBS after leaving the site for a fresh encounter.
- Live NPC Show Info requests current server-derived HP/resonances and a weapon
  snapshot-derived damage mix for the inspected NPC in the same encounter.
  Type-only info and unavailable RPC data fall back to native information.
- Dedicated OBS hover panel reads active DBuff values directly, bypassing native
  generic effect/dot/DBuff hint providers; plain hint fallback included.
- Verbose-only NPC spawn diagnostics include effective attributes and damage mix.
- Restart the server and all clients. Offline syntax/logic checks only; actual
  in-game hover, RPC rendering, combat and native/Docker startup remain untested.


Beta 19
- OBS enemy dread roles: Revelation capacitor pressure, missile-only Karura with
  painter, Moros web and close-range guns, Naglfar slower heavy volleys.
- Less Alpha still halves volley and cycle time, maintaining each profile DPS.
- Karura uses the native NPC missile source, flight and damage solver.
- Dedicated Triglavian fleet button creates a private tooltip panel on hover
  with active DBuff values; vanilla buff classes are unmodified.
- Show Info includes live dread weapon metrics and EWAR profile.
- For a clean comparison, reset OBS sites after upgrading.

Beta 20
- All four hostile OBS dreadnoughts are buffer tanked: native self-repair discovery filtered and local repair cycles blocked. Passive shield recharge unchanged.
- Moros HP 90%, alpha/DPS 85%; Naglfar alpha 90%, DPS 45% at 24s baseline.
- Existing siege damage, EWAR, missiles, player buffs and Less Alpha retained.
- Reset existing OBS sites after upgrading. Live verification pending.

Beta23: 15 unbuffed pilot balance reference, Less Alpha off for balance calculations. Normal siege alpha targets 90/85/75/110% of 38530.8; all cycles 12s. Shield+armor HP 100/100/130/85%; native structure unchanged. Moros replaces web with 30% sensor dampening at 20 km. Existing beta toggle defaults retained.

Beta24 (supersedes earlier fleet scaling descriptions):
- Fleet scaling 5–15 pilots: damage and local/remote repair 15/N; application
  3 percentage points per missing pilot, maximum 30%. No shield/armor HP bonus.
  Web and painter effectiveness unchanged. NPC balance and ISK/SSD unchanged.
- Triglavian Faction Standing toggle (beta default ON): +1% raw faction standing
  per new OBS receipt, same recipients and 30-pilot limit as native corporation
  standing. Separate durable leg and idempotency key; pending legs recover even
  if toggle is subsequently disabled while the mod remains enabled. No Social,
  derived or mission multiplier. No retroactive rewards for existing receipts.
- Tooltip and NPC Show Info investigations deferred. Restart server and clients.

Beta25 changes: grouped launcher settings (Retail toggles, Scaling, EveJS+, Admin), removed internal master switch; remote capacitor amount scales with fleet size; Smart Spawn expires unvisited sites after three hours using durable creation and visit timestamps; first-room population multiplier uses inverse legacy cost (.25 / multiplier); fixed second-room waves unchanged. Legacy toggle keys retained. Legacy populationCostScale is read if populationMultiplier is absent; launcher upgrades that insert the new default before startup may require manually restoring the equivalent multiplier. Existing sites created before Beta25 may lack a first-room visit marker. Restart and test in a live server; existing persisted encounter populations may retain their original policy until replaced.
