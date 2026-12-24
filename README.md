# InlandEmp mobile

The InlandEmp app for iOS and Android, built with Expo (SDK 58), Expo Router and TypeScript. It uses the same Noir design as the web app (`../frontend`), adapted for phones.

## Run it

```bash
# 1. Start the API. It needs the bearer-token support in backend/Kinema.Api/Program.cs.
cd ../backend/Kinema.Api && dotnet run --urls http://localhost:5080

# 2. Start the app
cd mobile && npm install
npx expo start --ios      # or --android
```

- **iOS simulator** reaches the API at `http://localhost:5080/api`.
- **Android emulator** uses `http://10.0.2.2:5080/api`.
- **Physical phone**: the API must listen on your LAN address, then set
  `EXPO_PUBLIC_API_URL=http://<your-mac-ip>:5080/api npx expo start`.
- Demo account: `maya@kinema.local` / `demo1234`, or use **Fill demo credentials** on the sign-in screen.

## How it differs from the web app

| Web | Mobile |
|---|---|
| Top nav with 5 links | Bottom tab bar: **Home · Discover · [Log ticket] · Together · You**. Activity and Members are pushed screens, opened from Home and Together. |
| `/login` page | Full-screen sign-in modal. Guests can still browse everything. |
| Detail / log / quick-log modals | Native iOS sheets you can swipe down to dismiss. The detail sheet has two heights, so you can drag it up to read reviews. |
| Rating slider | Tap a star to rate. The left half of a star gives a half point. Haptic feedback on tap. |
| Date picker | Date chips: Today / Yesterday / 3 days ago. |
| Partner `<select>` | Partner cards you swipe sideways, with search and an Everyone / Following filter. |
| Cookie session | Bearer token stored in the iOS Keychain or Android Keystore (`expo-secure-store`). |
| Letterboxd / Goodreads import in Settings | Not on mobile: use the website. |
| CSS ticket masks, text stroke | Ticket notches drawn with SVG. Outlined text is built from layered native text. |

Pull to refresh works on every tab. Posters are bundled with the app (`assets/posters`), so they show offline.

## Welcome

A member with nothing on their profile yet is asked for up to three favorite films, series and books (`src/components/Onboarding.tsx`, drawn over the tabs). They are saved as the favorite nine. Skipping is remembered on the phone.

## Match notifications

Matches always show in the app's list (the bell on **You**). Push notifications need more than Expo Go:

1. `npx eas init` adds the EAS project id to `app.json`.
2. Set up Apple and Firebase credentials with `npx eas credentials`.
3. Make and install a development or store build (`npx eas build`).

Without a project id the push code is never loaded.

Set `EXPO_PUBLIC_WEB_URL` to the website's address so shared invite and recap links open there. The app itself opens `inlandemp://invite/<code>`.

## Layout

```
src/app/            routes (Expo Router)
  (tabs)/           index (Home), browse, together, me + custom tab bar in _layout
  login.tsx         full-screen sign-in
  media/[id].tsx    title sheet
  log/[id].tsx      log / update entry sheet
  quick-log.tsx     "What did you finish?" sheet
  activity.tsx, members.tsx, member/[id].tsx, recap/[id].tsx
  invite/[code].tsx, notifications.tsx, settings.tsx
src/components/     ui.tsx (tickets, buttons, type), blocks.tsx (cards, feed, auth), Icon.tsx, TopBar.tsx
src/lib/            api client, store (React context), theme tokens, poster map, types, i18n + tr (Turkish), push
```

## Checks

```bash
npx tsc --noEmit && npx expo lint && npx expo-doctor
```
