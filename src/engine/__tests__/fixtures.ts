import type { Ingredient, Recipe } from '@/types';

export function makeRecipe(overrides: Partial<Recipe> & { id: string }): Recipe {
  return {
    slug: overrides.id,
    name_tr: overrides.id,
    name_en: overrides.id,
    description_tr: 'x',
    description_en: 'x',
    mealType: ['ana-yemek'],
    region: 'Genel',
    season: ['ilkbahar', 'yaz', 'sonbahar', 'kis'],
    difficulty: 1,
    prepMin: 10,
    cookMin: 30,
    servings: 4,
    diet: { vegetarian: false, vegan: false, glutenFree: false },
    meatType: 'dana',
    mainIngredient: 'et',
    ingredients: [{ ingredientId: 'et', amount: 500, unit: 'gr' }],
    steps: [{ order: 1, text_tr: 'Pişir.', text_en: 'Cook.' }],
    tips_tr: [],
    tips_en: [],
    serving_tr: 'x',
    serving_en: 'x',
    pairsWith: [],
    weight: 'medium',
    tags: [],
    imageUrl: null,
    reviewStatus: 'draft',
    ...overrides,
  };
}

export function makeIngredient(id: string, extra: Partial<Ingredient> = {}): Ingredient {
  return {
    id,
    name_tr: id,
    name_en: id,
    category: 'diger',
    aliases: [],
    isPantryStaple: false,
    ...extra,
  };
}

export const dictOf = (...ings: Ingredient[]): ReadonlyMap<string, Ingredient> =>
  new Map(ings.map((i) => [i.id, i]));

export const DAY = 24 * 60 * 60 * 1000;
/** A fixed "now" in July (summer). */
export const NOW = new Date('2026-07-15T12:00:00Z').getTime();
