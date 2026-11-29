# CarCare — Never miss a service. Know every warning light.

CarCare is a car maintenance companion. Your garage home counts down to the
next service, a warning-light decoder explains any dashboard light in plain
language, the service log tracks upcoming and completed work with costs, and
Ask CarCare answers free-text car questions (noises, smells, "is this quote
fair?").

Road safety and saving money are the point: regular services and catching a
small problem early are the cheapest repairs there are. CarCare never stores
bank details.

## Who it helps

Anyone with a car who has stared at a dashboard light and wondered whether it
is safe to keep driving — and anyone who has ever missed a service because
nobody reminded them.

## Features

- **Garage home** — one car profile, next-service countdown in days, health
  score gauge, car-health numbers, service timeline.
- **Warning-light decoder** — 20 common dashboard lights (check engine, oil
  pressure, battery, tyre pressure, ABS, brake, coolant temperature, airbag
  and more) plus describe-a-symptom (noise, smell, vibration). Every decode
  gives plain-language meaning, urgency (STOP NOW / book a shop soon / safe
  to drive, monitor), likely cause, and what to do next.
- **Service log** — upcoming and completed services, mark done, add a
  service, cost tracking, total spend.
- **Ask CarCare** — free-text car questions answered, with the source
  (live or demo) always shown.
- **Accounts** — Welcome gate (Continue with Google, Create account,
  Log in with Forgot password, Continue without an account as a guest for
  this visit only), profile editor, per-user data under `users/{uid}`.
- **Demo mode, honestly labelled** — seeded demo car (2019 Toyota Corolla,
  ~48,200 mi) and demo services, clearly labelled DEMO and clearable from
  Settings, plus an on-device demo decoder when the live service is not
  connected. DEMO badges everywhere it applies.
- **Safety first, not a substitute for a professional** — the disclaimer
  appears on the decoder and Ask screens.

## Live web app

Live link coming soon (Vercel deploy is a publish step).

## Design

Figma file: https://www.figma.com/design/T9pQDZBOPg0AV9EZCM3sjA — "CarCare — Daily App"

Garage-dashboard identity: asphalt ink `#171A21`, signal yellow `#FACC15`,
steel gray `#6B7280`, paper `#F6F4EF`. Barlow Condensed display type, flat
labelled bottom tab bar, gauge-cluster data hero, speedometer-needle
pull-to-refresh, two-layer frosted glass, spring physics throughout.
See [DESIGN.md](./DESIGN.md).

## Tech stack

- React Native + Expo SDK 58 + TypeScript (one codebase: Android, iOS, web)
- Java backend (`backend/`, built separately): GET /health, POST /api/decode,
  POST /api/ask
- Firebase Auth + Firestore (not wired yet — see below)
- react-native-reanimated, react-native-svg, expo-blur, expo-haptics,
  expo-linear-gradient

## How to run

```bash
npm install
npx expo start        # dev server (Android / iOS / web)
npm run web           # web only
npx expo export --platform web   # static web build into dist/
```

Backend (optional — the app works in demo mode without it):

```bash
# from the repo root, once the Java backend is built
# the app calls http://localhost:8080 by default (EXPO_PUBLIC_API_URL to change)
```

## Firebase (publish step)

No Firebase project exists yet. To wire accounts: create the project in the
Firebase Console, enable Email/Password + Google sign-in (email-link OFF),
create Firestore with the repo's owner-only `firestore.rules`, paste the real
web config into `lib/firebase.ts` and `lib/firebase.native.ts` (replacing the
TODO-CARCARE placeholders), then set `firebaseConfigured=true` in
`lib/config.ts`.

## License

MIT License — Copyright (c) 2026 Aryanmouli Cherupalli. See [LICENSE](./LICENSE).

© 2026 Aryanmouli Cherupalli
