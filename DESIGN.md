# CarCare — Design

## Identity

**Garage dashboard.** The app should feel like the instrument cluster of a
well-kept car: dark asphalt, one signal-yellow needle, big condensed numbers,
nothing decorative for its own sake. Tone: road safety + saving money.
A service you catch early is the cheapest repair there is.

Deliberately unlike FixMate (app #15):

| | FixMate | CarCare |
|---|---|---|
| Palette | slate `#1F2937` + safety orange `#EA580C` | asphalt ink `#171A21` / `#23262E` + signal yellow `#FACC15` |
| Display font | Chakra Petch | Barlow Condensed 700/800 |
| Navigation | top segmented tabs, slim left rail ≥840dp | flat labelled bottom tab bar (Garage / Lights / Log / Settings) |
| Home | typographic hero "What's broken?" + describe input | gauge-cluster data hero (days to service, health score, lights decoded) + car card + warning-lights strip + service timeline |
| Refresh motif | wrench | speedometer needle sweep |
| Detail screens | guide sheets | full-screen takeovers with a big coloured urgency banner |

## Tokens

- Ink: `#171A21` (ground), `#23262E` (soft), `#0F1116` (deep)
- Signal yellow: `#FACC15` (the ONE accent), deep `#EAB308`, soft `#FEF9C3`
- Steel gray: `#6B7280`, deep `#4B5563`, soft `#E5E7EB`
- Paper: `#F6F4EF`; surface `#FFFFFF`
- Status: stop `#DC2626`, soon `#D97706`, ok `#15803D` (with soft tints)
- Radii: cards 30px, sheets 38px, pills fully round, inputs 24px
- Display type: Barlow Condensed 800 for big numbers, 700 for titles; body on system font
- Shadows: card (ink, 10/24), glow (yellow, 8/18) on primary buttons

## Screen inventory

1. **Splash** — asphalt screen, yellow gauge arc, CARCARE wordmark (asset).
2. **Welcome gate** — dark asphalt hero, Continue with Google / Create account /
   Log in / Forgot password / Continue without an account (guest, per-visit only).
3. **Garage home** (`/`) — gauge-cluster hero (health-score Gauge + days-to-next-service
   big number + stat strip), car card with generated car photo, warning-lights strip
   (red lights first), service timeline (upcoming + completed), pull-to-refresh
   needle sweep; web header refresh button replays the same sweep.
4. **Lights** (`/lights`) — search + category chips, grid of 20 lights, describe-a-symptom
   input with suggested symptoms, DEMO note, disclaimer, empty state.
5. **Light / symptom detail** (`/light/[id]`) — full-screen takeover, big coloured
   urgency banner (red/amber/green), meaning, likely cause, numbered next steps,
   DEMO/LIVE badge, unknown-input fallback, disclaimer.
6. **Ask CarCare** (`/ask`) — chat-style Q&A, suggested questions, bouncing-dots
   loading, DEMO/LIVE badge per answer, disclaimer.
7. **Service log** (`/log`) — total-spend ink card, Upcoming / Completed / History tabs,
   service cards with cost + mark-done + delete, history one-tap re-use, clear history.
8. **Add service** (`/add-service`) — title, due date, due mileage, cost, shop, notes,
   already-completed switch, validation errors.
9. **Settings / Profile** (`/settings`) — avatar (client-side resized), display name,
   email + sign-in method, password-reset email, car mileage edit, demo-data controls,
   help link, version from app.json, sign out.
10. **Help** (`/help`) — safety guidance: red/amber/green lights, fuel/burning smells,
    emergency note.
11. **States** — loading (bouncing dots, never a frozen button), empty (no lights match,
    no services, no history), error (decode/ask failure with retry wording).

## Transition / animation plan

- Route transitions: `slide_from_right` stack.
- Gauge needle: Reanimated spring to the health score on mount and on refresh;
  pull-to-refresh replays the sweep, then content springs back.
- Buttons: spring press to ~0.95 with overshoot settle + expo-haptics light tap.
- Chips: pop to 1.12 and settle on select.
- Loading: bouncing dots (three dots, staggered timing).
- Glass: two-layer frosted surfaces only (outer view carries background + shadow,
  inner `overflow:hidden` view clips the BlurView) — a bare BlurView paints a hard
  white plate on Android.
- Primary buttons: yellow gradient fill + glow shadow.
- No linear fades as the main motion language; springs everywhere.

## Responsive

Breakpoints: <600 compact (1 column), 600–840 medium, 840–1280 wide two-pane
(Garage timeline splits Upcoming/Completed; Log splits service cards into two
columns), ≥1280 centred shell (max 1120). No fixed-width containers; the lights
grid and timeline wrap. Statically audited at 360 / 390 / 430 / 600 / 840 /
1024 / 1440 for overflow/overlap (flex-wrap + min-width guards on hero stats).

## Self-scores (honest, vs FixMate)

| Screen | Quality | Distinctness vs FixMate |
|---|---|---|
| Garage home | 9/10 | 9/10 — gauge hero + car photo + lights strip is nothing like the workbench hero |
| Lights | 9/10 | 9/10 — light grid + symptom decode vs repair categories |
| Light detail | 9/10 | 8/10 — urgency banner takeover vs guide sheet |
| Ask CarCare | 8/10 | 8/10 — chat bubbles vs diagnose form |
| Service log | 8/10 | 8/10 — spend card + timeline vs guides library |
| Add service | 8/10 | 8/10 — form with cost/mileage vs photo diagnose |
| Settings | 8/10 | 7/10 — shared accounts pattern, CarCare car-mileage + demo controls differ |
| Welcome | 8/10 | 7/10 — dark asphalt hero vs slate workbench gate |
| Help | 8/10 | 8/10 — safety guidance vs repair safety |
| **Overall** | **8.5/10** | **8.5/10** |

Weakest spot: Settings and Welcome reuse the proven accounts pattern, so their
distinctness is the lowest — the car-mileage editor, demo-data controls and the
dark asphalt hero carry the difference there.
