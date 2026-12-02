export type Media = { id: string; type: string; title: string; year: number; genres: string[]; color: string; poster?: string }
export type Entry = { mediaId: string; stars: number; comment: string; liked: boolean; watchedOn: string }
export type Profile = {
  id: string; name: string; bio: string
  following: string[]; favorites: string[]; watchlist: string[]; followers: number
  library: { entry: Entry; media: Media }[]
}
export type Member = { id: string; name: string; bio: string; entries: number; followers: number }
export type FeedItem = { user: { id: string; name: string }; entry: Entry; media: Media }
export type Review = { user: { id: string; name: string }; entry: Entry }
export type Medium = 'movie' | 'series' | 'book'
/** `deal` goes up each time a card comes back (undo, failed save) so it remounts in the centre. */
export type SwipeCard = { media: Media; reason: string; deal?: number }
export type MatchState = { matches: Media[]; partnerSwipes: number }
