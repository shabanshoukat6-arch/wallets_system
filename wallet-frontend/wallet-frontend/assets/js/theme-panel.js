/**
 * assets/js/theme-panel.js
 * The floating "Appearance" popover opened from the topbar palette icon.
 * Builds its swatch grids using WalletTheme.mountSwitcher.
 */
(function () {
  let panel;

  function build() {
    panel = document.createElement('div');
    panel.id = 'themePanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Appearance settings');
    panel.style.cssText = `
      position:fixed; top:64px; right:18px; width:320px; max-height:78vh; overflow:auto;
      background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-md);
      box-shadow:var(--shadow-lg); padding:16px; z-index:1100; display:none;
    `;
    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <strong style="font-size:13.5px;">Appearance</strong>
        <button class="icon-btn" id="themePanelClose" aria-label="Close" style="width:28px;height:28px;"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="form-hint" style="margin-bottom:8px;">Theme</div>
      <div class="swatch-grid" data-theme-grid></div>
      <div class="divider-label">Typography</div>
      <div class="swatch-grid" data-font-grid></div>
    `;
    document.body.appendChild(panel);
    panel.querySelector('#themePanelClose').addEventListener('click', close);
    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && e.target.id !== 'themeBtn' && !e.target.closest('#themeBtn')) close();
    });
    window.WalletTheme.mountSwitcher(panel);
  }

  function open() {
    if (!panel) build();
    window.WalletTheme.mountSwitcher(panel);
    panel.style.display = 'block';
  }
  function close() { if (panel) panel.style.display = 'none'; }
  function toggle() {
    if (!panel || panel.style.display === 'none') open(); else close();
  }

  window.WalletThemePanel = { open, close, toggle };
})();
