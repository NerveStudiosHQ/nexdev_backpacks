import { useRef, useState } from 'react'
import { nui } from '../nui.js'
import {
  Icon,
  Card,
  Row,
  Toggle,
  TextField,
  Slider,
  PrimaryButton,
  OutlineButton,
  Badge,
} from './controls.jsx'
import StashesTab from './StashesTab.jsx'
import LogsTab from './LogsTab.jsx'

const TABS = [
  { id: 'general', icon: 'sliders', label: 'General' },
  { id: 'backpacks', icon: 'backpack', label: 'Backpacks' },
  { id: 'blacklist', icon: 'ban', label: 'Blacklist' },
  { id: 'stashes', icon: 'box', label: 'Stashes' },
  { id: 'logs', icon: 'list', label: 'Logs' },
]

// Save applies to the config tabs; Stashes/Logs are live views.
const CONFIG_TABS = { general: true, backpacks: true, blacklist: true }

/* Mantine NavLink: flat row, raised neutral background when active. */
function TabItem({ icon, label, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 h-10 px-3 rounded-[8px] cursor-pointer transition-colors ${
        active ? 'bg-[#2c2e33] text-white' : 'text-[#909296] hover:bg-[#25262b] hover:text-[#c1c2c5]'
      }`}
    >
      <Icon name={icon} className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.75} />
      <span className="text-[14px] font-medium">{label}</span>
    </div>
  )
}

export default function Panel({ settings, setSettings, stats, onClose }) {
  const contentRef = useRef(null)

  // Tab switching runs in two phases: the sidebar highlights the target
  // immediately, the old content plays its exit animation, then the content
  // swaps and plays the entrance. targetRef always holds the latest click so
  // rapid switching settles on the right tab.
  const [activeTab, setActiveTab] = useState('general')
  const [shownTab, setShownTab] = useState('general')
  const [tabAnim, setTabAnim] = useState('in')
  const targetRef = useRef('general')

  const switchTab = (id) => {
    if (id === targetRef.current) return
    targetRef.current = id
    setActiveTab(id)
    setTabAnim('out')
    setTimeout(() => {
      setShownTab(targetRef.current)
      setTabAnim('in')
      contentRef.current?.scrollTo({ top: 0 })
    }, 140)
  }

  const set = (patch) => setSettings((s) => ({ ...s, ...patch }))

  // ── Backpack tier editing ────────────────────────────────────────────────
  const setTier = (i, patch) =>
    set({ backpacks: settings.backpacks.map((b, j) => (j === i ? { ...b, ...patch } : b)) })
  const addTier = () =>
    set({ backpacks: [...settings.backpacks, { item: '', label: 'New Backpack', slots: 20, maxWeight: 20000 }] })
  const removeTier = (i) => set({ backpacks: settings.backpacks.filter((_, j) => j !== i) })

  // ── Blacklist editing ────────────────────────────────────────────────────
  const [newItem, setNewItem] = useState('')
  const addBlacklist = () => {
    const name = newItem.trim().toLowerCase()
    if (!name || settings.blacklist.includes(name)) return
    set({ blacklist: [...settings.blacklist, name] })
    setNewItem('')
  }
  const removeBlacklist = (name) => set({ blacklist: settings.blacklist.filter((n) => n !== name) })

  // ── Save ─────────────────────────────────────────────────────────────────
  const [saveState, setSaveState] = useState('idle') // idle | busy | saved | error
  const save = async () => {
    if (saveState === 'busy') return
    setSaveState('busy')
    const ok = await nui('nex:saveSettings', { settings })
    setSaveState(ok === true ? 'saved' : 'error')
    setTimeout(() => setSaveState('idle'), 1800)
  }

  const tierLabels = Object.fromEntries(settings.backpacks.map((b) => [b.item, b.label]))
  const showFooter = CONFIG_TABS[shownTab]

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center p-6">
      <div
        className="nex-panel-in relative w-[880px] max-w-full flex flex-col overflow-hidden rounded-[12px] border border-[#2c2e33] bg-[#1a1b1e] text-[#c1c2c5] shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
        style={{ height: 'min(560px, 90vh)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-[56px] px-4 border-b border-[#2c2e33] bg-[#141517] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#25262b] border border-[#373a40] text-white">
              <Icon name="backpack" className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <span className="text-[14px] font-semibold text-white whitespace-nowrap">Backpacks · Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#909296] tabular-nums">
              {stats.bags} backpacks · {stats.logs} log entries
            </span>
            <div
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#909296] cursor-pointer hover:bg-[#25262b] hover:text-white transition-colors"
            >
              <Icon name="close" className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0">
          {/* Sidebar */}
          <div className="relative w-[200px] flex-shrink-0 flex flex-col border-r border-[#2c2e33] bg-[#141517] p-3">
            <div className="flex flex-col gap-1">
              {TABS.map((tab) => (
                <TabItem
                  key={tab.id}
                  icon={tab.icon}
                  label={tab.label}
                  active={activeTab === tab.id}
                  onClick={() => switchTab(tab.id)}
                />
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="relative flex-1 flex flex-col min-w-0">
            <div
              key={shownTab}
              ref={contentRef}
              className={`${tabAnim === 'out' ? 'nex-tab-out' : 'nex-tab-in'} flex-1 overflow-y-auto [scrollbar-gutter:stable] px-5 pt-5 pb-4 flex flex-col gap-3 min-h-0`}
            >
              {shownTab === 'general' && (
                <>
                  <Card>
                    <Row
                      label="Allow nested backpacks"
                      hint="Let players put a backpack inside another backpack"
                    >
                      <Toggle checked={settings.allowNested} onChange={(v) => set({ allowNested: v })} />
                    </Row>
                    <Row label="Block weapons" hint="Block any weapon_* item from entering backpacks">
                      <Toggle checked={settings.blockWeapons} onChange={(v) => set({ blockWeapons: v })} />
                    </Row>
                    <Row label="Log history size" hint="Oldest entries are dropped past this limit">
                      <Slider
                        value={settings.maxLogs}
                        min={50}
                        max={2000}
                        step={50}
                        onChange={(v) => set({ maxLogs: v })}
                        format={(v) => `${v}`}
                      />
                    </Row>
                  </Card>
                  <p className="px-1 text-[12px] leading-relaxed text-[#909296]">
                    Changes apply after saving. Slot and weight changes to existing backpacks take
                    effect the next time each stash is loaded.
                  </p>
                </>
              )}

              {shownTab === 'backpacks' && (
                <>
                  {settings.backpacks.map((b, i) => (
                    <Card key={i}>
                      <Row label="Item name" hint="ox_inventory item this tier is bound to">
                        <div className="flex items-center gap-2">
                          <TextField value={b.item} onChange={(v) => setTier(i, { item: v })} placeholder="backpack" width="w-[180px]" />
                          <div
                            onClick={() => removeTier(i)}
                            className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#373a40] bg-[#25262b] text-[#909296] cursor-pointer hover:text-white hover:bg-[#2c2e33] transition-colors"
                          >
                            <Icon name="trash" className="w-4 h-4" strokeWidth={1.75} />
                          </div>
                        </div>
                      </Row>
                      <Row label="Stash label" hint="Shown as the inventory title">
                        <TextField value={b.label} onChange={(v) => setTier(i, { label: v })} placeholder="Backpack" />
                      </Row>
                      <Row label="Slots">
                        <Slider value={b.slots} min={1} max={100} step={1} onChange={(v) => setTier(i, { slots: v })} />
                      </Row>
                      <Row label="Max weight">
                        <Slider
                          value={b.maxWeight}
                          min={1000}
                          max={200000}
                          step={1000}
                          onChange={(v) => setTier(i, { maxWeight: v })}
                          format={(v) => `${v / 1000}kg`}
                        />
                      </Row>
                    </Card>
                  ))}
                  <OutlineButton onClick={addTier} className="self-start">
                    <Icon name="plus" className="w-4 h-4" strokeWidth={1.75} />
                    Add backpack
                  </OutlineButton>
                </>
              )}

              {shownTab === 'blacklist' && (
                <>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Icon name="ban" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#909296]" strokeWidth={1.75} />
                      <TextField
                        value={newItem}
                        onChange={setNewItem}
                        onEnter={addBlacklist}
                        placeholder="Item name to blacklist (e.g. lockpick)…"
                        width="w-full"
                        className="pl-9"
                      />
                    </div>
                    <OutlineButton small onClick={addBlacklist}>
                      <Icon name="plus" className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Add
                    </OutlineButton>
                  </div>
                  <p className="px-1 text-[12px] leading-relaxed text-[#909296]">
                    Blacklisted items can never be placed inside a backpack. Attempts are blocked
                    and show up in the logs.
                  </p>
                  {settings.blacklist.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 text-[#909296]">
                      <Icon name="ban" className="w-8 h-8 opacity-50" strokeWidth={1.5} />
                      <p className="text-[13px]">No blacklisted items.</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {settings.blacklist.map((name) => (
                        <div
                          key={name}
                          className="flex items-center gap-2 h-8 pl-3 pr-2 rounded-[8px] border border-[#373a40] bg-[#25262b] text-[13px] text-[#c1c2c5]"
                        >
                          {name}
                          <div
                            onClick={() => removeBlacklist(name)}
                            className="flex h-5 w-5 items-center justify-center rounded-[5px] text-[#909296] cursor-pointer hover:bg-[#373a40] hover:text-white transition-colors"
                          >
                            <Icon name="close" className="w-3 h-3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {shownTab === 'stashes' && <StashesTab tierLabels={tierLabels} />}

              {shownTab === 'logs' && <LogsTab />}
            </div>

            {/* Footer (config tabs only) */}
            {showFooter && (
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#2c2e33]">
                <span className="text-[12px] text-[#909296]">
                  {saveState === 'error' ? 'Save failed — check the item names' : ''}
                </span>
                <PrimaryButton onClick={save}>
                  {saveState === 'busy' ? 'Saving…' : saveState === 'saved' ? (
                    <>
                      <Icon name="check" className="w-4 h-4" />
                      Saved
                    </>
                  ) : (
                    'Save changes'
                  )}
                </PrimaryButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
