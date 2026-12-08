'use strict';
HBUI.views.today = async function today(el, ctx) {
  const { t, data } = ctx;
  const cfg = await ctx.resetCfg();
  const clock = await ctx.clock();
  const checks = await ctx.get('taskChecks', {});       // { id: checkedAtMs }
  const custom = await ctx.get('customTasks', []);      // [{id,text}]
  const hidden = await ctx.get('hiddenTasks', {});      // { id: true } built-in tasks the player turned off
  const caught = await ctx.get('caught', {});
  let timers = await ctx.get('timers', []);

  const isDone = (id) => (checks[id] || 0) >= HB.lastReset(Date.now(), cfg);
  const fmt = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    const hh = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return hh ? `${hh}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  };

  // ----- daily list -----
  const listBox = h('div', { class: 'panel' }), countEl = h('span', { class: 'muted' }), barEl = h('i');
  const customIn = h('input', { type: 'text', class: 'grow', placeholder: t('today.addPh'), onkeydown: (e) => { if (e.key === 'Enter') addCustom(); } });
  function addCustom() {
    const v = customIn.value.trim(); if (!v) return;
    custom.push({ id: 'c-' + Date.now(), text: v }); ctx.set('customTasks', custom); customIn.value = ''; drawList();
  }
  function drawList() {
    const rows = [...data.dailyTasks.tasks.filter((x) => !hidden[x.id]).map((x) => ({ id: x.id, text: ctx.name(x.names), builtin: true })),
      ...custom.map((c) => ({ id: c.id, text: c.text, builtin: false }))];
    const doneN = rows.filter((r) => isDone(r.id)).length;
    countEl.textContent = `${doneN}/${rows.length}`;
    barEl.style.width = rows.length ? `${(doneN / rows.length) * 100}%` : '0';
    clear(listBox).append(...[...rows.map((r) => h('div', { class: 'li' + (isDone(r.id) ? ' done' : '') },
      h('input', { type: 'checkbox', class: 'check', checked: isDone(r.id), 'aria-label': r.text, onchange: (e) => {
        if (e.target.checked) checks[r.id] = Date.now(); else delete checks[r.id];
        ctx.set('taskChecks', checks); drawList();
      } }),
      h('div', { class: 'grow title' }, r.text),
      h('button', { class: 'btn small ghost', title: t('today.remove'), 'aria-label': t('today.remove'), onclick: () => {
        if (r.builtin) { hidden[r.id] = true; ctx.set('hiddenTasks', hidden); }
        else { custom.splice(custom.findIndex((c) => c.id === r.id), 1); ctx.set('customTasks', custom); }
        drawList();
      } }, '×'))),
    h('div', { class: 'row', style: 'padding:8px 0 6px' }, customIn, h('button', { class: 'btn small', onclick: addCustom }, t('common.add'))),
    Object.keys(hidden).length ? h('button', { class: 'btn small ghost', style: 'margin:0 0 6px -6px', onclick: () => { for (const k of Object.keys(hidden)) delete hidden[k]; ctx.set('hiddenTasks', hidden); drawList(); } }, t('today.restore')) : null].filter(Boolean));
  }

  // ----- birthdays (next 14 days on the server calendar) -----
  const soon = HB.upcomingBirthdays(data.neighbors, clock).filter((b) => b.days <= 14);
  const bdays = h('div', { class: 'panel' }, soon.length ? soon.map((b) => h('div', { class: 'li clickable', onclick: () => ctx.go('neighbors') },
    h('div', { class: 'grow' }, h('div', { class: 'title' }, ctx.name(b.person.names)), h('div', { class: 'meta' }, ctx.name(b.person.roles || {}))),
    h('span', { class: 'dday' + (b.days === 0 ? ' today' : '') }, b.days === 0 ? t('today.bdayToday') : t('today.bdayIn', { n: b.days })))) : h('div', { class: 'empty' }, t('today.noBday')));

  // ----- out right now (time of day only; season and weather are the player's to pick in the field guide) -----
  const out = (list) => list.filter((e) => HB.isOut(e, { isDay: clock.isDay }) && !caught[e.id]).length;
  const nowBox = h('div', { class: 'panel' },
    h('div', { class: 'li clickable', onclick: () => ctx.go('collection') }, h('div', { class: 'grow title' }, t('today.fishNow')), h('div', { class: 'end' }, h('b', null, String(out(data.collections.fish))), t('today.notCaught'))),
    h('div', { class: 'li clickable', onclick: () => ctx.go('collection') }, h('div', { class: 'grow title' }, t('today.bugsNow')), h('div', { class: 'end' }, h('b', null, String(out(data.collections.bugs))), t('today.notCaught'))));

  // ----- timers -----
  const timerBox = h('div');
  const nameIn = h('input', { type: 'text', class: 'grow', placeholder: t('today.timerPh') });
  const minIn = h('input', { type: 'number', min: 1, max: 999, value: 30, style: 'width:64px', 'aria-label': t('today.minutes') });
  function drawTimers() {
    clear(timerBox).append(...timers.map((tm) => h('div', { class: 'li' }, h('div', { class: 'grow title' }, tm.label),
      h('b', { 'data-end': tm.endsAtMs }, fmt(tm.endsAtMs - Date.now())),
      h('button', { class: 'btn small ghost', 'aria-label': t('today.remove'), onclick: () => { timers = timers.filter((x) => x.id !== tm.id); ctx.set('timers', timers); drawTimers(); } }, '×'))));
  }

  el.append(
    h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('today.daily')), countEl), h('div', { class: 'bar', style: 'margin:0 2px 8px' }, barEl), listBox),
    h('section', { class: 'sec' }, h('h2', null, t('today.now')), nowBox),
    h('section', { class: 'sec' }, h('h2', null, t('today.birthdays')), bdays),
    h('section', { class: 'sec' }, h('h2', null, t('today.timers')), h('div', { class: 'panel' }, timerBox,
      h('div', { class: 'row', style: 'padding:8px 0 6px' }, nameIn, minIn, h('span', { class: 'muted' }, t('today.min')),
        h('button', { class: 'btn small primary', onclick: () => {
          const mins = Math.max(1, Math.min(999, +minIn.value || 1));
          timers.push(HB.startTimer('t-' + Date.now(), nameIn.value.trim() || t('today.timerDefault', { n: mins }), mins * 60000, Date.now()));
          ctx.set('timers', timers); nameIn.value = ''; drawTimers();
        } }, t('today.start'))))));
  drawList(); drawTimers();

  const tick = setInterval(() => {
    const now = Date.now();
    for (const tm of HB.dueTimers(timers, now)) {
      ctx.toast(t('today.timerDone', { label: tm.label }), 5000); ctx.beep();
      try { new Notification(t('app.title'), { body: t('today.timerDone', { label: tm.label }), silent: true }); } catch { /* optional */ }
      timers = timers.filter((x) => x.id !== tm.id); ctx.set('timers', timers); drawTimers();
    }
    timerBox.querySelectorAll('b[data-end]').forEach((b) => { b.textContent = fmt(+b.dataset.end - now); });
  }, 1000);
  return () => clearInterval(tick);
};
