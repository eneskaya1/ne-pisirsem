// After `expo export -p web`: make dist/ ready for GitHub Pages.
// - 404.html = index.html, so deep links (e.g. /ne-pisirsem/recipe/manti) load the app on refresh.
// - .nojekyll, so GitHub Pages keeps the `_expo/` folder (Jekyll drops folders starting with "_").
import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('dist/ ready for GitHub Pages (404.html, .nojekyll)');
