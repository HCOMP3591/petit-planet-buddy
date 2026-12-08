'use strict';
(async function main() {
  const hb = window.hb;
  const root = document.getElementById('root');
  const { detectLang, createI18n } = HB;

  const loaded = await hb.getData();
  const data = loaded.bundle;
  const savedLang = await hb.storeGet('lang', null);
  const i18n = createI18n(data.i18n, savedLang || detectLang(navigator.language));
  const defaultServer = ['ko', 'zh', 'ja'].includes(i18n.lang) ? 'asia' : 'america';

  const ctx = {
    hb, data, i18n, info: loaded,
    t: (k, v) => i18n.t(k, v),
    name: (n) => i18n.name(n),
    get: (k, d) => hb.storeGet(k, d),
    set: (k, v) => hb.storeSet(k, v),
    toast(msg, ms = 2600) {
      const el = h('div', { class: 'toast', role: 'status' }, msg);
      document.body.append(el);
      setTimeout(() => el.remove(), ms);
    },
    rerender: () => render(),
    go: (tab) => { current = tab; ctx.set('tab', tab); render(); },
    beep() {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        [784, 988, 1319].forEach((f, i) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
          const t = ac.currentTime + i * 0.13;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
          o.start(t); o.stop(t + 0.22);
        });
      } catch { /* audio is optional */ }
    },
  };
  // Server clock: every "now" in the app (reset, day/night, birthdays) uses the chosen server's time zone.
  ctx.server = async () => {
    const id = await ctx.get('server', defaultServer);
    return data.game.servers.find((s) => s.id === id) || data.game.servers[0];
  };
  ctx.clock = async () => HB.serverClock(Date.now(), (await ctx.server()).utc, data.game);
  ctx.resetCfg = async () => ({ hour: data.game.resetHour, tzOffsetMin: (await ctx.server()).utc * 60 });

  const TABS = [['today', 'today', 'tab.today'], ['collection', 'fish', 'tab.collection'], ['cooking', 'pot', 'tab.cooking'], ['neighbors', 'people', 'tab.neighbors'], ['settings', 'gear', 'tab.settings']];
  let current = await ctx.get('tab', 'today');
  if (!TABS.some(([id]) => id === current)) current = 'today';
  let cleanup = null, skyTick = 0;

  // A few fixed stars; positions are deterministic so the header doesn't flicker between tabs.
  const STARS = Array.from({ length: 18 }, (_, i) => [((i * 53) % 97) + 2, ((i * 37) % 60) + 6, (i % 3) * 0.4 + 0.6]);
  const starsSvg = `<svg class="stars" viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice">${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#fff" opacity="${0.35 + (r - 0.6) * 0.5}"/>`).join('')}</svg>`;

  // Orbit clock: the ring is one day, the gold arc is daytime, the little planet sits at the current server time.
  function orbitSvg(clock) {
    const R = 30, cx = 37, cy = 37;
    const pt = (hr) => { const t = (hr / 24) * 2 * Math.PI + Math.PI / 2; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; };
    const [sx, sy] = pt(data.game.dayStart), [ex, ey] = pt(data.game.nightStart);
    const [px, py] = pt(clock.hour + clock.minute / 60);
    return `<svg class="orbit" viewBox="0 0 74 74" aria-hidden="true">
      <circle class="ring" cx="${cx}" cy="${cy}" r="${R}"/>
      <path class="dayarc" d="M${sx} ${sy} A${R} ${R} 0 0 1 ${ex} ${ey}"/>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="15" fill="#fff">${clock.isDay ? '☀' : '☾'}</text>
      <circle class="planet" cx="${px}" cy="${py}" r="6.5"/>
      <path class="sprout" d="M${px} ${py + 1}v-4.2M${px} ${py - 2}c-1.5-1.8-3-.8-3 .4M${px} ${py - 2.6}c1.4-1.6 2.8-.8 2.8.3"/></svg>`;
  }

  const fmtLeft = (ms) => {
    const m = Math.max(0, Math.floor(ms / 60000));
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  };

  async function drawSky(sky) {
    const clock = await ctx.clock();
    const next = HB.lastReset(Date.now(), await ctx.resetCfg()) + 86400000;
    const srv = await ctx.server();
    const clk = sky.querySelector('.clock');
    clk.innerHTML = orbitSvg(clock);
    clk.append(h('div', null,
      h('div', { class: 'time' }, `${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`),
      h('div', { class: 'sub' }, `${ctx.t('server.' + srv.id)} · ${ctx.t(clock.isDay ? 'time.day' : 'time.night')}`),
      h('div', { class: 'sub' }, ctx.t('sky.resetIn') + ' ', h('b', null, fmtLeft(next - Date.now())))));
  }

  async function render() {
    if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
    clearInterval(skyTick);
    document.documentElement.lang = i18n.lang === 'zh' ? 'zh-CN' : i18n.lang;
    const content = h('div', { class: 'content' });
    const sky = h('div', { class: 'sky' },
      h('div', { html: starsSvg }),
      h('div', { class: 'top' },
        h('div', { class: 'name' }, ctx.t('app.title')),
        h('div', { class: 'spacer' }),
        h('button', { class: 'icon-btn', title: ctx.t('common.collapse'), 'aria-label': ctx.t('common.collapse'), html: ICON.min, onclick: () => collapse(true) }),
        h('button', { class: 'icon-btn', title: ctx.t('common.close'), 'aria-label': ctx.t('common.close'), html: ICON.close, onclick: () => window.close() })),
      h('div', { class: 'clock' }));
    const dock = h('nav', { class: 'dock' }, TABS.map(([id, icon, label]) =>
      h('button', { class: id === current ? 'on' : '', 'aria-current': id === current ? 'page' : null, onclick: () => ctx.go(id) },
        h('span', { html: ICON[icon] }), ctx.t(label))));
    const app = h('div', { id: 'app' }, sky, content, dock);
    const pill = h('div', { class: 'pill' }, h('img', { src: '../../build/icon.png', alt: ctx.t('common.open'), onclick: () => collapse(false) }));
    clear(root).append(app, pill);
    await drawSky(sky);
    skyTick = setInterval(() => drawSky(sky), 20000);
    const res = await HBUI.views[current](content, ctx);
    if (typeof res === 'function') cleanup = res;
  }

  function collapse(on) {
    document.body.classList.toggle('collapsed', on);
    hb.collapse(on);
  }

  hb.onEvent((name, payload) => {
    if (name === 'clickThrough') document.body.classList.toggle('clickthrough', !!payload);
  });

  hb.checkUpdate().then((u) => { if (u) ctx.toast(ctx.t('settings.updateAvailable', { v: u.version }), 6000); }).catch(() => {});

  await render();
})();
