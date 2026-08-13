/**
 * assets/js/theme.js
 * Theme + font selector. Persists choice in localStorage and re-applies it
 * on every page load, before first paint where possible (see the inline
 * bootstrap snippet at the top of each HTML page's <head>).
 */
(function () {
  const THEME_KEY = 'wallet.theme';
  const FONT_KEY = 'wallet.font';

  const THEMES = [
    { id: 'midnight-blue', name: 'Midnight Blue', dot: '#d4af37' },
    { id: 'ocean', name: 'Ocean', dot: '#24c6dc' },
    { id: 'emerald', name: 'Emerald', dot: '#22c58d' },
    { id: 'royal-purple', name: 'Royal Purple', dot: '#a855f7' },
    { id: 'sunset', name: 'Sunset', dot: '#ff7849' },
    { id: 'rose', name: 'Rose', dot: '#fb4d7e' },
    { id: 'cyber-cyan', name: 'Cyber Cyan', dot: '#00f0ff' },
    { id: 'slate', name: 'Slate', dot: '#64748b' },
    { id: 'forest', name: 'Forest', dot: '#4ade80' },
    { id: 'sapphire', name: 'Sapphire', dot: '#2563eb' },
    { id: 'amber', name: 'Amber', dot: '#f59e0b' },
    { id: 'monochrome', name: 'Monochrome', dot: '#e5e5e5' },
  ];

  const FONTS = [
    { id: 'inter', name: 'Inter' },
    { id: 'poppins', name: 'Poppins' },
    { id: 'roboto', name: 'Roboto' },
    { id: 'nunito', name: 'Nunito' },
    { id: 'montserrat', name: 'Montserrat' },
    { id: 'open-sans', name: 'Open Sans' },
    { id: 'lato', name: 'Lato' },
    { id: 'ubuntu', name: 'Ubuntu' },
    { id: 'merriweather', name: 'Merriweather' },
    { id: 'source-sans', name: 'Source Sans 3' },
  ];

  function getTheme() {
    return localStorage.getItem(THEME_KEY) || window.WALLET_CONFIG.DEFAULT_THEME;
  }
  function getFont() {
    return localStorage.getItem(FONT_KEY) || window.WALLET_CONFIG.DEFAULT_FONT;
  }
  function applyTheme(id) {
    document.documentElement.setAttribute('data-theme', id);
    localStorage.setItem(THEME_KEY, id);
    document.dispatchEvent(new CustomEvent('walletthemechange', { detail: { theme: id } }));
  }
  function applyFont(id) {
    document.documentElement.setAttribute('data-font', id);
    localStorage.setItem(FONT_KEY, id);
  }
  function init() {
    applyTheme(getTheme());
    applyFont(getFont());
  }

  function buildSwatchGrid(container, items, current, onPick, isFont) {
    container.innerHTML = '';
    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'swatch' + (item.id === current ? ' active' : '');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', item.id === current ? 'true' : 'false');
      el.innerHTML = isFont
        ? `<div style="font-family:'${item.name}',sans-serif;font-size:15px;font-weight:800;margin-bottom:4px;">Aa</div>${item.name}`
        : `<div class="sw-dot" style="background:${item.dot}"></div>${item.name}`;
      const pick = () => { onPick(item.id); [...container.children].forEach(c => c.classList.remove('active')); el.classList.add('active'); };
      el.addEventListener('click', pick);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      container.appendChild(el);
    });
  }

  function mountSwitcher(root) {
    const themeGrid = root.querySelector('[data-theme-grid]');
    const fontGrid = root.querySelector('[data-font-grid]');
    if (themeGrid) buildSwatchGrid(themeGrid, THEMES, getTheme(), applyTheme, false);
    if (fontGrid) buildSwatchGrid(fontGrid, FONTS, getFont(), applyFont, true);
  }

  window.WalletTheme = { THEMES, FONTS, getTheme, getFont, applyTheme, applyFont, init, mountSwitcher };
  init();
})();
