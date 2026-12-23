/* Customer storefront: reads data/*.json, cart in localStorage, checkout via WhatsApp. */
(function () {
  const $ = id => document.getElementById(id);
  const { esc, t } = App;

  let products = [], cats = [], settings = App.normSettings({}), filter = '*', loaded = false, failed = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNew = p => p.created && Date.now() - p.created < 7 * 864e5;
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
    $('ftag').textContent = App.pick(settings.tagline) || t('defaultTag');
    const fab = $('waFab'); fab.hidden = !settings.phone;
    if (settings.phone) fab.href = 'https://wa.me/' + settings.phone;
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
  /* a main section opens on its first sub-section that has products (there is no "all" tab) */
  function resolve(key) {
    if (!key.startsWith('c:')) return key;
    const c = cats.find(k => k.id === key.slice(2));
    if (!c || topOf(c.id) !== c) return key;
    const sub = kids(c.id).find(k => products.some(p => p.catId === k.id));
    return sub && !products.some(p => p.catId === c.id) ? 'c:' + sub.id : key;
  }

  function renderChips() {
    const s = sections(), offers = hasOffers();
    /* no "all products" tab: the customer always browses one section (or the offers) */
    const first = offers ? 'offers' : s.length ? resolve(s[0].key) : '*';
    if (!filter.startsWith('c:') && ![...(offers ? ['offers'] : []), ...s.map(x => x.key)].includes(filter)) filter = first;
    $('chips').setAttribute('aria-label', t('sectionsT'));
    if (filter.startsWith('c:') && !cats.some(c => c.id === filter.slice(2) && products.some(p => inSection(p, c.id)))) filter = first;
    $('chips').hidden = !s.length && !offers;
    const top = filter.startsWith('c:') ? topOf(filter.slice(2)) : null;
    const on = x => x.key === filter || (top && x.key === 'c:' + top.id);
    filter = resolve(filter);
    $('chips').innerHTML = [...(offers ? [{ key: 'offers', label: t('offers') }] : []), ...s]
      .map(x => `<button class="chip" type="button" data-cat="${esc(x.key)}" aria-pressed="${!!on(x)}">${esc(x.label)}</button>`).join('');
    const sub = subSections();
    $('subchips').hidden = !sub;
    $('subchips').innerHTML = sub ? [...sub.subs.map(k => ({ key: 'c:' + k.id, label: App.pick(k.name) }))]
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
    /* a search looks through every section */
    const r = products.filter(p => (q ? true : match(p)) && (!q || [p.name.ar, p.name.en, p.desc.ar, p.desc.en, catLabel(p)].join(' ').toLowerCase().includes(q)));
    const s = $('sort').value;
    const cmp = {
      low: (a, b) => price(a).final - price(b).final,
      high: (a, b) => price(b).final - price(a).final,
      name: (a, b) => App.pick(a.name).localeCompare(App.pick(b.name), App.lang, { numeric: true })
    }[s] || ((a, b) => b.created - a.created);
    /* sold-out items go last */
    return r.sort((a, b) => (App.inStock(b) - App.inStock(a)) || cmp(a, b));
  }

  const cartIco = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L22 8H6"/></svg>';
  const eyeIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  function tags(p) {
    const pr = price(p), ok = App.inStock(p);
    return `<span class="tags">${!ok ? `<span class="tag out">${esc(t('out'))}</span>` : ''}${ok && pr.pct ? `<span class="tag">${esc(t('off', App.num(pr.pct)))}</span>` : ''}${ok && isNew(p) ? `<span class="tag new">${esc(t('newB'))}</span>` : ''}</span>`;
  }
  function card(p, i) {
    const pr = price(p), ok = App.inStock(p), name = App.pick(p.name);
    const low = ok && p.stock != null && p.stock <= 5;
    return `<article class="p" style="--d:${Math.min(i % 12, 11) * 45}ms">
      <div style="position:relative"><button class="ph" type="button" data-view="${esc(p.id)}" aria-label="${esc(t('details') + ': ' + name)}">${App.pic(p)}</button>${tags(p)}
      <button class="quick" type="button" data-view="${esc(p.id)}" aria-label="${esc(t('quickView'))}" tabindex="-1">${eyeIco}</button></div>
      <div class="b"><span class="c">${esc(catLabel(p))}</span><h3>${esc(name)}</h3>
      ${low ? `<span class="low">${esc(t('left', App.num(p.stock)))}</span>` : ''}
      <div class="price"><b>${esc(money(pr.final))}</b>${pr.pct ? `<s>${esc(money(pr.base))}</s>` : ''}</div>
      <button class="add" type="button" data-add="${esc(p.id)}" ${ok ? '' : 'disabled'}>${ok ? cartIco : ''}<span>${esc(ok ? t('add') : t('unavailable'))}</span></button></div>
    </article>`;
  }

  /* reveal cards as they scroll into view */
  const io = 'IntersectionObserver' in window && !calm ? new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -40px 0px' }) : null;
  function reveal(root) { root.querySelectorAll('.p:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in')); }

  function renderGrid() {
    const s = sections().find(x => x.key === filter);
    const path = filter.startsWith('c:') ? App.catPath(cats, filter.slice(2)) : '';
    const q = $('q').value.trim();
    $('ltitle').textContent = q ? t('results', q) : filter === '*' ? t('allProducts') : filter === 'offers' ? t('offers') : (path || (s ? s.label : t('allProducts')));
    if (failed) { $('lnote').textContent = t('loadErr'); $('grid').innerHTML = ''; return; }
    if (!loaded) { $('lnote').textContent = t('loading'); $('grid').innerHTML = Array.from({ length: 8 }, () => '<div class="sk" aria-hidden="true"><i class="a"></i><i class="l"></i><i class="l2"></i></div>').join(''); return; }
    const r = filtered();
    $('lnote').textContent = products.length ? t('nProducts', App.num(r.length)) : '';
    if (!products.length) { $('grid').innerHTML = `<div class="empty"><h3>${esc(t('storeEmpty'))}</h3><p class="note">${esc(t('emptyHint'))}</p></div>`; return; }
    if (!r.length) { $('grid').innerHTML = `<div class="empty"><h3>${esc(t('noResults'))}</h3><p class="note">${esc(t('tryOther'))}</p></div>`; return; }
    $('grid').innerHTML = r.map(card).join('');
    reveal($('grid'));
  }

  /* hero: product count, offers button, featured slider */
  let slideIdx = 0, slideTimer = null, featured = [];
  function renderHero() {
    const avail = products.filter(App.inStock);
    $('pcount').textContent = t('pcount', App.num(avail.length));
    $('offersCta').hidden = !hasOffers();
    const withImg = avail.filter(p => p.img);
    const pool = withImg.length >= 3 ? withImg : avail;
    featured = [...pool].sort((a, b) => (price(b).pct - price(a).pct) || (b.created - a.created)).slice(0, 6);
    $('feat').hidden = !featured.length;
    $('slides').innerHTML = featured.map((p, i) => {
      const pr = price(p);
      return `<div class="slide" role="group" aria-label="${i + 1} / ${featured.length}"><button class="im" type="button" data-view="${esc(p.id)}" aria-label="${esc(t('details') + ': ' + App.pick(p.name))}">${App.pic(p)}${tags(p)}</button>
        <div><span class="sc">${esc(catLabel(p))}</span><h3>${esc(App.pick(p.name))}</h3>
        <div class="price"><b>${esc(money(pr.final))}</b>${pr.pct ? `<s>${esc(money(pr.base))}</s>` : ''}</div>
        <button class="primary add2" type="button" data-add="${esc(p.id)}">${esc(t('add'))}</button></div></div>`;
    }).join('');
    $('dots').innerHTML = featured.map((_, i) => `<button type="button" data-dot="${i}" aria-label="${i + 1}" aria-current="${i === slideIdx}"></button>`).join('');
    slideIdx = Math.min(slideIdx, Math.max(0, featured.length - 1));
    autoplay();
  }
  function go(i, smooth = true) {
    if (!featured.length) return;
    slideIdx = (i + featured.length) % featured.length;
    const box = $('slides'), x = slideIdx * (box.clientWidth + 14);
    box.scrollTo({ left: getComputedStyle(box).direction === 'rtl' ? -x : x, behavior: smooth && !calm ? 'smooth' : 'auto' });
    $('dots').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === slideIdx));
  }
  function autoplay() {
    clearInterval(slideTimer);
    if (calm || featured.length < 2) return;
    slideTimer = setInterval(() => { if (!document.hidden) go(slideIdx + 1); }, 4500);
  }

  /* shop-by-section tiles */
  function renderTiles() {
    const tops = App.catTree(cats).filter(x => !x.depth).map(x => x.c).map(c => ({ c, list: products.filter(p => inSection(p, c.id)) })).filter(x => x.list.length);
    $('tilesec').hidden = tops.length < 2;
    $('tiles').innerHTML = tops.map(({ c, list }) => {
      const pic = list.find(p => p.img) || list[0];
      return `<button class="tile" type="button" data-cat="c:${esc(c.id)}" data-jump>${App.pic(pic)}<span class="go" aria-hidden="true">↗</span><span class="tt"><b>${esc(App.pick(c.name))}</b><span>${esc(t('viewAll', App.num(list.length)))}</span></span></button>`;
    }).join('');
    $('flinks').innerHTML = tops.map(({ c }) => `<li><button type="button" data-cat="c:${esc(c.id)}" data-jump>${esc(App.pick(c.name))}</button></li>`).join('');
  }

  /* little "fly to cart" animation from a product picture */
  function fly(fromBtn) {
    const btn = $('cartBtn'); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
    if (calm || !fromBtn) return;
    const box = fromBtn.closest('.p, .slide, .pv');
    const img = box && box.querySelector('.ph img, .ph svg, .im img, .im svg');
    if (!img) return;
    const a = img.getBoundingClientRect(), b = btn.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'fly';
    const size = Math.min(a.width, 160);
    Object.assign(f.style, { left: a.left + (a.width - size) / 2 + 'px', top: a.top + (a.height - size) / 2 + 'px', width: size + 'px', height: size + 'px' });
    f.appendChild(img.cloneNode(true)); document.body.appendChild(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    requestAnimationFrame(() => { f.style.transform = `translate(${dx}px,${dy}px) scale(.15)`; f.style.opacity = '.4'; });
    setTimeout(() => f.remove(), 750);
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
  function add(id, btn, n = 1) {
    const p = byId(id); if (!p || !App.inStock(p)) return;
    const q = cart[id] || 0;
    if (q >= cap(p)) { App.toast(t('maxQty', App.num(cap(p)))); return; }
    cart[id] = Math.min(cap(p), q + n); saveCart(); renderCart(); App.toast(t('added'));
    fly(btn);
    if (btn && btn.classList.contains('add')) {
      const sp = btn.querySelector('span'); const old = sp && sp.textContent;
      btn.classList.add('ok'); if (sp) sp.textContent = t('addedShort');
      setTimeout(() => { btn.classList.remove('ok'); if (sp) sp.textContent = old; }, 1200);
    }
  }

  let viewQty = 1;
  function openView(id) {
    const p = byId(id); if (!p) return;
    const ok = App.inStock(p), pr = price(p);
    const c = p.catId && cats.find(k => k.id === p.catId);
    const parent = c && c.parent && cats.find(k => k.id === c.parent);
    const until = pr.pct ? ((p.disc && App.live(p.disc.until) && p.disc.until) || (c && c.discount && c.until) || (parent && parent.discount && parent.until) || '') : '';
    viewQty = 1;
    const top = p.catId ? topOf(p.catId) : null;
    const rel = products.filter(x => x.id !== p.id && App.inStock(x) && (top ? inSection(x, top.id) : true))
      .sort((a, b) => ((b.catId === p.catId) - (a.catId === p.catId)) || (b.created - a.created)).slice(0, 8);
    $('vt').textContent = App.pick(p.name);
    $('vbody').innerHTML = `<div class="pv"><div class="im" id="vim">${App.pic(p)}${tags(p)}</div><div>
      <span class="note">${esc(catLabel(p))}</span><h3>${esc(App.pick(p.name))}</h3>
      <div class="price"><b style="font-size:26px">${esc(money(pr.final))}</b>${pr.pct ? `<s>${esc(money(pr.base))}</s>` : ''}</div>
      ${until ? `<div class="note">${esc(t('until', until))}</div>` : ''}
      ${ok && p.stock != null && p.stock <= 5 ? `<div class="low">${esc(t('left', App.num(p.stock)))}</div>` : ''}
      <p>${esc(App.pick(p.desc))}</p>
      ${ok ? `<div class="vq"><span class="note">${esc(t('quantity'))}</span><div class="qty"><button type="button" data-vq="1" aria-label="${esc(t('inc'))}">+</button><span id="vqn">${App.num(1)}</span><button type="button" data-vq="-1" aria-label="${esc(t('dec'))}">−</button></div></div>` : ''}
      <button class="primary" type="button" data-vadd="${esc(p.id)}" style="width:100%" ${ok ? '' : 'disabled'}>${esc(ok ? t('add') : t('unavailableNow'))}</button></div></div>
      ${rel.length ? `<div class="rel"><h4>${esc(t('related'))}</h4><div class="rrow">${rel.map(x => `<button class="rc" type="button" data-view="${esc(x.id)}"><div class="t2">${App.pic(x)}</div><b>${esc(App.pick(x.name))}</b><span>${esc(money(price(x).final))}</span></button>`).join('')}</div></div>` : ''}`;
    $('vbody').dataset.id = p.id;
    if (!$('view').open) $('view').showModal(); else $('view').querySelector('.db').scrollTop = 0;
    $('vim').addEventListener('click', e => { if (!calm && e.target.tagName === 'IMG') e.currentTarget.classList.toggle('zoom'); });
  }

  function render() { applySettings(); renderChips(); renderGrid(); renderCart(); if (loaded) { renderHero(); renderTiles(); } }

  /* events */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.close !== undefined) { b.closest('dialog').close(); return; }
    if (d.cat) {
      filter = d.cat; $('q').value = ''; $('chips').classList.remove('dim'); renderChips(); renderGrid();
      if (d.jump !== undefined || b.id === 'offersCta') $('shop').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
      return;
    }
    if (d.add) { add(d.add, b); return; }
    if (d.vadd) { add(d.vadd, b, viewQty); return; }
    if (d.vq) {
      const p = byId($('vbody').dataset.id); if (!p) return;
      viewQty = Math.max(1, Math.min(cap(p) - (cart[p.id] || 0) || 1, viewQty + Number(d.vq)));
      $('vqn').textContent = App.num(viewQty); return;
    }
    if (d.dot) { go(Number(d.dot)); autoplay(); return; }
    if (d.view) { openView(d.view); return; }
    if (d.inc) { add(d.inc); return; }
    if (d.dec) { cart[d.dec] = (cart[d.dec] || 0) - 1; if (cart[d.dec] <= 0) delete cart[d.dec]; saveCart(); renderCart(); }
  });
  document.querySelectorAll('dialog').forEach(dl => dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }));
  $('cartBtn').addEventListener('click', () => { renderCart(); $('cart').showModal(); });
  $('fPrev').addEventListener('click', () => { go(slideIdx - 1); autoplay(); });
  $('fNext').addEventListener('click', () => { go(slideIdx + 1); autoplay(); });
  $('feat').addEventListener('pointerenter', () => clearInterval(slideTimer));
  $('feat').addEventListener('pointerleave', autoplay);
  $('feat').addEventListener('focusin', () => clearInterval(slideTimer));
  let st; $('slides').addEventListener('scroll', () => {
    clearTimeout(st); st = setTimeout(() => {
      const w = $('slides').clientWidth; if (!w) return;
      const i = Math.round(Math.abs($('slides').scrollLeft) / (w + 14));
      if (i !== slideIdx && i < featured.length) { slideIdx = i; $('dots').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === slideIdx)); }
    }, 80);
  }, { passive: true });
  $('feat').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const fwd = (e.key === 'ArrowLeft') === (App.lang === 'ar'); go(slideIdx + (fwd ? 1 : -1)); autoplay(); }
  });
  /* header shadow and back-to-top */
  addEventListener('scroll', () => {
    const y = scrollY;
    $('top').classList.toggle('scrolled', y > 8);
    $('toTop').classList.toggle('on', y > 700);
  }, { passive: true });
  $('toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));
  $('q').addEventListener('input', () => { renderGrid(); $('chips').classList.toggle('dim', !!$('q').value.trim()); });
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
    if ($('view').open) { const id = $('vbody').dataset.id; if (id) openView(id); }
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
