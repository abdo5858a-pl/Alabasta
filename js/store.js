/* Customer storefront: reads data/*.json, cart in localStorage, checkout via WhatsApp. */
(function () {
  const $ = id => document.getElementById(id);
  const { esc, t } = App;

  let products = [], cats = [], settings = App.normSettings({}), filter = '*', loaded = false, failed = false;
  let cart = {};
  try { cart = JSON.parse(App.store.get('cart') || '{}') || {}; } catch (e) { cart = {}; }
  let orderNo = App.store.get('orderNo') || '';
  const saveCart = () => App.store.set('cart', JSON.stringify(cart));
  const money = n => App.money(n, settings);
  const byId = id => products.find(p => p.id === id);
  const price = p => App.priceOf(p, cats);

  function storeName() { return App.pick(settings.name) || t('defaultName'); }

  function applySettings() {
    document.querySelectorAll('.sname').forEach(e => { e.textContent = storeName(); });
    $('htag').textContent = App.pick(settings.tagline) || t('defaultTag');
    document.title = storeName();
    $('fphone').textContent = settings.phone ? `${t('wa')}: +${settings.phone}` : '';
  }

  /* sections: saved sections that have products, then older free-text categories */
  const legacyKey = p => (p.cat.ar || p.cat.en).trim();
  const topOf = id => { const c = cats.find(k => k.id === id); if (!c) return null; const p = c.parent && cats.find(k => k.id === c.parent && k.id !== c.id); return p || c; };
  const kids = id => cats.filter(c => c.parent === id && c.id !== id);
  const inSection = (p, id) => p.catId === id || kids(id).some(k => k.id === p.catId);
  function sections() {
    const out = [];
    for (const { c, depth } of App.catTree(cats)) if (!depth && products.some(p => inSection(p, c.id))) out.push({ key: 'c:' + c.id, label: App.pick(c.name) });
    const seen = new Set();
    for (const p of products) {
      if (p.catId && cats.some(c => c.id === p.catId)) continue;
      const k = legacyKey(p); if (k && !seen.has(k)) { seen.add(k); out.push({ key: 't:' + k, label: App.pick(p.cat) }); }
    }
    return out;
  }
  const catLabel = p => (p.catId && App.catPath(cats, p.catId)) || App.pick(p.cat);
  /* sub-sections of the chosen main section that have products */
  function subSections() {
    if (!filter.startsWith('c:')) return null;
    const top = topOf(filter.slice(2)); if (!top) return null;
    const subs = kids(top.id).filter(k => products.some(p => p.catId === k.id));
    return subs.length ? { top, subs } : null;
  }
  const hasOffers = () => products.some(p => price(p).pct > 0);

  function renderChips() {
    const s = sections(), offers = hasOffers();
    if (!filter.startsWith('c:') && !['*', ...(offers ? ['offers'] : []), ...s.map(x => x.key)].includes(filter)) filter = '*';
    $('chips').setAttribute('aria-label', t('all'));
    if (filter.startsWith('c:') && !cats.some(c => c.id === filter.slice(2) && products.some(p => inSection(p, c.id)))) filter = '*';
    const top = filter.startsWith('c:') ? topOf(filter.slice(2)) : null;
    const on = x => x.key === filter || (top && x.key === 'c:' + top.id);
    $('chips').innerHTML = [{ key: '*', label: t('all') }, ...(offers ? [{ key: 'offers', label: t('offers') }] : []), ...s]
      .map(x => `<button class="chip" type="button" data-cat="${esc(x.key)}" aria-pressed="${!!on(x)}">${esc(x.label)}</button>`).join('');
    const sub = subSections();
    $('subchips').hidden = !sub;
    $('subchips').innerHTML = sub ? [{ key: 'c:' + sub.top.id, label: t('all') }, ...sub.subs.map(k => ({ key: 'c:' + k.id, label: App.pick(k.name) }))]
      .map(x => `<button class="chip sub" type="button" data-cat="${esc(x.key)}" aria-pressed="${x.key === filter}">${esc(x.label)}</button>`).join('') : '';
  }

  function match(p) {
    if (filter === '*') return true;
    if (filter === 'offers') return price(p).pct > 0;
    if (filter.startsWith('c:')) { const id = filter.slice(2), c = cats.find(k => k.id === id); return c && topOf(id) === c ? inSection(p, id) : p.catId === id; }
    return !(p.catId && cats.some(c => c.id === p.catId)) && legacyKey(p) === filter.slice(2);
  }

  function filtered() {
    const q = $('q').value.trim().toLowerCase();
    const r = products.filter(p => match(p) && (!q || [p.name.ar, p.name.en, p.desc.ar, p.desc.en, catLabel(p)].join(' ').toLowerCase().includes(q)));
    const s = $('sort').value;
    const cmp = {
      low: (a, b) => price(a).final - price(b).final,
      high: (a, b) => price(b).final - price(a).final,
      name: (a, b) => App.pick(a.name).localeCompare(App.pick(b.name), App.lang, { numeric: true })
    }[s] || ((a, b) => b.created - a.created);
    /* sold-out items go last */
    return r.sort((a, b) => (App.inStock(b) - App.inStock(a)) || cmp(a, b));
  }

  function card(p) {
    const pr = price(p), ok = App.inStock(p), name = App.pick(p.name);
    const low = ok && p.stock != null && p.stock <= 5;
    return `<article class="p">
      <button class="ph" type="button" data-view="${esc(p.id)}" aria-label="${esc(t('details') + ': ' + name)}">${App.pic(p)}${!ok ? `<span class="tag out">${esc(t('out'))}</span>` : pr.pct ? `<span class="tag">${esc(t('off', App.num(pr.pct)))}</span>` : ''}</button>
      <div class="b"><span class="c">${esc(catLabel(p))}</span><h3>${esc(name)}</h3>
      ${low ? `<span class="low">${esc(t('left', App.num(p.stock)))}</span>` : ''}
      <div class="price"><b>${esc(money(pr.final))}</b>${pr.pct ? `<s>${esc(money(pr.base))}</s>` : ''}</div>
      <button class="add" type="button" data-add="${esc(p.id)}" ${ok ? '' : 'disabled'}>${esc(ok ? t('add') : t('unavailable'))}</button></div>
    </article>`;
  }

  function renderGrid() {
    const s = sections().find(x => x.key === filter);
    const path = filter.startsWith('c:') ? App.catPath(cats, filter.slice(2)) : '';
    $('ltitle').textContent = filter === '*' ? t('allProducts') : filter === 'offers' ? t('offers') : (path || (s ? s.label : t('allProducts')));
    if (failed) { $('lnote').textContent = t('loadErr'); $('grid').innerHTML = ''; return; }
    if (!loaded) { $('lnote').textContent = t('loading'); return; }
    const r = filtered();
    $('lnote').textContent = products.length ? t('nProducts', App.num(r.length)) : '';
    if (!products.length) { $('grid').innerHTML = `<div class="empty"><h3>${esc(t('storeEmpty'))}</h3><p class="note">${esc(t('emptyHint'))}</p></div>`; return; }
    if (!r.length) { $('grid').innerHTML = `<div class="empty"><h3>${esc(t('noResults'))}</h3><p class="note">${esc(t('tryOther'))}</p></div>`; return; }
    $('grid').innerHTML = r.map(card).join('');
  }

  /* cart */
  const cap = p => p.stock == null ? 99 : p.stock;
  function fixCart() {
    let removed = false;
    for (const [id, q] of Object.entries(cart)) {
      const p = byId(id);
      if (!p) continue;                       // keep until products load
      if (!App.inStock(p)) { delete cart[id]; removed = true; continue; }
      if (q > cap(p)) cart[id] = cap(p);
    }
    if (removed) App.toast(t('outCart'));
    saveCart();
  }
  function items() { return Object.entries(cart).map(([id, q]) => ({ p: byId(id), q })).filter(x => x.p && x.q > 0 && App.inStock(x.p)); }
  function ensureOrderNo() {
    if (!orderNo) { orderNo = (Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4)).toUpperCase(); App.store.set('orderNo', orderNo); }
    return orderNo;
  }
  function orderText() {
    const it = items(); if (!it.length) return '';
    const tot = it.reduce((s, x) => s + price(x.p).final * x.q, 0);
    const v = id => $(id).value.trim();
    const no = ensureOrderNo();
    const lines = [
      t('orderNew', storeName()), `${t('orderNo')}: ${no}`, '',
      ...it.map(x => `• ${App.pick(x.p.name)} × ${x.q} = ${money(price(x.p).final * x.q)}`), '',
      `${t('orderTotal')}: ${money(tot)}`, '',
      `${t('name')}: ${v('cname')}`, `${t('phone')}: ${v('cphone')}`, `${t('address')}: ${v('caddr')}`
    ];
    if (v('cnote')) lines.push(`${t('notes')}: ${v('cnote')}`);
    /* machine-readable line the admin page reads to take the quantities out of stock */
    lines.push('', `${t('orderCode')}:`, `#${no}/${it.map(x => `${x.p.id}:${x.q}`).join(',')}`);
    return lines.join('\n');
  }
  function renderCart() {
    const it = items();
    $('cnt').textContent = App.num(it.reduce((s, x) => s + x.q, 0));
    $('clist').innerHTML = it.length ? it.map(({ p, q }) => `<div class="ci"><div class="t">${App.pic(p)}</div><div><b>${esc(App.pick(p.name))}</b><div class="note">${esc(money(price(p).final))}${q >= cap(p) && p.stock != null ? ' · ' + esc(t('maxQty', App.num(p.stock))) : ''}</div></div><div class="qty"><button type="button" data-inc="${esc(p.id)}" aria-label="${esc(t('inc'))}" ${q >= cap(p) ? 'disabled' : ''}>+</button><span>${App.num(q)}</span><button type="button" data-dec="${esc(p.id)}" aria-label="${esc(t('dec'))}">−</button></div></div>`).join('')
      : `<p class="note">${esc(t('emptyCart'))}</p>`;
    $('ctotal').textContent = money(it.reduce((s, x) => s + price(x.p).final * x.q, 0));
    updateWa();
  }
  function updateWa() {
    const n = items().length, ph = settings.phone;
    const ready = n && ['cname', 'cphone', 'caddr'].every(id => $(id).value.trim());
    const a = $('wa');
    if (ph && ready) { a.href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(orderText()); a.setAttribute('aria-disabled', 'false'); }
    else { a.href = '#'; a.setAttribute('aria-disabled', 'true'); }
    $('cstatus').textContent = !n ? '' : !ph ? t('waNoPhone') : !ready ? t('waFill') : '';
  }
  function add(id) {
    const p = byId(id); if (!p || !App.inStock(p)) return;
    const q = cart[id] || 0;
    if (q >= cap(p)) { App.toast(t('maxQty', App.num(cap(p)))); return; }
    cart[id] = q + 1; saveCart(); renderCart(); App.toast(t('added'));
  }

  function openView(id) {
    const p = byId(id); if (!p) return;
    const ok = App.inStock(p), pr = price(p);
    const c = p.catId && cats.find(k => k.id === p.catId);
    const until = pr.pct ? ((p.disc && App.live(p.disc.until) && p.disc.until) || (c && c.discount && c.until) || '') : '';
    $('vt').textContent = App.pick(p.name);
    $('vbody').innerHTML = `<div class="pv"><div class="im">${App.pic(p)}</div><div>
      <span class="note">${esc(catLabel(p))}</span><h3>${esc(App.pick(p.name))}</h3>
      <div class="price"><b style="font-size:24px">${esc(money(pr.final))}</b>${pr.pct ? `<s>${esc(money(pr.base))}</s> <span class="tag" style="position:static">${esc(t('off', App.num(pr.pct)))}</span>` : ''}</div>
      ${until ? `<div class="note">${esc(t('until', until))}</div>` : ''}
      ${ok && p.stock != null && p.stock <= 5 ? `<div class="low">${esc(t('left', App.num(p.stock)))}</div>` : ''}
      <p>${esc(App.pick(p.desc))}</p>
      <button class="primary" type="button" data-add="${esc(p.id)}" style="width:100%" ${ok ? '' : 'disabled'}>${esc(ok ? t('add') : t('unavailableNow'))}</button></div></div>`;
    if (!$('view').open) $('view').showModal();
  }

  function render() { applySettings(); renderChips(); renderGrid(); renderCart(); }

  /* events */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.close !== undefined) { b.closest('dialog').close(); return; }
    if (d.cat) { filter = d.cat; renderChips(); renderGrid(); return; }
    if (d.add) { add(d.add); return; }
    if (d.view) { openView(d.view); return; }
    if (d.inc) { add(d.inc); return; }
    if (d.dec) { cart[d.dec] = (cart[d.dec] || 0) - 1; if (cart[d.dec] <= 0) delete cart[d.dec]; saveCart(); renderCart(); }
  });
  document.querySelectorAll('dialog').forEach(dl => dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }));
  $('cartBtn').addEventListener('click', () => { renderCart(); $('cart').showModal(); });
  $('q').addEventListener('input', renderGrid);
  $('sform').addEventListener('submit', e => { e.preventDefault(); renderGrid(); });
  $('sort').addEventListener('change', renderGrid);
  $('cform').addEventListener('input', updateWa);
  $('cform').addEventListener('submit', e => e.preventDefault());
  $('wa').addEventListener('click', e => {
    if ($('wa').getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    /* WhatsApp opens through the link itself; the order service (if set) takes the quantities out of stock */
    const it = items();
    if (settings.orderApi && it.length) {
      const body = JSON.stringify({ no: ensureOrderNo(), items: it.map(x => ({ id: x.p.id, q: x.q })), total: it.reduce((s, x) => s + price(x.p).final * x.q, 0) });
      try { fetch(settings.orderApi, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true }).catch(() => {}); } catch (er) {}
      /* show the sold quantities right away on this device */
      for (const x of it) if (x.p.stock != null) x.p.stock = Math.max(0, x.p.stock - x.q);
    }
    setTimeout(() => {
      cart = {}; orderNo = ''; App.store.set('orderNo', null); saveCart();
      if ($('cart').open) $('cart').close();
      render(); App.toast(t('sent'));
    }, 600);
  });
  $('copyOrder').addEventListener('click', async () => {
    const txt = orderText(); if (!txt) { App.toast(t('emptyCart')); return; }
    try { await navigator.clipboard.writeText(txt); App.toast(t('copied')); } catch (e) { App.toast(t('copyFail')); }
  });
  $('clearCart').addEventListener('click', () => { cart = {}; orderNo = ''; App.store.set('orderNo', null); saveCart(); renderCart(); });
  document.addEventListener('langchange', () => {
    render();
    if ($('view').open) { const id = $('vbody').querySelector('[data-add]')?.dataset.add; if (id) openView(id); }
  });

  /* keep checkout fields across reloads */
  ['cname', 'cphone', 'caddr'].forEach(id => {
    const v = App.store.get('co-' + id); if (v) $(id).value = v;
    $(id).addEventListener('change', () => App.store.set('co-' + id, $(id).value));
  });

  /*
   * Load data. Fast path: read the newest commit straight from GitHub, so changes saved in the
   * admin page show on the next visit without waiting for GitHub Pages to rebuild the site.
   * If that fails (not on github.io, or GitHub's hourly limit for this visitor), read this site's own copy.
   */
  async function loadFrom(base, bust) {
    const get = (f, fallback) => fetch(base + f + bust, { cache: 'no-store' }).then(r => r.ok ? r.json() : fallback).catch(() => fallback);
    const pr = await fetch(base + 'data/products.json' + bust, { cache: 'no-store' });
    if (!pr.ok) throw new Error(pr.status);
    return Promise.all([pr.json(), get('data/settings.json', {}), get('data/categories.json', [])]);
  }
  async function loadFresh() {
    const r = App.repoGuess(); if (!r) throw new Error('not github.io');
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}/commits/main`, { headers: { Accept: 'application/vnd.github.sha' }, cache: 'no-store' });
    const sha = (await res.text()).trim();
    if (!res.ok || !/^[0-9a-f]{40}$/.test(sha)) throw new Error('sha');
    const base = `https://raw.githubusercontent.com/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}/${sha}/`;
    const data = await loadFrom(base, '');
    App.assetBase = base;
    return data;
  }
  loadFresh().catch(() => loadFrom('', '?v=' + Date.now())).then(([p, s, c]) => {
    products = (Array.isArray(p) ? p : (p.products || [])).map(App.norm).filter(x => x.id);
    settings = App.normSettings(s);
    cats = (Array.isArray(c) ? c : []).map(App.normCat).filter(x => x.id);
    loaded = true; fixCart(); render();
  }).catch(() => { failed = true; render(); });

  render();
})();
