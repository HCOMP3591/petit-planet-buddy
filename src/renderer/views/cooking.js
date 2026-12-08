'use strict';
HBUI.views.cooking = async function cooking(el, ctx) {
  const { t, data } = ctx;
  const ings = data.ingredients;
  const ingById = new Map(ings.map((i) => [i.id, i]));
  const recById = new Map(data.recipes.map((r) => [r.id, r]));
  const st = await ctx.get('cooking', { mode: 'find', have: [], tool: '', cat: '', learned: {}, cart: [] });
  st.learned ||= {}; st.cart ||= []; st.have ||= [];
  let q = '';
  const save = () => ctx.set('cooking', st);

  const ingName = (id) => ctx.name((ingById.get(id) || { names: { en: id } }).names);
  const slotText = (s) => `${s.qty > 1 ? s.qty + '× ' : ''}${s.grade ? t('grade.' + s.grade) + ' ' : ''}${s.any.map(ingName).join(' / ')}`;
  const slotTags = (r, missing = []) => r.ingredients.map((s) => h('span', { class: 'tag' + (missing.includes(s) ? ' peach' : ''), title: missing.includes(s) ? t('cook.missing') : '' }, slotText(s)));
  const toolTag = (r) => h('span', { class: 'tag mint' }, t('tool.' + r.tool));

  const seg = h('div', { class: 'seg', role: 'tablist' });
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:14px' });

  function drawSeg() {
    const n = st.cart.reduce((a, c) => a + c.qty, 0);
    clear(seg).append(...[['find', t('cook.find')], ['book', t('cook.book')], ['cart', t('cook.cart') + (n ? ` ${n}` : '')]].map(([k, label]) =>
      h('button', { class: st.mode === k ? 'on' : '', role: 'tab', 'aria-selected': String(st.mode === k), onclick: () => { st.mode = k; save(); drawSeg(); draw(); } }, label)));
  }

  function recipeRow(r, missing) {
    const learned = !!st.learned[r.id];
    return h('div', { class: 'li' },
      h('input', { type: 'checkbox', class: 'check', checked: learned, title: t('cook.learned'), 'aria-label': t('cook.learned'), onchange: (e) => {
        if (e.target.checked) st.learned[r.id] = 1; else delete st.learned[r.id];
        save();
      } }),
      h('div', { class: 'grow' },
        h('div', { class: 'title' }, ctx.name(r.names)),
        h('div', null, toolTag(r), h('span', { class: 'tag' }, t('cat.' + r.category)), r.conflict ? h('span', { class: 'tag warn', title: r.conflict }, t('guide.unsure')) : null),
        h('div', null, slotTags(r, missing || []))),
      h('button', { class: 'btn small', title: t('cook.addCart'), 'aria-label': t('cook.addCart'), onclick: () => {
        const c = st.cart.find((x) => x.id === r.id); if (c) c.qty++; else st.cart.push({ id: r.id, qty: 1 });
        save(); drawSeg(); ctx.toast(t('cook.added', { name: ctx.name(r.names) }));
      } }, '+'));
  }

  // ----- what can I cook -----
  function drawFind() {
    const groups = [['fruit', t('ingcat.fruit')], ['vegetable', t('ingcat.vegetable')], ['grain', t('ingcat.grain')], ['fish', t('ingcat.fish')], ['seafood', t('ingcat.seafood')], ['animal', t('ingcat.animal')], ['other', t('ingcat.other')]];
    const items = ings.filter((i) => i.kind === 'item');
    const groupOf = (i) => (i.parent ? i.parent.replace('ing-', '') : 'other');
    const picker = h('div', { class: 'panel pad' }, groups.map(([g, label]) => {
      const list = items.filter((i) => groupOf(i) === g);
      if (!list.length) return null;
      return h('div', { style: 'margin-bottom:6px' }, h('div', { class: 'muted', style: 'font-weight:800;margin-bottom:2px' }, label),
        list.map((i) => h('button', { class: 'tag btn' + (st.have.includes(i.id) ? ' on' : ''), 'aria-pressed': String(st.have.includes(i.id)), onclick: () => {
          st.have = st.have.includes(i.id) ? st.have.filter((x) => x !== i.id) : [...st.have, i.id]; save(); drawFind();
        } }, ctx.name(i.names))));
    }), st.have.length ? h('button', { class: 'btn small ghost', style: 'margin-left:-6px', onclick: () => { st.have = []; save(); drawFind(); } }, t('cook.clearHave')) : null);
    const tools = h('div', { class: 'chips' }, ['', 'pot', 'oven', 'blender'].map((k) => h('button', { class: 'chip' + (st.tool === k ? ' on' : ''), onclick: () => { st.tool = k; save(); drawFind(); } }, k ? t('tool.' + k) : t('cook.anyTool'))));
    const can = HB.cookable(data.recipes, st.have, ings, { maxMissing: 1, tool: st.tool || null });
    const ready = can.filter((x) => !x.missing.length), almost = can.filter((x) => x.missing.length === 1);
    const newOnes = ready.filter((x) => !st.learned[x.recipe.id]);
    clear(body).append(...[
      h('section', { class: 'sec' }, h('h2', null, t('cook.have')), picker),
      h('section', { class: 'sec' }, tools),
      h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('cook.ready')), h('span', { class: 'muted' }, String(ready.length))),
        h('div', { class: 'panel' }, !st.have.length ? h('div', { class: 'empty' }, t('cook.pickFirst')) : ready.length ? [...newOnes, ...ready.filter((x) => st.learned[x.recipe.id])].map((x) => recipeRow(x.recipe)) : h('div', { class: 'empty' }, t('cook.noneReady')))),
      st.have.length && almost.length ? h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('cook.almost')), h('span', { class: 'muted' }, String(almost.length))),
        h('div', { class: 'panel' }, almost.slice(0, 30).map((x) => recipeRow(x.recipe, x.missing)))) : null].filter(Boolean));
  }

  // ----- recipe book -----
  function drawBook() {
    const listBox = h('div', { class: 'panel' });
    const fill = () => {
      const rows = data.recipes.filter((r) => (!st.cat || r.category === st.cat) && (!st.tool || r.tool === st.tool)
        && (!q || [r.names.en, r.names.ko || ''].some((n) => n.toLowerCase().includes(q))
          || r.ingredients.some((s) => s.any.some((id) => ingName(id).toLowerCase().includes(q)))));
      clear(listBox).append(...(rows.length ? rows.map((r) => recipeRow(r)) : [h('div', { class: 'empty' }, t('guide.none'))]));
    };
    const learnedN = data.recipes.filter((r) => st.learned[r.id]).length;
    clear(body).append(
      h('section', { class: 'sec filters' },
        h('input', { type: 'search', class: 'search', placeholder: t('cook.searchPh'), value: q, oninput: (e) => { q = e.target.value.trim().toLowerCase(); fill(); } }),
        h('div', { class: 'chips' }, ['', 'simple', 'signature', 'banquet', 'secret', 'free'].map((k) => h('button', { class: 'chip' + (st.cat === k ? ' on' : ''), onclick: () => { st.cat = k; save(); drawBook(); } }, k ? t('cat.' + k) : t('cook.allCats')))),
        h('div', { class: 'chips' }, ['', 'pot', 'oven', 'blender'].map((k) => h('button', { class: 'chip' + (st.tool === k ? ' on' : ''), onclick: () => { st.tool = k; save(); drawBook(); } }, k ? t('tool.' + k) : t('cook.anyTool'))))),
      h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('cook.learnedCount')), h('span', { class: 'muted' }, `${learnedN}/${data.recipes.length}`)), listBox),
      h('div', { class: 'muted', style: 'padding:0 4px' }, t('cook.sources')));
    fill();
  }

  // ----- shopping list -----
  function drawCart() {
    const dishes = h('div', { class: 'panel' }, st.cart.length ? st.cart.map((c) => {
      const r = recById.get(c.id); if (!r) return null;
      return h('div', { class: 'li' }, h('div', { class: 'grow title' }, ctx.name(r.names)),
        h('button', { class: 'btn small', 'aria-label': '−', onclick: () => { c.qty--; if (c.qty <= 0) st.cart = st.cart.filter((x) => x !== c); save(); drawSeg(); drawCart(); } }, '−'),
        h('b', { style: 'min-width:18px;text-align:center' }, String(c.qty)),
        h('button', { class: 'btn small', 'aria-label': '+', onclick: () => { c.qty++; save(); drawSeg(); drawCart(); } }, '+'));
    }) : h('div', { class: 'empty' }, t('cook.cartEmpty')));
    const need = HB.shoppingList(data.recipes, st.cart);
    const gather = h('div', { class: 'panel' }, need.length ? need.map((n) => {
      const from = [...new Set(n.any.map((id) => (ingById.get(id) || {}).from).filter(Boolean))];
      return h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'title' }, slotText({ ...n, qty: 1 })),
        from.length ? h('div', { class: 'meta' }, from.map((x) => t('from.' + x)).join(' · ')) : null), h('b', null, '×' + n.qty));
    }) : h('div', { class: 'empty' }, '—'));
    clear(body).append(
      h('section', { class: 'sec' }, h('h2', null, h('span', { class: 'grow' }, t('cook.dishes')), st.cart.length ? h('button', { class: 'btn small ghost', onclick: () => { st.cart = []; save(); drawSeg(); drawCart(); } }, t('cook.clearCart')) : null), dishes),
      h('section', { class: 'sec' }, h('h2', null, t('cook.gather')), gather));
  }

  function draw() { (st.mode === 'book' ? drawBook : st.mode === 'cart' ? drawCart : drawFind)(); }
  el.append(h('section', { class: 'sec' }, seg), body);
  drawSeg(); draw();
};
