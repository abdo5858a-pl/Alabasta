/* Admin panel: edits data/*.json (products, sections, orders, settings) and images/ in the GitHub repo through the GitHub REST API. */
(function () {
  const $ = id => document.getElementById(id);
  const { esc, t } = App;
  const API = 'https://api.github.com';
  const FILES = { products: 'data/products.json', settings: 'data/settings.json', cats: 'data/categories.json', orders: 'data/orders.json' };

  let cfg = null;              // {owner, repo, branch, token}
  const sha = {};              // file key -> blob sha of the version we last read or wrote
  let products = [], cats = [], orders = [];
  let settings = App.normSettings({});
  let editId = null, editImg = '', newBlob = null, removeImg = false, editCat = null;
  const picked = new Set();    // product ids ticked in the list
  const localImg = {};         // path -> object URL, for photos uploaded this session (before Pages redeploys)
  let busy = false;

  /* ---------- GitHub API ---------- */
  async function gh(path, opts = {}) {
    const res = await fetch(`${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${path}`, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) },
      cache: 'no-store'
    });
    if (!res.ok) { const err = new Error(`HTTP ${res.status}`); err.status = res.status; try { err.body = await res.json(); } catch (e) {} throw err; }
    return res.status === 204 ? null : res.json();
  }
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  function b64FromText(s) {
    const bytes = new TextEncoder().encode(s); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function textFromB64(b) {
    const bin = atob(b.replace(/\s/g, '')); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  const b64FromBlob = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });

  async function getFile(path) {
    try {
      const j = await gh(`/contents/${enc(path)}?ref=${encodeURIComponent(cfg.branch)}`);
      let text = j.content ? textFromB64(j.content) : '';
      if (!j.content && j.size > 0) { const blob = await gh(`/git/blobs/${j.sha}`); text = textFromB64(blob.content); }
      return { sha: j.sha, text };
    } catch (e) { if (e.status === 404) return { sha: null, text: '' }; throw e; }
  }
  function putFile(path, contentB64, message, sha) {
    const body = { message, content: contentB64, branch: cfg.branch };
    if (sha) body.sha = sha;
    return gh(`/contents/${enc(path)}`, { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  }
  async function deleteFile(path, message) {
    try {
      const j = await gh(`/contents/${enc(path)}?ref=${encodeURIComponent(cfg.branch)}`);
      await gh(`/contents/${enc(path)}`, { method: 'DELETE', body: JSON.stringify({ message, sha: j.sha, branch: cfg.branch }), headers: { 'Content-Type': 'application/json' } });
    } catch (e) { if (e.status !== 404) console.warn('delete failed', path, e); }
  }


  /* ---------- data ---------- */
  const parse = (txt, fb) => { try { return txt ? JSON.parse(txt) : fb; } catch (e) { return fb; } };
  async function loadData() {
    const keys = Object.keys(FILES);
    const res = await Promise.all(keys.map(k => getFile(FILES[k])));
    const d = {};
    keys.forEach((k, i) => { sha[k] = res[i].sha; d[k] = res[i].text; });
    const p = parse(d.products, []);
    products = (Array.isArray(p) ? p : (p.products || [])).map(App.norm).filter(x => x.id);
    settings = App.normSettings(parse(d.settings, {}));
    cats = (parse(d.cats, []) || []).map(App.normCat).filter(x => x.id);
    orders = Array.isArray(parse(d.orders, [])) ? parse(d.orders, []) : [];
    for (const id of [...picked]) if (!products.some(p => p.id === id)) picked.delete(id);
    render(); fillSettings();
  }
  /** Write one JSON file. On a version clash, reload everything and ask the owner to retry. */
  async function saveJson(key, data, message) {
    const json = JSON.stringify(data, null, 2) + '\n';
    try {
      const r = await putFile(FILES[key], b64FromText(json), message, sha[key]);
      sha[key] = r.content.sha;
    } catch (e) {
      if (e.status === 409 || e.status === 422) { await loadData(); const err = new Error(t('conflict')); err.conflict = true; throw err; }
      throw e;
    }
  }
  /** Change a file from its latest version, retrying once if it changed on GitHub meanwhile (e.g. a new order). */
  async function update(key, fn, message) {
    for (let i = 0; ; i++) {
      try {
        if (key === 'products') { await saveProducts(fn(products), message); return; }
        const next = fn(orders); await saveJson('orders', next, message); orders = next; return;
      } catch (e) { if (!e.conflict || i >= 2) throw e; }
    }
  }
  async function saveProducts(next, message) {
    await saveJson('products', next.map(App.plain), message);
    products = next.map(p => App.norm(App.plain(p)));
  }
  const slug = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pname = p => p.name.en || p.name.ar;

  /* ---------- rendering ---------- */
  const money = n => App.money(n, settings);
  const imgSrc = p => localImg[p.img] || (cfg && p.img ? `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${p.img}` : '');
  const price = p => App.priceOf(p, cats);
  const catName = id => App.catPath(cats, id);
  const subIds = id => cats.filter(c => c.parent === id && c.id !== id).map(c => c.id);
  const isLow = p => p.stock != null && p.stock > 0 && p.stock <= 5;

  function render() {
    $('storeTitle').textContent = App.pick(settings.name) || t('defaultName');
    const avail = products.filter(App.inStock).length;
    $('stats').innerHTML = [[t('statTotal'), products.length], [t('statAvail'), avail], [t('statOut'), products.length - avail],
      [t('statLow'), products.filter(isLow).length], [t('statOffers'), products.filter(p => price(p).pct > 0).length], [t('sections'), cats.length], [t('statPending'), orders.filter(o => o.status === 'pending').length]]
      .map(([l, n]) => `<div><b>${esc(App.num(n))}</b>${esc(l)}</div>`).join('');
    const tree = App.catTree(cats);
    const catOpts = tree.map(({ c }) => `<option value="${esc(c.id)}">${esc(catName(c.id))}</option>`).join('');
    const keep = (id, html) => { const v = $(id).value; $(id).innerHTML = html; if ([...$(id).options].some(o => o.value === v)) $(id).value = v; };
    keep('aFilter', [['all', t('fAll')], ['low', t('fLow')], ['out', t('fOut')], ['offers', t('fOffers')], ['nosec', t('fNoSec')]]
      .map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('') + tree.map(({ c }) => `<option value="c:${esc(c.id)}">${esc(catName(c.id))}</option>`).join(''));
    const tops = tree.filter(x => !x.depth && x.c.id !== editCat);
    keep('cParent', `<option value="">${esc(t('mainSection'))}</option>` + tops.map(({ c }) => `<option value="${esc(c.id)}">${esc(App.pick(c.name))}</option>`).join(''));
    $('cParent').disabled = !!(editCat && subIds(editCat).length);
    keep('bulkCat', `<option value="">${esc(t('noSection'))}</option>` + catOpts);
    keep('pCat', `<option value="">${esc(t('noSection'))}</option>` + catOpts);
    renderList(); renderCats(); renderOrders(); checkOrder();
  }

  function visible() {
    const q = $('aq').value.trim().toLowerCase(), f = $('aFilter').value || 'all';
    return products.filter(p => {
      if (q && ![p.name.ar, p.name.en, catName(p.catId)].join(' ').toLowerCase().includes(q)) return false;
      if (f === 'low') return isLow(p);
      if (f === 'out') return !App.inStock(p);
      if (f === 'offers') return price(p).pct > 0;
      if (f === 'nosec') return !cats.some(c => c.id === p.catId);
      if (f.startsWith('c:')) { const id = f.slice(2); return p.catId === id || subIds(id).includes(p.catId); }
      return true;
    }).sort((a, b) => b.created - a.created);
  }
  function renderList() {
    const list = visible();
    if (!products.length) { $('alist').innerHTML = `<p class="note">${esc(t('noProducts'))}</p>`; renderBulk(); return; }
    $('alist').innerHTML = list.map(p => {
      const pr = price(p), sec = catName(p.catId);
      const badges = [
        sec ? `<span class="pill">${esc(sec)}</span>` : '',
        pr.pct ? `<span class="pill acc">${esc(t('off', App.num(pr.pct)))}</span>` : '',
        !App.inStock(p) ? `<span class="pill bad">${esc(t('out'))}</span>` : isLow(p) ? `<span class="pill warn">${esc(t('left', App.num(p.stock)))}</span>` : ''
      ].join(' ');
      return `<div class="al sel4"><input type="checkbox" class="pick" data-pick="${esc(p.id)}" aria-label="${esc(App.pick(p.name))}" ${picked.has(p.id) ? 'checked' : ''}>
        <div class="t">${App.pic(p, imgSrc(p))}</div>
        <div><b>${esc(App.pick(p.name))}</b><div class="note">${esc(money(pr.final))}${pr.pct ? ` · <s>${esc(money(pr.base))}</s>` : ''}</div><div>${badges}</div></div>
        <div class="acts"><label class="note" style="margin:0;display:flex;align-items:center;gap:6px">${esc(t('qtyLbl'))}
          <input class="stockin" type="number" min="0" step="1" inputmode="numeric" data-stock="${esc(p.id)}" value="${p.stock == null ? '' : p.stock}" placeholder="∞" aria-label="${esc(t('stockQty'))}"></label>
          <button class="ghost" type="button" data-edit="${esc(p.id)}">${esc(t('edit'))}</button><button class="ghost danger" type="button" data-del="${esc(p.id)}">${esc(t('del'))}</button></div></div>`;
    }).join('') || `<p class="note">${esc(t('noResults'))}</p>`;
    const vis = list.map(p => p.id);
    $('pickAll').checked = vis.length > 0 && vis.every(id => picked.has(id));
    renderBulk();
  }
  function renderBulk() { $('bulk').hidden = !picked.size; $('bulkN').textContent = t('selected', App.num(picked.size)); }

  function renderCats() {
    const tree = App.catTree(cats);
    $('clist').innerHTML = !cats.length ? `<p class="note">${esc(t('noSections'))}</p>` : tree.map(({ c, depth }) => {
      const sib = tree.filter(x => x.depth === depth && (depth ? x.c.parent === c.parent : true)).map(x => x.c.id);
      const k = sib.indexOf(c.id);
      const n = products.filter(p => p.catId === c.id || (!depth && subIds(c.id).includes(p.catId))).length;
      const disc = c.discount ? (App.live(c.until) ? `<span class="pill acc">${esc(t('off', App.num(c.discount)))}${c.until ? ' · ' + esc(t('untilShort', c.until)) : ''}</span>` : `<span class="pill">${esc(t('off', App.num(c.discount)))} · ${esc(t('expired'))}</span>`) : '';
      const subs = !depth ? subIds(c.id).length : 0;
      return `<div class="al${depth ? ' subcat' : ''}"><div class="t" style="display:grid;place-items:center;font-weight:700;font-size:22px">${depth ? '↳' : esc(App.pick(c.name).charAt(0))}</div>
        <div><b>${esc(App.pick(c.name))}</b><div class="note">${esc(t('nItems', App.num(n)))}${subs ? ' · ' + esc(t('nSubs', App.num(subs))) : ''}</div><div>${disc}</div></div>
        <div class="acts">${!depth ? `<button class="ghost" type="button" data-csub="${esc(c.id)}">${esc(t('addSub'))}</button>` : ''}<button class="ghost" type="button" data-cmove="${esc(c.id)}:-1" aria-label="${esc(t('up'))}" ${k > 0 ? '' : 'disabled'}>↑</button><button class="ghost" type="button" data-cmove="${esc(c.id)}:1" aria-label="${esc(t('down'))}" ${k < sib.length - 1 ? '' : 'disabled'}>↓</button>
        <button class="ghost" type="button" data-cedit="${esc(c.id)}">${esc(t('edit'))}</button><button class="ghost danger" type="button" data-cdel="${esc(c.id)}" title="${esc(t(subs ? 'delTopHint' : 'delSectionHint'))}">${esc(t('del'))}</button></div></div>`;
    }).join('');
  }

  function orderRow(o, actions) {
    const n = (o.items || []).reduce((s, x) => s + (Number(x.q) || 0), 0);
    const d = new Date(o.at || 0).toLocaleString(App.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    const st = o.status === 'pending' ? `<span class="pill warn">${esc(t('stPending'))}</span>` : o.status === 'cancelled' ? `<span class="pill">${esc(t('stCancelled'))}</span>` : `<span class="pill acc">${esc(t('stDone'))}</span>`;
    return `<div class="al" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(t('orderLine', o.no, App.num(n), d))}</b> ${st}
      <div class="note">${(o.items || []).map(x => esc(`${x.name} × ${x.q}`)).join('، ')}${o.total ? ' · ' + esc(money(o.total)) : ''}</div></div>
      ${actions ? `<div class="acts"><button class="primary" type="button" data-odone="${esc(o.no)}">${esc(t('markDone'))}</button><button class="ghost danger" type="button" data-ocancel="${esc(o.no)}">${esc(t('cancelOrder'))}</button></div>` : ''}</div>`;
  }
  function renderOrders() {
    const pend = orders.filter(o => o.status === 'pending');
    $('plist').innerHTML = pend.length ? pend.map(o => orderRow(o, true)).join('') : `<p class="note">${esc(t('noPending'))}</p>`;
    const rest = orders.filter(o => o.status !== 'pending');
    $('olist').innerHTML = rest.length ? rest.slice(0, 40).map(o => orderRow(o, false)).join('') : `<p class="note">${esc(t('noOrders'))}</p>`;
  }
  function markOrder(no, action, btn) {
    if (busy) return;
    if (action === 'cancel' && !confirmBtn(btn)) return;
    return job(async () => {
      btn.disabled = true;
      try {
        const o = orders.find(x => x.no === no);
        if (!o || o.status !== 'pending') { await loadData(); return; }
        if (action === 'cancel') {
          const back = {};
          for (const x of o.items || []) if (x.tracked !== false) back[x.id] = (back[x.id] || 0) + (Number(x.q) || 0);
          if (Object.keys(back).length) await update('products', list => list.map(p => back[p.id] && p.stock != null ? { ...p, stock: p.stock + back[p.id] } : p), `Order ${no} cancelled: put items back in stock`);
        }
        await update('orders', list => list.map(x => x.no === no ? { ...x, status: action === 'cancel' ? 'cancelled' : 'done', closed: Date.now() } : x), `Order ${no}: ${action === 'cancel' ? 'cancelled' : 'sold'}`);
        App.toast(t(action === 'cancel' ? 'cancelOk' : 'doneOk', no)); render();
      } catch (e) { App.toast(errMsg(e)); btn.disabled = false; }
    });
  }

  function tab(id) {
    document.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); $(b.dataset.tab).hidden = !on; });
  }
  function showPreview(src) {
    $('prev').hidden = !src; $('imgActs').hidden = !src;
    $('prev').innerHTML = src ? `<img src="${esc(src)}" alt="">` : '';
  }
  function discPreview() {
    const base = parseFloat($('price').value), type = $('dType').value, v = parseFloat($('dValue').value);
    $('dValue').disabled = $('dUntil').disabled = !type;
    $('dValueLbl').textContent = t(type === 'percent' ? 'discValuePct' : type === 'price' ? 'discValuePrice' : 'discValue');
    let msg = '';
    if (type && base > 0 && v > 0) {
      const pr = App.priceOf({ price: base, disc: { type, value: v, until: '' } }, []);
      msg = type === 'price' && v >= base ? t('discBad') : t('discPreview', money(pr.final), money(base), App.num(pr.pct));
    }
    $('dPreview').textContent = msg;
  }
  function openForm(id) {
    const p = id ? products.find(x => x.id === id) : null;
    editId = p ? p.id : null; editImg = p ? p.img : ''; newBlob = null; removeImg = false;
    $('nameAr').value = p ? p.name.ar : ''; $('nameEn').value = p ? p.name.en : '';
    $('descAr').value = p ? p.desc.ar : ''; $('descEn').value = p ? p.desc.en : '';
    $('pCat').value = p && cats.some(c => c.id === p.catId) ? p.catId : '';
    $('price').value = p ? p.price : '';
    $('dType').value = p && p.disc ? p.disc.type : ''; $('dValue').value = p && p.disc ? p.disc.value : ''; $('dUntil').value = p && p.disc ? p.disc.until : '';
    $('stock').value = p && p.stock != null ? p.stock : '';
    $('avail').checked = p ? p.avail : true; $('img').value = '';
    showPreview(p && p.img ? imgSrc(p) : "");
    $('formTab').dataset.t = p ? 'editProduct' : 'addProduct'; $('formTab').textContent = t($('formTab').dataset.t);
    status('pStatus', ''); discPreview();
    tab('tForm'); $('nameAr').focus();
  }
  function resetForm() {
    editId = null; newBlob = null; $('pForm').reset(); showPreview('');
    $('formTab').dataset.t = 'addProduct'; $('formTab').textContent = t('addProduct'); discPreview();
  }
  function fillSettings() {
    $('sNameAr').value = settings.name.ar; $('sNameEn').value = settings.name.en;
    $('sTagAr').value = settings.tagline.ar; $('sTagEn').value = settings.tagline.en;
    $('sPhone').value = settings.phone; $('sApi').value = settings.orderApi; $('sCurAr').value = settings.currency.ar; $('sCurEn').value = settings.currency.en;
  }

  /* shrink photos to max 1200px JPEG before upload */
  function shrink(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const m = 1200, s = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(new Error('img')), 'image/jpeg', 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
      im.src = u;
    });
  }

  /* ---------- actions ---------- */
  function status(el, msg, err) { $(el).textContent = msg; $(el).classList.toggle('err', !!err); }
  function errMsg(e) {
    if (e.conflict) return e.message;
    if (e.status === 401) return t('badToken');
    if (e.status === 403 || e.status === 404) return t('noPush');
    if (!e.status) return t('netErr');
    return t('saveErr') + (e.body && e.body.message || e.message);
  }
  /** Run one write at a time. */
  async function job(fn) { if (busy) return; busy = true; document.body.style.cursor = 'progress'; try { await fn(); } finally { busy = false; document.body.style.cursor = ''; } }

  function saveProduct(ev) {
    ev.preventDefault();
    const name = { ar: $('nameAr').value.trim(), en: $('nameEn').value.trim() };
    const base = parseFloat($('price').value);
    if (!(name.ar || name.en) || !(base >= 0)) { status('pStatus', t('needName'), true); return; }
    const type = $('dType').value, dv = parseFloat($('dValue').value);
    if (type === 'price' && dv >= base) { status('pStatus', t('discBad'), true); return; }
    const disc = type && dv > 0 ? { type, value: type === 'percent' ? Math.min(100, dv) : dv, until: $('dUntil').value || '' } : null;
    const sv = $('stock').value.trim();
    return job(async () => {
      $('saveBtn').disabled = true;
      const existing = editId ? products.find(p => p.id === editId) : null;
      const id = existing ? existing.id : slug();
      const oldImg = existing ? existing.img : '';
      try {
        let img = removeImg ? '' : editImg;
        if (newBlob) {
          status('pStatus', t('uploading'));
          img = `images/${id}-${Date.now().toString(36)}.jpg`;
          await putFile(img, await b64FromBlob(newBlob), `Add photo for ${name.en || name.ar}`);
          localImg[img] = URL.createObjectURL(newBlob);
        }
        status('pStatus', t('saving'));
        const rec = {
          id, name, price: base, disc, catId: $('pCat').value, cat: existing ? existing.cat : { ar: '', en: '' },
          desc: { ar: $('descAr').value.trim(), en: $('descEn').value.trim() },
          stock: sv === '' ? null : Math.max(0, Math.floor(Number(sv) || 0)),
          avail: $('avail').checked, img, created: existing ? existing.created : Date.now()
        };
        const next = existing ? products.map(p => p.id === id ? rec : p) : [rec, ...products];
        await saveProducts(next, `${existing ? 'Update' : 'Add'} product: ${name.en || name.ar}`);
        if (oldImg && oldImg !== img) deleteFile(oldImg, `Remove old photo of ${name.en || name.ar}`);
        App.toast(t(existing ? 'updated' : 'saved'));
        resetForm(); status('pStatus', ''); render(); tab('tProducts');
      } catch (e) { status('pStatus', errMsg(e), true); }
      $('saveBtn').disabled = false;
    });
  }

  function confirmBtn(btn) {
    if (btn.dataset.sure) return true;
    btn.dataset.sure = '1'; const txt = btn.textContent; btn.textContent = t('sure');
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = txt; } }, 3500);
    return false;
  }

  function deleteProduct(id, btn) {
    if (busy || !confirmBtn(btn)) return;
    const p = products.find(x => x.id === id); if (!p) return;
    return job(async () => {
      btn.disabled = true;
      try {
        await saveProducts(products.filter(x => x.id !== id), `Delete product: ${pname(p)}`);
        picked.delete(id);
        if (p.img) deleteFile(p.img, `Remove photo of ${pname(p)}`);
        App.toast(t('deleted')); render();
      } catch (e) { App.toast(errMsg(e)); btn.disabled = false; }
    });
  }

  function saveStock(id, input) {
    const p = products.find(x => x.id === id); if (!p) return;
    const v = input.value.trim(), stock = v === '' ? null : Math.max(0, Math.floor(Number(v) || 0));
    if (stock === p.stock) return;
    if (busy) { input.value = p.stock == null ? '' : p.stock; return; }
    return job(async () => {
      input.disabled = true;
      try {
        await saveProducts(products.map(x => x.id === id ? { ...x, stock } : x), `Stock of ${pname(p)}: ${stock == null ? 'not tracked' : stock}`);
        App.toast(t('stockSaved')); render();
      } catch (e) { App.toast(errMsg(e)); input.value = p.stock == null ? '' : p.stock; input.disabled = false; }
    });
  }

  function bulkMove() {
    const catId = $('bulkCat').value, ids = [...picked];
    if (!ids.length) return;
    return job(async () => {
      $('bulkMove').disabled = true;
      try {
        await saveProducts(products.map(p => picked.has(p.id) ? { ...p, catId } : p), `Move ${ids.length} products to ${catName(catId) || 'no section'}`);
        App.toast(t('moved', App.num(ids.length))); picked.clear(); render();
      } catch (e) { App.toast(errMsg(e)); }
      $('bulkMove').disabled = false;
    });
  }

  /* sections */
  function editSection(id) {
    const c = cats.find(k => k.id === id) || null; editCat = c ? c.id : null;
    $('cNameAr').value = c ? c.name.ar : ''; $('cNameEn').value = c ? c.name.en : '';
    $('cDisc').value = c && c.discount ? c.discount : ''; $('cUntil').value = c ? c.until : '';
    render(); $('cParent').value = c && cats.some(k => k.id === c.parent) ? c.parent : '';
    $('cFormTitle').dataset.t = c ? 'editSection' : 'newSection'; $('cFormTitle').textContent = t($('cFormTitle').dataset.t);
    $('cCancel').hidden = !c; status('cStatus', '');
    if (c) $('cNameAr').focus();
  }
  function saveSection(ev) {
    ev.preventDefault();
    const name = { ar: $('cNameAr').value.trim(), en: $('cNameEn').value.trim() };
    if (!name.ar && !name.en) { status('cStatus', t('needSection'), true); return; }
    const parent = editCat && subIds(editCat).length ? '' : $('cParent').value;
    const rec = App.normCat({ id: editCat || 's' + slug(), name, parent, discount: $('cDisc').value, until: $('cUntil').value });
    const next = editCat ? cats.map(c => c.id === editCat ? rec : c) : [...cats, rec];
    return job(async () => {
      $('cSave').disabled = true;
      try {
        status('cStatus', t('saving'));
        await saveJson('cats', next, `${editCat ? 'Update' : 'Add'} section: ${name.en || name.ar}`);
        cats = next; App.toast(t('sectionSaved')); editSection(null); render();
      } catch (e) { status('cStatus', errMsg(e), true); }
      $('cSave').disabled = false;
    });
  }
  function deleteSection(id, btn) {
    if (busy || !confirmBtn(btn)) return;
    const c = cats.find(k => k.id === id); if (!c) return;
    return job(async () => {
      btn.disabled = true;
      try {
        const next = cats.filter(k => k.id !== id).map(k => k.parent === id ? { ...k, parent: '' } : k);
        await saveJson('cats', next, `Delete section: ${c.name.en || c.name.ar}`);
        cats = next;
        if (products.some(p => p.catId === id)) await saveProducts(products.map(p => p.catId === id ? { ...p, catId: '' } : p), `Products of deleted section ${c.name.en || c.name.ar} now have no section`);
        if (editCat === id) editSection(null);
        App.toast(t('sectionDeleted')); render();
      } catch (e) { App.toast(errMsg(e)); btn.disabled = false; }
    });
  }
  function moveSection(id, dir) {
    const c = cats.find(k => k.id === id); if (!c) return;
    const tree = App.catTree(cats), me = tree.find(x => x.c.id === id);
    const sib = tree.filter(x => x.depth === me.depth && (me.depth ? x.c.parent === c.parent : true)).map(x => x.c.id);
    const other = sib[sib.indexOf(id) + dir]; if (!other) return;
    const next = cats.slice(), i = next.findIndex(k => k.id === id), j = next.findIndex(k => k.id === other);
    [next[i], next[j]] = [next[j], next[i]];
    return job(async () => {
      try { await saveJson('cats', next, 'Reorder sections'); cats = next; render(); } catch (e) { App.toast(errMsg(e)); }
    });
  }

  /* orders: read "#NO/id:qty,id:qty" from a pasted WhatsApp message */
  let parsed = null;
  function checkOrder() {
    const txt = $('oText').value;
    const m = txt.match(/#([A-Z0-9]{3,12})\/([A-Za-z0-9-]+:\d+(?:,[A-Za-z0-9-]+:\d+)*)/);
    parsed = null; $('oApply').disabled = true;
    if (!txt.trim()) { $('oResult').innerHTML = ''; status('oStatus', ''); return; }
    if (!m) { $('oResult').innerHTML = ''; status('oStatus', t('noCode'), true); return; }
    const no = m[1];
    const items = m[2].split(',').map(s => { const [id, q] = s.split(':'); return { id, q: Number(q) || 0, p: products.find(p => p.id === id) }; }).filter(x => x.q > 0);
    const dup = orders.some(o => o.no === no);
    $('oResult').innerHTML = `<div class="scroll"><table class="ord"><thead><tr><th>${esc(t('colProduct'))}</th><th>${esc(t('colQty'))}</th><th>${esc(t('colStock'))}</th><th>${esc(t('colAfter'))}</th></tr></thead><tbody>${items.map(x => {
      if (!x.p) return `<tr><td>${esc(t('unknownItem'))}</td><td>${App.num(x.q)}</td><td>-</td><td>-</td></tr>`;
      const tracked = x.p.stock != null, after = tracked ? x.p.stock - x.q : null;
      return `<tr><td>${esc(App.pick(x.p.name))}</td><td>${App.num(x.q)}</td><td>${tracked ? App.num(x.p.stock) : esc(t('notTracked'))}</td><td>${tracked ? (after < 0 ? `<span class="pill bad">${esc(t('notEnough'))}</span>` : App.num(after)) : '-'}</td></tr>`;
    }).join('')}</tbody></table></div>`;
    if (dup) { status('oStatus', t('already', no), true); return; }
    status('oStatus', '');
    parsed = { no, items };
    $('oApply').disabled = !items.some(x => x.p);
  }
  function applyOrder() {
    if (!parsed) return;
    const { no, items } = parsed;
    return job(async () => {
      $('oApply').disabled = true;
      try {
        const q = {}; for (const x of items) if (x.p) q[x.p.id] = (q[x.p.id] || 0) + x.q;
        await saveProducts(products.map(p => q[p.id] && p.stock != null ? { ...p, stock: Math.max(0, p.stock - q[p.id]) } : p), `Order ${no}: take sold items out of stock`);
        const rec = { no, at: Date.now(), status: 'done', items: items.filter(x => x.p).map(x => ({ id: x.p.id, name: App.pick(x.p.name), q: x.q, price: price(x.p).final })) };
        await update('orders', list => [rec, ...list].slice(0, 300), `Record order ${no}`);
        App.toast(t('orderDone', no)); $('oText').value = ''; render();
      } catch (e) { status('oStatus', errMsg(e), true); checkOrder(); }
    });
  }

  function saveSettings(ev) {
    ev.preventDefault();
    const next = {
      name: { ar: $('sNameAr').value.trim(), en: $('sNameEn').value.trim() },
      tagline: { ar: $('sTagAr').value.trim(), en: $('sTagEn').value.trim() },
      phone: $('sPhone').value.replace(/\D/g, ''),
      currency: { ar: $('sCurAr').value.trim(), en: $('sCurEn').value.trim() },
      orderApi: App.normSettings({ orderApi: $('sApi').value }).orderApi
    };
    return job(async () => {
      $('sSave').disabled = true;
      try {
        status('sStatus', t('saving'));
        await saveJson('settings', next, 'Update store details');
        settings = App.normSettings(next);
        status('sStatus', ''); App.toast(t('infoSaved')); render(); fillSettings();
      } catch (e) { status('sStatus', errMsg(e), true); }
      $('sSave').disabled = false;
    });
  }

  /* ---------- login ---------- */
  function guessRepo() {
    const h = location.hostname;
    if (h.endsWith('.github.io')) {
      const owner = h.slice(0, -'.github.io'.length);
      const seg = location.pathname.split('/').filter(Boolean)[0];
      return { owner, repo: seg && !seg.endsWith('.html') ? seg : h };
    }
    return { owner: '', repo: '' };
  }
  function savedCfg() {
    try { return JSON.parse(App.store.get('gh-admin') || sessionStorage.getItem('gh-admin') || 'null'); } catch (e) { return null; }
  }
  async function login(c, remember) {
    cfg = c;
    const r = await gh('');
    if (!r.permissions || !r.permissions.push) { const e = new Error('nopush'); e.status = 403; throw e; }
    const s = JSON.stringify(c);
    if (remember) App.store.set('gh-admin', s); else { App.store.set('gh-admin', null); try { sessionStorage.setItem('gh-admin', s); } catch (e) {} }
    $('loginView').hidden = true; $('appView').hidden = false; $('logout').hidden = false;
    $('alist').innerHTML = `<p class="note">${esc(t('loadingData'))}</p>`;
    await loadData();
  }
  function loginErr(e) {
    return e.status === 401 ? t('badToken') : e.status === 404 ? t('notFound') : e.status === 403 ? t('noPush') : t('netErr');
  }

  $('loginForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const c = { owner: $('gOwner').value.trim(), repo: $('gRepo').value.trim(), branch: $('gBranch').value.trim() || 'main', token: $('gToken').value.trim() };
    $('loginBtn').disabled = true; status('loginStatus', t('checking'));
    try { await login(c, $('gRemember').checked); status('loginStatus', ''); $('gToken').value = ''; }
    catch (e) { cfg = null; status('loginStatus', loginErr(e), true); }
    $('loginBtn').disabled = false;
  });
  $('logout').addEventListener('click', () => {
    App.store.set('gh-admin', null); try { sessionStorage.removeItem('gh-admin'); } catch (e) {}
    cfg = null; products = []; $('appView').hidden = true; $('loginView').hidden = false; $('logout').hidden = true;
  });

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab === 'tOrders' && !busy) job(() => loadData().catch(() => {}));
    if (d.tab) { if (d.tab === 'tForm' && !editId && !$('nameAr').value && !$('nameEn').value) openForm(null); else tab(d.tab); return; }
    if (d.edit) { openForm(d.edit); return; }
    if (d.del) { deleteProduct(d.del, b); return; }
    if (d.cedit) { editSection(d.cedit); return; }
    if (d.cdel) { deleteSection(d.cdel, b); return; }
    if (d.cmove) { const [id, dir] = d.cmove.split(':'); moveSection(id, Number(dir)); return; }
    if (d.csub) { editSection(null); $('cParent').value = d.csub; $('cNameAr').focus(); $('cForm').scrollIntoView({ block: 'start' }); return; }
    if (d.odone) { markOrder(d.odone, 'done', b); return; }
    if (d.ocancel) markOrder(d.ocancel, 'cancel', b);
  });
  $('alist').addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.pick) {
      el.checked ? picked.add(el.dataset.pick) : picked.delete(el.dataset.pick);
      const vis = visible().map(p => p.id); $('pickAll').checked = vis.length > 0 && vis.every(id => picked.has(id));
      renderBulk(); return;
    }
    if (el.dataset.stock) saveStock(el.dataset.stock, el);
  });
  $('alist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.stock) e.target.blur(); });
  $('pickAll').addEventListener('change', () => { const ids = visible().map(p => p.id); ids.forEach(id => $('pickAll').checked ? picked.add(id) : picked.delete(id)); renderList(); });
  $('bulkMove').addEventListener('click', bulkMove);
  $('bulkNone').addEventListener('click', () => { picked.clear(); renderList(); });
  $('newBtn').addEventListener('click', () => openForm(null));
  $('cancelBtn').addEventListener('click', () => { resetForm(); tab('tProducts'); });
  $('pForm').addEventListener('submit', saveProduct);
  ['price', 'dType', 'dValue'].forEach(id => $(id).addEventListener('input', discPreview));
  $('cForm').addEventListener('submit', saveSection);
  $('cCancel').addEventListener('click', () => editSection(null));
  $('oText').addEventListener('input', checkOrder);
  $('oApply').addEventListener('click', applyOrder);
  $('sForm').addEventListener('submit', saveSettings);
  $('sApiTest').addEventListener('click', async () => {
    const u = App.normSettings({ orderApi: $('sApi').value }).orderApi;
    const note = $('sApiNote');
    if (!u) { note.textContent = t('apiBad'); note.classList.add('err'); return; }
    try {
      const j = await (await fetch(u, { cache: 'no-store' })).json();
      note.textContent = j && j.ready ? t('apiOk') : t('apiNoToken'); note.classList.toggle('err', !(j && j.ready));
    } catch (e) { note.textContent = t('apiBad'); note.classList.add('err'); }
  });
  $('aq').addEventListener('input', renderList);
  $('aFilter').addEventListener('change', renderList);
  $('img').addEventListener('change', async () => {
    const f = $('img').files[0]; if (!f) return;
    try { newBlob = await shrink(f); removeImg = false; showPreview(URL.createObjectURL(newBlob)); }
    catch (e) { newBlob = null; App.toast(t('badImage')); }
  });
  $('rmImg').addEventListener('click', () => { newBlob = null; removeImg = true; $('img').value = ''; showPreview(''); });
  document.addEventListener('langchange', () => {
    if (!cfg) return;
    $('formTab').textContent = t($('formTab').dataset.t); $('cFormTitle').textContent = t($('cFormTitle').dataset.t);
    render(); discPreview();
  });

  /* ---------- start ---------- */
  const g = guessRepo();
  $('gOwner').value = g.owner; $('gRepo').value = g.repo;
  discPreview();
  const saved = savedCfg();
  if (saved && saved.token) {
    $('gOwner').value = saved.owner; $('gRepo').value = saved.repo; $('gBranch').value = saved.branch || 'main';
    status('loginStatus', t('checking'));
    login(saved, !!App.store.get('gh-admin')).then(() => status('loginStatus', '')).catch(e => { cfg = null; status('loginStatus', loginErr(e), true); });
  }
})();
