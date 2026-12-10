# Python 2.7. Preserve native combat Agency tracker and cards.
DUNGEON_ID = 8922
REGION_ID = 10000070

def install(verbose=False):
    from evedungeons.client.anomalyTracker import CombatAnomalyTracker
    from eve.client.script.ui.shared.agencyNew.contentProviders.contentProviderSites import ContentProviderSites
    if getattr(CombatAnomalyTracker, '_bf_agency_installed', False):
        return
    native_fetch = CombatAnomalyTracker._fetch_sites_from_server
    native_get = CombatAnomalyTracker.get_sites
    native_provider = ContentProviderSites.GetSolarSystemIDsByBucket
    from eve.client.script.ui.shared.agencyNew import agencyConst, agencyFilters
    def in_pochven():
        return bool(session.solarsystemid2) and getattr(cfg.mapSystemCache.Get(session.solarsystemid2), 'regionID', None) == REGION_ID
    def fetch(self):
        result = native_fetch(self)
        self._bf_obs = dict((sid, [site for site in rows if getattr(site, 'dungeonID', None) == DUNGEON_ID]) for sid, rows in result.iteritems() if not isinstance(rows, int))
        return result
    def get_sites(self):
        result = dict(native_get(self))
        if not in_pochven():
            return dict((sid, [site for site in rows if getattr(site, 'dungeonID', None) != DUNGEON_ID]) for sid, rows in result.iteritems())
        # Native tracker replaces the current system with sensor-overlay data.
        # OBS is a public beacon; retain authoritative cache entries even there.
        if in_pochven():
            sid = session.solarsystemid2
            local = [site for site in result.get(sid, []) if getattr(site, 'dungeonID', None) != DUNGEON_ID]
            local.extend(getattr(self, '_bf_obs', {}).get(sid, []))
            result[sid] = local
        return result
    def buckets(self):
        # Pochven may be treated as non-known space by the client. Reuse the
        # native bucket/filter/sort methods, widening only this Agency provider.
        if not in_pochven():
            return native_provider(self)
        from collections import defaultdict
        groups = defaultdict(list)
        seen = set()
        for bucket in native_provider(self):
            for sid in bucket:
                seen.add(sid)
                groups[self._GetBucketKey(sid)].append(sid)
        unrestricted = agencyFilters.GetFilterValue(self.contentGroup, agencyConst.FILTERTYPE_DISTANCE) == agencyConst.DISTANCE_ANY
        for sid, rows in (self.dungeonInstances or {}).iteritems():
            if sid in seen or isinstance(rows, int):
                continue
            if getattr(cfg.mapSystemCache.Get(sid), 'regionID', None) == REGION_ID and any(getattr(site, 'dungeonID', None) == DUNGEON_ID for site in rows) and (self.CheckSecurityStatusFilterCriteria(sid) if unrestricted else self.CheckCriteria(sid)):
                self.dungeonInstances[sid] = [site for site in rows if getattr(site, 'dungeonID', None) == DUNGEON_ID]
                groups[self._GetBucketKey(sid)].append(sid)
        return [iter(sorted(groups[key], key=self._GetSystemSortKey)) for key in self.GetBucketKeysSorted(groups)]
    class Receiver(object):
        __notifyevents__ = ['OnBetterFlashpointsAgencyChanged']
        def OnBetterFlashpointsAgencyChanged(self):
            tracker = sm.GetService('dungeonTracking').get_tracker('combat_anomalies')
            tracker._set_dirty()
            tracker.on_sites_invalidated()
    receiver = Receiver()
    sm.RegisterNotify(receiver)
    CombatAnomalyTracker._fetch_sites_from_server = fetch
    CombatAnomalyTracker.get_sites = get_sites
    ContentProviderSites.GetSolarSystemIDsByBucket = buckets
    CombatAnomalyTracker._bf_agency_receiver = receiver
    CombatAnomalyTracker._bf_agency_installed = True
    if verbose:
        print('[Better Flashpoints] Regional OBS Agency discovery installed')

def start(verbose=False):
    import uthread
    import blue
    def retry():
        for attempt in xrange(120):
            try:
                install(verbose)
                return
            except Exception:
                if verbose and attempt in (0, 119):
                    import traceback
                    traceback.print_exc()
                blue.pyos.synchro.SleepWallclock(1000)
    uthread.new(retry)
