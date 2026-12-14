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
8. **Menu balance rule.** Weight points light=1, medium=2, heavy=3. A menu may have at most one heavy course and at most
   9 points in total (e.g. heavy main + medium pilaf + three light courses = 8). No two courses may share a
   `mainIngredient`, an explicit field on each recipe. The builder is greedy (main course first) but only accepts a dish
   if the remaining courses can still be filled with light dishes, so it does not paint itself into a corner.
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
17. **Menus only honour the diet filter.** Time, region, difficulty and meal-type filters describe a single dish; applying them
    to five different courses mostly produces empty menus. Vegetarian/vegan is a hard requirement for the whole table, so it applies.
18. **Shopping list merging.** Lines merge when the ingredient is the same and the units are compatible (same unit, or
    both weight / both volume, converted via the unit table). Checked-off lines are never merged into, so buying more of
    something you already ticked shows up as a new line. "Add to list" on a recipe skips pantry staples, optional
    ingredients and anything selected in "Dolapta ne var?".
19. **Timers** store an end timestamp instead of counting down, so they stay correct if the app is backgrounded. The phone
    vibrates when a timer ends while the app is open. Each running timer also schedules a local notification
    (`expo-notifications`) for its end time, so it alerts with the screen locked or the app in the background. Pause, reset
    and leaving cook mode cancel it. In the foreground the system banner is suppressed so the alert doesn't appear twice.
    Permission is asked the first time a timer starts, not at launch. If it's refused, timers still work in the app.
    Local notifications work in Expo Go; push notifications are not used.
    Verified on an Android 14 emulator: the alert arrives with the app in the background. Android schedules it as an
    _inexact_ alarm, so it can be up to ~2 minutes late. A standalone build could request `SCHEDULE_EXACT_ALARM`; not
    done yet. Creating the named notification channel fails inside Expo Go (native NullPointerException, even with
    a minimal config). That failure is caught: permission is still requested and Android uses its default channel.
20. **Unfiltered suggestions lead with a meal.** With no meal type chosen, dishes that are only a side or dessert
    (salad/meze, pilaf/pasta, tatlı) get `sideDishPenalty` (2). Found on the emulator: the first suggestion was
    muhallebi. Picking "Tatlı" or any meal type removes the penalty.
21. **Web build for GitHub Pages (was: no web target).** `npm run build:web` exports a single-page web app to
    `dist/` for `https://eneskaya1.github.io/ne-pisirsem/` (`experiments.baseUrl` = `/ne-pisirsem`). On the web, user
    data is kept in `localStorage` (`src/store/storage.web.ts`): `expo-sqlite` on the web needs SharedArrayBuffer and
    COOP/COEP headers, which GitHub Pages cannot send. `404.html` is a copy of `index.html`, so deep links such as
    `/recipe/manti` load the app after a refresh, and `.nojekyll` keeps the `_expo/` folder. A single-page export was
    chosen over static rendering, which would need `generateStaticParams` for every recipe and cooking route for no
    real gain. Timer alerts use notifications, which are not supported on the web; timers still run on the page.
    Checked in Chrome on the Android emulator: deep links, the planner and saving across reloads work.
22. **E2E with Maestro, against Expo Go.** Four flows in `.maestro/` (suggestion to cooking mode, pantry
    matching, menu to shopping list, TR/EN switch) drive the real app on an Android emulator. All four passed on an
    Android 14 emulator (Maestro 2.13.0, about 6 minutes). They are not in CI yet because that needs an emulator
    runner. Jest router-level tests still cover the same flows on every `npm run check`.
23. **Every recipe is `draft`.** Recipes were written from well-known traditional versions, not tested in a kitchen.
    The app shows a small "Taslak tarif" note on each one until someone reviews it.
24. **Weekly planner: one dinner per evening, rolling 7 days.** The plan is stored as date key → recipe id
    (`plan` in the user store) and always shows today plus the next six days; past days are pruned. There is no
    fixed Monday–Sunday week, so the planner never shows days that have already gone by. Each evening gets one
    dish that makes a dinner on its own (`ana-yemek` or `zeytinyağlı`); a full five-course menu per day is what
    "Sofra kur" is for. Auto-fill uses each dish's normal suggestion score for that date (season, favourites,
    ratings, recently cooked) minus variety penalties (`PLANNER_WEIGHTS`): the same meat or main ingredient on
    the next day, two heavy dishes in a row, a meat type repeated in the week, and more than 4 meat days. A
    dish appears at most once per week. Penalties instead of hard rules mean a narrow diet filter still fills
    the week. Over 200 seeds of the real data, no rule is broken. Like menus, the planner only honours the diet
    filter.
25. **Adding a dish to the plan by hand.** Dinner dishes (the same set auto-fill uses) get a "Haftalık plana ekle"
    button that opens a day picker showing each evening's current dish. Picking a day replaces that evening's dish.
    If the dish was already planned on another day it moves, so it still appears once a week. Desserts, soups and
    sides have no button; a full meal around a dish is what "Sofra kur" is for.
26. **Seasonal produce calendar.** `data/produce.v1.json` lists the months (1–12) each fresh ingredient is in season
    in Türkiye: open-field seasons, since greenhouse produce is sold all year. Like the recipes, the months come from
    general knowledge and are a draft for someone who knows the markets to review. Only produce whose season matters
    is listed: onions, potatoes, garlic, herbs and pastes are all-year, and pantry staples are rejected by the
    validator. Suggestions and the planner now judge "in season" by a dish's own fresh ingredients this month: the
    `inSeason` bonus is scaled by the share in season, and `outOfSeason` (0.5) by the share out of season. Dishes
    with no listed produce (desserts, legumes, most soups) fall back to their `season` tag. The reason line names the
    produce ("Mevsiminde: kabak, domates"). The **Mevsim takvimi** screen shows a month's produce, marks what just
    arrived ("YENİ"), and lists dishes whose fresh ingredients are all in season. Labels are written in capitals in
    the translations, because automatic uppercasing gives "YENI" instead of the Turkish "YENİ".
27. **Ramadan mode.** A **Ramazan** screen with today's imsak and iftar for a chosen city (22 province centres),
    a countdown, an iftar menu and a sahur menu. Turning on **Ramazan modu** moves the row to the top of Home with
    the countdown. The mode is a switch, not switched on by date: the Hijri calendar and Diyanet's announced start
    of Ramadan don't follow from a formula we can trust offline.
    - **Times are computed on the device** (`src/engine/sun.ts`, NOAA solar equations), so they work offline and
      need no API. Türkiye has been on UTC+3 all year since 2016, so no time-zone data is needed. Calibrated
      against Diyanet's published tables (read 15 Dec 2026 for İstanbul and Ankara): imsak is the sun at 18° below
      the horizon, and akşam (iftar) is apparent sunset + 7 minutes. The tests pin six Diyanet dates; all match
      within one minute. The screen says the times are computed and match the Diyanet calendar within a minute.
    - **Iftar menu timing follows iftar.** It reuses the five-course menu builder with a new `maxMinutes` limit:
      the minutes left until today's iftar. Each dish says the latest time to start it ("En geç saat 16:14
      başla"), and the menu says when to go into the kitchen (iftar − `menuMinutes`). With less than 30 minutes
      left, the menu is planned for tomorrow's iftar instead, without a limit, and says so.
    - **Sahur menu** in three parts: something cooked at sahur in at most 30 minutes (breakfast dishes), a light
      side (light soup or meze-salad, at most 30 minutes), and a breakfast pastry made the evening before. Dishes
      with sucuk or pastırma and dishes tagged _acılı_ are left out, because they make the fast thirstier; the
      screen says so. No two parts share a main ingredient.
