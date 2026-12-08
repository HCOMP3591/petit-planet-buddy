'use strict';
HBUI.views.collection = async function collection(el, ctx) {
  const { t, data } = ctx;
  const clock = await ctx.clock();
  const caught = await ctx.get('caught', {});
  const f = await ctx.get('guideFilter', { kind: 'fish', now: false, season: '', weather: '', place: '', hideCaught: false });
  let q = '';
  const save = () => ctx.set('guideFilter', f);
  const stars = { common: 1, rare: 2, stellar: 3 };

  const placeOf = (e) => (f.kind === 'fish' ? e.habitat : e.spot);
  const placeLabel = (e) => (f.kind === 'fish' ? t('habitat.' + e.habitat) : t('spot.' + e.spot));
  const regionLabel = (e) => (e.region && e.region !== 'all' ? t('region.' + e.region) + (e.zone ? ' ' + e.zone : '') : '');
  const when = (e) => [t('time.' + e.time), e.seasons.length ? e.seasons.map((s) => t('season.' + s)).join('·') : t('season.all'), e.weather !== 'any' ? t('weather.' + e.weather) : ''].filter(Boolean).join(' · ');
  const price = (p) => (!p ? '' : p.length === 3 ? `${p[0]}–${p[2]}` : `${p[0]}–${p[1]}`);
  const search = (e) => !q || [e.names.en, e.names.ko || ''].some((n) => n.toLowerCase().includes(q));

  const seg = h('div', { class: 'seg', role: 'tablist' });
  const chips = h('div', { class: 'chips' });
  const placeSel = h('select', { class: 'grow', 'aria-label': t('guide.place'), onchange: (e) => { f.place = e.target.value; save(); draw(); } });
  const seasonSel = h('select', { 'aria-label': t('guide.season'), onchange: (e) => { f.season = e.target.value; save(); draw(); } },
    h('option', { value: '' }, t('guide.anySeason')), ['spring', 'summer', 'autumn', 'winter'].map((s) => h('option', { value: s, selected: f.season === s }, t('season.' + s))));
  const weatherSel = h('select', { 'aria-label': t('guide.weather'), onchange: (e) => { f.weather = e.target.value; save(); draw(); } },
    h('option', { value: '' }, t('guide.anyWeather')), ['clear', 'rain', 'snow'].map((w) => h('option', { value: w, selected: f.weather === w }, t('weather.' + w))));
  const countEl = h('span', { class: 'muted' }), barEl = h('i');
  const list = h('div', { class: 'panel' });
  const searchIn = h('input', { type: 'search', class: 'search', placeholder: t('guide.searchPh'), oninput: (e) => { q = e.target.value.trim().toLowerCase(); draw(); } });

  function drawSeg() {
    clear(seg).append(...['fish', 'bugs'].map((k) => h('button', { class: f.kind === k ? 'on' : '', role: 'tab', 'aria-selected': String(f.kind === k), onclick: () => { f.kind = k; f.place = ''; save(); drawSeg(); draw(); } }, t('guide.' + k))));
    const all = data.collections[f.kind];
    const places = [...new Set(all.map(placeOf))];
    clear(placeSel).append(h('option', { value: '' }, t('guide.anyPlace')), ...places.map((p) => h('option', { value: p, selected: f.place === p }, f.kind === 'fish' ? t('habitat.' + p) : t('spot.' + p))));
    clear(chips).append(
      h('button', { class: 'chip' + (f.now ? ' on' : ''), 'aria-pressed': String(f.now), onclick: () => { f.now = !f.now; save(); drawSeg(); draw(); } }, t(clock.isDay ? 'guide.nowDay' : 'guide.nowNight')),
      h('button', { class: 'chip' + (f.hideCaught ? ' on' : ''), 'aria-pressed': String(f.hideCaught), onclick: () => { f.hideCaught = !f.hideCaught; save(); drawSeg(); draw(); } }, t('guide.hideCaught')));
  }

  function draw() {
    const all = data.collections[f.kind];
    const got = all.filter((e) => caught[e.id]).length;
    countEl.textContent = `${got}/${all.length}`;
    barEl.style.width = `${(got / all.length) * 100}%`;
    const weather = f.weather === 'clear' ? 'clear' : f.weather || null;
    const rows = all.filter((e) => search(e)
      && (!f.place || placeOf(e) === f.place)
      && (!f.hideCaught || !caught[e.id])
      && HB.isOut(e, { isDay: f.now ? clock.isDay : null, season: f.season || null, weather: weather === 'clear' ? null : weather })
      && (weather !== 'clear' || e.weather === 'any'));
    clear(list);
    if (!rows.length) { list.append(h('div', { class: 'empty' }, t('guide.none'))); return; }
    // Long lists render in chunks so the overlay stays snappy.
    let i = 0;
    const chunk = () => {
      const frag = document.createDocumentFragment();
      for (const e of rows.slice(i, i + 40)) frag.append(row(e));
      list.append(frag); i += 40;
      if (i < rows.length) requestAnimationFrame(chunk);
    };
    chunk();
  }

  function row(e) {
    const got = !!caught[e.id];
    const flags = [];
    if (e.sources < 2) flags.push(h('span', { class: 'tag warn', title: t('guide.oneSourceTip') }, t('guide.oneSource')));
    if (e.conflict || e.unconfirmed) flags.push(h('span', { class: 'tag warn', title: e.conflict || '' }, t('guide.unsure')));
    return h('div', { class: 'li' + (got ? ' done' : '') },
      h('input', { type: 'checkbox', class: 'check', checked: got, 'aria-label': t('guide.caught'), onchange: (ev) => {
        if (ev.target.checked) caught[e.id] = Date.now(); else delete caught[e.id];
        ctx.set('caught', caught); draw();
      } }),
      h('div', { class: 'grow' },
        h('div', { class: 'title' }, ctx.name(e.names), ' ', h('span', { class: 'stars3', title: t('rarity.' + e.rarity) }, '★'.repeat(stars[e.rarity] || 1))),
        h('div', { class: 'meta' }, [placeLabel(e), regionLabel(e)].filter(Boolean).join(' · ')),
        h('div', { class: 'meta' }, when(e)), flags.length ? h('div', null, flags) : null),
      e.price ? h('div', { class: 'end' }, h('b', null, price(e.price)), t('guide.dough')) : null);
  }

  el.append(
    h('section', { class: 'sec' }, seg),
    h('section', { class: 'sec filters' }, searchIn, chips, h('div', { class: 'row' }, placeSel, seasonSel, weatherSel)),
    h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('guide.caughtCount')), countEl), h('div', { class: 'bar', style: 'margin:0 2px 8px' }, barEl), list),
    h('div', { class: 'muted', style: 'padding:0 4px' }, t('guide.sources')));
  drawSeg(); draw();
};
