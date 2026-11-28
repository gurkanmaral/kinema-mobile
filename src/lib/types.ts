export type Media = { id: string; type: string; title: string; year: number; genres: string[]; color: string }
export type Entry = { mediaId: string; stars: number; comment: string; liked: boolean; watchedOn: string }
export type Profile = {
  id: string; name: string; bio: string
  following: string[]; favorites: string[]; watchlist: string[]; followers: number
  library: { entry: Entry; media: Media }[]
}
export type Member = { id: string; name: string; bio: string; entries: number; followers: number }
export type FeedItem = { user: { id: string; name: string }; entry: Entry; media: Media }
export type Review = { user: { id: string; name: string }; entry: Entry }
export type Pick = { media: Media; score: number; reason: string }
