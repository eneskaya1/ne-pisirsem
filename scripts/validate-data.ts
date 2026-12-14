/**
 * Validates the bundled recipe data.
 *   npm run validate:data
 * Exits with code 1 when any error is found. Warnings are printed but do not fail.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

import { validateData, validateProduce } from '../src/engine/validateData';

const root = join(__dirname, '..');
const dataDir = join(root, 'data');
const recipeDir = join(dataDir, 'recipes');

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`✖ ${relative(root, path)}: invalid JSON (${(e as Error).message})`);
    process.exit(1);
  }
}

const recipeFiles: Record<string, unknown> = {};
for (const version of readdirSync(recipeDir)) {
  for (const file of readdirSync(join(recipeDir, version)).filter((f) => f.endsWith('.json'))) {
    recipeFiles[`${version}/${file}`] = readJson(join(recipeDir, version, file));
  }
}

// Every recipe file on disk must also be registered in data/index.ts, or the app won't ship it.
const loaderSource = readFileSync(join(dataDir, 'index.ts'), 'utf8');
const notLoaded = Object.keys(recipeFiles).filter((f) => !loaderSource.includes(`./recipes/${f}`));

const result = validateData(readJson(join(dataDir, 'ingredients.v1.json')), recipeFiles);
const produceIssues = validateProduce(
  readJson(join(dataDir, 'produce.v1.json')),
  readJson(join(dataDir, 'ingredients.v1.json')),
);
const errors = [...result.issues, ...produceIssues].filter((i) => i.level === 'error');
const warnings = result.issues.filter((i) => i.level === 'warning');

for (const f of notLoaded)
  errors.push({ level: 'error', where: f, message: 'file is not imported in data/index.ts' });

for (const w of warnings) console.warn(`⚠ ${w.where}: ${w.message}`);
for (const e of errors) console.error(`✖ ${e.where}: ${e.message}`);
if (result.unusedIngredients.length)
  console.log(`ℹ ingredients not used by any recipe yet: ${result.unusedIngredients.join(', ')}`);

console.log(
  `\n${result.recipeCount} recipes, ${result.ingredientCount} ingredients · ${errors.length} errors, ${warnings.length} warnings`,
);
process.exit(errors.length ? 1 : 0);
