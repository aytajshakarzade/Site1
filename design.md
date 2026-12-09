# Yurd — Design System

Yurd ("home, homeland" in Azerbaijani) is an educational, Airbnb-inspired stay-booking platform for Azerbaijan.
It borrows the *interaction patterns* of a modern rental marketplace (floating search pill, photo-first cards,
sticky booking card), with its own name and logo mark. It is not affiliated with Airbnb.

The brand name lives in one constant: `src/lib/brand.ts`.

## 1. Identity

- **Logo mark:** an original roof-and-door glyph (`src/components/brand/Logo.tsx`): a pitched roof with a
  rounded doorway, drawn as one 2.4px stroke. Coral on white, white on coral.
- **Wordmark:** "yurd" set in Inter Variable, weight 800, letter-spacing −0.04em, coral.
- **Voice:** warm, short, concrete. Sentence case everywhere. Never "Click here".
- **Disclaimer:** every page footer + checkout + confirmation shows that this is an educational project with
  fictional listings and no real bookings or payments.

## 2. Colour

| Token | Hex | Use |
|---|---|---|
| `brand` | `#FF385C` | primary buttons, active states, price highlights, logo |
| `brand-hover` | `#E31C5F` | hover/pressed primary |
| `brand-soft` | `#FFF1F3` | selected chips, badges background |
| `ink` | `#222222` | body text, dark buttons, icons |
| `ink-muted` | `#717171` | secondary text, captions |
| `line` | `#DDDDDD` | borders, dividers |
| `canvas` | `#FFFFFF` | page background |
| `canvas-soft` | `#F7F7F7` | section backgrounds, inputs at rest |

Primary CTAs use a subtle left→right gradient `#E61E4D → #D70466` on hover only. No neon, no glassmorphism,
gradients only on the primary CTA and hero overlay (black 0 → 55%).

## 3. Typography

Inter Variable (self-hosted via `@fontsource-variable/inter`, covers Latin Extended incl. **ə ğ ı ö ş ü ç** and Cyrillic).

| Role | Size / line-height | Weight |
|---|---|---|
| Display (hero) | 40–64px / 1.05, tracking −0.03em | 700 |
| H1 page | 26–32px / 1.2 | 600 |
| H2 section | 22px / 1.3 | 600 |
| H3 card title | 15px / 1.35 | 600 |
| Body | 16px / 1.5 | 400 |
| Small | 14px / 1.45 | 400 |
| Caption | 12px / 1.3 | 500 |

Russian strings run ~20% longer: buttons never use fixed widths; labels truncate with `line-clamp`.

## 4. Spacing & grid

- 4px base scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Page gutters: 20px (mobile) → 40px (md) → 80px (xl). Max content width 1760px (`max-w-page`).
- Listing grid: 1 col <640, 2 cols ≥640, 3 cols ≥1024, 4 cols ≥1280, 5 cols ≥1760. Gap 24px × 40px rows.
- Detail page: 58% content / 42% sticky booking card from 1024px.

## 5. Radius & elevation

- Cards/images: 12px. Modals: 20px (mobile sheets: 20px top only). Pills, search bar, chips: full.
- Shadows: `card` on hover/booking card, `search` for the search pill, `float` for modals/compare bar.

## 6. Components

**Header** — sticky, 80px. Transparent over hero on the homepage; becomes white with a 1px bottom line after 24px of
scroll, and the large search pill collapses into the compact "Anywhere · Any week · Add guests" pill.
Right side: "Become a host" is *not* shown (not implemented → no dead buttons); globe button; account pill (hamburger + avatar).

**Search bar** — pill with four segments (Where / Check in / Check out / Who) separated by 1px dividers; the active
segment becomes a white raised pill on a grey track; coral circular search button that widens to show "Search".

**Category bar** — horizontally scrollable icons (24px Lucide stroke 1.5) + label; active item: ink + 2px underline
that slides between items (`layoutId`).

**Listing card** — 1:0.95 image, 12px radius, carousel with dots (max 5), arrows on hover (desktop), swipe on touch.
Heart top-right (white stroke, filled coral when saved). "Guest favourite" white badge top-left. Compare toggle.
Below: title (600) + ★ rating right, region · type in muted, capacity line, price "**120 ₼** night".

**Buttons**
- Primary: coral, white text, 8px radius, 48px tall in forms, 14–16px semibold.
- Secondary: white, 1px ink border.
- Ghost: text only, underline on hover.
- Icon buttons: 32–40px circles, `hover:bg-canvas-soft`.
States: hover (darker/raised), focus-visible (2px ink ring with 2px offset), disabled (40% opacity, no pointer), loading (spinner replaces label, width kept).

**Forms** — floating-label inputs 56px tall, 1px `line` border, 8px radius; focus: 2px ink border; error: coral border + inline message with icon. Password: eye toggle + 4-step strength bar.

**Modals** — centred 568px card on desktop, bottom sheet on mobile; 200–300ms scale/fade; Esc + overlay close; focus trapped.

**Chips** — 32px pills, `line` border; active: ink border + `canvas-soft`; removable chips show ×.

## 7. Icons

Lucide React, stroke 1.5–2, sizes 16/20/24. Amenity icons are mapped centrally in `src/lib/amenity-icons.tsx`.

## 8. Motion

| Kind | Duration | Easing |
|---|---|---|
| Micro (hover, toggles, hearts) | 150–250ms | `[0.2, 0, 0, 1]` |
| Modals / drawers | 200–350ms | spring (stiffness 380, damping 32) |
| Section entrances | 400–600ms | `[0.16, 1, 0.3, 1]` |

- Animate only `transform` and `opacity`.
- Hero: image scales 1.08 → 1 (1.2s), headline words stagger 60ms, search pill rises 16px.
- Cards: stagger 40ms on first reveal (`whileInView`, once).
- `prefers-reduced-motion`: `MotionConfig reducedMotion="user"` disables transforms; confetti is skipped.
- Animations never block input: no exit animations on route changes.

## 9. Responsive

- **375px:** bottom tab bar (Explore, Favourites, Trips/Log in, Profile), search opens as full-screen sheet,
  filters in bottom drawer, booking as fixed bottom bar, gallery is a swipe carousel.
- **768px:** 2-col grid, search pill compact.
- **1024px+:** full header search, sticky booking card, 5-image mosaic gallery.
- Admin: sidebar collapses to icons ≥768px, becomes a top drawer <768px.

## 10. Accessibility

- All interactive elements are real `<button>`/`<a>`, keyboard reachable, with visible focus rings.
- Icon-only buttons carry translated `aria-label`.
- Colour contrast: ink on white 15.9:1; muted on white 4.7:1; white on coral 3.6:1 → coral buttons use 16px semibold text (large-text threshold) and ink is used for small text.
- Dialogs: `role="dialog"`, `aria-modal`, labelled, Esc closes, focus returns to trigger.
- `lang` attribute matches the active locale; dates and numbers use `Intl` for the locale.

## 11. Content rules

- Currency always AZN, shown as `120 ₼` in all languages.
- Listings, hosts, reviews and prices are fictional; photos are illustrative stock photos.
- No invented "real" statistics on marketing sections: counts shown are computed from the catalogue.
