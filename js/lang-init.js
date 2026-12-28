// Runs in the head before the first paint, so the page is drawn in its language and direction
// from the start instead of flipping to Arabic and right-to-left once main.js has loaded.
(() => {
  'use strict';

  const LANGS = ['en', 'ar', 'nl'];
  // Only a click on the language switch writes this key; the old key was also written on its own.
  const CHOICE_KEY = 'sm-lang-choice';
  const isKnown = (lang) => LANGS.includes(lang);

  let lang = '';
  try {
    lang = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
    if (!isKnown(lang)) lang = localStorage.getItem(CHOICE_KEY);
  } catch {
    // Storage access throws in some private-browsing modes; the browser language still decides.
  }
  if (!isKnown(lang)) {
    const preferred = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    lang = preferred.toLowerCase().split('-')[0];
  }
  if (!isKnown(lang)) lang = 'en';

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
})();
