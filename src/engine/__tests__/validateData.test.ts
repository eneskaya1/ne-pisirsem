import ingredients from '../../../data/ingredients.v1.json';
import { RECIPE_FILES } from '../../../data';
import { validateData, validateRecipe } from '../validateData';

const ids = new Set(ingredients.ingredients.map((i) => i.id));

function baseRecipe(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(RECIPE_FILES[0]!.recipes[0]));
}

describe('bundled data', () => {
  it('passes validation with no errors', () => {
    const files = Object.fromEntries(RECIPE_FILES.map((f, i) => [`file${i}`, f]));
    const result = validateData(ingredients, files);
    expect(result.issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(result.recipeCount).toBeGreaterThanOrEqual(20);
  });
});

describe('validateRecipe', () => {
  it('accepts a valid recipe', () => {
    expect(validateRecipe(baseRecipe(), 'r', ids)).toEqual([]);
  });

  it('rejects unknown ingredient ids and units', () => {
    const r = baseRecipe();
    r.ingredients = [{ ingredientId: 'unicorn', amount: 1, unit: 'bucket' }];
    const msgs = validateRecipe(r, 'r', ids).map((i) => i.message);
    expect(msgs.some((m) => m.includes('unknown ingredientId'))).toBe(true);
    expect(msgs.some((m) => m.includes('unknown unit'))).toBe(true);
  });

  it('rejects non-positive times and amounts', () => {
    const r = baseRecipe();
    r.prepMin = 0;
    r.cookMin = 0;
    (r.ingredients as { amount: number }[])[0]!.amount = 0;
    const msgs = validateRecipe(r, 'r', ids).map((i) => i.message);
    expect(msgs).toContain('total time must be positive');
    expect(msgs.some((m) => m.includes('amount must be > 0'))).toBe(true);
  });

  it('checks diet consistency', () => {
    const r = baseRecipe();
    r.diet = { vegetarian: false, vegan: true, glutenFree: false };
    r.meatType = 'yok';
    const msgs = validateRecipe(r, 'r', ids).map((i) => i.message);
    expect(msgs).toContain('vegan dishes must also be vegetarian');
    expect(msgs).toContain('non-vegetarian dish needs a meatType');
  });

  it('rejects "diş" for anything but garlic and checks step order', () => {
    const r = baseRecipe();
    (r.ingredients as { unit: string; ingredientId: string }[])[0] = {
      ingredientId: 'sogan',
      unit: 'diş',
    } as never;
    (r.steps as { order: number }[])[0]!.order = 5;
    const msgs = validateRecipe(r, 'r', ids).map((i) => i.message);
    expect(msgs.some((m) => m.includes('not valid for "sogan"'))).toBe(true);
    expect(msgs.some((m) => m.includes('order should be 1'))).toBe(true);
  });

  it('reports every field-level problem of a broken recipe', () => {
    const broken = {
      id: 'Bad Id',
      slug: 'Bad Slug',
      mealType: ['brunch'],
      region: 'Narnia',
      season: [],
      difficulty: 4,
      prepMin: -1,
      cookMin: 'x',
      servings: 2.5,
      weight: 'huge',
      meatType: 'dragon',
      reviewStatus: 'final',
      imageUrl: 5,
      tips_tr: ['a'],
      tips_en: ['a', 'b'],
      tags: [1],
      pairsWith: [2],
      diet: { vegetarian: true, vegan: true, glutenFree: false },
      mainIngredient: 'domates',
      ingredients: [
        'nope',
        { ingredientId: 'su', amount: 60, unit: 'su bardağı', note: 3, optional: 'yes' },
      ],
      steps: ['nope', { order: 2, text_tr: '', timerSec: 1.5 }],
    };
    const msgs = validateRecipe(broken, 'r', ids).map((i) => `${i.level}: ${i.message}`);
    for (const expected of [
      'id "Bad Id" must be kebab-case',
      'slug "Bad Slug" must be kebab-case',
      'mealType must be',
      'unknown region',
      'season must be',
      'difficulty must be',
      'prepMin must be',
      'cookMin must be',
      'servings must be',
      'weight must be',
      'unknown meatType',
      'reviewStatus must be',
      'imageUrl must be',
      'warning: tips_tr and tips_en have different lengths',
      'tags must be',
      'pairsWith must be',
      'vegetarian dish cannot have a meatType',
      'ingredients[0] not an object',
      'looks too large',
      'note must be a string',
      'optional must be boolean',
      'mainIngredient "domates" is not in the ingredient list',
      'steps[0] not an object',
      'needs text_tr and text_en',
      'timerSec must be a positive integer',
      'missing or empty "name_tr"',
    ])
      expect(msgs.some((m) => m.includes(expected))).toBe(true);
  });

  it('handles missing collections', () => {
    const msgs = validateRecipe(
      { tips_tr: 'x', diet: null, ingredients: [], steps: [] },
      'r',
      ids,
    ).map((i) => i.message);
    expect(msgs).toEqual(
      expect.arrayContaining([
        'tips_tr and tips_en must be string arrays',
        'diet must have boolean vegetarian, vegan, glutenFree',
        'ingredients must be a non-empty array',
        'steps must be a non-empty array',
        'missing mainIngredient',
      ]),
    );
    expect(validateRecipe(null, 'r', ids)[0]!.message).toBe('not an object');
  });
});

describe('validateData', () => {
  it('reports duplicate ids, bad files and dangling pairsWith', () => {
    const r = baseRecipe();
    r.pairsWith = ['does-not-exist'];
    const result = validateData(ingredients, {
      a: { schemaVersion: 1, recipes: [r, r, 'oops'] },
      b: { nope: true },
    });
    const msgs = result.issues.map((i) => i.message);
    expect(msgs.some((m) => m.includes('duplicate recipe id'))).toBe(true);
    expect(msgs.some((m) => m.includes('pairsWith references unknown recipe'))).toBe(true);
    expect(msgs.some((m) => m.includes('expected { schemaVersion: 1'))).toBe(true);
  });

  it('reports a malformed ingredient dictionary', () => {
    const result = validateData(
      {
        schemaVersion: 1,
        ingredients: [
          { id: 'X Y', category: 'nope' },
          { id: 'a', aliases: 'x' },
          { id: 'a' },
          'oops',
        ],
      },
      {},
    );
    const msgs = result.issues.map((i) => i.message);
    expect(msgs.some((m) => m.includes('bad id'))).toBe(true);
    expect(msgs.some((m) => m.includes('duplicate id'))).toBe(true);
    expect(validateData(null, {}).issues[0]!.message).toMatch(/schemaVersion/);
  });
});
