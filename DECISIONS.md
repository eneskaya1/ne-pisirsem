# Decisions

Short entries, newest at the bottom.

1. **Stack: Expo SDK 58 + TypeScript strict + Expo Router.** As the brief suggested. Routes live in `src/app/`.
   `noUncheckedIndexedAccess` is on as well, to catch bad array lookups in the engine.
2. **Storage: `expo-sqlite/kv-store` behind Zustand `persist`.** User data is small (favorites, history,
   a shopping list), so a key-value store is enough and avoids writing SQL migrations. It ships with Expo Go.
   We chose it over MMKV because MMKV needs a dev build.
3. **State: Zustand only.** There is no server data, so React Query would be unused.
4. **Recipes grouped by primary meal type** in `data/recipes/v1/*.json`, each file `{ schemaVersion: 1, recipes: [...] }`.
   A folder per schema version lets a future v2 sit beside v1 with a migration step.
5. **`region` also accepts `"Genel"`** (nationwide) for dishes such as menemen or sütlaç that belong
   to no single region. The region filter only offers the 7 real regions. When a region is chosen, "Genel" dishes are
   left out, because the user asked for that region's food.
6. **Units.** Stored units: `gr, kg, ml, lt, su bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, adet, diş, demet, tutam, dilim, paket`.
   Conversion to base units (1 su bardağı = 200 ml, 1 yemek kaşığı = 15 ml, 1 tatlı kaşığı = 10 ml, 1 çay kaşığı = 5 ml)
   is used for display ("≈ 200 ml") and for merging shopping-list lines. Count-like units only merge with the same unit.
7. **Validator runs with `tsx`**, so it reuses the same TypeScript types and unit table as the app.
8. **Menu balance rule.** Weight points light=1, medium=2, heavy=3. At most one heavy course per menu; the
   ana yemek's weight decides how heavy the other courses may be. No two courses may share a "main ingredient"
   (the first non-staple protein or vegetable listed in `mainIngredient`, falling back to the first non-staple ingredient).
9. **"Not this one" penalty is session-only** (kept in memory, not persisted), as the brief says.
10. **Recency.** A dish cooked within the last 7 days is removed outright if any other dish passes the filters;
    if nothing else remains, it is allowed back with a heavy score penalty. This meets "never twice within 7 days when
    alternatives exist" without showing an empty screen.
11. **Explanations are reason codes, not strings.** The engine returns `Reason` objects (`{ code: 'pantry', have: 4, total: 5 }`);
    the UI turns them into a localized string with i18next ("Elindeki 5 malzemeden 4'ü var · Mevsiminde"). This keeps the engine
    language-free and testable.
12. **Pantry staples** are salt, water, both oils, black pepper, chili flakes, paprika, cumin, dried mint, thyme and sugar.
    The brief named salt, oil, water and black pepper; the extra spices and sugar are in nearly every Turkish kitchen, and
    flagging them as "missing" would be noise. Optional ingredients never count as missing either.
13. **Ingredient synonyms** are resolved when the user picks an ingredient (search covers `name_tr`, `name_en` and `aliases`,
    accent-insensitive), so matching itself compares ids only.
14. **Default language.** Turkish, unless the device language is English; the header toggle overrides it and the
    choice is persisted. Ingredient notes (e.g. "doğranmış") exist only in Turkish in the data, so they are hidden in English.
15. **Shuffle vs. Not this one.** Shuffle re-rolls the random term (new seed); Not this one adds a session penalty.
    Both skip the dish currently on screen, so the user always sees a change.
16. **Touch targets are 48 pt** (meets both Apple's 44 pt and Android's 48 dp). Text uses system font scaling;
    containers use `minHeight`, never fixed heights.
