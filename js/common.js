/* Shared helpers: language, theme, formatting, product art. */
(function () {
  const STR = {
    ar: {
      search: 'ابحث عن منتج...', all: 'الكل', allProducts: 'كل المنتجات', nProducts: n => `${n} منتج`,
      sortNew: 'الأحدث', sortLow: 'السعر: من الأقل', sortHigh: 'السعر: من الأعلى', sortName: 'الاسم',
      add: 'أضف للسلة', out: 'نفد', unavailable: 'غير متوفر', unavailableNow: 'غير متوفر حاليا', off: n => `خصم ${n}%`,
      cart: 'السلة', cartTitle: 'سلة المشتريات', total: 'الإجمالي', name: 'الاسم', phone: 'رقم الموبايل',
      address: 'العنوان', notes: 'ملاحظات (اختياري)', sendWa: 'أرسل الطلب عبر واتساب', copyOrder: 'نسخ نص الطلب',
      clearCart: 'إفراغ السلة', emptyCart: 'السلة فاضية. أضف منتجات من المتجر.', noResults: 'مفيش نتائج',
      tryOther: 'جرب كلمة بحث تانية أو تصنيف مختلف.', storeEmpty: 'المتجر لسه فاضي',
      emptyHint: 'المنتجات هتظهر هنا أول ما صاحب المتجر يضيفها.', copied: 'اتنسخ نص الطلب', copyFail: 'تعذر النسخ',
      added: 'اتضاف للسلة', waNoPhone: 'صاحب المتجر لم يضف رقم واتساب بعد. تقدر تنسخ نص الطلب.',
      waFill: 'اكتب الاسم والموبايل والعنوان لتفعيل زر واتساب.', footer: 'الطلب عبر واتساب والدفع عند الاستلام',
      loading: 'جاري تحميل المنتجات...', loadErr: 'تعذر تحميل المنتجات. حدّث الصفحة بعد شوية.',
      orderNew: s => `طلب جديد من ${s}`, orderTotal: 'الإجمالي', close: 'إغلاق', details: 'تفاصيل',
      inc: 'زيادة', dec: 'تقليل', theme: 'تبديل الوضع الفاتح والغامق', lang: 'English', langLabel: 'Switch to English',
      wa: 'واتساب', defaultName: 'ألاباستا', defaultTag: 'تسوق أحسن المنتجات واطلب بسهولة عبر واتساب', currency: 'ج.م',
      offers: 'العروض', left: n => `باقي ${n} بس`, maxQty: n => `المتاح ${n} بس`, orderNo: 'رقم الطلب',
      orderCode: 'كود الطلب للمتجر (متمسحوش)', until: d => `العرض لحد ${d}`, outCart: 'خلص من المخزن واتشال من السلة', sent: 'اتبعت طلبك. كمّل في واتساب.', credit: 'تم التصميم بواسطة Ahmed Abdelfattah',
      shopNow: 'تسوق دلوقتي', shopBy: 'تسوق حسب القسم', cod: 'الدفع عند الاستلام', viaWa: 'الطلب عبر واتساب',
      pcount: n => `${n} منتج متاح`, newB: 'جديد', related: 'ممكن يعجبك كمان', quantity: 'الكمية', toTop: 'لأول الصفحة',
      chatWa: 'كلمنا على واتساب', prev: 'السابق', next: 'التالي', sectionsT: 'الأقسام', contact: 'تواصل معانا',
      sortLbl: 'الترتيب', quickView: 'عرض سريع', addedShort: 'اتضاف', viewAll: n => `${n} منتج`, results: q => `نتائج البحث عن "${q}"`
    },
    en: {
      search: 'Search products...', all: 'All', allProducts: 'All products', nProducts: n => `${n} ${n === 1 ? 'product' : 'products'}`,
      sortNew: 'Newest', sortLow: 'Price: low to high', sortHigh: 'Price: high to low', sortName: 'Name',
      add: 'Add to cart', out: 'Sold out', unavailable: 'Unavailable', unavailableNow: 'Currently unavailable', off: n => `${n}% off`,
      cart: 'Cart', cartTitle: 'Shopping cart', total: 'Total', name: 'Name', phone: 'Phone number',
      address: 'Address', notes: 'Notes (optional)', sendWa: 'Send order on WhatsApp', copyOrder: 'Copy order text',
      clearCart: 'Empty cart', emptyCart: 'Your cart is empty. Add products from the store.', noResults: 'No results',
      tryOther: 'Try another search or category.', storeEmpty: 'The store is empty for now',
      emptyHint: 'Products will appear here as soon as the owner adds them.', copied: 'Order text copied', copyFail: 'Could not copy',
      added: 'Added to cart', waNoPhone: 'The store has no WhatsApp number yet. You can copy the order text.',
      waFill: 'Enter your name, phone and address to enable WhatsApp.', footer: 'Order on WhatsApp, pay on delivery',
      loading: 'Loading products...', loadErr: 'Could not load products. Refresh in a moment.',
      orderNew: s => `New order from ${s}`, orderTotal: 'Total', close: 'Close', details: 'Details',
      inc: 'Increase', dec: 'Decrease', theme: 'Toggle light and dark mode', lang: 'عربي', langLabel: 'التحويل للعربية',
      wa: 'WhatsApp', defaultName: 'Alabasta', defaultTag: 'Shop great products and order easily on WhatsApp', currency: 'EGP',
      offers: 'Offers', left: n => `Only ${n} left`, maxQty: n => `Only ${n} available`, orderNo: 'Order number',
      orderCode: 'Store code (please keep)', until: d => `Offer ends ${d}`, outCart: 'Sold out and removed from your cart', sent: 'Order sent. Continue in WhatsApp.', credit: 'Designed by Ahmed Abdelfattah',
      shopNow: 'Shop now', shopBy: 'Shop by section', cod: 'Cash on delivery', viaWa: 'Order on WhatsApp',
      pcount: n => `${n} products available`, newB: 'New', related: 'You may also like', quantity: 'Quantity', toTop: 'Back to top',
      chatWa: 'Chat with us on WhatsApp', prev: 'Previous', next: 'Next', sectionsT: 'Sections', contact: 'Contact us',
      sortLbl: 'Sort', quickView: 'Quick view', addedShort: 'Added', viewAll: n => `${n} products`, results: q => `Results for "${q}"`
    }
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };

  let lang = store.get('lang') || 'ar';
  if (!STR[lang]) lang = 'ar';

  const App = {
    STR,
    store,
    get lang() { return lang; },
    t(k, ...a) { const v = STR[lang][k] ?? STR.ar[k] ?? k; return typeof v === 'function' ? v(...a) : v; },
    /** Pick the current language from {ar, en}, falling back to the other one. */
    pick(o) {
      if (o == null) return '';
      if (typeof o === 'string') return o;
      return (o[lang] || o[lang === 'ar' ? 'en' : 'ar'] || '').toString();
    },
    esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    num(n) { return (Number(n) || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 }); },
    money(n, settings) { const c = App.pick(settings && settings.currency) || App.t('currency'); return lang === 'ar' ? `${App.num(n)} ${c}` : `${App.num(n)} ${c}`; },
    applyLang() {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      document.querySelectorAll('[data-t]').forEach(e => { e.textContent = App.t(e.dataset.t); });
      document.querySelectorAll('[data-tp]').forEach(e => { e.placeholder = App.t(e.dataset.tp); });
      document.querySelectorAll('[data-ta]').forEach(e => { e.setAttribute('aria-label', App.t(e.dataset.ta)); });
    },
    setLang(l) { lang = l; store.set('lang', l); App.applyLang(); document.dispatchEvent(new Event('langchange')); },
    toggleLang() { App.setLang(lang === 'ar' ? 'en' : 'ar'); },
    theme() {
      const s = store.get('theme');
      if (s === 'light' || s === 'dark') return s;
      return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    applyTheme() {
      const s = store.get('theme');
      if (s) document.documentElement.dataset.theme = s; else delete document.documentElement.dataset.theme;
      document.querySelectorAll('.theme-ico').forEach(e => { e.innerHTML = App.theme() === 'dark' ? ICON.sun : ICON.moon; });
    },
    toggleTheme() { store.set('theme', App.theme() === 'dark' ? 'light' : 'dark'); App.applyTheme(); },
    hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; },
    /** Drawn placeholder for products without a photo. */
    art(p) {
      const name = App.pick(p.name) || '?';
      const h = App.hue(App.pick(p.cat) || name);
      const l = App.esc(name.trim().charAt(0));
      return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="g${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 62%)"/><stop offset="1" stop-color="hsl(${(h + 30) % 360} 65% 45%)"/></linearGradient></defs><rect width="200" height="200" fill="url(#g${h})"/><ellipse cx="100" cy="160" rx="58" ry="10" fill="#0003"/><path d="M52 72h96l-9 82a8 8 0 0 1-8 7H69a8 8 0 0 1-8-7z" fill="#fff" opacity=".92"/><path d="M78 72v-8a22 22 0 0 1 44 0v8" fill="none" stroke="#fff" stroke-width="8"/><text x="100" y="128" text-anchor="middle" font-size="44" font-weight="700" fill="hsl(${h} 55% 38%)" font-family="IBM Plex Sans Arabic,Tahoma,sans-serif">${l}</text></svg>`;
    },
    /** Product image or drawn placeholder. `src` lets the admin page override with a local preview. */
    /** Where data and photos are read from: '' = this site, or a raw.githubusercontent.com folder for the newest commit. */
    assetBase: '',
    /** owner/repo when the site runs on GitHub Pages (owner.github.io/repo). */
    repoGuess() {
      const h = location.hostname;
      if (!h.endsWith('.github.io')) return null;
      const owner = h.slice(0, -'.github.io'.length);
      const seg = location.pathname.split('/').filter(Boolean)[0];
      return { owner, repo: seg && !seg.endsWith('.html') ? seg : h };
    },
    pic(p, src) {
      const s = src || (p.img && /^images\/[\w.-]+$/.test(p.img) ? App.assetBase + p.img : '');
      return s ? `<img src="${App.esc(s)}" alt="${App.esc(App.pick(p.name))}" loading="lazy">` : App.art(p);
    },
    toast(msg) {
      const e = document.getElementById('toast'); if (!e) return;
      e.textContent = msg; e.classList.add('on');
      clearTimeout(App._tt); App._tt = setTimeout(() => e.classList.remove('on'), 2400);
    },
    /** Normalise a product record read from JSON. */
    /**
     * Normalise a product record read from JSON.
     * price = the regular price. disc = optional product discount {type:'percent'|'price', value, until:'YYYY-MM-DD'|''}.
     * stock = units left, or null when quantity isn't tracked. Older records that used old > price become a 'price' discount.
     */
    norm(x) {
      const tx = v => (v && typeof v === 'object') ? { ar: String(v.ar || ''), en: String(v.en || '') } : { ar: String(v || ''), en: '' };
      let price = Number(x.price) || 0, old = Number(x.old) || 0, disc = null;
      if (x.disc && (x.disc.type === 'percent' || x.disc.type === 'price') && Number(x.disc.value) > 0) {
        disc = { type: x.disc.type, value: Number(x.disc.value), until: /^\d{4}-\d{2}-\d{2}$/.test(x.disc.until || '') ? x.disc.until : '' };
      } else if (old > price) { disc = { type: 'price', value: price, until: '' }; price = old; }
      const st = x.stock;
      return {
        id: String(x.id || ''), name: tx(x.name), desc: tx(x.desc), cat: tx(x.cat), catId: String(x.catId || ''),
        price, disc, avail: x.avail !== false,
        stock: st === null || st === undefined || st === '' || !isFinite(Number(st)) ? null : Math.max(0, Math.floor(Number(st))),
        img: typeof x.img === 'string' ? x.img : '', created: Number(x.created) || 0
      };
    },
    /** Plain record for saving to products.json. */
    plain(p) {
      return { id: p.id, name: p.name, desc: p.desc, catId: p.catId || '', cat: p.cat, price: p.price, disc: p.disc || null,
        stock: p.stock == null ? null : p.stock, avail: p.avail, img: p.img, created: p.created };
    },
    normCat(c) {
      const tx = v => (v && typeof v === 'object') ? { ar: String(v.ar || ''), en: String(v.en || '') } : { ar: String(v || ''), en: '' };
      const d = Math.min(95, Math.max(0, Number(c.discount) || 0));
      return { id: String(c.id || ''), name: tx(c.name), parent: String(c.parent || ''), discount: d, until: /^\d{4}-\d{2}-\d{2}$/.test(c.until || '') ? c.until : '' };
    },
    /** Sections in display order: each main section followed by its sub-sections. depth 0 = main, 1 = sub. */
    catTree(cats) {
      const isTop = c => !c.parent || c.parent === c.id || !cats.some(k => k.id === c.parent);
      const out = [];
      for (const c of cats) if (isTop(c)) { out.push({ c, depth: 0 }); for (const k of cats) if (!isTop(k) && k.parent === c.id) out.push({ c: k, depth: 1 }); }
      return out;
    },
    /** Section name with its main section, e.g. "رجال › أحذية". */
    catPath(cats, id) {
      const c = cats.find(k => k.id === id); if (!c) return '';
      const p = c.parent && c.parent !== c.id ? cats.find(k => k.id === c.parent) : null;
      return p ? `${App.pick(p.name)} › ${App.pick(c.name)}` : App.pick(c.name);
    },
    /** Today's local date as YYYY-MM-DD. */
    today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    live(until) { return !until || until >= App.today(); },
    /** Final price of a product after its own discount or its section's discount, whichever is lower. */
    priceOf(p, cats) {
      const base = p.price; let final = base;
      if (p.disc && App.live(p.disc.until)) {
        const v = p.disc.type === 'percent' ? base * (1 - Math.min(100, p.disc.value) / 100) : p.disc.value;
        if (v < final) final = v;
      }
      const c = cats && p.catId ? cats.find(k => k.id === p.catId) : null;
      const parent = c && c.parent ? cats.find(k => k.id === c.parent && k.id !== c.id) : null;
      for (const s of [c, parent]) if (s && s.discount > 0 && App.live(s.until)) { const v = base * (1 - s.discount / 100); if (v < final) final = v; }
      final = Math.max(0, Math.round(final * 100) / 100);
      return { base, final, pct: base > 0 && final < base ? Math.round((1 - final / base) * 100) : 0 };
    },
    inStock(p) { return p.avail && (p.stock == null || p.stock > 0); },
    normSettings(s) {
      s = s || {};
      const tx = v => (v && typeof v === 'object') ? { ar: String(v.ar || ''), en: String(v.en || '') } : { ar: String(v || ''), en: '' };
      const api = String(s.orderApi || '').trim();
      return { name: tx(s.name), tagline: tx(s.tagline), currency: tx(s.currency), phone: String(s.phone || '').replace(/\D/g, ''),
        orderApi: /^https:\/\/[^\s"'<>]+$/.test(api) ? api.replace(/\/+$/, '') : '' };
    }
  };

  const ICON = {
    moon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1.5 12h3M19.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>'
  };

  window.App = App;
  App.applyTheme();
  document.addEventListener('DOMContentLoaded', () => {
    App.applyLang(); App.applyTheme();
    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', App.toggleTheme));
    document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', App.toggleLang));
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', App.applyTheme);
  });
})();
