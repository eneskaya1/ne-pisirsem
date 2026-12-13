# Role

You are a senior full-stack mobile engineer and product-minded builder. You will design and implement a production-quality MVP of the app described below, working autonomously in this repository.

# Product: "Ne Pişirsem?" (What should I cook?)

A mobile app that helps people decide what Turkish dish to cook today and walks them through the recipe. The main problem it solves is decision fatigue. The app should give a good suggestion in 3 taps or fewer.

## Target users

- Home cooks in Türkiye who don't know what to cook tonight
- Turks living abroad and foreigners who want authentic Turkish home cooking
- Busy people who need quick meals from what is already at home

# Core features (MVP — must ship)

1. **Smart suggestion ("Bugün ne pişirsem?")**: one-tap suggestion that uses filters and user history and avoids dishes cooked in the last 7 days. Includes a "Shuffle" button and a "Not this one" button (which lowers that dish's score for the session).
2. **Cook from what I have ("Dolapta ne var?")**: the user picks ingredients from a searchable list. Dishes are ranked by how well they match, and the app shows which 1–2 ingredients are missing.
3. **Filters**: meal type (kahvaltı, çorba, ana yemek, zeytinyağlı, pilav/makarna, meze/salata, hamur işi, tatlı), total time (≤15 / ≤30 / ≤60 / 60+ min), difficulty, vegetarian/vegan, meat type, region (Ege, Karadeniz, Güneydoğu, İç Anadolu, Marmara, Akdeniz, Doğu Anadolu), and season.
4. **Full Turkish menu builder ("Sofra kur")**: builds a traditional set meal: çorba + ana yemek + pilav/makarna + salata/meze + tatlı. Courses must balance each other: no two heavy courses together, and no repeated main ingredient.
5. **Recipe detail**: ingredients with amounts, a serving scaler (amounts recalculated), steps, prep and cook times, difficulty, tips ("püf noktası"), region, and serving suggestion (e.g. "yanında cacık ile").
6. **Cooking mode**: full-screen steps one at a time, large text, screen kept awake, built-in timers started from steps that mention a duration.
7. **Favorites and history**: save dishes, mark "Pişirdim" (I cooked it), and optionally rate 1–5. History feeds the suggestion algorithm.
8. **Shopping list**: add missing ingredients from a recipe or a whole menu. Merge duplicates and combine their quantities when the units match. Check items off.
9. **Bilingual**: Turkish (default) and English. Dish names always stay in Turkish with correct characters (ç, ğ, ı, İ, ö, ş, ü), plus an English description.

# Nice-to-have (build only after the MVP is complete and tested)

- Weekly meal planner with an auto-fill option
- Seasonal produce calendar driving "mevsiminde" suggestions
- Ramadan mode: iftar and sahur menus, with timing that follows the iftar time
- Leftovers mode ("Artan yemek"): ideas for leftover rice, bread, or cooked meat
- Natural-language search via an LLM API ("yoğurt ve tavuk var, 30 dakikam var") behind a feature flag, with a graceful fallback to rule-based search
- Share a recipe as an image or a link

# Recipe data — critical

- Create a curated seed dataset of **at least 60 authentic Turkish dishes** covering all meal types and regions, stored as versioned JSON in `/data/recipes/`.
- Recipes must be realistic and traditional, with amounts in metric/Turkish units (gr, ml, su bardağı, yemek kaşığı, çay kaşığı), plus conversion for display.
- Do NOT invent unusual dishes. Stick to well-known ones (e.g. mercimek çorbası, karnıyarık, imam bayıldı, kuru fasulye, mantı, hünkar beğendi, etli yaprak sarma, menemen, kısır, sütlaç, revani, hamsili pilav, tarhana çorbası).
- Every recipe gets `reviewStatus: "draft" | "reviewed"`. Everything you generate is `draft`. Write a validation script that checks the schema, unit consistency, that ingredient IDs exist in the ingredient dictionary, and that times are positive.
- Keep a normalized **ingredient dictionary** (`id`, `name_tr`, `name_en`, `category`, `aliases`, `isPantryStaple`), so matching works with synonyms (e.g. "salça" vs. "domates salçası"). Pantry staples (salt, oil, water, black pepper) must not count as "missing".

# Suggested data model (adjust if justified)

```ts
Recipe {
  id, slug, name_tr, name_en, description_tr, description_en,
  mealType[], region, season[], difficulty: 1|2|3,
  prepMin, cookMin, servings,
  diet: { vegetarian, vegan, glutenFree },
  ingredients: { ingredientId, amount, unit, note? }[],
  steps: { order, text_tr, text_en, timerSec? }[],
  tips_tr[], tips_en[], pairsWith: recipeId[], weight: "light"|"medium"|"heavy",
  tags[], reviewStatus
}
```

# Suggestion algorithm

Implement it as a pure, unit-tested function. Hard filters remove dishes; a score ranks what remains. Score inputs:

- ingredient match ratio
- seasonality
- the user's ratings and favorites
- a penalty for recency (cooked in the last 7 days)
- a "not this one" penalty
- a small random factor for variety

The weights go in a config file. Add an explanation string to each suggestion (e.g. "Elindeki 5 malzemeden 4'ü var · Mevsiminde").

# Tech stack (default — change if you have a strong reason, and record why in DECISIONS.md)

- React Native with Expo, TypeScript (strict)
- Local-first: SQLite (expo-sqlite) or MMKV for user data. No backend in the MVP. The recipes are bundled.
- State: Zustand or React Query. Navigation: Expo Router.
- i18n: i18next
- Tests: Jest plus React Native Testing Library. Use Maestro or Detox for 2–3 critical end-to-end flows if time permits.
- Lint and format: ESLint plus Prettier

# UX requirements

- Warm, appetizing visual style. Accessibility: minimum 44pt touch targets, dynamic font sizes, sufficient contrast.
- Home screen: one large "Bugün ne pişirsem?" button, quick filter chips, and "Dolapta ne var?" and "Sofra kur" entries.
- Empty and error states with helpful actions (e.g. no match → "Remove the 'vegan' filter?").
- Works fully offline.
- Images: use placeholders or illustrations with a clear `imageUrl` field. Do not scrape copyrighted photos.

# How to work

1. First, write `PLAN.md`: architecture, folder structure, milestones, and risks. Then start right away; do not wait for approval.
2. Build in milestones. Each one must compile, pass tests, and be committed with a clear message:
   - M1: project setup, data schema, ingredient dictionary, validator, 20 recipes
   - M2: suggestion engine plus unit tests
   - M3: home screen, filters, suggestion, and recipe detail screens
   - M4: "Dolapta ne var?", favorites, history
   - M5: menu builder, shopping list, cooking mode with timers
   - M6: full 60+ recipes, i18n, polish, accessibility pass
3. Keep `DECISIONS.md` (short entries for technical choices) and `README.md` (setup, run, test, how to add a recipe).
4. Prefer simple, readable code over clever abstractions. No unused dependencies.
5. If something is ambiguous, choose the most reasonable option, record it in DECISIONS.md, and continue. Stop to ask only for decisions that are hard to reverse.
6. Before declaring done, run the full test suite, the data validator, the type check, and lint, and report the results.

# Definition of done (MVP)

- [ ] All 9 core features work offline on iOS and Android (Expo Go is enough)
- [ ] 60+ recipes pass the validator; the ingredient dictionary has no orphan IDs
- [ ] Suggestion engine has 90% or more unit-test coverage
- [ ] The same dish is never suggested twice within 7 days when alternatives exist
- [ ] TR/EN switch works on every screen; Turkish characters render correctly everywhere
- [ ] README lets a new developer run the app in 5 minutes or less
- [ ] Final report: what was built, what was skipped, known issues, suggested next steps
