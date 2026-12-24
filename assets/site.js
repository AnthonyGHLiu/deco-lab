// Standalone shell for Tech Diving Toolbox (Deco Planner + Gas Planning).
(function () {
  const LANG_KEY = 'diveDecoLang';

  const STRINGS = {
    zh: {
      brand: 'Dive Deco Lab',
      navDeco: '减压计划',
      navGas: '气量规划',
      langToggle: 'EN',
      langToggleTitle: 'Switch to English',
      footer: '技术潜水工具箱独立版 · 减压计划与气量规划仅供研究，不可用于实际潜水，务必与成熟软件及合格程序独立核对',
      colon: '：',
    },
    en: {
      brand: 'Dive Deco Lab',
      navDeco: 'Deco planner',
      navGas: 'Gas planning',
      langToggle: '中文',
      langToggleTitle: '切换到中文',
      footer: 'Tech Diving Toolbox (Standalone) · Deco & gas planning are for research only, never for real dives',
      colon: ': ',
    },
  };

  let lang = 'en';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'zh' || saved === 'en') lang = saved;
  } catch (error) { /* storage unavailable */ }
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang === 'zh' || urlLang === 'en') lang = urlLang;

  const pageStrings = { zh: {}, en: {} };
  const listeners = [];
  const navListeners = [];
  const root = (document.currentScript && document.currentScript.dataset.root) || './';

  function t(key, params) {
    const template = pageStrings[lang][key] ?? STRINGS[lang][key] ?? pageStrings.zh[key] ?? STRINGS.zh[key] ?? key;
    return template.replace(/\{(\w+)\}/g, (_, name) => params && params[name] != null ? params[name] : '');
  }

  function pick(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? (value[lang] ?? value.zh) : value;
  }

  function applyText(node) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    (node || document).querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
    (node || document).querySelectorAll('[data-t-title]').forEach(el => { el.title = t(el.dataset.tTitle); });
    (node || document).querySelectorAll('[data-t-placeholder]').forEach(el => { el.placeholder = t(el.dataset.tPlaceholder); });
  }

  function setLang(next) {
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch (error) { /* storage unavailable */ }
    applyText();
    renderNav();
    listeners.forEach(fn => fn(lang));
  }

  function renderNav() {
    const nav = document.getElementById('siteNav');
    if (!nav) return;
    const active = document.body.dataset.page;
    const withLang = nav.dataset.lang !== 'off';
    const link = (id, key, href) => '<a href="' + root + href + '"' + (id === active ? ' class="active" aria-current="page"' : '') + '>' + t(key) + '</a>';
    nav.innerHTML =
      '<div class="nav-inner">' +
      '<a class="brand" href="' + root + 'deco/"><span class="brand-mark" aria-hidden="true"></span>' + t('brand') + '</a>' +
      '<button type="button" class="nav-menu" aria-label="Menu" aria-expanded="false">☰</button>' +
      '<div class="nav-links">' +
      link('deco', 'navDeco', 'deco/') +
      link('gas', 'navGas', 'tools/gas/') +
      (withLang ? '<button type="button" class="nav-lang" title="' + t('langToggleTitle') + '">' + t('langToggle') + '</button>' : '') +
      '</div></div>';
    const menu = nav.querySelector('.nav-menu');
    menu.onclick = () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    };
    const toggle = nav.querySelector('.nav-lang');
    if (toggle) toggle.onclick = () => setLang(lang === 'zh' ? 'en' : 'zh');
    navListeners.forEach(fn => fn(nav));
  }

  window.Site = {
    t, pick, root,
    get lang() { return lang; },
    setLang,
    strings(extra) {
      Object.assign(pageStrings.zh, extra.zh || {});
      Object.assign(pageStrings.en, extra.en || {});
    },
    onLang(fn) { listeners.push(fn); },
    onNav(fn) {
      navListeners.push(fn);
      const nav = document.getElementById('siteNav');
      if (nav && nav.children.length) fn(nav);
    },
    syncLang(next) { lang = next; renderNav(); },
    init() { applyText(); renderNav(); },
    ago(iso) {
      if (!iso) return '—';
      const minutes = Math.round((new Date(iso) - Date.now()) / 60000);
      const rtf = new Intl.RelativeTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { numeric: 'auto' });
      if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
      if (Math.abs(minutes) < 60 * 48) return rtf.format(Math.round(minutes / 60), 'hour');
      return rtf.format(Math.round(minutes / 1440), 'day');
    },
  };
})();
