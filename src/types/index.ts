export const MEAL_TYPES = [
  'kahvalti',
  'corba',
  'ana-yemek',
  'zeytinyagli',
  'pilav-makarna',
  'meze-salata',
  'hamur-isi',
  'tatli',
] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const REGIONS = [
  'Ege',
  'Karadeniz',
  'Güneydoğu',
  'İç Anadolu',
  'Marmara',
  'Akdeniz',
  'Doğu Anadolu',
] as const;
export type Region = (typeof REGIONS)[number] | 'Genel';

export const SEASONS = ['ilkbahar', 'yaz', 'sonbahar', 'kis'] as const;
export type Season = (typeof SEASONS)[number];

export const MEAT_TYPES = ['dana', 'kuzu', 'tavuk', 'balik', 'kiyma', 'yok'] as const;
export type MeatType = (typeof MEAT_TYPES)[number];

export const UNITS = [
  'gr',
  'kg',
  'ml',
  'lt',
  'su bardağı',
  'çay bardağı',
  'yemek kaşığı',
  'tatlı kaşığı',
  'çay kaşığı',
  'adet',
  'diş',
  'demet',
  'tutam',
  'dilim',
  'paket',
] as const;
export type Unit = (typeof UNITS)[number];

export type Difficulty = 1 | 2 | 3;
export type Weight = 'light' | 'medium' | 'heavy';

export const INGREDIENT_CATEGORIES = [
  'sebze',
  'meyve',
  'et',
  'balik',
  'sut-urunleri',
  'bakliyat',
  'tahil',
  'baharat',
  'yag',
  'kuruyemis',
  'diger',
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export interface Ingredient {
  id: string;
  name_tr: string;
  name_en: string;
  category: IngredientCategory;
  aliases: string[];
  isPantryStaple: boolean;
}

export interface RecipeIngredient {
  ingredientId: string;
  amount: number;
  unit: Unit;
  note?: string;
  optional?: boolean;
}

export interface RecipeStep {
  order: number;
  text_tr: string;
  text_en: string;
  timerSec?: number;
}

export interface Recipe {
  id: string;
  slug: string;
  name_tr: string;
  name_en: string;
  description_tr: string;
  description_en: string;
  mealType: MealType[];
  region: Region;
  season: Season[];
  difficulty: Difficulty;
  prepMin: number;
  cookMin: number;
  servings: number;
  diet: { vegetarian: boolean; vegan: boolean; glutenFree: boolean };
  meatType: MeatType;
  /** Ingredient used for menu variety checks ("no repeated main ingredient"). */
  mainIngredient: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tips_tr: string[];
  tips_en: string[];
  serving_tr: string;
  serving_en: string;
  pairsWith: string[];
  weight: Weight;
  tags: string[];
  imageUrl: string | null;
  reviewStatus: 'draft' | 'reviewed';
}

export interface RecipeFile {
  schemaVersion: 1;
  recipes: Recipe[];
}

export interface IngredientFile {
  schemaVersion: 1;
  ingredients: Ingredient[];
}

export type TimeFilter = 15 | 30 | 60 | 'over60';
export type DietFilter = 'vegetarian' | 'vegan';

export interface Filters {
  mealTypes: MealType[];
  maxTime: TimeFilter | null;
  difficulty: Difficulty | null;
  diet: DietFilter | null;
  meatTypes: MeatType[];
  regions: Region[];
  seasons: Season[];
}

export const EMPTY_FILTERS: Filters = {
  mealTypes: [],
  maxTime: null,
  difficulty: null,
  diet: null,
  meatTypes: [],
  regions: [],
  seasons: [],
};

export interface CookedEntry {
  recipeId: string;
  /** epoch ms */
  at: number;
  rating?: 1 | 2 | 3 | 4 | 5;
}

export interface ShoppingItem {
  id: string;
  ingredientId: string;
  amount: number | null;
  unit: Unit | null;
  checked: boolean;
  /** recipe ids that contributed to this line */
  sources: string[];
}

/** Months (1 = January … 12 = December) when a fresh ingredient is in season in Türkiye. */
export interface ProduceEntry {
  ingredientId: string;
  months: number[];
}

export interface ProduceFile {
  schemaVersion: 1;
  produce: ProduceEntry[];
}
