# Python 2.7. Native command-burst HUD path, independent OBS identity.
SLOT = 'betterFlashpointsFleet'
CAPTION_KEY = 'BetterFlashpoints/FleetAugmentation'
CAPTION = 'Triglavian Fleet Augmentation'
IDS = list(range(990090, 990102))
NAMES = ['Weapon and drone damage', 'Local shield and armor repair',
         'Remote shield and armor repair', 'Turret and drone tracking',
         'Missile explosion velocity', 'Missile explosion radius',
         'Shield capacity', 'Armor HP', 'Eligible fleet pilots',
         'Stasis webifier effectiveness', 'Target painter effectiveness', 'Remote capacitor transfer']
NAMES_BY_ID = dict(zip(IDS, NAMES))


def install(verbose=False):
    from eve.common.script.mgt import buffBarConst as c
    from hud.client.buffbar import buffButtons as b
    if not getattr(b, '_betterFlashpointsNativeSlot', False):
        native_formatter = b.GetDisplayNameAndValue
        native_label = b.GetByLabel
        seen = set()

        def display_name_and_value(dbuffID, dbuffValue):
            if dbuffID not in NAMES_BY_ID:
                return native_formatter(dbuffID, dbuffValue)
            value = '%d' % dbuffValue if dbuffID == 990098 else '%+.1f%%' % dbuffValue
            if verbose and dbuffID not in seen:
                seen.add(dbuffID)
                print('[Better Flashpoints] Native tooltip row: %s %s' % (NAMES_BY_ID[dbuffID], value))
            return NAMES_BY_ID[dbuffID], value

        def get_label(label, *args, **kwargs):
            if label == CAPTION_KEY:
                return CAPTION
            return native_label(label, *args, **kwargs)

        # The native provider imports these two functions into this module.
        # Only our synthetic IDs and caption are intercepted; all other calls delegate.
        native_rows = b.BuffHintProvider.GetDbuffHintItemList
        def fleet_rows(self, tracker):
            if self.effectType != SLOT:
                return native_rows(self, tracker)
            result = []
            for dbuffID in IDS:
                state = tracker.incomingDbuffs.get(dbuffID)
                if state is not None:
                    value, expiry = state
                    name, formatted = display_name_and_value(dbuffID, value)
                    result.append(b.HintRow(col1=formatted, col2=name, col3=''))
            return result
        b.BuffHintProvider.GetDbuffHintItemList = fleet_rows
        b.GetDisplayNameAndValue = display_name_and_value
        b.GetByLabel = get_label
        c.BUFF_SLOT_ICONS[SLOT] = c.BUFF_SLOT_ICONS[c.Slot_TriglavianSystemEffects]
        c.BUFF_SLOT_HINTS[SLOT] = CAPTION_KEY
        c.DBUFFS_BY_SLOT[SLOT] = IDS
        b.BUTTON_CLASS_BY_SLOT[SLOT] = b.BUTTON_CLASS_BY_SLOT[c.Slot_ShieldBurst]
        b._betterFlashpointsNativeSlot = True
        if verbose:
            print('[Better Flashpoints] Native command-burst slot registered')
    hud = getattr(b.uicore.layer, 'shipui', None)
    bar = getattr(hud, 'buffBarContainer', None)
    if bar is not None and not bar.destroyed:
        existing = bar.btnParByEffectType.get(SLOT)
        native_class = b.BUTTON_CLASS_BY_SLOT[c.Slot_ShieldBurst]
        if existing is None or type(existing.btn) is not native_class:
            if bar.busyRefreshing:
                raise RuntimeError('Buff bar refreshing')
            if existing is not None:
                existing.Close()
                del bar.btnParByEffectType[SLOT]
            bar.btnParByEffectType[SLOT] = b.BuffSlotParent(
                name=SLOT, parent=bar, effectType=SLOT, graphicID=c.BUFF_SLOT_ICONS[SLOT])
            bar.RefreshAllButtonDisplay(False)
            if verbose:
                print('[Better Flashpoints] Native defensive buff button created')


def start(verbose=False):
    try:
        install(verbose)
        return
    except Exception:
        if verbose:
            import traceback
            traceback.print_exc()
    import blue, uthread2
    def retry():
        for attempt in range(120):
            try:
                install(verbose)
                return
            except Exception:
                if attempt == 119 and verbose:
                    import traceback
                    traceback.print_exc()
            blue.pyos.synchro.SleepWallclock(1000)
    uthread2.StartTasklet(retry)
