import type { Ingredient, Recipe } from '@/types';

import { normalizeText } from './text';

export interface PantryMatch {
  /** Required (non-staple, non-optional) ingredient ids the user has. */
  have: string[];
  /** Required ingredient ids the user does not have. */
  missing: string[];
  /** have / (have + missing). 1 when the recipe needs nothing but staples. */
  ratio: number;
}

type Dict = ReadonlyMap<string, Ingredient>;

/** Ingredient ids a recipe really needs: pantry staples and optional items never count as missing. */
export function requiredIngredientIds(recipe: Recipe, dict: Dict): string[] {
  const ids = new Set<string>();
  for (const ri of recipe.ingredients) {
    if (ri.optional) continue;
    if (dict.get(ri.ingredientId)?.isPantryStaple) continue;
    ids.add(ri.ingredientId);
  }
  return [...ids];
}

export function matchPantry(recipe: Recipe, pantry: ReadonlySet<string>, dict: Dict): PantryMatch {
  const required = requiredIngredientIds(recipe, dict);
  const have = required.filter((id) => pantry.has(id));
  const missing = required.filter((id) => !pantry.has(id));
  return { have, missing, ratio: required.length ? have.length / required.length : 1 };
}

export interface PantryResult {
  recipe: Recipe;
  match: PantryMatch;
}

/**
 * "Dolapta ne var?": recipes ranked by how well they match what the user has.
 * Only recipes that use at least one selected ingredient and miss at most `maxMissing` are kept.
 * Order: fewest missing, then highest ratio, then most matched ingredients.
 */
export function rankByPantry(
  recipes: Recipe[],
  pantry: ReadonlySet<string>,
  dict: Dict,
  maxMissing: number,
): PantryResult[] {
  return recipes
    .map((recipe) => ({ recipe, match: matchPantry(recipe, pantry, dict) }))
    .filter((x) => x.match.have.length > 0 && x.match.missing.length <= maxMissing)
    .sort(
      (a, b) =>
        a.match.missing.length - b.match.missing.length ||
        b.match.ratio - a.match.ratio ||
        b.match.have.length - a.match.have.length ||
        a.recipe.name_tr.localeCompare(b.recipe.name_tr, 'tr'),
    );
}

/**
 * Search the ingredient dictionary by Turkish name, English name or alias.
 * Prefix matches rank above substring matches. Accent-insensitive ("salca" finds "Salça").
 */
export function searchIngredients(
  query: string,
  ingredients: Ingredient[],
  limit = 30,
): Ingredient[] {
  const q = normalizeText(query);
  if (!q) return ingredients.filter((i) => !i.isPantryStaple).slice(0, limit);
  const scored: { ing: Ingredient; rank: number }[] = [];
  for (const ing of ingredients) {
    const names = [ing.name_tr, ing.name_en, ...ing.aliases].map(normalizeText);
    let rank = Infinity;
    names.forEach((n, i) => {
      const nameRank = i < 2 ? 0 : 1; // primary names beat aliases
      if (n === q) rank = Math.min(rank, nameRank);
      else if (n.startsWith(q) || n.split(' ').some((w) => w.startsWith(q)))
        rank = Math.min(rank, 2 + nameRank);
      else if (n.includes(q)) rank = Math.min(rank, 4 + nameRank);
    });
    if (rank < Infinity) scored.push({ ing, rank });
  }
  return scored
    .sort((a, b) => a.rank - b.rank || a.ing.name_tr.localeCompare(b.ing.name_tr, 'tr'))
    .slice(0, limit)
    .map((x) => x.ing);
}

/** Resolve free text ("salça", "tomato paste") to an ingredient id via names and aliases. */
export function resolveIngredient(text: string, ingredients: Ingredient[]): string | null {
  const q = normalizeText(text);
  const hit = ingredients.find((i) =>
    [i.name_tr, i.name_en, ...i.aliases].some((n) => normalizeText(n) === q),
  );
  return hit?.id ?? null;
}
