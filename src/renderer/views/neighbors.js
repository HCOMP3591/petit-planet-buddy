'use strict';
HBUI.views.neighbors = async function neighbors(el, ctx) {
  const { t, data } = ctx;
  const cfg = await ctx.resetCfg();
  const clock = await ctx.clock();
  const st = await ctx.get('npc', { bond: {}, chat: {}, gift: {}, open: '' });
  st.bond ||= {}; st.chat ||= {}; st.gift ||= {};
  const save = () => ctx.set('npc', st);
  const since = HB.lastReset(Date.now(), cfg);
  const doneToday = (map, id) => (map[id] || 0) >= since;
  const days = new Map(HB.upcomingBirthdays(data.neighbors, clock).map((b) => [b.person.id, b.days]));
  const recById = new Map(data.recipes.map((r) => [r.id, r]));
  const { max, unlocks } = data.game.bond;
  const hues = ['#9b8cf0', '#5cc9a0', '#f3a57a', '#e7b93a', '#7aa8f0', '#e88fb4'];
  const hue = (id) => hues[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length];
  // Gift tags ("Red", "Contains Fish") are translated when a key exists; otherwise the English tag shows.
  const tag = (s) => { const k = 'like.' + s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''); const v = t(k); return v === k ? s : v; };
  let q = '';

  const list = h('div', { class: 'panel' });
  const doneEl = h('span', { class: 'muted' });

  function nextUnlock(lv) {
    for (let i = lv + 1; i <= max; i++) if (unlocks[i]) return t('npc.unlockAt', { lv: i, what: t('bond.' + unlocks[i]) });
    return t('npc.bondMax');
  }

  function card(p) {
    const lv = st.bond[p.id] || 1;
    const d = days.get(p.id);
    const open = st.open === p.id;
    const bond = h('div', { class: 'bond', role: 'group', 'aria-label': t('npc.bond') },
      Array.from({ length: max }, (_, i) => h('button', { class: i < lv ? 'on' : '', title: `Lv ${i + 1}`, 'aria-label': `Lv ${i + 1}`, onclick: (e) => {
        e.stopPropagation(); st.bond[p.id] = i + 1; save(); redraw();
      } })), h('span', { class: 'muted', style: 'margin-left:4px' }, `Lv ${lv}`));
    const mini = (map, key) => h('label', { onclick: (e) => e.stopPropagation() },
      h('input', { type: 'checkbox', class: 'check', checked: doneToday(map, p.id), onchange: (e) => {
        if (e.target.checked) map[p.id] = Date.now(); else delete map[p.id];
        save(); counts();
      } }), t(key));
    const loveLine = (l) => {
      const r = l.dish && recById.get(l.dish);
      const label = r ? ctx.name(r.names) : l.en;
      return h('span', { class: 'tag' + (r ? ' mint' : ''), title: l.src.length < 2 ? t('guide.oneSourceTip') : '' }, label, l.src.length < 2 ? ' ·1' : '');
    };
    return h('div', { class: 'npc' },
      h('div', { class: 'head clickable', style: 'cursor:pointer', onclick: () => { st.open = open ? '' : p.id; save(); redraw(); } },
        h('div', { class: 'avatar', style: `background:${hue(p.id)}` }, ctx.name(p.names).slice(0, 1)),
        h('div', { class: 'grow' },
          h('div', { class: 'title', style: 'font-weight:800' }, ctx.name(p.names), ' ', d != null && d <= 14 ? h('span', { class: 'dday' + (d === 0 ? ' today' : '') }, d === 0 ? t('today.bdayToday') : `D-${d}`) : null),
          h('div', { class: 'meta muted' }, [ctx.name(p.roles || {}), p.origin ? t('region.' + p.origin) : ''].filter(Boolean).join(' · '))),
        h('div', { class: 'mini' }, mini(st.chat, 'npc.chat'), mini(st.gift, 'npc.gift'))),
      open ? h('div', { class: 'more' },
        h('div', { class: 'row', style: 'margin-bottom:4px' }, bond),
        h('div', { class: 'muted', style: 'margin-bottom:6px' }, nextUnlock(lv)),
        p.birthday ? h('div', null, h('span', { class: 'lbl' }, t('npc.birthday')), t('npc.date', { m: +p.birthday.slice(0, 2), d: +p.birthday.slice(3) })) : null,
        p.loves.length ? h('div', null, h('span', { class: 'lbl' }, t('npc.loves')), p.loves.map(loveLine)) : null,
        p.likes.length ? h('div', null, h('span', { class: 'lbl' }, t('npc.likes')), p.likes.map((s) => h('span', { class: 'tag' }, tag(s)))) : null,
        p.dislikes.length ? h('div', null, h('span', { class: 'lbl' }, t('npc.dislikes')), p.dislikes.map((s) => h('span', { class: 'tag peach' }, tag(s)))) : null)
        : h('div', { class: 'more', style: 'margin-top:4px' }, bond));
  }

  function counts() {
    const n = data.neighbors.length;
    doneEl.textContent = `${t('npc.chat')} ${data.neighbors.filter((p) => doneToday(st.chat, p.id)).length}/${n} · ${t('npc.gift')} ${data.neighbors.filter((p) => doneToday(st.gift, p.id)).length}/${n}`;
  }

  function redraw() {
    const rows = data.neighbors.filter((p) => !q || [p.names.en, p.names.ko || '', (p.roles || {}).en || '', (p.roles || {}).ko || ''].some((s) => s.toLowerCase().includes(q)))
      .sort((a, b) => (days.get(a.id) ?? 999) - (days.get(b.id) ?? 999));
    clear(list).append(...(rows.length ? rows.map(card) : [h('div', { class: 'empty' }, t('guide.none'))]));
    counts();
  }

  el.append(
    h('section', { class: 'sec' }, h('input', { type: 'search', class: 'search', placeholder: t('npc.searchPh'), oninput: (e) => { q = e.target.value.trim().toLowerCase(); redraw(); } })),
    h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('npc.today')), doneEl), list),
    h('div', { class: 'muted', style: 'padding:0 4px' }, t('npc.sources')));
  redraw();
};
