# Ne Pişirsem? — Plan

## Architecture

Local-first Expo (SDK 58) app. No backend. Recipes ship inside the bundle as versioned JSON;
user data (favorites, history, ratings, shopping list, settings) is stored on the device.

```
┌─────────────── UI (Expo Router screens, src/app) ───────────────┐
│ home · suggest · pantry · menu · recipe/[id] · cook/[id] · ...  │
└───────────────┬───────────────────────────────┬─────────────────┘
                │ hooks / selectors             │ t()
┌───────────────▼──────────────┐   ┌────────────▼────────────┐
│ Zustand stores (src/store)   │   │ i18next (src/i18n)      │
│ persisted → expo-sqlite      │   │ tr (default) / en       │
│ kv-store                     │   └─────────────────────────┘
└───────────────┬──────────────┘
                │ plain data in, plain data out
┌───────────────▼──────────────────────────────────────────────────┐
│ Pure engine (src/engine) — no React, no I/O, fully unit-tested   │
│ filters · scoring/suggest · pantry match · menu builder ·        │
│ shopping-list merge · serving scaler · units · step timers       │
└───────────────┬──────────────────────────────────────────────────┘
                │
┌───────────────▼──────────────┐   ┌─────────────────────────────┐
│ data/ (bundled JSON)         │◄──│ scripts/validate-data.ts    │
│ ingredients.v1.json          │   │ schema, units, orphan IDs,  │
│ recipes/v1/*.json            │   │ positive times              │
└──────────────────────────────┘   └─────────────────────────────┘
```

## Folder structure

```
data/
  ingredients.v1.json        ingredient dictionary (id, names, category, aliases, isPantryStaple)
  recipes/v1/<mealType>.json recipe files grouped by primary meal type ({ schemaVersion, recipes })
  index.ts                   typed loader that merges every recipe file
scripts/validate-data.ts     data validator (npm run validate:data)
src/
  app/                       Expo Router routes only
  components/                shared UI (Button, Chip, RecipeCard, EmptyState, ...)
  config/suggestion.ts       scoring weights
  engine/                    pure logic + __tests__
  i18n/                      i18next setup + tr/en resources
  store/                     Zustand stores (user data, filters, session)
  theme/                     colors, spacing, typography
  types/                     shared TypeScript types
```

## Milestones

| #   | Scope                                                                    | Done when                                         |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------- |
| M1  | Project setup, data schema, ingredient dictionary, validator, 20 recipes | validator + typecheck + lint pass                 |
| M2  | Suggestion engine + unit tests                                           | ≥90 % coverage on `src/engine`                    |
| M3  | Home, filters, suggestion, recipe detail screens                         | app boots, screens render in tests                |
| M4  | "Dolapta ne var?", favorites, history                                    | pantry ranking visible, history feeds suggestions |
| M5  | Menu builder, shopping list, cooking mode with timers                    | balanced menus, merged list, timers run           |
| M6  | 60+ recipes, full i18n, polish, accessibility pass                       | DoD checklist                                     |

Each milestone ends with `npm run check` passing and a git commit.

## Risks

- **Recipe authenticity.** Recipes are written from general culinary knowledge, not tested in a
  kitchen. All are `reviewStatus: "draft"` until a human cook reviews them.
- **Unit merging in the shopping list.** "1 su bardağı" + "200 ml" can only merge after converting to a
  base unit. We convert within a dimension (volume, weight); counts stay separate.
- **Expo SDK 58 is new.** APIs may differ from older docs. We stick to modules in Expo Go only
  (no custom native code) so the app runs without a dev build.
- **Timer reliability.** JS timers pause when the app is in the background. The timer stores its end
  time and recomputes on resume, so it stays correct. A local notification fires at the end time when the app is in the background.
- **Scope.** Nice-to-have features start only after the MVP DoD is met.
