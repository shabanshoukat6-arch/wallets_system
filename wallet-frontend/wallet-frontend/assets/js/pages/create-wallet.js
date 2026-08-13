/**
 * assets/js/pages/create-wallet.js
 * POST /wallet/ body { currency } -> { success, wallet }
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;

  document.addEventListener('walletlayoutready', () => {
    document.getElementById('createWalletForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const currency = document.getElementById('currency').value;
      const errEl = document.querySelector('[data-error-for="currency"]');
      errEl.style.display = 'none';

      const btn = document.getElementById('createWalletSubmit');
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating…';
      try {
        const res = await window.WalletApi.createWallet({ currency });
        window.WalletToast.show({ type: 'success', title: 'Wallet created', message: `Your ${currency} wallet is ready to use.` });
        setTimeout(() => { window.location.href = 'wallet.html'; }, 600);
      } catch (err) {
        // 409 is the expected case here: the backend enforces one
        // active wallet per currency per user.
        if (err.status === 409) {
          errEl.textContent = err.message;
          errEl.style.display = 'block';
        }
        window.WalletToast.apiError(err, 'Could not create wallet');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-plus"></i> Create wallet';
      }
    });
  });
})();
