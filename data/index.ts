import type { ProduceCalendar } from '../src/engine/season';
import type { Ingredient, IngredientFile, ProduceFile, Recipe, RecipeFile } from '../src/types';

import ingredientsFile from './ingredients.v1.json';
import produceFile from './produce.v1.json';
import anaYemek from './recipes/v1/ana-yemek.json';
import corba from './recipes/v1/corba.json';
import hamurIsi from './recipes/v1/hamur-isi.json';
import kahvalti from './recipes/v1/kahvalti.json';
import mezeSalata from './recipes/v1/meze-salata.json';
import pilavMakarna from './recipes/v1/pilav-makarna.json';
import tatli from './recipes/v1/tatli.json';
import zeytinyagli from './recipes/v1/zeytinyagli.json';

/** Every recipe file, in display order. Add new files here (the validator reads the folder directly). */
export const RECIPE_FILES = [
  kahvalti,
  corba,
  anaYemek,
  zeytinyagli,
  pilavMakarna,
  mezeSalata,
  hamurIsi,
  tatli,
] as unknown as RecipeFile[];

export const RECIPES: Recipe[] = RECIPE_FILES.flatMap((f) => f.recipes);
export const INGREDIENTS: Ingredient[] = (ingredientsFile as unknown as IngredientFile).ingredients;

export const RECIPES_BY_ID: ReadonlyMap<string, Recipe> = new Map(RECIPES.map((r) => [r.id, r]));
export const INGREDIENTS_BY_ID: ReadonlyMap<string, Ingredient> = new Map(
  INGREDIENTS.map((i) => [i.id, i]),
);

/** Fresh ingredient id → months it is in season (data/produce.v1.json). */
export const PRODUCE: ProduceCalendar = new Map(
  (produceFile as ProduceFile).produce.map((p) => [p.ingredientId, p.months]),
);
