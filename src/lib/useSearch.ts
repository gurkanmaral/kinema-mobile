import { useEffect, useState } from 'react'
import { request } from './api'
import type { Media } from './types'

/** Titles already on the phone, plus a live search of TMDB and the book sources, debounced as you type. */
export function useSearch(catalog: Media[], query: string, kind = 'all') {
  const q = query.trim()
  const key = q.length >= 2 ? `${kind}|${q.toLowerCase()}` : ''
  const [state, setState] = useState<{ key: string; items: Media[]; failed: boolean }>({ key: '', items: [], failed: false })
  useEffect(() => {
    if (!key) return
    const ctl = new AbortController()
    const timer = setTimeout(() => {
      request<Media[]>(`/search?q=${encodeURIComponent(q)}&type=${kind}`, { signal: ctl.signal })
        .then(items => setState({ key, items, failed: false }))
        .catch(() => { if (!ctl.signal.aborted) setState({ key, items: [], failed: true }) })
    }, 300)
    return () => { clearTimeout(timer); ctl.abort() }
  }, [key, q, kind])
  const done = state.key === key
  const local = catalog.filter(m => (kind === 'all' || m.type === kind) && `${m.title} ${m.genres.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  const seen = new Set(local.map(m => m.id))
  return { items: key && done ? [...local, ...state.items.filter(m => !seen.has(m.id))] : local, searching: !!key && !done, failed: !!key && done && state.failed }
}
