export type Media = { id: string; type: string; title: string; year: number; genres: string[]; color: string; poster?: string; overview?: string; creator?: string }
export type Entry = { id: number; mediaId: string; stars: number; comment: string; liked: boolean; spoiler: boolean; watchedOn: string }
export type Logged = { entry: Entry; media: Media }
export type Progress = { mediaId: string; season?: number; episode?: number; page?: number; media: Media }
/** `library` is newest first and can hold a title more than once. `shelf` has the titles behind favorites and watchlist. */
export type Profile = {
  id: string; name: string; bio: string; email?: string; emailVerified?: boolean
  following: string[]; favorites: string[]; watchlist: string[]; followers: number
  library: Logged[]; progress: Progress[]; shelf: Media[]
}
export type Member = { id: string; name: string; bio: string; entries: number; followers: number }
export type FeedItem = { user: { id: string; name: string }; entry: Entry; media: Media }
export type Review = { user: { id: string; name: string }; entry: Entry }
export type Medium = 'movie' | 'series' | 'book'
export type Group = { id: string; name: string; members: { id: string; name: string }[] }
/** Who you swipe with: a member, or a group (its id starts with "g-"). */
export type Partner = { id: string; name: string }
export type Notice = { id: number; audience: string; with: string; at: string; read: boolean; media: Media }
/** `deal` goes up each time a card comes back (undo, failed save) so it remounts in the centre. */
export type SwipeCard = { media: Media; reason: string; deal?: number; seen?: boolean }
/** `genres` are the ones this medium offers. Of the others we only learn how many have answered. */
export type TonightState = { genres: string[]; mine?: { mood: number[]; genres: string[]; avoid: string[]; like: Media[] }; answered: number; others: number }
export type MatchState = { matches: Media[]; partnerSwipes: number }
