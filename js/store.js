/* Customer storefront: reads data/*.json, cart in localStorage, checkout via WhatsApp. */
(function () {
  const $ = id => document.getElementById(id);
  const { esc, t } = App;

  let products = [], settings = App.normSettings({}), cat = '*', loaded = false, failed = false;
  let cart = {};
  try { cart = JSON.parse(App.store.get('cart') || '{}') || {}; } catch (e) { cart = {}; }
  const saveCart = () => App.store.set('cart', JSON.stringify(cart));
  const money = n => App.money(n, settings);
  const byId = id => products.find(p => p.id === id);

  function storeName() { return App.pick(settings.name) || t('defaultName'); }

  function applySettings() {
    document.querySelectorAll('.sname').forEach(e => { e.textContent = storeName(); });
    $('htag').textContent = App.pick(settings.tagline) || t('defaultTag');
    document.title = storeName();
    $('fphone').textContent = settings.phone ? `${t('wa')}: +${settings.phone}` : '';
  }

  function cats() {
    const seen = new Map();
    for (const p of products) { const k = (p.cat.ar || p.cat.en).trim(); if (k && !seen.has(k)) seen.set(k, p.cat); }
    return [...seen.entries()];
  }

  function renderChips() {
    const c = cats();
    if (cat !== '*' && !c.some(([k]) => k === cat)) cat = '*';
    $('chips').setAttribute('aria-label', t('all'));
    $('chips').innerHTML = [['*', null], ...c].map(([k, v]) =>
      `<button class="chip" type="button" data-cat="${esc(k)}" aria-pressed="${k === cat}">${esc(k === '*' ? t('all') : App.pick(v))}</button>`).join('');
  }

  function filtered() {
    const q = $('q').value.trim().toLowerCase();
    const r = products.filter(p => {
      if (cat !== '*' && (p.cat.ar || p.cat.en).trim() !== cat) return false;
      if (!q) return true;
      return [p.name.ar, p.name.en, p.desc.ar, p.desc.en, p.cat.ar, p.cat.en].join(' ').toLowerCase().includes(q);
    });
    const s = $('sort').value;
    const cmp = {
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      name: (a, b) => App.pick(a.name).localeCompare(App.pick(b.name), App.lang),
      new: (a, b) => b.created - a.created
    }[s] || ((a, b) => b.created - a.created);
    return r.sort(cmp);
  }

  function card(p) {
    const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
    const out = !p.avail;
    const name = App.pick(p.name);
    return `<article class="p">
      <button class="ph" type="button" data-view="${esc(p.id)}" aria-label="${esc(t('details') + ': ' + name)}">${App.pic(p)}${out ? `<span class="tag out">${esc(t('out'))}</span>` : off ? `<span class="tag">${esc(t('off', App.num(off)))}</span>` : ''}</button>
      <div class="b"><span class="c">${esc(App.pick(p.cat))}</span><h3>${esc(name)}</h3>
      <div class="price"><b>${esc(money(p.price))}</b>${off ? `<s>${esc(money(p.old))}</s>` : ''}</div>
      <button class="add" type="button" data-add="${esc(p.id)}" ${out ? 'disabled' : ''}>${esc(out ? t('unavailable') : t('add'))}</button></div>
    </article>`;
  }

  function renderGrid() {
    const label = cat === '*' ? t('allProducts') : App.pick((cats().find(([k]) => k === cat) || [])[1]);
    $('ltitle').textContent = label;
    if (failed) { $('lnote').textContent = t('loadErr'); $('grid').innerHTML = ''; return; }
    if (!loaded) { $('lnote').textContent = t('loading'); return; }
    const r = filtered();
    $('lnote').textContent = products.length ? t('nProducts', App.num(r.length)) : '';
    if (!products.length) {
      $('grid').innerHTML = `<div class="empty"><h3>${esc(t('storeEmpty'))}</h3><p class="note">${esc(t('emptyHint'))}</p></div>`;
      return;
    }
    if (!r.length) {
      $('grid').innerHTML = `<div class="empty"><h3>${esc(t('noResults'))}</h3><p class="note">${esc(t('tryOther'))}</p></div>`;
      return;
    }
    $('grid').innerHTML = r.map(card).join('');
  }

  /* cart */
  function items() { return Object.entries(cart).map(([id, q]) => ({ p: byId(id), q })).filter(x => x.p && x.q > 0); }
  function orderText() {
    const it = items(); if (!it.length) return '';
    const tot = it.reduce((s, x) => s + x.p.price * x.q, 0);
    const v = id => $(id).value.trim();
    const lines = [
      t('orderNew', storeName()), '',
      ...it.map(x => `• ${App.pick(x.p.name)} × ${x.q} = ${money(x.p.price * x.q)}`), '',
      `${t('orderTotal')}: ${money(tot)}`, '',
      `${t('name')}: ${v('cname')}`, `${t('phone')}: ${v('cphone')}`, `${t('address')}: ${v('caddr')}`
    ];
    if (v('cnote')) lines.push(`${t('notes')}: ${v('cnote')}`);
    return lines.join('\n');
  }
  function renderCart() {
    const it = items();
    $('cnt').textContent = App.num(it.reduce((s, x) => s + x.q, 0));
    $('clist').innerHTML = it.length ? it.map(({ p, q }) => `<div class="ci"><div class="t">${App.pic(p)}</div><div><b>${esc(App.pick(p.name))}</b><div class="note">${esc(money(p.price))}</div></div><div class="qty"><button type="button" data-inc="${esc(p.id)}" aria-label="${esc(t('inc'))}">+</button><span>${App.num(q)}</span><button type="button" data-dec="${esc(p.id)}" aria-label="${esc(t('dec'))}">−</button></div></div>`).join('')
      : `<p class="note">${esc(t('emptyCart'))}</p>`;
    $('ctotal').textContent = money(it.reduce((s, x) => s + x.p.price * x.q, 0));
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

  function openView(id) {
    const p = byId(id); if (!p) return;
    const out = !p.avail, off = p.old > p.price;
    $('vt').textContent = App.pick(p.name);
    $('vbody').innerHTML = `<div class="pv"><div class="im">${App.pic(p)}</div><div>
      <span class="note">${esc(App.pick(p.cat))}</span><h3>${esc(App.pick(p.name))}</h3>
      <div class="price"><b style="font-size:24px">${esc(money(p.price))}</b>${off ? `<s>${esc(money(p.old))}</s>` : ''}</div>
      <p>${esc(App.pick(p.desc))}</p>
      <button class="primary" type="button" data-add="${esc(p.id)}" style="width:100%" ${out ? 'disabled' : ''}>${esc(out ? t('unavailableNow') : t('add'))}</button></div></div>`;
    if (!$('view').open) $('view').showModal();
  }

  function render() { applySettings(); renderChips(); renderGrid(); renderCart(); }

  /* events */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.close !== undefined) { b.closest('dialog').close(); return; }
    if (d.cat) { cat = d.cat; renderChips(); renderGrid(); return; }
    if (d.add) { cart[d.add] = (cart[d.add] || 0) + 1; saveCart(); renderCart(); App.toast(t('added')); return; }
    if (d.view) { openView(d.view); return; }
    if (d.inc) { cart[d.inc] = (cart[d.inc] || 0) + 1; saveCart(); renderCart(); return; }
    if (d.dec) { cart[d.dec] = (cart[d.dec] || 0) - 1; if (cart[d.dec] <= 0) delete cart[d.dec]; saveCart(); renderCart(); }
  });
  document.querySelectorAll('dialog').forEach(dl => dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }));
  $('cartBtn').addEventListener('click', () => { renderCart(); $('cart').showModal(); });
  $('q').addEventListener('input', renderGrid);
  $('sform').addEventListener('submit', e => { e.preventDefault(); renderGrid(); });
  $('sort').addEventListener('change', renderGrid);
  $('cform').addEventListener('input', updateWa);
  $('cform').addEventListener('submit', e => e.preventDefault());
  $('wa').addEventListener('click', e => { if ($('wa').getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  $('copyOrder').addEventListener('click', async () => {
    const txt = orderText(); if (!txt) { App.toast(t('emptyCart')); return; }
    try { await navigator.clipboard.writeText(txt); App.toast(t('copied')); } catch (e) { App.toast(t('copyFail')); }
  });
  $('clearCart').addEventListener('click', () => { cart = {}; saveCart(); renderCart(); });
  document.addEventListener('langchange', () => {
    render();
    if ($('view').open) { const id = $('vbody').querySelector('[data-add]')?.dataset.add; if (id) openView(id); }
  });

  /* keep checkout fields across reloads */
  ['cname', 'cphone', 'caddr'].forEach(id => {
    const v = App.store.get('co-' + id); if (v) $(id).value = v;
    $(id).addEventListener('change', () => App.store.set('co-' + id, $(id).value));
  });

  /* load data (query string avoids the GitHub Pages cache so edits show quickly) */
  const bust = '?v=' + Date.now();
  Promise.all([
    fetch('data/products.json' + bust, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch('data/settings.json' + bust, { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  ]).then(([p, s]) => {
    products = (Array.isArray(p) ? p : (p.products || [])).map(App.norm).filter(x => x.id);
    settings = App.normSettings(s);
    loaded = true; render();
  }).catch(() => { failed = true; render(); });

  render();
})();
