#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --check apps/pages/site/app.js
node --check apps/pages/site/search.mjs
node --check apps/pages/site/corpus.mjs
node --test apps/pages/test/*.test.mjs
mkdir -p docs/assets
cp apps/pages/site/index.html docs/index.html
cp apps/pages/site/styles.css docs/styles.css
cp apps/pages/site/app.js docs/app.js
cp apps/pages/site/search.mjs docs/search.mjs
cp apps/pages/site/corpus.mjs docs/corpus.mjs
cp apps/pages/site/manus-routes.json docs/manus-routes.json
cp -a apps/pages/site/assets/. docs/assets/
printf '' > docs/.nojekyll
node scripts/check-pages.mjs
printf '\nStatic GitHub Pages files are ready in docs/.\n'
