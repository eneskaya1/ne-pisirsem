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
});

describe('validateData', () => {
  it('reports duplicate ids, bad files and dangling pairsWith', () => {
    const r = baseRecipe();
    r.pairsWith = ['does-not-exist'];
    const result = validateData(ingredients, {
      a: { schemaVersion: 1, recipes: [r, r] },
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
        ingredients: [{ id: 'X Y', category: 'nope' }, { id: 'a' }, { id: 'a' }],
      },
      {},
    );
    const msgs = result.issues.map((i) => i.message);
    expect(msgs.some((m) => m.includes('bad id'))).toBe(true);
    expect(msgs.some((m) => m.includes('duplicate id'))).toBe(true);
    expect(validateData(null, {}).issues[0]!.message).toMatch(/schemaVersion/);
  });
});
