'use strict';
(function () {
// Pure game helpers: server clock, "out now" checks, ingredient matching, birthdays.
const HOUR = 3600000, DAY = 86400000;

// Server wall clock for a UTC offset in hours.
function serverClock(nowMs, utcOffset, game = {}) {
  const d = new Date(nowMs + utcOffset * HOUR);
  const hour = d.getUTCHours(), minute = d.getUTCMinutes();
  const dayStart = game.dayStart ?? 6, nightStart = game.nightStart ?? 18;
  const isDay = hour >= dayStart && hour < nightStart;
  return { hour, minute, isDay, month: d.getUTCMonth() + 1, date: d.getUTCDate(), year: d.getUTCFullYear() };
}

// Can this fish/bug appear under the given conditions? Unknown conditions (null) never exclude.
function isOut(entry, { isDay = null, season = null, weather = null } = {}) {
  if (isDay != null && entry.time !== 'any' && (entry.time === 'day') !== isDay) return false;
  if (season && entry.seasons && entry.seasons.length && !entry.seasons.includes(season)) return false;
  if (weather && entry.weather && entry.weather !== 'any' && entry.weather !== weather) return false;
  return true;
}

// Every category an ingredient belongs to, itself included (apple -> apple, fruit, plant).
const PLANT = new Set(['ing-fruit', 'ing-vegetable', 'ing-grain', 'ing-mushroom', 'ing-flower', 'ing-bamboo-shoot']);
const ANIMAL = new Set(['ing-meat', 'ing-egg', 'ing-milk', 'ing-fish', 'ing-seafood']);
function ancestry(id, byId) {
  const out = new Set();
  let cur = byId.get(id);
  let guard = 0;
  while (cur && guard++ < 8) { out.add(cur.id); cur = cur.parent ? byId.get(cur.parent) : null; }
  for (const x of [...out]) {
    if (PLANT.has(x)) out.add('ing-plant');
    if (ANIMAL.has(x)) out.add('ing-animal');
  }
  return out;
}

// Does any ingredient the player has fit this recipe slot?
function slotFilledBy(slot, haveIds, byId) {
  for (const h of haveIds) {
    const anc = ancestry(h, byId);
    if (slot.any.some((a) => anc.has(a))) return h;
  }
  return null;
}

// Recipes whose every slot is filled by something the player has. Returns [{recipe, missing}] sorted by fewest missing.
function cookable(recipes, haveIds, ingredients, { maxMissing = 0, tool = null } = {}) {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  const have = [...haveIds];
  const out = [];
  for (const r of recipes) {
    if (tool && r.tool !== tool) continue;
    const missing = r.ingredients.filter((s) => !slotFilledBy(s, have, byId));
    if (missing.length <= maxMissing) out.push({ recipe: r, missing });
  }
  return out.sort((a, b) => a.missing.length - b.missing.length || a.recipe.ingredients.length - b.recipe.ingredients.length);
}

// Merge the slots of several dishes into a shopping list keyed by what the slot asks for.
function shoppingList(recipes, selection) {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const totals = new Map();
  for (const { id, qty } of selection) {
    const r = byId.get(id); if (!r) continue;
    for (const s of r.ingredients) {
      const key = s.any.join('|') + (s.grade ? '#' + s.grade : '');
      const cur = totals.get(key) || { any: s.any, grade: s.grade || null, qty: 0 };
      cur.qty += s.qty * qty;
      totals.set(key, cur);
    }
  }
  return [...totals.values()].sort((a, b) => b.qty - a.qty);
}

// Days until each birthday ("MM-DD"), counted on the server's calendar. 0 = today.
function upcomingBirthdays(people, clock) {
  const today = Date.UTC(clock.year, clock.month - 1, clock.date);
  return people.filter((p) => p.birthday).map((p) => {
    const [m, d] = p.birthday.split('-').map(Number);
    let t = Date.UTC(clock.year, m - 1, d);
    if (t < today) t = Date.UTC(clock.year + 1, m - 1, d);
    return { person: p, days: Math.round((t - today) / DAY) };
  }).sort((a, b) => a.days - b.days);
}

Object.assign(typeof module !== 'undefined' ? module.exports : (globalThis.HB = globalThis.HB || {}),
  { serverClock, isOut, ancestry, slotFilledBy, cookable, shoppingList, upcomingBirthdays });
})();
