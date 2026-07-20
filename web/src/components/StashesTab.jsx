import { useEffect, useRef, useState } from 'react'
import { nui, isBrowser } from '../nui.js'
import { Icon, Card, OutlineButton, TextField, Badge } from './controls.jsx'

const MOCK = [
  { uid: 'a1b2c3d4e5f6', name: 'John Doe', owner: 'ABCD1234', item: 'backpack', created: 1752900000, lastUsed: 1752990000 },
  { uid: 'ffee00112233', name: 'Jane Smith', owner: 'ZXCV9876', item: 'duffelbag', created: 1752800000, lastUsed: 1752950000 },
  { uid: '778899aabbcc', name: 'Mike Ross', owner: 'QWER5555', item: 'backpack', created: 1752700000, lastUsed: 1752910000 },
]

function fmtTime(t) {
  if (!t) return '—'
  const d = new Date(t * 1000)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
    ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** Search the backpack registry by character name / identifier / bag id and
    open any bag's stash straight from the panel. */
export default function StashesTab({ tierLabels }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null) // null = loading
  const seqRef = useRef(0)

  const search = async (q) => {
    const seq = ++seqRef.current
    if (isBrowser) {
      const ql = q.toLowerCase()
      setResults(MOCK.filter((r) => !ql || r.name.toLowerCase().includes(ql) || r.uid.includes(ql)))
      return
    }
    const res = await nui('nex:searchStashes', { query: q })
    if (seq !== seqRef.current) return // stale response, a newer search is out
    setResults(Array.isArray(res) ? res : [])
  }

  // Initial load + debounced live search.
  useEffect(() => {
    const id = setTimeout(() => search(query), 250)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const view = (uid) => nui('nex:viewStash', { uid })

  return (
    <>
      <div className="relative">
        <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#909296]" strokeWidth={1.75} />
        <TextField
          value={query}
          onChange={setQuery}
          placeholder="Search by character name, identifier or bag id…"
          width="w-full"
          className="pl-9"
        />
      </div>

      {results === null ? (
        <p className="px-1 text-[13px] text-[#909296]">Loading…</p>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-[#909296]">
          <Icon name="backpack" className="w-8 h-8 opacity-50" strokeWidth={1.5} />
          <p className="text-[13px]">No backpacks match that search.</p>
        </div>
      ) : (
        <Card>
          {results.map((r) => (
            <div key={r.uid} className="flex items-center justify-between gap-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[8px] bg-[#141517] border border-[#373a40] text-[#909296]">
                  <Icon name="backpack" className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[14px] font-medium text-white truncate">{r.name}</span>
                    <Badge>{tierLabels[r.item] || r.item}</Badge>
                  </div>
                  <span className="text-[12px] text-[#909296] truncate">
                    {r.owner} · bag {r.uid} · last used {fmtTime(r.lastUsed || r.created)}
                  </span>
                </div>
              </div>
              <OutlineButton small onClick={() => view(r.uid)}>
                <Icon name="eye" className="w-3.5 h-3.5" strokeWidth={1.75} />
                View stash
              </OutlineButton>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
