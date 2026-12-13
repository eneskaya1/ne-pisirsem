import type { Ingredient, Recipe, ShoppingItem, Unit } from '@/types';

import { combine, scaleAmount } from './units';

export interface ShoppingInput {
  ingredientId: string;
  amount: number | null;
  unit: Unit | null;
  recipeId: string;
}

type Dict = ReadonlyMap<string, Ingredient>;

/**
 * Lines to add for a recipe at a given serving count.
 * Pantry staples are skipped; `only` limits the lines to some ingredient ids (e.g. the missing ones).
 */
export function recipeToShopping(
  recipe: Recipe,
  dict: Dict,
  opts: { servings?: number; only?: ReadonlySet<string> } = {},
): ShoppingInput[] {
  const servings = opts.servings ?? recipe.servings;
  return recipe.ingredients
    .filter((ri) => !dict.get(ri.ingredientId)?.isPantryStaple)
    .filter((ri) => !ri.optional)
    .filter((ri) => !opts.only || opts.only.has(ri.ingredientId))
    .map((ri) => ({
      ingredientId: ri.ingredientId,
      amount: scaleAmount(ri.amount, recipe.servings, servings),
      unit: ri.unit,
      recipeId: recipe.id,
    }));
}

/**
 * Add lines to a shopping list. An input merges into an existing unchecked line for the same
 * ingredient when the units can be combined (same unit, or both weight / both volume);
 * otherwise it becomes its own line. Checked lines are left alone.
 */
export function addToShoppingList(
  list: ShoppingItem[],
  inputs: ShoppingInput[],
  makeId: () => string,
): ShoppingItem[] {
  const next = list.map((i) => ({ ...i, sources: [...i.sources] }));
  for (const input of inputs) {
    const target = next.find((item) => {
      if (item.checked || item.ingredientId !== input.ingredientId) return false;
      if (item.amount === null || input.amount === null || !item.unit || !input.unit)
        return item.amount === null && input.amount === null;
      return combine(
        { amount: item.amount, unit: item.unit },
        { amount: input.amount, unit: input.unit },
      );
    });
    if (target) {
      if (target.amount !== null && input.amount !== null && target.unit && input.unit) {
        const sum = combine(
          { amount: target.amount, unit: target.unit },
          { amount: input.amount, unit: input.unit },
        )!;
        target.amount = sum.amount;
        target.unit = sum.unit;
      }
      if (!target.sources.includes(input.recipeId)) target.sources.push(input.recipeId);
    } else {
      next.push({
        id: makeId(),
        ingredientId: input.ingredientId,
        amount: input.amount,
        unit: input.unit,
        checked: false,
        sources: [input.recipeId],
      });
    }
  }
  return next;
}

/** Group lines by ingredient category for display, unchecked first within each group. */
export function groupShoppingList(
  list: ShoppingItem[],
  dict: Dict,
): { category: string; items: ShoppingItem[] }[] {
  const groups = new Map<string, ShoppingItem[]>();
  for (const item of list) {
    const cat = dict.get(item.ingredientId)?.category ?? 'diger';
    groups.set(cat, [...(groups.get(cat) ?? []), item]);
  }
  return [...groups.entries()].map(([category, items]) => ({
    category,
    items: [...items].sort((a, b) => Number(a.checked) - Number(b.checked)),
  }));
}
