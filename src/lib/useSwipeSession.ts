import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { request } from './api'
import { t } from './i18n'
import type { MatchState, Media, Medium, SwipeCard } from './types'

/** Deals cards, saves swipes, and watches for matches the partner completes. Mount one per partner + medium. */
export function useSwipeSession(partnerId: string, medium: Medium) {
  const [deck, setDeck] = useState<SwipeCard[]>([])
  const [matches, setMatches] = useState<Media[]>([])
  const [partnerSwipes, setPartnerSwipes] = useState(0)
  const [history, setHistory] = useState<SwipeCard[]>([])
  const [celebrate, setCelebrate] = useState<Media[]>([])
  const [finished, setFinished] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(0)
  const [error, setError] = useState('')
  const dealt = useRef(new Set<string>())
  const known = useRef(new Set<string>())
  const fetching = useRef(false)
  const started = useRef(false)
  // Bumped around every save or undo, so a poll that overlapped one is ignored instead of showing old matches.
  const revision = useRef(0)
  const base = `/together/${partnerId}`

  const load = useCallback(async () => {
    if (fetching.current) return
    fetching.current = true
    const at = revision.current
    try {
      const r = await request<MatchState & { deck: SwipeCard[] }>(`${base}/deck?type=${medium}`)
      fetching.current = false
      const fresh = r.deck.filter(c => !dealt.current.has(c.media.id))
      fresh.forEach(c => dealt.current.add(c.media.id))
      setDeck(d => [...d, ...fresh])
      setFinished(fresh.length === 0)
      if (!started.current && at === revision.current) {
        // Matches from earlier visits are listed, not celebrated again.
        started.current = true
        r.matches.forEach(m => known.current.add(m.id))
        setMatches(r.matches)
        setPartnerSwipes(r.partnerSwipes)
      }
      setError('')
    } catch (e) { fetching.current = false; setError((e as Error).message) }
    setLoaded(true)
  }, [base, medium])

  useEffect(() => { if (deck.length <= 3 && !finished && !error) load() }, [deck.length, finished, error, load])

  useEffect(() => {
    let live = true
    const id = setInterval(async () => {
      if (AppState.currentState !== 'active' || !started.current) return
      const at = revision.current
      try {
        const r = await request<MatchState>(`${base}/matches?type=${medium}`)
        if (!live || at !== revision.current) return
        const fresh = r.matches.filter(m => !known.current.has(m.id))
        fresh.forEach(m => known.current.add(m.id))
        setMatches(r.matches)
        setPartnerSwipes(r.partnerSwipes)
        if (fresh.length) setCelebrate(c => [...c, ...fresh])
      } catch { /* the next poll tries again */ }
    }, 4000)
    return () => { live = false; clearInterval(id) }
  }, [base, medium])

  const putBack = (card: SwipeCard) => setDeck(d => [{ ...card, seen: false, deal: (card.deal ?? 0) + 1 }, ...d])

  /** Saves straight away; the card leaves the deck once `gone` (its exit animation) resolves. */
  const swipe = async (card: SwipeCard, liked: boolean, gone: Promise<void>) => {
    const { media } = card
    revision.current++
    setSaving(n => n + 1); setError('')
    const save = request<{ matched: boolean }>(`${base}/swipes/${media.id}`, { method: 'PUT', body: JSON.stringify({ liked }) })
      .then(r => ({ matched: r.matched, failed: '' }), (e: Error) => ({ matched: false, failed: e.message }))
    await gone
    setDeck(d => d.filter(c => c.media.id !== media.id))
    const result = await save
    revision.current++
    setSaving(n => n - 1)
    if (result.failed) { putBack(card); setError(t('That swipe wasn’t saved. {0}', result.failed)); return }
    setHistory(h => [...h, card])
    if (result.matched && !known.current.has(media.id)) {
      known.current.add(media.id)
      setMatches(m => [media, ...m.filter(x => x.id !== media.id)])
      setCelebrate(c => [...c, media])
    }
  }

  /** Seen already: the card goes for good, and the verdict shapes the next ones. */
  const markSeen = async (card: SwipeCard, verdict: number) => {
    setSaving(n => n + 1); setError('')
    setDeck(d => d.filter(c => c.media.id !== card.media.id))
    try {
      await request(`/seen/${card.media.id}`, { method: 'PUT', body: JSON.stringify({ verdict }) })
      setHistory(h => [...h, { ...card, seen: true }])
    } catch (e) { putBack(card); setError(t('That wasn’t saved. {0}', (e as Error).message)) }
    setSaving(n => n - 1)
  }

  const undo = async () => {
    const card = history.at(-1)
    if (!card || saving) return
    revision.current++
    setSaving(n => n + 1); setError('')
    try {
      await request(card.seen ? `/seen/${card.media.id}` : `${base}/swipes/${card.media.id}`, { method: 'DELETE' })
      known.current.delete(card.media.id)
      setMatches(m => m.filter(x => x.id !== card.media.id))
      setHistory(h => h.slice(0, -1))
      putBack(card)
    } catch (e) { setError(t('Couldn’t undo. {0}', (e as Error).message)) }
    revision.current++
    setSaving(n => n - 1)
  }

  return { deck, matches, partnerSwipes, finished, loaded, error, celebrate: celebrate[0], canUndo: history.length > 0 && !saving, swipe, markSeen, undo, retry: load, dismiss: () => setCelebrate(c => c.slice(1)) }
}
