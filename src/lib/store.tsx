import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearToken, loadToken, request } from './api'
import type { FeedItem, Media, Member, Profile } from './types'

type Store = {
  ready: boolean
  profile: Profile | null
  catalog: Media[]
  members: Member[]
  feed: FeedItem[]
  error: string
  toast: string
  notify: (msg: string) => void
  refresh: () => Promise<void>
  setProfile: (p: Profile) => void
  signIn: (mode: 'login' | 'register', body: { name?: string; email: string; password: string }) => Promise<Profile>
  signOut: () => Promise<void>
  media: (id: string) => Media | undefined
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [profile, setProfileState] = useState<Profile | null>(null)
  const [catalog, setCatalog] = useState<Media[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [c, m, f] = await Promise.all([request<Media[]>('/catalog'), request<Member[]>('/users'), request<FeedItem[]>('/feed')])
      setCatalog(c); setMembers(m); setFeed(f); setError('')
    } catch (e) { setError((e as Error).message) }
  }, [])

  useEffect(() => {
    (async () => {
      // Restore the session saved on this device, if any.
      if (await loadToken()) {
        try { setProfileState(await request<Profile>('/auth/me')) } catch { await clearToken() }
      }
      await refresh()
      setReady(true)
    })()
  }, [refresh])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(id)
  }, [toast])

  const value = useMemo<Store>(() => ({
    ready, profile, catalog, members, feed, error, toast,
    notify: setToast,
    refresh,
    setProfile: setProfileState,
    signIn: async (mode, body) => {
      const p = await request<Profile>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify({ name: '', ...body }) })
      setProfileState(p)
      refresh()
      return p
    },
    signOut: async () => {
      await request('/auth/logout', { method: 'POST' }).catch(() => {})
      await clearToken()
      setProfileState(null)
      setToast('Signed out')
    },
    media: id => catalog.find(m => m.id === id),
  }), [ready, profile, catalog, members, feed, error, toast, refresh])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside <StoreProvider>')
  return s
}
