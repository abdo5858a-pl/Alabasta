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
      wa: 'واتساب', defaultName: 'ألاباستا', defaultTag: 'تسوق أحسن المنتجات واطلب بسهولة عبر واتساب', currency: 'ج.م'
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
      wa: 'WhatsApp', defaultName: 'Alabasta', defaultTag: 'Shop great products and order easily on WhatsApp', currency: 'EGP'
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
    pic(p, src) {
      const s = src || (p.img && /^images\/[\w.-]+$/.test(p.img) ? p.img : '');
      return s ? `<img src="${App.esc(s)}" alt="${App.esc(App.pick(p.name))}" loading="lazy">` : App.art(p);
    },
    toast(msg) {
      const e = document.getElementById('toast'); if (!e) return;
      e.textContent = msg; e.classList.add('on');
      clearTimeout(App._tt); App._tt = setTimeout(() => e.classList.remove('on'), 2400);
    },
    /** Normalise a product record read from JSON. */
    norm(x) {
      const tx = v => (v && typeof v === 'object') ? { ar: String(v.ar || ''), en: String(v.en || '') } : { ar: String(v || ''), en: '' };
      return {
        id: String(x.id || ''), name: tx(x.name), desc: tx(x.desc), cat: tx(x.cat),
        price: Number(x.price) || 0, old: Number(x.old) || 0, avail: x.avail !== false,
        img: typeof x.img === 'string' ? x.img : '', created: Number(x.created) || 0
      };
    },
    normSettings(s) {
      s = s || {};
      const tx = v => (v && typeof v === 'object') ? { ar: String(v.ar || ''), en: String(v.en || '') } : { ar: String(v || ''), en: '' };
      return { name: tx(s.name), tagline: tx(s.tagline), currency: tx(s.currency), phone: String(s.phone || '').replace(/\D/g, '') };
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
