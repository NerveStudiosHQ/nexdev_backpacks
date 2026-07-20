import { useEffect, useState } from 'react'
import { nui, isBrowser } from './nui.js'
import Panel from './components/Panel.jsx'

const DEFAULT_SETTINGS = {
  allowNested: false,
  blockWeapons: false,
  maxLogs: 500,
  backpacks: [
    { item: 'backpack', label: 'Backpack', slots: 20, maxWeight: 20000 },
    { item: 'duffelbag', label: 'Duffel Bag', slots: 35, maxWeight: 40000 },
  ],
  blacklist: ['money', 'black_money', 'markedbills'],
}

// The Lua server always sends the full settings table; merge defensively so a
// missing key can never crash the panel.
function mergeSettings(incoming) {
  const s = { ...DEFAULT_SETTINGS, ...(incoming || {}) }
  if (!Array.isArray(s.backpacks)) s.backpacks = DEFAULT_SETTINGS.backpacks
  if (!Array.isArray(s.blacklist)) s.blacklist = []
  return s
}

export default function App() {
  const [open, setOpen] = useState(isBrowser) // preview visible in browser
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [stats, setStats] = useState({ bags: isBrowser ? 3 : 0, logs: isBrowser ? 6 : 0 })

  // ---- Messages from the Lua client ----
  useEffect(() => {
    const onMessage = (e) => {
      const d = e.data || {}
      switch (d.action) {
        case 'nex:openPanel':
          setSettings(mergeSettings(d.data?.settings))
          setStats(d.data?.stats || { bags: 0, logs: 0 })
          setOpen(true)
          break
        case 'nex:closePanel':
          setOpen(false)
          break
        default:
          break
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const close = () => {
    setOpen(false)
    nui('nex:close')
  }

  // ---- ESC closes the panel ----
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return (
    <div className={`relative h-full w-full ${isBrowser ? 'browser-bg' : ''}`}>
      {open && (
        <Panel settings={settings} setSettings={setSettings} stats={stats} onClose={close} />
      )}
    </div>
  )
}
