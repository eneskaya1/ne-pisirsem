# Ne Pişirsem? 🍲

"What should I cook?" is an offline-first mobile app that suggests a Turkish dish in 3 taps or fewer and
walks you through the recipe. It is built with Expo (SDK 58), TypeScript (strict), Expo Router, Zustand and i18next.

## Run it (≈ 5 minutes)

Prerequisites: **Node.js 20+** and the **Expo Go** app (SDK 58) on an iOS or Android phone.

```bash
npm install
npm start          # scan the QR code: Camera app on iOS, Expo Go on Android
```

Phone and computer must be on the same network. If they can't see each other, use `npx expo start --tunnel`.
An Android emulator works too (`npm run android`). On Windows, double-click **`start-emulator.bat`**: it boots the
`nepisirsem_api34` emulator (or reuses a running one), waits for Android, then starts Expo and opens the app.

**Web version.** `npm run build:web` exports the app for the browser to `dist/`, ready for GitHub Pages at
`https://eneskaya1.github.io/ne-pisirsem/`. On the web, your data is saved in the browser (see DECISIONS.md #21).

## What's inside

| Feature                                                | Where                                                      |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| One-tap suggestion with reasons                        | Home → **Bugün ne pişirsem?**                              |
| Shuffle / Not this one                                 | Suggestion screen                                          |
| Filters (8 kinds) + quick chips                        | Home, **Tüm filtreler**                                    |
| Cook from what you have                                | Home → **Dolapta ne var?**                                 |
| Balanced 5-course menu                                 | Home → **Sofra kur**                                       |
| Weekly dinner plan (auto-fill, swap, pick a day)       | Home → **Haftalık plan**; recipe → **Haftalık plana ekle** |
| Ramadan mode: imsak/iftar times, iftar and sahur menus | Home → **Ramazan**                                         |
| Seasonal produce calendar                              | Home → **Mevsim takvimi**                                  |
| Recipe detail + serving scaler                         | Tap any dish                                               |
| Cooking mode with timers (alerts even when locked)     | Recipe → **Pişirmeye başla**                               |
| Favorites, history, ratings                            | Home → **Favoriler**; recipe → **Pişirdim**                |
| Shopping list (merged amounts)                         | Recipe / menu → add to list; Home → **Alışveriş listesi**  |
| Turkish / English                                      | **EN / TR** button in every header                         |

Data: 73 draft recipes across 8 meal types and all 7 regions, plus a 96-entry ingredient dictionary with synonyms.

## Scripts

| Command                 | What it does                                        |
| ----------------------- | --------------------------------------------------- |
| `npm test`              | Jest unit tests + router-level flow tests           |
| `npm run test:coverage` | Tests with coverage (engine must stay ≥ 90 %)       |
| `npm run validate:data` | Validates recipes and the ingredient dictionary     |
| `npm run typecheck`     | `tsc --noEmit` (strict)                             |
| `npm run lint`          | ESLint + Prettier check                             |
| `npm run check`         | All of the above, in order. Run before every commit |

## Project layout

```
data/                 bundled recipe data (versioned JSON) + typed loader (data/index.ts)
scripts/              validate-data.ts
src/app/              Expo Router screens (routes only)
src/components/       shared UI
src/config/           suggestion weights (tune the algorithm here)
src/engine/           pure, unit-tested logic: suggestions, filters, pantry matching,
                      menu builder, shopping list, units, timers, data validation
src/i18n/             Turkish and English strings + formatting helpers
src/store/            Zustand stores persisted to expo-sqlite kv-store
src/theme/            colours, spacing, type
```

See [PLAN.md](PLAN.md) for the architecture, [DECISIONS.md](DECISIONS.md) for why things are the way they are,
and [DESIGN.md](DESIGN.md) for the visual system (read it before restyling a screen).

## Adding a recipe

1. Pick the file in `data/recipes/v1/` that matches the dish's main meal type (e.g. `corba.json`).
2. Copy an existing recipe object and change it. Rules:
   - `id` and `slug`: kebab-case ASCII (`etli-nohut`). `name_tr` uses correct Turkish characters (`Etli Nohut`).
   - Every `ingredientId` must exist in `data/ingredients.v1.json`. Add new ingredients there first, with
     `aliases` for common synonyms and `isPantryStaple: true` only for basics (salt, oil, water, black pepper, spices).
   - Units: `gr, kg, ml, lt, su bardağı, çay bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, adet, diş, demet, tutam, dilim, paket`.
   - `mainIngredient` is the ingredient that defines the dish (used so a menu doesn't repeat it).
   - `weight` (`light` / `medium` / `heavy`) drives menu balance.
   - Steps that mention a duration should set `timerSec`, so cooking mode can offer a timer.
   - Mark extras with `"optional": true`; they never count as missing.
   - New recipes start as `"reviewStatus": "draft"`. Change it to `"reviewed"` only after a cook has checked it.
3. A new file must also be imported in `data/index.ts` (the validator reports it if you forget).
4. Run `npm run validate:data`, then `npm test`.
