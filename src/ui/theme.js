/* ---- Theme (dark by default) -------------------------------------------- */
const THEME_KEY = 'ascii-cam-theme';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  $('themeBtn').setAttribute('aria-label', label);
  $('themeBtn').title = label;
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* storage may be blocked */ }
  applyTheme(saved === 'light' ? 'light' : 'dark');
  $('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* not saved */ }
  });
}
