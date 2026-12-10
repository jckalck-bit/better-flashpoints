def install_counter():
    import weakref
    from objectives.client.objective_task.destroy_counter import DestroyTargetsCounterTask as T
    if getattr(T, '_betterFlashpointsInstalled', False):
        return
    live = weakref.WeakSet()
    tracker = {'goal': 0, 'points': 0}
    orig_init, orig_update = T.__init__, T._update
    orig_goal, orig_current, orig_value = T.goal_value, T.current_value, T.value

    def scoped(obj):
        return bool(tracker['goal']) and any(4034 in getattr(obj, attr, set()) for attr in ('_entity_group_ids', '_objective_target_groups', '_group_ids'))

    def init(obj, *args, **kwargs):
        orig_init(obj, *args, **kwargs)
        live.add(obj)

    def update(obj):
        orig_update(obj)
        if scoped(obj):
            obj.hidden = False
            obj.completed = tracker['points'] >= tracker['goal']

    class Listener(object):
        __notifyevents__ = ['OnDungeonValues', 'OnSessionChanged']
        def OnDungeonValues(self, dungeonID, values):
            if 'bf_guard_target' in values:
                tracker['goal'] = values['bf_guard_target']
                tracker['points'] = values['bf_guard_points']
                for obj in list(live):
                    if scoped(obj):
                        obj.update()
        def OnSessionChanged(self, isRemote, sess, change):
            if 'solarsystemid' in change or 'shipid' in change or 'locationid' in change:
                tracker.update(goal=0, points=0)

    T.__init__ = init
    T._update = update
    T.goal_value = property(lambda obj: tracker['goal'] if scoped(obj) else orig_goal.fget(obj))
    T.current_value = property(lambda obj: min(tracker['goal'], tracker['points']) if scoped(obj) else orig_current.fget(obj))
    T.value = property(lambda obj: '%d/%d points' % (obj.current_value, obj.goal_value) if scoped(obj) else orig_value.fget(obj))
    listener = Listener()
    sm.RegisterNotify(listener)
    T._betterFlashpointsListener = listener
    T._betterFlashpointsInstalled = True


def start(verbose=False):
    import blue, uthread2
    def retry():
        for attempt in range(120):
            try:
                install_counter()
                return
            except Exception:
                if attempt == 119 and verbose:
                    import traceback
                    traceback.print_exc()
            blue.pyos.synchro.SleepWallclock(1000)
    uthread2.StartTasklet(retry)
