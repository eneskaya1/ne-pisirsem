import { INGREDIENT_CATEGORIES, MEAL_TYPES, MEAT_TYPES, REGIONS, SEASONS } from '@/types';

import { UNIT_INFO, isKnownUnit } from './units';

export interface ValidationIssue {
  level: 'error' | 'warning';
  where: string;
  message: string;
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isPosNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isNonNegNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

/** Units that make no sense for a given category (e.g. "diş" is only for garlic). */
const COUNT_UNIT_ALLOWED: Partial<Record<string, string[]>> = {
  diş: ['sarimsak'],
};

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function validateIngredients(raw: unknown): {
  issues: ValidationIssue[];
  ids: Set<string>;
} {
  const issues: ValidationIssue[] = [];
  const ids = new Set<string>();
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });

  if (!isObj(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.ingredients)) {
    err('ingredients', 'expected { schemaVersion: 1, ingredients: [...] }');
    return { issues, ids };
  }
  raw.ingredients.forEach((ing: unknown, i) => {
    const where = `ingredients[${i}]`;
    if (!isObj(ing)) return err(where, 'not an object');
    if (!isStr(ing.id) || !SLUG_RE.test(ing.id)) err(where, `bad id "${String(ing.id)}"`);
    else if (ids.has(ing.id)) err(where, `duplicate id "${ing.id}"`);
    else ids.add(ing.id);
    if (!isStr(ing.name_tr)) err(where, 'missing name_tr');
    if (!isStr(ing.name_en)) err(where, 'missing name_en');
    if (!oneOf(INGREDIENT_CATEGORIES, ing.category))
      err(where, `bad category "${String(ing.category)}"`);
    if (!Array.isArray(ing.aliases) || !ing.aliases.every((a) => typeof a === 'string'))
      err(where, 'aliases must be a string array');
    if (typeof ing.isPantryStaple !== 'boolean') err(where, 'isPantryStaple must be boolean');
  });
  return { issues, ids };
}

export function validateRecipe(
  r: unknown,
  where: string,
  ingredientIds: Set<string>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const err = (message: string) => issues.push({ level: 'error', where, message });
  const warn = (message: string) => issues.push({ level: 'warning', where, message });

  if (!isObj(r)) {
    err('not an object');
    return issues;
  }
  for (const k of [
    'id',
    'slug',
    'name_tr',
    'name_en',
    'description_tr',
    'description_en',
    'serving_tr',
    'serving_en',
  ])
    if (!isStr(r[k])) err(`missing or empty "${k}"`);
  if (isStr(r.id) && !SLUG_RE.test(r.id)) err(`id "${r.id}" must be kebab-case ASCII`);
  if (isStr(r.slug) && !SLUG_RE.test(r.slug)) err(`slug "${r.slug}" must be kebab-case ASCII`);

  if (
    !Array.isArray(r.mealType) ||
    r.mealType.length === 0 ||
    !r.mealType.every((m) => oneOf(MEAL_TYPES, m))
  )
    err('mealType must be a non-empty list of known meal types');
  if (!(oneOf(REGIONS, r.region) || r.region === 'Genel'))
    err(`unknown region "${String(r.region)}"`);
  if (
    !Array.isArray(r.season) ||
    r.season.length === 0 ||
    !r.season.every((s) => oneOf(SEASONS, s))
  )
    err('season must be a non-empty list of known seasons');
  if (![1, 2, 3].includes(r.difficulty as number)) err('difficulty must be 1, 2 or 3');
  if (!isNonNegNum(r.prepMin)) err('prepMin must be a number ≥ 0');
  if (!isNonNegNum(r.cookMin)) err('cookMin must be a number ≥ 0');
  if (isNonNegNum(r.prepMin) && isNonNegNum(r.cookMin) && r.prepMin + r.cookMin <= 0)
    err('total time must be positive');
  if (!isPosNum(r.servings) || !Number.isInteger(r.servings))
    err('servings must be a positive integer');
  if (!['light', 'medium', 'heavy'].includes(r.weight as string))
    err('weight must be light|medium|heavy');
  if (!oneOf(MEAT_TYPES, r.meatType)) err(`unknown meatType "${String(r.meatType)}"`);
  if (!['draft', 'reviewed'].includes(r.reviewStatus as string))
    err('reviewStatus must be draft|reviewed');
  if (!(r.imageUrl === null || isStr(r.imageUrl))) err('imageUrl must be null or a string');
  if (!isStrArr(r.tips_tr) || !isStrArr(r.tips_en))
    err('tips_tr and tips_en must be string arrays');
  else if (r.tips_tr.length !== r.tips_en.length)
    warn('tips_tr and tips_en have different lengths');
  if (!Array.isArray(r.tags) || !r.tags.every((t) => typeof t === 'string'))
    err('tags must be a string array');
  if (!Array.isArray(r.pairsWith) || !r.pairsWith.every((t) => typeof t === 'string'))
    err('pairsWith must be a string array');

  // diet consistency
  const diet = r.diet;
  if (
    !isObj(diet) ||
    typeof diet.vegetarian !== 'boolean' ||
    typeof diet.vegan !== 'boolean' ||
    typeof diet.glutenFree !== 'boolean'
  ) {
    err('diet must have boolean vegetarian, vegan, glutenFree');
  } else {
    if (diet.vegan && !diet.vegetarian) err('vegan dishes must also be vegetarian');
    if (diet.vegetarian && r.meatType !== 'yok') err('vegetarian dish cannot have a meatType');
    if (!diet.vegetarian && r.meatType === 'yok') err('non-vegetarian dish needs a meatType');
  }

  // ingredients
  const ingIds = new Set<string>();
  if (!Array.isArray(r.ingredients) || r.ingredients.length === 0) {
    err('ingredients must be a non-empty array');
  } else {
    r.ingredients.forEach((ri: unknown, i) => {
      const w = `ingredients[${i}]`;
      if (!isObj(ri)) return err(`${w} not an object`);
      if (!isStr(ri.ingredientId) || !ingredientIds.has(ri.ingredientId))
        err(`${w} unknown ingredientId "${String(ri.ingredientId)}"`);
      else ingIds.add(ri.ingredientId);
      if (!isPosNum(ri.amount)) err(`${w} amount must be > 0`);
      if (!isStr(ri.unit) || !isKnownUnit(ri.unit)) err(`${w} unknown unit "${String(ri.unit)}"`);
      else {
        const allowed = COUNT_UNIT_ALLOWED[ri.unit];
        if (allowed && isStr(ri.ingredientId) && !allowed.includes(ri.ingredientId))
          err(`${w} unit "${ri.unit}" is not valid for "${ri.ingredientId}"`);
        // suspicious magnitudes, e.g. 500 su bardağı
        const info = UNIT_INFO[ri.unit];
        if (isPosNum(ri.amount) && info.toBase !== null && info.toBase > 1 && ri.amount > 50)
          warn(`${w} ${ri.amount} ${ri.unit} looks too large`);
      }
      if (ri.note !== undefined && typeof ri.note !== 'string') err(`${w} note must be a string`);
      if (ri.optional !== undefined && typeof ri.optional !== 'boolean')
        err(`${w} optional must be boolean`);
    });
  }
  if (isStr(r.mainIngredient) && !ingIds.has(r.mainIngredient))
    err(`mainIngredient "${r.mainIngredient}" is not in the ingredient list`);
  else if (!isStr(r.mainIngredient)) err('missing mainIngredient');

  // steps
  if (!Array.isArray(r.steps) || r.steps.length === 0) {
    err('steps must be a non-empty array');
  } else {
    r.steps.forEach((s: unknown, i) => {
      const w = `steps[${i}]`;
      if (!isObj(s)) return err(`${w} not an object`);
      if (s.order !== i + 1) err(`${w} order should be ${i + 1}`);
      if (!isStr(s.text_tr) || !isStr(s.text_en)) err(`${w} needs text_tr and text_en`);
      if (s.timerSec !== undefined && !(isPosNum(s.timerSec) && Number.isInteger(s.timerSec)))
        err(`${w} timerSec must be a positive integer`);
    });
  }
  return issues;
}

export interface DataValidationResult {
  issues: ValidationIssue[];
  recipeCount: number;
  ingredientCount: number;
  unusedIngredients: string[];
}

/**
 * Validate the ingredient dictionary and every recipe file.
 * `recipeFiles` maps a file name to its parsed JSON.
 */
export function validateData(
  ingredientsRaw: unknown,
  recipeFiles: Record<string, unknown>,
): DataValidationResult {
  const { issues, ids } = validateIngredients(ingredientsRaw);
  const recipeIds = new Set<string>();
  const slugs = new Set<string>();
  const used = new Set<string>();
  const pairs: { where: string; target: string }[] = [];

  for (const [file, raw] of Object.entries(recipeFiles)) {
    if (!isObj(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.recipes)) {
      issues.push({
        level: 'error',
        where: file,
        message: 'expected { schemaVersion: 1, recipes: [...] }',
      });
      continue;
    }
    raw.recipes.forEach((r: unknown, i) => {
      const id = isObj(r) && isStr(r.id) ? r.id : `#${i}`;
      const where = `${file} › ${id}`;
      const recipeIssues = validateRecipe(r, where, ids);
      issues.push(...recipeIssues);
      if (!isObj(r)) return;
      if (isStr(r.id)) {
        if (recipeIds.has(r.id))
          issues.push({ level: 'error', where, message: `duplicate recipe id "${r.id}"` });
        recipeIds.add(r.id);
      }
      if (isStr(r.slug)) {
        if (slugs.has(r.slug))
          issues.push({ level: 'error', where, message: `duplicate slug "${r.slug}"` });
        slugs.add(r.slug);
      }
      if (Array.isArray(r.ingredients))
        r.ingredients.forEach(
          (ri) => isObj(ri) && isStr(ri.ingredientId) && used.add(ri.ingredientId),
        );
      if (Array.isArray(r.pairsWith))
        r.pairsWith.forEach((p) => isStr(p) && pairs.push({ where, target: p }));
    });
  }

  for (const p of pairs)
    if (!recipeIds.has(p.target))
      issues.push({
        level: 'error',
        where: p.where,
        message: `pairsWith references unknown recipe "${p.target}"`,
      });

  const unusedIngredients = [...ids].filter((id) => !used.has(id));
  return { issues, recipeCount: recipeIds.size, ingredientCount: ids.size, unusedIngredients };
}

/** Checks the produce calendar: known fresh ingredients, months 1–12, no duplicates. */
export function validateProduce(raw: unknown, ingredients: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });
  if (!isObj(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.produce)) {
    err('produce', 'expected { schemaVersion: 1, produce: [...] }');
    return issues;
  }
  const dict = new Map<string, Obj>();
  if (isObj(ingredients) && Array.isArray(ingredients.ingredients))
    for (const ing of ingredients.ingredients)
      if (isObj(ing) && isStr(ing.id)) dict.set(ing.id, ing);
  const seen = new Set<string>();
  raw.produce.forEach((p: unknown, i) => {
    const where = `produce[${i}]`;
    if (!isObj(p)) return err(where, 'not an object');
    const id = p.ingredientId;
    if (!isStr(id) || !dict.has(id)) err(where, `unknown ingredient "${String(id)}"`);
    else {
      if (seen.has(id)) err(where, `duplicate ingredient "${id}"`);
      seen.add(id);
      if (dict.get(id)!.isPantryStaple === true) err(where, `"${id}" is a pantry staple`);
    }
    const months = p.months;
    if (
      !Array.isArray(months) ||
      months.length === 0 ||
      months.length >= 12 ||
      !months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12) ||
      new Set(months).size !== months.length
    )
      err(where, 'months must be 1–11 distinct whole numbers from 1 to 12');
  });
  return issues;
}
