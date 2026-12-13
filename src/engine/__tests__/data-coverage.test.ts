import { INGREDIENTS, RECIPES } from '@data/index';

import { MEAL_TYPES, REGIONS } from '@/types';

import { COURSES, buildMenu, checkMenu } from '../menu';
import { seededRandom } from '../suggest';
import { normalizeText } from '../text';

describe('bundled recipe set', () => {
  it('has at least 60 recipes, all drafts until reviewed', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(60);
    expect(RECIPES.every((r) => r.reviewStatus === 'draft' || r.reviewStatus === 'reviewed')).toBe(
      true,
    );
  });

  it.each(MEAL_TYPES)('covers meal type %s with at least 3 dishes', (m) => {
    expect(RECIPES.filter((r) => r.mealType.includes(m)).length).toBeGreaterThanOrEqual(3);
  });

  it.each(REGIONS)('covers region %s', (region) => {
    expect(RECIPES.filter((r) => r.region === region).length).toBeGreaterThanOrEqual(2);
  });

  it('uses every ingredient in the dictionary (no orphans either way)', () => {
    const used = new Set(RECIPES.flatMap((r) => r.ingredients.map((i) => i.ingredientId)));
    const known = new Set(INGREDIENTS.map((i) => i.id));
    expect([...known].filter((id) => !used.has(id))).toEqual([]);
    expect([...used].filter((id) => !known.has(id))).toEqual([]);
  });

  it('has unique Turkish names with Turkish characters intact', () => {
    const names = RECIPES.map((r) => r.name_tr);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(['Mercimek Çorbası', 'İmam Bayıldı', 'Sütlaç']));
    // ids are ASCII; names are not just ASCII-folded ids
    const folded = RECIPES.filter((r) => normalizeText(r.name_tr) !== r.name_tr.toLowerCase());
    expect(folded.length).toBeGreaterThan(30);
  });

  it.each(['vegetarian', 'vegan'] as const)('can build a full %s menu', (diet) => {
    for (let seed = 0; seed < 50; seed++) {
      const menu = buildMenu(RECIPES, { diet, random: seededRandom(seed) });
      for (const c of COURSES) expect(menu[c]).not.toBeNull();
      expect(checkMenu(menu).balanced).toBe(true);
    }
  });
});
