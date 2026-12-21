/* Admin panel: edits data/products.json, data/settings.json and images/ in the GitHub repo through the GitHub REST API. */
(function () {
  const $ = id => document.getElementById(id);
  const { esc, t } = App;
  const API = 'https://api.github.com';
  const PRODUCTS = 'data/products.json', SETTINGS = 'data/settings.json';

  let cfg = null;              // {owner, repo, branch, token}
  let products = [], productsSha = null;
  let settings = App.normSettings({}), settingsSha = null;
  let editId = null, editImg = '', newBlob = null, removeImg = false;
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
  async function loadData() {
    const [p, s] = await Promise.all([getFile(PRODUCTS), getFile(SETTINGS)]);
    productsSha = p.sha; settingsSha = s.sha;
    let arr = [];
    try { const j = p.text ? JSON.parse(p.text) : []; arr = Array.isArray(j) ? j : (j.products || []); } catch (e) { arr = []; }
    products = arr.map(App.norm).filter(x => x.id);
    try { settings = App.normSettings(s.text ? JSON.parse(s.text) : {}); } catch (e) { settings = App.normSettings({}); }
    render(); fillSettings();
  }
  async function saveProducts(next, message) {
    const json = JSON.stringify(next, null, 2) + '\n';
    try {
      const r = await putFile(PRODUCTS, b64FromText(json), message, productsSha);
      productsSha = r.content.sha; products = next.map(App.norm);
    } catch (e) {
      if (e.status === 409 || e.status === 422) { await loadData(); const err = new Error(t('conflict')); err.conflict = true; throw err; }
      throw e;
    }
  }
  const slug = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const plain = p => ({ id: p.id, name: p.name, desc: p.desc, cat: p.cat, price: p.price, old: p.old, avail: p.avail, img: p.img, created: p.created });

  /* ---------- rendering ---------- */
  const money = n => App.money(n, settings);
  const imgSrc = p => localImg[p.img] || '';
  function render() {
    $('storeTitle').textContent = App.pick(settings.name) || t('defaultName');
    const cats = new Set(products.map(p => (p.cat.ar || p.cat.en).trim()).filter(Boolean));
    const avail = products.filter(p => p.avail).length;
    $('stats').innerHTML = [[t('statTotal'), products.length], [t('statAvail'), avail], [t('statOut'), products.length - avail], [t('statCats'), cats.size]]
      .map(([l, n]) => `<div><b>${esc(App.num(n))}</b>${esc(l)}</div>`).join('');
    $('catsAr').innerHTML = [...new Set(products.map(p => p.cat.ar).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
    $('catsEn').innerHTML = [...new Set(products.map(p => p.cat.en).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
    renderList();
  }
  function renderList() {
    const q = $('aq').value.trim().toLowerCase();
    const list = products.filter(p => !q || [p.name.ar, p.name.en, p.cat.ar, p.cat.en].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.created - a.created);
    $('alist').innerHTML = !products.length ? `<p class="note">${esc(t('noProducts'))}</p>` :
      list.map(p => `<div class="al"><div class="t">${App.pic(p, imgSrc(p))}</div>
        <div><b>${esc(App.pick(p.name))}</b><div class="note">${esc(money(p.price))}${p.old > p.price ? ` · <s>${esc(money(p.old))}</s>` : ''}${App.pick(p.cat) ? ' · ' + esc(App.pick(p.cat)) : ''}${p.avail ? '' : ' · ' + esc(t('out'))}</div></div>
        <div class="acts"><button class="ghost" type="button" data-edit="${esc(p.id)}">${esc(t('edit'))}</button><button class="ghost danger" type="button" data-del="${esc(p.id)}">${esc(t('del'))}</button></div></div>`).join('');
  }
  function tab(id) {
    document.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); $(b.dataset.tab).hidden = !on; });
  }
  function showPreview(src) {
    $('prev').hidden = !src; $('imgActs').hidden = !src;
    $('prev').innerHTML = src ? `<img src="${esc(src)}" alt="">` : '';
  }
  function openForm(id) {
    const p = id ? products.find(x => x.id === id) : null;
    editId = p ? p.id : null; editImg = p ? p.img : ''; newBlob = null; removeImg = false;
    $('nameAr').value = p ? p.name.ar : ''; $('nameEn').value = p ? p.name.en : '';
    $('descAr').value = p ? p.desc.ar : ''; $('descEn').value = p ? p.desc.en : '';
    $('catAr').value = p ? p.cat.ar : ''; $('catEn').value = p ? p.cat.en : '';
    $('price').value = p ? p.price : ''; $('oldPrice').value = p && p.old ? p.old : '';
    $('avail').checked = p ? p.avail : true; $('img').value = '';
    showPreview(p && p.img ? (localImg[p.img] || p.img) : '');
    $('formTab').textContent = t(p ? 'editProduct' : 'addProduct'); $('formTab').dataset.t = p ? 'editProduct' : 'addProduct';
    $('pStatus').textContent = ''; $('pStatus').classList.remove('err');
    tab('tForm'); $('nameAr').focus();
  }
  function fillSettings() {
    $('sNameAr').value = settings.name.ar; $('sNameEn').value = settings.name.en;
    $('sTagAr').value = settings.tagline.ar; $('sTagEn').value = settings.tagline.en;
    $('sPhone').value = settings.phone; $('sCurAr').value = settings.currency.ar; $('sCurEn').value = settings.currency.en;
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

  async function saveProduct(ev) {
    ev.preventDefault(); if (busy) return;
    const name = { ar: $('nameAr').value.trim(), en: $('nameEn').value.trim() };
    const price = parseFloat($('price').value);
    if (!(name.ar || name.en) || !(price >= 0)) { status('pStatus', t('needName'), true); return; }
    busy = true; $('saveBtn').disabled = true;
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
        id, name, price,
        old: parseFloat($('oldPrice').value) || 0,
        cat: { ar: $('catAr').value.trim(), en: $('catEn').value.trim() },
        desc: { ar: $('descAr').value.trim(), en: $('descEn').value.trim() },
        avail: $('avail').checked, img, created: existing ? existing.created : Date.now()
      };
      const next = existing ? products.map(p => p.id === id ? rec : plain(p)) : [rec, ...products.map(plain)];
      await saveProducts(next, `${existing ? 'Update' : 'Add'} product: ${name.en || name.ar}`);
      if (oldImg && oldImg !== img) deleteFile(oldImg, `Remove old photo of ${name.en || name.ar}`);
      App.toast(t(existing ? 'updated' : 'saved'));
      editId = null; newBlob = null; $('pForm').reset(); showPreview('');
      $('formTab').dataset.t = 'addProduct'; $('formTab').textContent = t('addProduct');
      status('pStatus', ''); render(); tab('tProducts');
    } catch (e) { status('pStatus', errMsg(e), true); }
    busy = false; $('saveBtn').disabled = false;
  }

  async function deleteProduct(id, btn) {
    if (busy) return;
    if (!btn.dataset.sure) {
      btn.dataset.sure = '1'; btn.textContent = t('sure');
      setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = t('del'); } }, 3500);
      return;
    }
    const p = products.find(x => x.id === id); if (!p) return;
    busy = true; btn.disabled = true;
    try {
      await saveProducts(products.filter(x => x.id !== id).map(plain), `Delete product: ${p.name.en || p.name.ar}`);
      if (p.img) deleteFile(p.img, `Remove photo of ${p.name.en || p.name.ar}`);
      App.toast(t('deleted')); render();
    } catch (e) { App.toast(errMsg(e)); btn.disabled = false; }
    busy = false;
  }

  async function saveSettings(ev) {
    ev.preventDefault(); if (busy) return;
    busy = true; $('sSave').disabled = true;
    const next = {
      name: { ar: $('sNameAr').value.trim(), en: $('sNameEn').value.trim() },
      tagline: { ar: $('sTagAr').value.trim(), en: $('sTagEn').value.trim() },
      phone: $('sPhone').value.replace(/\D/g, ''),
      currency: { ar: $('sCurAr').value.trim(), en: $('sCurEn').value.trim() }
    };
    try {
      status('sStatus', t('saving'));
      const r = await putFile(SETTINGS, b64FromText(JSON.stringify(next, null, 2) + '\n'), 'Update store details', settingsSha);
      settingsSha = r.content.sha; settings = App.normSettings(next);
      status('sStatus', ''); App.toast(t('infoSaved')); render(); fillSettings();
    } catch (e) {
      if (e.status === 409 || e.status === 422) { const s = await getFile(SETTINGS); settingsSha = s.sha; status('sStatus', t('conflict'), true); }
      else status('sStatus', errMsg(e), true);
    }
    busy = false; $('sSave').disabled = false;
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
    if (b.dataset.tab) { if (b.dataset.tab === 'tForm' && !editId && !$('nameAr').value && !$('nameEn').value) openForm(null); else tab(b.dataset.tab); return; }
    if (b.dataset.edit) { openForm(b.dataset.edit); return; }
    if (b.dataset.del) deleteProduct(b.dataset.del, b);
  });
  $('newBtn').addEventListener('click', () => openForm(null));
  $('cancelBtn').addEventListener('click', () => { editId = null; newBlob = null; $('pForm').reset(); showPreview(''); tab('tProducts'); });
  $('pForm').addEventListener('submit', saveProduct);
  $('sForm').addEventListener('submit', saveSettings);
  $('aq').addEventListener('input', renderList);
  $('img').addEventListener('change', async () => {
    const f = $('img').files[0]; if (!f) return;
    try { newBlob = await shrink(f); removeImg = false; showPreview(URL.createObjectURL(newBlob)); }
    catch (e) { newBlob = null; App.toast(t('badImage')); }
  });
  $('rmImg').addEventListener('click', () => { newBlob = null; removeImg = true; $('img').value = ''; showPreview(''); });
  document.addEventListener('langchange', () => { if (cfg) render(); });

  /* ---------- start ---------- */
  const g = guessRepo();
  $('gOwner').value = g.owner; $('gRepo').value = g.repo;
  const saved = savedCfg();
  if (saved && saved.token) {
    $('gOwner').value = saved.owner; $('gRepo').value = saved.repo; $('gBranch').value = saved.branch || 'main';
    status('loginStatus', t('checking'));
    login(saved, !!App.store.get('gh-admin')).then(() => status('loginStatus', '')).catch(e => { cfg = null; status('loginStatus', loginErr(e), true); });
  }
})();
