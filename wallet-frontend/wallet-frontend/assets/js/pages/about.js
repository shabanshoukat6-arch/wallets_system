/**
 * assets/js/pages/about.js
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;

  document.addEventListener('walletlayoutready', () => {
    document.getElementById('apiUrl').value = window.WALLET_CONFIG.API_BASE_URL;

    document.getElementById('apiUrlForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const url = document.getElementById('apiUrl').value.trim().replace(/\/+$/, '');
      if (!url) return;
      window.WALLET_CONFIG.setApiBaseUrl(url);
      window.WalletToast.show({ type: 'success', title: 'API URL saved', message: 'Future requests will use this backend.' });
    });

    document.getElementById('openAppearance').addEventListener('click', () => window.WalletThemePanel.open());

    document.getElementById('testConnBtn').addEventListener('click', async () => {
      const result = document.getElementById('testConnResult');
      result.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing…';
      try {
        // /auth/me/ requires a valid token, so a 401 still proves the
        // server is reachable and speaking JSON — that's what we're
        // actually testing here.
        await window.WalletApi.me();
        result.innerHTML = '<span style="color:var(--success);"><i class="fa-solid fa-circle-check"></i> Connected</span>';
      } catch (err) {
        if (err.status && err.status > 0) {
          result.innerHTML = `<span style="color:var(--success);"><i class="fa-solid fa-circle-check"></i> Server reachable (HTTP ${err.status})</span>`;
        } else {
          result.innerHTML = `<span style="color:var(--danger);"><i class="fa-solid fa-circle-xmark"></i> Unreachable — ${window.WalletUtils.escapeHtml(err.message || '')}</span>`;
        }
      }
    });
  });
})();
