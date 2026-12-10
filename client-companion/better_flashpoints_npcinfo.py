# Python 2.7. Instance-only NPC information; no global type cache changes.
def install(verbose=False):
    import stackless
    from eve.client.script.ui.shared.info import infosvc as m
    cls = m.Info
    if getattr(cls, '_bf18NpcInfo', False):
        return
    old_update = cls.UpdateDataEntity
    old_dict = cls.GetAttributeDictForItem
    contexts = {}
    old_gav = cls.GetGAVFunc
    def gav(self, itemID, typeID):
        context = contexts.get(stackless.getcurrent())
        if context and context[:2] == (itemID, typeID):
            base = self.GetAttributeDictForType(typeID)
            base.update(context[2])
            return lambda attributeID: base.get(attributeID)
        return old_gav(self, itemID, typeID)
    def item_dict(self, itemID, typeID):
        context = contexts.get(stackless.getcurrent())
        if context and context[0] == itemID and context[1] == typeID:
            base = self.GetAttributeDictForType(typeID)
            actual = dict(base)
            actual.update(context[2])
            return base, actual
        return old_dict(self, itemID, typeID)
    def update(self, wnd):
        itemID = getattr(wnd, 'item_id', None)
        typeID = wnd.type_id
        if not itemID or not (54009 <= typeID <= 54098 or 52964 <= typeID <= 52967):
            return old_update(self, wnd)
        task = stackless.getcurrent()
        previous = contexts.get(task)
        try:
            result = sm.RemoteSvc('dogmaIM').BetterFlashpointsNpcInfo(itemID, typeID)
            if result:
                attrs, mix = result[:2]
                extra = result[2] if len(result) > 2 else []
                contexts[task] = (itemID, typeID, attrs)
                if mix is not None:
                    damage = dict(zip([114,118,117,116], mix))
                    rows, _ = self.GetAttributeRows(m.DAMAGE_ATTRIBUTES, damage, None, overrideUnitDict=dict((x,m.const.unitAbsolutePercent) for x in m.DAMAGE_ATTRIBUTES))
                else:
                    rows = self.GetEntityDamageScrollList(typeID)
                entries, _ = self.GetItemAttributeScrolllistAndAttributesList(itemID, typeID, m.uiAttributeGroups.npc_attribute_group_ids)
                if extra:
                    entries.append(m.GetFromClass(m.Header, {'label': 'Observatory combat profile'}))
                    entries.extend(m.GetFromClass(m.LabelTextSides, {'label': label, 'text': value}) for label, value in extra)
                wnd.data[m.TAB_ATTIBUTES]['items'] += rows + entries
                return
        except Exception:
            if verbose:
                import traceback
                traceback.print_exc()
        finally:
            if previous is None:
                contexts.pop(task, None)
            else:
                contexts[task] = previous
        return old_update(self, wnd)
    cls.GetGAVFunc = gav
    cls.GetAttributeDictForItem = item_dict
    cls.UpdateDataEntity = update
    cls._bf18NpcInfo = True

def start(verbose=False):
    import blue, uthread2
    def retry():
        for attempt in range(120):
            try:
                install(verbose)
                return
            except Exception:
                if verbose and attempt == 119:
                    import traceback
                    traceback.print_exc()
            blue.pyos.synchro.SleepWallclock(1000)
    uthread2.StartTasklet(retry)
