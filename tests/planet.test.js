const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const P = require('../src/core/planet');
const { readBundleFromDir } = require('../src/main/bundle');
const data = readBundleFromDir(path.join(__dirname, '..', 'data'));

test('server clock follows the UTC offset and day/night window', () => {
  const t = Date.parse('2026-12-08T00:30:00Z');
  const asia = P.serverClock(t, 8, data.game);
  assert.deepStrictEqual([asia.hour, asia.minute, asia.isDay], [8, 30, true]);
  const am = P.serverClock(t, -5, data.game);
  assert.deepStrictEqual([am.hour, am.isDay, am.date], [19, false, 7]);
});

test('isOut checks time, season and weather; unknowns never exclude', () => {
  const night = { time: 'night', seasons: ['winter'], weather: 'snow' };
  assert.strictEqual(P.isOut(night, { isDay: true }), false);
  assert.strictEqual(P.isOut(night, { isDay: false, season: 'winter', weather: 'snow' }), true);
  assert.strictEqual(P.isOut(night, { isDay: false, season: 'summer' }), false);
  assert.strictEqual(P.isOut(night, { isDay: false, weather: 'rain' }), false);
  assert.strictEqual(P.isOut(night, {}), true);
  assert.strictEqual(P.isOut({ time: 'any', seasons: [], weather: 'any' }, { isDay: true, season: 'summer', weather: 'rain' }), true);
});

test('ingredients climb to their categories', () => {
  const byId = new Map(data.ingredients.map((i) => [i.id, i]));
  const a = P.ancestry('ing-apple', byId);
  for (const x of ['ing-apple', 'ing-fruit', 'ing-plant']) assert.ok(a.has(x), x);
  assert.ok(P.ancestry('ing-crab', byId).has('ing-animal'));
});

test('cookable finds real dishes from what you have', () => {
  const r = P.cookable(data.recipes, ['ing-apple', 'ing-strawberry'], data.ingredients).map((x) => x.recipe.names.en);
  assert.ok(r.includes('Aromatic Fruit Tea'), 'two fruits make Aromatic Fruit Tea');
  assert.ok(!r.includes('Mushroom Soup'));
  const almost = P.cookable(data.recipes, ['ing-mushroom'], data.ingredients, { maxMissing: 1 });
  assert.ok(almost.some((x) => x.recipe.names.en === 'Mushroom & Fish Broth' && x.missing.length === 1));
  const ovens = P.cookable(data.recipes, ['ing-potato', 'ing-tomato'], data.ingredients, { tool: 'oven' });
  assert.ok(ovens.every((x) => x.recipe.tool === 'oven') && ovens.some((x) => x.recipe.names.en === 'Tomato Potato Cakes'));
});

test('shopping list merges the same slot across dishes', () => {
  const tea = data.recipes.find((r) => r.names.en === 'Aromatic Fruit Tea');
  const juice = data.recipes.find((r) => r.names.en === 'Dazzling Juice');
  const list = P.shoppingList(data.recipes, [{ id: tea.id, qty: 2 }, { id: juice.id, qty: 1 }]);
  assert.deepStrictEqual(list, [{ any: ['ing-fruit'], grade: null, qty: 6 }]);
});

test('birthdays count days on the server calendar and wrap the year', () => {
  const ppl = [{ id: 'a', birthday: '12-08' }, { id: 'b', birthday: '01-02' }, { id: 'c', birthday: '12-01' }];
  const r = P.upcomingBirthdays(ppl, { year: 2026, month: 12, date: 8 });
  assert.deepStrictEqual(r.map((x) => [x.person.id, x.days]), [['a', 0], ['b', 25], ['c', 358]]);
});
