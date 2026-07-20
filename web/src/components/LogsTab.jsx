import { useEffect, useState } from 'react'
import { nui, isBrowser } from '../nui.js'
import { Icon, Card, OutlineButton, TextField, Segmented, Badge } from './controls.jsx'

const now = Math.floor(Date.now() / 1000)
const MOCK = [
  { t: now - 60, type: 'admin', actor: 'Admin One', text: "Admin One inspected John Doe's backpack (a1b2c3d4e5f6)" },
  { t: now - 240, type: 'blocked', actor: 'John Doe', item: 'weapon_pistol', text: 'John Doe tried to put 1x Pistol into a backpack (weapons blocked)' },
  { t: now - 500, type: 'item', actor: 'John Doe', item: 'water', count: 3, text: 'John Doe put 3x Water into a backpack' },
  { t: now - 900, type: 'open', actor: 'Jane Smith', text: 'Jane Smith opened their Duffel Bag' },
  { t: now - 1800, type: 'create', actor: 'Jane Smith', text: 'Jane Smith created a new Duffel Bag' },
  { t: now - 3600, type: 'config', actor: 'Admin One', text: 'Admin One updated the backpack configuration' },
]

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'item', label: 'Items' },
  { value: 'open', label: 'Opens' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'admin', label: 'Admin' },
]

// blocked and admin/config entries get the filled (white) badge so the
// entries an admin actually cares about pop out of the stream.
const FILLED_TYPES = { blocked: true, admin: true, config: true }

function fmtTime(t) {
  const d = new Date(t * 1000)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
    ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

/** Live activity feed: opens, item movements, blocked attempts, admin views
    and config changes — everything the resource does on the server. */
export default function LogsTab() {
  const [logs, setLogs] = useState(null) // null = loading
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)

  const fetchLogs = async () => {
    if (isBrowser) return setLogs(MOCK)
    const res = await nui('nex:getLogs')
    setLogs(Array.isArray(res) ? res : [])
  }

  useEffect(() => {
    fetchLogs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearLogs = async () => {
    if (!confirmClear) return setConfirmClear(true)
    setConfirmClear(false)
    await nui('nex:clearLogs')
    fetchLogs()
  }

  const ql = query.toLowerCase()
  const shown = (logs || []).filter((l) => {
    if (filter !== 'all') {
      // Admin filter includes config changes — both are staff activity.
      const matches = filter === 'admin' ? l.type === 'admin' || l.type === 'config' : l.type === filter
      if (!matches) return false
    }
    if (!ql) return true
    return (
      (l.text || '').toLowerCase().includes(ql) ||
      (l.actor || '').toLowerCase().includes(ql) ||
      (l.item || '').toLowerCase().includes(ql) ||
      (l.bag || '').toLowerCase().includes(ql)
    )
  })

  return (
    <>
      <Segmented value={filter} onChange={setFilter} options={FILTERS} />

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#909296]" strokeWidth={1.75} />
          <TextField
            value={query}
            onChange={setQuery}
            placeholder="Filter by player, item or bag id…"
            width="w-full"
            className="pl-9"
          />
        </div>
        <OutlineButton small onClick={fetchLogs}>
          <Icon name="refresh" className="w-3.5 h-3.5" strokeWidth={1.75} />
          Refresh
        </OutlineButton>
        <OutlineButton small onClick={clearLogs}>
          <Icon name="trash" className="w-3.5 h-3.5" strokeWidth={1.75} />
          {confirmClear ? 'Sure?' : 'Clear'}
        </OutlineButton>
      </div>

      {logs === null ? (
        <p className="px-1 text-[13px] text-[#909296]">Loading…</p>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-[#909296]">
          <Icon name="list" className="w-8 h-8 opacity-50" strokeWidth={1.5} />
          <p className="text-[13px]">Nothing logged yet.</p>
        </div>
      ) : (
        <Card>
          {shown.map((l, i) => (
            <div key={`${l.t}-${i}`} className="flex items-start gap-3 py-2.5">
              <Badge filled={!!FILLED_TYPES[l.type]} className="mt-[1px] w-[68px] justify-center flex-shrink-0">
                {l.type}
              </Badge>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-[13px] text-[#c1c2c5] leading-snug break-words">{l.text}</span>
                <span className="text-[11px] text-[#909296] mt-0.5 tabular-nums">
                  {fmtTime(l.t)}
                  {l.bag ? ` · bag ${l.bag}` : ''}
                </span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
