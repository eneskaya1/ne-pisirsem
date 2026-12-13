# Design guide: "Çini"

The design system for Ne Pişirsem?. Read it before adding or restyling a screen.

## Brief

- **Subject:** weeknight Turkish home cooking.
- **User:** someone at 6 pm, phone in one hand, deciding what to cook for the household. They're tired and slightly
  hungry, so speed and confidence matter more than browsing.
- **Primary job:** give one confident answer in one tap, then get out of the way while they cook.

## Direction

Anatolian glazed tile (_çini_). It covers İznik cobalt and turquoise on white glaze, and the Seljuk eight-pointed star
that recurs in tilework from Konya to Bursa. Tiles are what Turkish kitchens and dining rooms are actually clad in. The
look is cool, clean and wipe-down rather than rustic.

**Why not the old look.** It used cream paper (#FBF5EC) with a terracotta accent. That is the most common default
for a "warm food app" and says nothing about Türkiye in particular. It has been replaced.

## Tokens

### Colour

| Name               | Hex       | Role                                                                    |
| ------------------ | --------- | ----------------------------------------------------------------------- |
| Sır (glaze)        | `#F2F4F1` | Screen background, a cool glazed white                                  |
| Kâse (bowl)        | `#FFFFFF` | Raised surfaces, list groups                                            |
| Mürekkep (ink)     | `#16213A` | Text; 14:1 on glaze                                                     |
| Kobalt             | `#1C3D8C` | Primary actions and the çini tiles; white text 10:1                     |
| Firuze (turquoise) | `#0B6E6E` | Positive state: selected chips, timers, "why this dish"; white text 6:1 |
| Mercan (coral)     | `#B8322A` | Rare: time's up, favourite heart, destructive actions                   |

Supporting colours: muted text `#4A5568` (7:1), hairline `#D7DEE3`, soft tints (`kobaltSoft`, `firuzeSoft`,
`mercanSoft`) for backgrounds only.

### Type

- **Family:** Bricolage Grotesque, a single family with a wide range: 400 for body, 600 for emphasis, 800 for display.
  Its slightly quirky, ink-trap grotesque shapes feel hand-made without being rustic. It covers Turkish (latin-ext).
- **Scale** (≈1.25): 13 caption, 16 body, 20 heading, 25 title, 32 display, 40 hero dish name. Display sizes use
  tight tracking (−0.5) and short line-height. Body text uses 1.45 line-height.
- **Weights:** each weight is its own loaded face (`fontFamily`). Never set `fontWeight` together with a custom family.

### Layout

- Left-aligned everywhere, except the cooking clock.
- Secondary destinations are **list rows in one grouped surface**, separated by hairlines. They are not a grid of
  identical cards.
- Corner radius follows hierarchy: tiles 20, buttons 14, chips full pill, thumbnails 12.
- No drop shadows. Depth comes from the tile itself.

```
Home                                   Suggestion
┌───────────────────────────────┐      ┌───────────────────────────────┐
│ ✶✶✶  KOBALT ÇİNİ TILE  ✶✶✶    │      │ ✶✶✶ tile ✶✶✶  [🍮]             │
│ Bugün ne pişirsem?   (32/800) │      │ Muhallebi           (40/800)  │
│ Tek dokunuşla bir yemek öner  │      │ ⏱ 25 dk   Kolay   Tüm Türkiye │
└───────────────────────────────┘      │ [✓ why this dish]  white pill │
Hızlı filtreler       Tüm filtreler     └───────────────────────────────┘
(chips, firuze when selected)          description, 16/400 ink
┌───────────────────────────────┐      Başka seçenekler
│ 🧺 Dolapta ne var?          › │      row ─────────────────────────
│ ───────────────────────────── │      row ─────────────────────────
│ 🍽 Sofra kur                › │      [ Tarife git          ]
│ ───────────────────────────── │      [ Karıştır ][ Bunu değil ]
│ ♡ Favoriler                 › │
│ 🛒 Alışveriş listesi        › │
└───────────────────────────────┘
```

## Principles

1. **One bold thing: the çini tile.** The Seljuk star pattern appears only on the two "answer" moments: the home
   button that asks the question and the card that answers it. Everything else stays quiet: white, ink and hairlines.
2. **Colour means something.** Kobalt is "do this". Firuze is "good, done, running". Mercan is "stop, attention".
   Colour is never used as decoration.
3. **Dish names are the hero typography.** They are Turkish in both languages and set large, with Turkish characters
   always shown, never folded to ASCII.
4. **Copy says what happens.** Buttons are verbs ("Tarife git", "Pişirmeye başla"). Remove any heading that repeats
   the button under it.
5. **Kitchen-proof.** Touch targets are at least 48, text is at least 13, and the cooking screen is readable at arm's
   length.

## Review against the defaults

I checked the plan against the common defaults:

- **Cream + terracotta:** removed. The background is a cool glaze white and the accent is cobalt.
- **Card kit:** home tiles and buttons became one grouped list, and the radius now varies by role.
- **Middle-dot meta strings:** recipe meta is now separate items with spacing, not "A · B · C".
- **Considered and rejected:** a dark "night kitchen" theme. It is too far from the tile idea and worse in a bright
  kitchen.
