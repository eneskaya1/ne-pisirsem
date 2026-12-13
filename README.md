# Ne Pişirsem? 🍲

"What should I cook?" is an offline-first mobile app that suggests a Turkish dish in 3 taps or fewer and
walks you through the recipe. It is built with Expo (SDK 58), TypeScript and Expo Router.

## Run it (≈ 5 minutes)

Prerequisites: **Node.js 20+** and the **Expo Go** app on your phone (iOS or Android).

```bash
npm install
npm start          # scan the QR code with Expo Go (Android) or the Camera app (iOS)
```

Other targets: `npm run android` (emulator), `npm run ios` (macOS + simulator), `npm run web` (browser preview).

## Scripts

| Command                 | What it does                                             |
| ----------------------- | -------------------------------------------------------- |
| `npm test`              | Jest unit and component tests                            |
| `npm run test:coverage` | Tests with coverage (engine must stay ≥ 90 %)            |
| `npm run validate:data` | Validates recipes and the ingredient dictionary          |
| `npm run typecheck`     | `tsc --noEmit` (strict)                                  |
| `npm run lint`          | ESLint + Prettier check                                  |
| `npm run check`         | All of the above, in order. Run before every commit      |

## Project layout

```
data/                 bundled recipe data (JSON) + typed loader
scripts/              validate-data.ts
src/app/              Expo Router screens (routes only)
src/components/       shared UI
src/config/           suggestion weights
src/engine/           pure, unit-tested logic (suggestions, matching, menu, shopping list, units)
src/i18n/             Turkish and English strings
src/store/            Zustand stores persisted to expo-sqlite kv-store
src/theme/            colours, spacing, type
```

See [PLAN.md](PLAN.md) for the architecture and [DECISIONS.md](DECISIONS.md) for the reasons behind technical choices.

## Adding a recipe

1. Pick the file in `data/recipes/v1/` that matches the dish's main meal type (e.g. `corba.json`).
2. Copy an existing recipe object and change it. Rules:
   - `id` and `slug`: kebab-case ASCII (`etli-nohut`). `name_tr` uses correct Turkish characters (`Etli Nohut`).
   - Every `ingredientId` must exist in `data/ingredients.v1.json`. Add new ingredients there first, with
     `aliases` for common synonyms and `isPantryStaple: true` only for basics (salt, oil, water, black pepper, spices).
   - Units: `gr, kg, ml, lt, su bardağı, çay bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, adet, diş, demet, tutam, dilim, paket`.
   - `mainIngredient` is the ingredient that defines the dish (used so a menu doesn't repeat it).
   - Steps that mention a duration should set `timerSec`, so cooking mode can offer a timer.
   - New recipes start as `"reviewStatus": "draft"`. Change it to `"reviewed"` only after a cook has checked it.
3. A new file must also be imported in `data/index.ts`.
4. Run `npm run validate:data`.
