const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { readBundleFromDir } = require('../src/main/bundle');
const { validateData } = require('../src/core/dataSchema');

const bundle = readBundleFromDir(path.join(__dirname, '..', 'data'));

test('shipped data passes validation', () => {
  assert.deepStrictEqual(validateData(bundle), { ok: true, errors: [] });
});
test('collections, recipes and neighbors are populated', () => {
  assert.ok(bundle.collections.fish.length >= 130);
  assert.ok(bundle.collections.bugs.length >= 90);
  assert.ok(bundle.recipes.length >= 150);
  assert.ok(bundle.neighbors.length >= 17);
});
test('every entry is cross-checked or says it is not', () => {
  for (const e of [...bundle.collections.fish, ...bundle.collections.bugs, ...bundle.recipes]) assert.ok(e.sources >= 1, e.id);
  const fish2 = bundle.collections.fish.filter((f) => f.sources >= 2).length;
  assert.ok(fish2 / bundle.collections.fish.length > 0.8, 'most fish confirmed by two sources');
});
test('fields use the known vocabulary', () => {
  for (const e of [...bundle.collections.fish, ...bundle.collections.bugs]) {
    assert.ok(['any', 'day', 'night'].includes(e.time), e.id);
    assert.ok(['any', 'rain', 'snow'].includes(e.weather), e.id);
    for (const s of e.seasons) assert.ok(['spring', 'summer', 'autumn', 'winter'].includes(s), e.id + ' ' + s);
  }
  for (const r of bundle.recipes) assert.ok(['pot', 'oven', 'blender'].includes(r.tool), r.id);
});
test('ids are unique and prefixed', () => {
  const all = [...bundle.ingredients, ...bundle.neighbors, ...Object.values(bundle.collections).flat(), ...bundle.recipes].map((e) => e.id);
  assert.strictEqual(new Set(all).size, all.length);
  assert.ok(all.every((id) => /^(fish|bug|ing|npc|dish)-[a-z0-9-]+$/.test(id)));
});
test('neighbor loved dishes link to real recipes', () => {
  const ids = new Set(bundle.recipes.map((r) => r.id));
  for (const n of bundle.neighbors) for (const l of n.loves) if (l.dish) assert.ok(ids.has(l.dish), l.dish);
});
