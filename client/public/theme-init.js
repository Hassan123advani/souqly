// Apply saved theme + language before first paint (no flash of wrong theme or direction).
// Mirrors the persisted zustand store "souqly-ui" (src/stores/ui.ts).
(function () {
  try {
    var raw = localStorage.getItem('souqly-ui');
    var s = raw ? JSON.parse(raw).state || {} : {};
    var theme = s.theme || 'system';
    var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    var lang = s.language || (navigator.language || 'en').slice(0, 2);
    if (lang !== 'ur' && lang !== 'ar') lang = 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  } catch (e) {}
})();

// Non-blocking Google Fonts: the stylesheet starts as media="print" and is switched on here
// (an inline onload handler would be blocked by the CSP).
document.addEventListener('DOMContentLoaded', function () {
  var links = document.querySelectorAll('link[data-async-font]');
  for (var i = 0; i < links.length; i++) links[i].media = 'all';
});
