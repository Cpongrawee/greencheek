/* i18n.js: English and Thai. Every text sits next to its translation: tr('ไทย', 'English').
   The language is fixed while the page is open. Changing it saves the choice and reloads. */
'use strict';
const I18n = (() => {
  const KEY = 'greencheek-lang';
  const inBrowser = typeof document !== 'undefined';
  function pick() {
    if (!inBrowser) return process.env.GC_LANG === 'en' ? 'en' : 'th'; // the rule tests check the original Thai text
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'th' || saved === 'en') return saved;
    } catch {}
    return /^th\b/i.test(navigator.language || '') ? 'th' : 'en';
  }
  const LANG = pick();
  const LOCALE = LANG === 'th' ? 'th-TH' : 'en-GB';
  const tr = (th, en) => (LANG === 'th' ? th : en);
  // Two small helpers for English sentences. Thai has no capital letters and no plural forms.
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // Fixed text in index.html is English. data-th holds the Thai text, data-th-label the Thai aria-label.
  function localize() {
    document.documentElement.lang = LANG;
    const swap = document.getElementById('lang');
    if (swap) swap.onclick = () => setLang(LANG === 'th' ? 'en' : 'th');
    if (LANG !== 'th') return;
    document.querySelectorAll('[data-th]').forEach((e) => (e.textContent = e.dataset.th));
    document.querySelectorAll('[data-th-label]').forEach((e) => e.setAttribute('aria-label', e.dataset.thLabel));
  }
  // Save the choice and reload
  function setLang(lang) {
    try {
      localStorage.setItem(KEY, lang);
    } catch {}
    location.reload();
  }
  return { LANG, LOCALE, tr, lc, plural, localize, setLang };
})();
const { LANG, LOCALE, tr, lc, plural, localize, setLang } = I18n;
if (typeof module !== 'undefined') module.exports = I18n;
