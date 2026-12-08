const test = require('node:test');
const assert = require('node:assert');
const { validateData, SCHEMA_VERSION } = require('../src/core/dataSchema');

const good = () => ({
  manifest: { schema: SCHEMA_VERSION, dataVersion: 1 },
  game: { resetHour: 6 },
  collections: { fish: [{ id: 'fish-a', names: { en: 'Carp' } }] },
  ingredients: [{ id: 'ing-fruit', names: { en: 'Fruit' } }],
  neighbors: [{ id: 'npc-a', names: { en: 'A' } }],
  recipes: [{ id: 'dish-a', names: { en: 'Tea' }, ingredients: [{ qty: 2, any: ['ing-fruit'] }] }],
});

test('valid bundle passes', () => assert.deepStrictEqual(validateData(good()), { ok: true, errors: [] }));
test('rejects duplicate ids', () => { const d = good(); d.neighbors.push({ id: 'fish-a', names: { en: 'x' } }); assert.strictEqual(validateData(d).ok, false); });
test('rejects missing en name', () => { const d = good(); d.ingredients[0].names = { ko: 'x' }; assert.strictEqual(validateData(d).ok, false); });
test('rejects newer schema', () => { const d = good(); d.manifest.schema = SCHEMA_VERSION + 1; assert.match(validateData(d).errors[0], /schema/); });
test('rejects unknown or empty recipe slots', () => {
  const d = good(); d.recipes[0].ingredients[0].any = ['ing-ghost']; assert.strictEqual(validateData(d).ok, false);
  const e = good(); e.recipes[0].ingredients[0].any = []; assert.strictEqual(validateData(e).ok, false);
});
