import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { router } from 'expo-router'
import { ApiError, clearToken, loadToken, request } from './api'
import { t } from './i18n'
import { registerPush } from './push'
import type { FeedItem, Group, Media, Member, Notice, Profile } from './types'

type Store = {
  ready: boolean
  profile: Profile | null
  catalog: Media[]
  members: Member[]
  feed: FeedItem[]
  popular: Media[]
  trending: Media[]
  groups: Group[]
  notices: Notice[]
  error: string
  toast: string
  notify: (msg: string) => void
  refresh: () => Promise<void>
  setProfile: (p: Profile) => void
  signIn: (mode: 'login' | 'register', body: { name?: string; email: string; password: string }) => Promise<Profile>
  signOut: () => Promise<void>
  forgetMe: () => void
  follow: (id: string) => Promise<void>
  reloadGroups: () => Promise<void>
  readNotices: () => void
  reloadNotices: () => Promise<void>
  /** Joins, then opens Together with that friend or group chosen. */
  acceptInvite: (code: string) => Promise<void>
  /** Keeps a title found by search, so its own screens can find it. */
  remember: (m: Media) => void
  media: (id: string) => Media | undefined
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [profile, setProfileState] = useState<Profile | null>(null)
  const [catalog, setCatalog] = useState<Media[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [trending, setTrending] = useState<Media[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [c, m, f] = await Promise.all([request<Media[]>('/catalog'), request<Member[]>('/users'), request<FeedItem[]>('/feed')])
      setCatalog(old => { const ids = new Set(c.map(x => x.id)); return [...c, ...old.filter(x => !ids.has(x.id))] })
      setMembers(m); setFeed(f); setError('')
      setTrending(await request<Media[]>('/trending').catch(() => []))
    } catch (e) { setError((e as Error).message) }
  }, [])

  useEffect(() => {
    (async () => {
      // Restore the session saved on this device, if any.
      if (await loadToken()) {
        try { setProfileState(await request<Profile>('/auth/me')) } catch (e) { if (e instanceof ApiError && e.status === 401) await clearToken() } // offline keeps the session
      }
      await refresh()
      setReady(true)
    })()
  }, [refresh])

  const myId = profile?.id
  const reloadGroups = useCallback(async () => { setGroups(myId ? await request<Group[]>('/groups').catch(() => []) : []) }, [myId])
  const reloadNotices = useCallback(async () => {
    if (!myId) return setNotices([])
    if (AppState.currentState === 'active') await request<Notice[]>('/notifications').then(setNotices).catch(() => {})
  }, [myId])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads this member's data when the member changes
    reloadGroups(); reloadNotices()
    if (myId) registerPush()
    const id = setInterval(reloadNotices, 30_000)
    return () => clearInterval(id)
  }, [myId, reloadGroups, reloadNotices])
  const readNotices = useCallback(() => {
    setNotices(x => x.map(n => ({ ...n, read: true })))
    request('/notifications/read', { method: 'POST' }).catch(() => {})
  }, [])
  const remember = useCallback((m: Media) => setCatalog(c => (c.some(x => x.id === m.id) ? c.map(x => (x.id === m.id ? { ...x, ...m } : x)) : [...c, m])), [])
  const popular = useMemo(() => { const films = trending.filter(x => x.type === 'movie'); return (films.length ? films : catalog.filter(x => x.type === 'movie')).slice(0, 12) }, [trending, catalog])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(id)
  }, [toast])

  const value = useMemo<Store>(() => ({
    ready, profile, catalog, members, feed, popular, trending, groups, notices, error, toast, reloadGroups, readNotices, reloadNotices, remember,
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
      setToast(t('Signed out'))
    },
    forgetMe: () => { setProfileState(null); refresh() },
    follow: async id => {
      if (!profile) return router.push('/login')
      const was = profile.following.includes(id)
      try {
        setProfileState(await request<Profile>(`/users/${profile.id}/follow/${id}`, { method: was ? 'DELETE' : 'POST' }))
        setToast(was ? t('Unfollowed member') : t('Member added to your circle'))
        refresh()
      } catch (e) { setToast((e as Error).message) }
    },
    acceptInvite: async code => {
      const r = await request<{ audience: string; name: string }>(`/invites/${encodeURIComponent(code)}/accept`, { method: 'POST' })
      setProfileState(await request<Profile>('/auth/me'))
      await Promise.all([reloadGroups(), refresh()])
      setToast(t('You’re in: {0}', r.name))
      router.navigate({ pathname: '/together', params: { with: r.audience } })
    },
    media: id => catalog.find(m => m.id === id) ?? profile?.shelf.find(m => m.id === id) ?? profile?.library.find(x => x.media.id === id)?.media,
  }), [ready, profile, catalog, members, feed, popular, trending, groups, notices, error, toast, refresh, reloadGroups, readNotices, reloadNotices, remember])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside <StoreProvider>')
  return s
}
