'use strict';
const fs = require('fs');
const path = require('path');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// Reads the whole data/ folder into one bundle object.
function readBundleFromDir(dir) {
  const bundle = {
    manifest: readJson(path.join(dir, 'manifest.json')),
    game: readJson(path.join(dir, 'game.json')),
    recipes: readJson(path.join(dir, 'recipes.json')),
    ingredients: readJson(path.join(dir, 'ingredients.json')),
    neighbors: readJson(path.join(dir, 'neighbors.json')),
    dailyTasks: readJson(path.join(dir, 'daily-tasks.json')),
    collections: {},
    i18n: {},
  };
  const cdir = path.join(dir, 'collection');
  for (const f of fs.readdirSync(cdir).filter((x) => x.endsWith('.json')).sort()) {
    bundle.collections[f.replace(/\.json$/, '')] = readJson(path.join(cdir, f));
  }
  const idir = path.join(dir, 'i18n');
  for (const f of fs.readdirSync(idir).filter((x) => x.endsWith('.json'))) {
    bundle.i18n[f.replace(/\.json$/, '')] = readJson(path.join(idir, f));
  }
  return bundle;
}
module.exports = { readBundleFromDir };
