'use strict';
// Runs inside the Electron main process (see scripts/run-e2e.sh). Drives the real UI and asserts on results.
const assert = require('node:assert');

module.exports = async function e2e({ win, store, reload, setClickThrough }) {
  const wc = win.webContents;
  const errors = [];
  wc.on('console-message', (e) => { if (e.level === 'error') errors.push(e.message); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => wc.executeJavaScript(`(async()=>{${code}})()`);
  const waitFor = async (code, ms = 8000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await js(`return !!(${code})`)) return; await wait(100); }
    throw new Error('timeout waiting for: ' + code);
  };
  const tab = async (i) => { await js(`document.querySelectorAll('.dock button')[${i}].click()`); await wait(400); };
  const btn = (text) => js(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}).click()`);
  const step = (n) => console.log('  ✓', n);

  // 1. boot in English
  await waitFor("document.querySelector('.dock')");
  store.set('lang', 'en'); store.set('server', 'america'); store.set('tab', 'today');
  await reload(); await waitFor("document.querySelector('.dock')");
  assert.strictEqual(await js("return document.querySelectorAll('.dock button').length"), 5);
  assert.match(await js("return document.querySelector('.sky .name').textContent"), /Petit Planet Buddy/);
  assert.match(await js("return document.querySelector('.clock .time').textContent"), /^\d\d:\d\d$/);
  assert.match(await js("return document.querySelector('.clock').textContent"), /America/);
  step('boots with sky clock and 5 tabs');

  // 2. today: check a task, custom task, hide/restore, timer, persistence
  await js("document.querySelector('.panel .check').click()"); await wait(300);
  assert.strictEqual(Object.keys(store.get('taskChecks', {})).length, 1);
  await js("const i=document.querySelector('input[placeholder^=\"Add your own\"]');i.value='Feed the cat';"); await btn('Add'); await wait(300);
  assert.ok(await js("return document.body.textContent.includes('Feed the cat')"));
  await js("document.querySelectorAll('.panel .li')[1].querySelector('button').click()"); await wait(300);
  assert.strictEqual(Object.keys(store.get('hiddenTasks', {})).length, 1);
  await btn('Show hidden items'); await wait(300);
  assert.strictEqual(Object.keys(store.get('hiddenTasks', {})).length, 0);
  await btn('Start'); await wait(300);
  assert.strictEqual(store.get('timers', []).length, 1);
  await reload(); await waitFor("document.querySelector('.dock')");
  assert.ok(await js("return document.querySelector('.li.done')"), 'checked task survives reload');
  step('today: tasks, custom to-do, hide/restore, timer, persistence');

  // 3. field guide: filters and catching
  await tab(1);
  const total = await js("return document.querySelectorAll('.content .panel .li').length");
  assert.ok(total > 30, 'fish list renders (' + total + ')');
  await js("const s=document.querySelector('input.search');s.value='zzzz-nothing';s.dispatchEvent(new Event('input'))"); await wait(200);
  assert.ok(await js("return document.body.textContent.includes('Nothing matches')"));
  await js("const s=document.querySelector('input.search');s.value='';s.dispatchEvent(new Event('input'))"); await wait(200);
  await js("document.querySelector('.content .panel .check').click()"); await wait(300);
  assert.strictEqual(Object.keys(store.get('caught', {})).length, 1);
  await btn('Bugs'); await wait(300);
  assert.ok(await js("return document.querySelectorAll('.content .panel .li').length") > 30);
  step('guide: search, catch, bugs tab');

  // 4. cooking: pick ingredients → recipes appear → shopping list
  await tab(2);
  assert.ok(await js("return document.body.textContent.includes('Tap what you have')"));
  for (const name of ['Rice', 'Egg', 'Milk', 'Wheat', 'Apple']) {
    await js(`[...document.querySelectorAll('.tag.btn')].find(b=>b.textContent===${JSON.stringify(name)}).click()`); await wait(150);
  }
  assert.strictEqual(store.get('cooking').have.length, 5);
  const ready = await js("return +[...document.querySelectorAll('.content h2')].find(h=>h.textContent.startsWith('Ready')).querySelector('.muted').textContent");
  const almost = await js("return document.body.textContent.includes('One short')");
  assert.ok(ready > 0 || almost, 'some recipes match the picked ingredients');
  await js("[...document.querySelectorAll('.content .panel .li')].find(l=>l.querySelector('.check'))?.querySelector('button.btn.small').click()"); await wait(300);
  assert.strictEqual(store.get('cooking').cart.length, 1);
  await js("[...document.querySelectorAll('.seg button')][2].click()"); await wait(300);
  assert.ok(await js("return document.querySelectorAll('.content .panel')[1].querySelectorAll('.li').length") >= 1, 'shopping list has ingredients');
  step(`cooking: ${ready} ready, cart and shopping list`);

  // 5. neighbors: open a card, set bond, daily checks
  await tab(3);
  assert.ok(await js("return document.querySelectorAll('.npc').length") >= 10);
  await js("document.querySelector('.npc .head').click()"); await wait(300);
  assert.match(await js("return document.querySelector('.npc .more > .muted').textContent"), /Lv 3: Move in/);
  await js("document.querySelectorAll('.npc .bond button')[4].click()"); await wait(300);
  assert.ok(Object.values(store.get('npc').bond).includes(5));
  await js("document.querySelector('.npc .mini .check').click()"); await wait(300);
  assert.strictEqual(Object.keys(store.get('npc').chat).length, 1);
  step('neighbors: details, bond level, chat check');

  // 6. settings: server and language switch
  await tab(4);
  await btn('Asia UTC+8'); await wait(500);
  assert.strictEqual(store.get('server'), 'asia');
  assert.match(await js("return document.querySelector('.clock').textContent"), /Asia/);
  await btn('한국어'); await wait(500);
  assert.match(await js("return document.querySelector('.sky .name').textContent"), /쁘띠플래닛/);
  await btn('English'); await wait(500);
  step('settings: server and language');

  // 7. click-through and collapse
  setClickThrough(true); await wait(200);
  assert.ok(await js("return document.body.classList.contains('clickthrough')"));
  setClickThrough(false);
  await js("document.querySelector('.sky .icon-btn').click()"); await wait(300);
  assert.ok(await js("return document.body.classList.contains('collapsed')"));
  await js("document.querySelector('.pill img').click()"); await wait(300);
  step('click-through and collapse');

  assert.deepStrictEqual(errors, [], 'no renderer errors');
  console.log('E2E PASSED');
};
