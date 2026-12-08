'use strict';
HBUI.views.settings = async function settings(el, ctx) {
  const { t, hb, data } = ctx;
  const keys = await ctx.get('shortcuts', { toggle: 'F8', click: 'F10' });
  const opacity = await ctx.get('opacity', 0.96);
  const srv = await ctx.server();
  const langNames = { en: 'English', ko: '한국어', zh: '简体中文', ja: '日本語' };

  const keyIn = (id, label) => h('div', { class: 'li' }, h('div', { class: 'grow title' }, label),
    h('input', { type: 'text', value: keys[id], style: 'width:84px;text-align:center', 'aria-label': label, onchange: (e) => {
      keys[id] = e.target.value.trim() || keys[id]; ctx.set('shortcuts', keys); hb.setShortcuts(keys);
    } }));
  const fresh = { taskChecks: {}, customTasks: [], hiddenTasks: {}, caught: {}, timers: [],
    cooking: { mode: 'find', have: [], tool: '', cat: '', learned: {}, cart: [] }, npc: { bond: {}, chat: {}, gift: {}, open: '' } };

  el.append(
    h('section', { class: 'sec' }, h('h2', null, t('settings.language')),
      h('div', { class: 'chips' }, Object.entries(langNames).map(([code, name]) =>
        h('button', { class: 'chip' + (ctx.i18n.lang === code ? ' on' : ''), onclick: () => { ctx.i18n.setLang(code); ctx.set('lang', code); ctx.rerender(); } }, name)))),
    h('section', { class: 'sec' }, h('h2', null, t('settings.server')),
      h('div', { class: 'chips', style: 'flex-wrap:wrap' }, data.game.servers.map((s) =>
        h('button', { class: 'chip' + (srv.id === s.id ? ' on' : ''), onclick: () => { ctx.set('server', s.id); ctx.rerender(); } },
          `${t('server.' + s.id)} UTC${s.utc >= 0 ? '+' : ''}${s.utc}`))),
      h('div', { class: 'muted', style: 'margin:6px 2px 0' }, t('settings.resetAt', { h: String(data.game.resetHour).padStart(2, '0') }))),
    h('section', { class: 'sec' }, h('h2', null, t('settings.overlay')),
      h('div', { class: 'panel' },
        h('div', { class: 'li' }, h('div', { class: 'grow title' }, t('settings.opacity')),
          h('input', { type: 'range', min: 0.4, max: 1, step: 0.02, value: opacity, 'aria-label': t('settings.opacity'), oninput: (e) => hb.setOpacity(+e.target.value) })),
        keyIn('toggle', t('settings.hotkey')),
        keyIn('click', t('settings.clickKey')),
        h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'title' }, t('settings.clickThrough')), h('div', { class: 'meta' }, t('settings.clickThroughHint', { key: keys.click }))),
          h('button', { class: 'btn small', onclick: () => hb.setClickThrough(true) }, t('settings.turnOn'))))),
    h('section', { class: 'sec' }, h('h2', null, t('settings.data')),
      h('div', { class: 'panel' },
        h('div', { class: 'li' }, h('div', { class: 'grow title' }, t('settings.dataVersion')), h('b', null, String(data.manifest.dataVersion))),
        h('div', { class: 'li' }, h('div', { class: 'grow title' }, t('settings.appVersion')), h('b', null, 'v' + ctx.info.appVersion)),
        h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'title' }, t('settings.counts')),
          h('div', { class: 'meta' }, t('settings.countsLine', { fish: data.collections.fish.length, bugs: data.collections.bugs.length, recipes: data.recipes.length, npc: data.neighbors.length })))),
        ctx.info.needsAppUpdate ? h('div', { class: 'li' }, h('div', { class: 'grow title' }, t('settings.updateAvailable', { v: '' }))) : null,
        h('div', { class: 'li' }, h('div', { class: 'grow title' }, t('settings.reset')),
          h('button', { class: 'btn small ghost', onclick: async () => {
            if (!confirm(t('settings.resetConfirm'))) return;
            for (const [k, v] of Object.entries(fresh)) await ctx.set(k, v);
            ctx.toast(t('settings.resetDone')); ctx.rerender();
          } }, t('settings.resetBtn'))))),
    h('div', { class: 'muted', style: 'text-align:center;padding:4px 8px 8px' }, t('settings.unofficial')));
};
