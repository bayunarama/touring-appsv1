# RideTogether — Mobile Design System

| Field | Value |
|---|---|
| Platform | Mobile-first PWA (390 px reference, 360–430 px range; installable on Android and iOS) |
| Theme | `ridetogether` |
| Mode | **Dark-only** (dark-first product, no light theme by design) |
| Direction | Dark premium, sporty, community-first |
| Type | Archivo (display) · Inter (UI) · JetBrains Mono (data) |
| Accent | `#FF6B2C` — sole primary accent |

---

## 1. Identity

RideTogether is a companion for motorcycle communities, not a navigation app. The interface is built for **glanceability at a standstill**: large touch targets, one dominant action per screen, and a map that owns the screen during a ride. The surface stack is near-black with three levels only — background, card, elevated. Orange is a signal, never decoration: it means "this is the next thing", "this is live", or "this is you". Everything else is neutral, with semantic green / amber / red used for readiness, separation and SOS.

The result should feel like a piece of riding equipment: matte, precise, quietly technical. No glassmorphism, no neon glow, no gradient text, no decorative dashboards.

---

## 2. Color

### Surfaces

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0B0D10` | App canvas, screen background |
| `--surface` | `#15191F` | Cards, sheets, list containers |
| `--surface-2` | `#202630` | Inputs, chips, elevated panels, map markers |
| `--surface-3` | `#283040` | Pressed / selected surface |
| `--line` | `#2A313B` | Dividers, card outlines (often at 70% alpha) |
| `--line-strong` | `#3A424E` | Emphasised outlines, handles |

### Text

| Token | Hex | Use |
|---|---|---|
| `--text` | `#F5F6F7` | Titles, primary values |
| `--text-dim` | `#A1A8B3` | Secondary copy, metadata |
| `--text-faint` | `#6C7480` | Disabled, timestamps, captions |

### Accent

| Token | Hex | Use |
|---|---|---|
| `--accent` | `#FF6B2C` | Primary CTA, live state, "you" marker, active tab |
| `--accent-press` | `#E85A1D` | Pressed CTA |
| `--accent-soft` | `rgba(255,107,44,.14)` | Tinted card / chip background |
| `--on-accent` | `#1A0B03` | Text and icons on orange |

### Semantic

| Token | Hex | Meaning |
|---|---|---|
| `--ok` | `#22C55E` | Ready, connected, recovered |
| `--warn` | `#FBBF24` | Caution, GPS weak, possible separation |
| `--danger` | `#EF4444` | Separation active, SOS, destructive |
| `--info` | `#5AA9FF` | Neutral system information |

**Rules.** Orange is never used for status. Status is never colour-only — every status carries an icon and/or a word (`Siap`, `GPS lemah`, `Terpisah`, `1 mnt lalu`). Backgrounds and borders are never pure black or pure grey; they keep a 2–4% blue tint from the base `#0B0D10`.

---

## 3. Typography

`Archivo` for display and headings (tight tracking, sporty grotesk), `Inter` for all UI copy (neutral, high legibility at small sizes). Numerals use `font-variant-numeric: tabular-nums` wherever they change: timers, distances, speeds, member counts.

| Style | Token | Size / line | Weight | Use |
|---|---|---|---|---|
| Display | `--fs-display` | 30 / 32 | Archivo 600 | Live timer, hero metric |
| H1 | `--fs-h1` | 24 / 28 | Archivo 600 | Screen title |
| H2 | `--fs-h2` | 20 / 26 | Archivo 600 | Section title |
| H3 | `--fs-h3` | 16 / 22 | Archivo 600 | Card title |
| Body | `--fs-body` | 15 / 22 | Inter 400 | Main content |
| Body sm | `--fs-body-sm` | 13.5 / 20 | Inter 400 | Secondary content |
| Label | `--fs-label` | 12 / 16 | Inter 500 | Badges, metadata |
| Caption | `--fs-caption` | 11 / 15 | Inter 500 | Footnotes, map labels |
| Metric | `--fs-metric` | 22 / 24 | Archivo 600 | Card metrics |

Never go below 11 px. Do not use all-caps with wide tracking as a decorative label style; map labels use 10 px uppercase because cartography needs it, nothing else does.

---

## 4. Space, Shape, Elevation

Spacing is a 4 dp base: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40`. Screen gutter is **20 px**. Section gap is **24 px**. Card padding is **16 px** (20 px for hero cards).

| Radius | Value | Applies to |
|---|---|---|
| `--radius-sm` | 10 px | Chips, small badges |
| `--radius-md` | 12 px | Inputs, list rows |
| `--radius-lg` | 16 px | Cards |
| `--radius-xl` | 20 px | Hero cards, CTA |
| `--radius-sheet` | 24 px | Bottom sheets (top corners only) |
| `--radius-pill` | 999 px | Pills, avatars |

Elevation is tonal, not shadow-heavy: `0 1px 0 rgba(255,255,255,.04)` inset highlight on raised surfaces and `0 18px 40px -24px rgba(0,0,0,.9)` for floating elements. Borders do the separating work.

---

## 5. Layout Contract

- Reference frame **390 × 844**, edge-to-edge. Screen gutters 20 px, top status bar 44 px, bottom tab bar 64 px + safe area.
- **Five-tab navigation**: Home · Grup · Jelajahi · Riwayat · Profil. The tab bar is hidden whenever the user is in a focused task (create/join room, lobby, live map, summary, settings) so a ride never invites browsing.
- **Live map** is the only screen where the map is the surface: map fills the screen, top bar and rider sheet float above it, safety actions (SOS, end ride) are always reachable.
- Bottom sheets: 24 px top radius, drag handle 36 × 4, scrim `rgba(4,6,8,.62)`.
- Every interactive target is at least **48 × 48 px**; icon-only buttons are 44 px with 8 px padding.
- Primary action sits in a sticky footer at the bottom of the scroll area, above the safe area, never hidden behind content.

---

## 6. Component Contracts

**Primary button** — 52 px tall, `--accent` fill, `--on-accent` text, radius 14, label 15/600, optional leading icon. Pressed: `--accent-press` + scale 0.99. One per view.

**Secondary button** — 52 px, transparent with 1 px `--line-strong`, `--text` label. Destructive variant uses `--danger` text + border, never a red fill unless confirming an irreversible action.

**Card** — `--surface`, 1 px `rgba(42,49,59,.7)`, radius 16, padding 16. Hero cards radius 20, padding 20. No heavy shadow.

**Input** — 52 px, `--surface-2`, 1 px `--line`, radius 12, 15 px text, 16 px horizontal padding. Focus: 1 px `--accent` + 3 px `--accent-soft` ring. Error text sits directly under the field in `--danger`.

**Invite code field** — six 44 × 52 boxes, 8 px gap, monospace 20/600, auto-advance, one box per character.

**Status badge** — 24 px tall pill, icon 12 + label 11/600, tinted background at 12% and matching text. Never colour alone.

**Rider row** — 56 px, avatar 36, name 14/600, meta 12/500 dim, status on the right. Tap opens rider detail sheet.

**Map marker** — 38 px circle, initials 12/700. Self = orange fill with a 14 px pulsing halo. Alert = amber 2 px ring + corner triangle. Stale = dashed ring + 72% opacity. Always paired with a list row that states the state in words.

**Bottom sheet** — `--surface`, 24 px top radius, 1 px top border, handle, title row 16/600, optional sticky footer actions.

**Dialog** — 320 px max width, `--surface-2`, radius 20, 20 px padding, destructive action outlined in `--danger`.

**Toast** — pill, `--surface-2`, 1 px `--line`, 13/500, auto-dismiss 2.8 s.

---

## 7. Motion

- Screen change: 220 ms `cubic-bezier(.22,.8,.28,1)`, 8 px horizontal shift + opacity. No bounce.
- Sheet: 260 ms same curve, 100% → 0 translate.
- Press: 120 ms scale 0.99 / background shift.
- Live indicator: 2 s opacity pulse, paused under `prefers-reduced-motion`.
- Nothing loops except the live dot and the SOS hold ring. No parallax, no floating decorations.

---

## 8. Accessibility & Riding Safety

- Body text contrast ≥ 4.5:1 on `--bg` and `--surface`; metadata uses `--text-dim` at 13 px minimum.
- Status is icon + word, never colour alone; map markers differ by shape (halo, dashed ring, triangle) as well as colour.
- All controls ≥ 48 dp with visible `:focus-visible` ring (2 px `--accent` offset 2).
- Screen reader labels on every icon-only control and on map markers (`Andra, terpisah, 2,4 kilometer dari grup`).
- No flow requires reading or typing while moving: configuration belongs in the lobby or settings, not on the live map.
- Whenever tracking is active, a persistent active-ride timer (pulsing dot + elapsed time, no `LIVE` badge) is visible. A stale position always shows its age.
- SOS states its real capability: it notifies room members and emergency contacts, and never claims that emergency services were dispatched.

---

## 9. Do / Don't

**Do** keep one dominant action per screen · show age on every last-known position · state the reference used for distance ("dari grup") · use tabular numerals · keep the map free of chrome · confirm before ending a shared ride.

**Don't** introduce leader/sweep role badges (the MVP has equal members) · use orange for success or danger · imply a stale marker is live · auto-request permissions at launch · add chat, leaderboards or social feeds in MVP surfaces · use glassmorphism, glow or gradient text.

---

## 10. Map surface

- The live group map and ride summary use **Mapbox GL JS v3** when a public token is configured. Base style is `dark-v11`, tuned to the tokens: canvas `#0B0D10`, water `#10222B`, parks `#0F1A14`, roads `#242E3A`.
- The live map is a **driving view**: pitch ~52°, heading-up (~18°), zoom ~15.8, centred ahead of the rider. The self marker becomes a navigation arrow, the route becomes a thick accent line, and 3D buildings add depth. This is a camera treatment, not turn-by-turn navigation.
- **One compact top card** combines three rows with minimal hairline separators: the room row (back, room name + member count, live dot + timer, and a plain connection icon with the text `Aman`/`Tidak aman`, no container or `LIVE` word); the nav row (turn icon, distance/direction, destination race point, remaining distance, ETA); and the alert row (warning icon, separated-rider summary, chevron). It replaces the separate top bar, navigation card, and alert card. Nav values come from route geometry and are presentational, not a turn-by-turn claim.
- Floating controls are **left-aligned** in a tight 8 px rail: map zoom/recenter, the single headset voice icon, and SOS. They use the same rounded-square treatment as the layer control (12 px radius, dark glass); no circular action buttons. The end-ride action moves into the rider sheet’s race-point row as a red “Akhiri” text button (no icon). The sheet expands/collapses from the header or drag handle; the dropdown chevron is removed. Zoom controls hide while the rider sheet is expanded.
- The rider sheet starts collapsed (~150 px: header + next race point) and expands to 50% from the header, chevron, or drag handle. The map resizes and returns to the driving view after the transition.
- The route line is `--accent` orange with a soft glow. Start and finish use small orange rings; rider markers reuse the exact status language of the list (self, normal, stale dashed, separated with a warning flag).
- POI, transit and airport labels are hidden; place labels stay for orientation. The map is never the only status source — the rider sheet mirrors every marker with a distance and the age of its update.
- **Race points** are ordered stops. Use numbered chips in forms/lists (1, 2, 3), numbered square markers on the map, and a single “next point” row in the live sheet with its straight-line distance. The map focuses the group; the next point is reachable from that row.
- Attribution is visible as a small credit line in the map sheet and on the summary card.
- If the token is missing, the CDN fails, or `?map=off` is used, the screen falls back to the built-in SVG map with a “Peta demo” chip. No screen depends on Mapbox to communicate rider status.

---

## 11. Voice surface (simulated)

- The map voice control is **a single 42 px rounded-square headset icon** above the SOS/end-ride stack. It turns green while connected. Tap to join when disconnected, or to open the voice sheet when connected; no wide dock panel. All floating controls are right-aligned: zoom/recenter at the top, voice, SOS, end ride at the bottom.
- There is **no lobby voice card**. Auto-join is on by default: starting a ride joins voice when mic permission is granted, otherwise the permission card appears.
- The **voice sheet** holds self mute, participant count/status, mic mode (open or hold-to-talk), output, noise suppression, auto-join, mic test, and leave. The open-mic mute is a 36 px mic button in the self card; PTT uses the hold button in the sheet footer.
- The **rider sheet** starts collapsed to one header row plus the next race point; expand it from the header/chevron or by dragging the handle. Collapsed height ~150 px, expanded 50% of the screen, 260 ms height transition, and the map refits after the transition.
- States are icon + word: green dot `Tersambung`, amber `Menyambung`, mic-off `Mute`, accent level bars `Bicara`. The mic button is 42 px; the dock’s status and settings buttons are ≥ 34 px.
- **Mic terbuka** is the default; tapping the mic toggles mute. **Tekan untuk bicara** turns the mic into a hold control, with an equivalent hold button in the voice sheet for when the sheet is open. Hold works with pointer and keyboard.
- Voice settings live in a sheet: mic mode, output (Speaker/Bluetooth/Earpiece), noise suppression, auto-join, mic test, and read-only participants. Only the current rider’s voice can be changed; no host controls and no muting others.
- Permission is explained before the simulated grant. Leaving the ride or the room disconnects voice; a persistent ride timer still marks the ride.
- All of this is a UI simulation: no microphone access, audio transport, or recording in the prototype.

