/**
 * assets/js/pages/withdraw.js
 * POST /wallet/withdraw/ body { wallet_id, amount, description }
 * header Idempotency-Key -> { success, transaction }
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;
  let wallets = [];

  document.addEventListener('walletlayoutready', init);

  async function init() {
    const select = document.getElementById('walletId');
    try {
      const res = await window.WalletApi.getWallets();
      wallets = res.wallets || [];
      if (!wallets.length) {
        select.innerHTML = '<option value="">No wallets available</option>';
        document.getElementById('withdrawFieldset').disabled = true;
        return;
      }
      const preselect = U.qs('walletId');
      select.innerHTML = wallets.map(w => `<option value="${w.id}" ${String(w.id) === preselect ? 'selected' : ''}>${U.escapeHtml(U.walletName(w))} · ${U.formatMoney(w.balance, w.currency)}</option>`).join('');
      onWalletChange();
    } catch (err) {
      window.WalletToast.apiError(err, 'Could not load wallets');
    }
    select.addEventListener('change', onWalletChange);
    document.getElementById('withdrawForm').addEventListener('submit', onSubmit);
  }

  function currentWallet() {
    const id = document.getElementById('walletId').value;
    return wallets.find(w => String(w.id) === String(id));
  }

  function onWalletChange() {
    const w = currentWallet();
    document.getElementById('currencyPrefix').textContent = w ? w.currency : 'USD';
    document.getElementById('balanceHint').textContent = w ? `Current balance: ${U.formatMoney(w.balance, w.currency)}` : 'Current balance: —';
    const frozen = w && String(w.status).toUpperCase() === 'FROZEN';
    const closed = w && String(w.status).toUpperCase() === 'CLOSED';
    document.getElementById('frozenNotice').style.display = frozen ? 'flex' : 'none';
    document.getElementById('withdrawFieldset').disabled = !!(frozen || closed);
  }

  function onSubmit(e) {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('amount').value);
    const errEl = document.querySelector('[data-error-for="amount"]');
    if (!amount || amount <= 0) { errEl.classList.add('show'); return; }
    errEl.classList.remove('show');

    const w = currentWallet();
    const description = document.getElementById('description').value.trim();

    window.WalletConfirm.open({
      title: 'Confirm withdrawal',
      message: `Withdraw ${U.formatMoney(amount, w ? w.currency : 'USD')} from ${w ? U.walletName(w) : ''}? This cannot be undone once processed.`,
      confirmLabel: 'Confirm withdrawal',
      variant: 'danger',
      onConfirm: () => submitWithdraw(w, amount, description),
    });
  }

  async function submitWithdraw(w, amount, description) {
    const btn = document.getElementById('withdrawSubmit');
    btn.disabled = true;
    try {
      const idem = window.WalletApi.genIdempotencyKey();
      const res = await window.WalletApi.withdraw({ wallet_id: w.id, amount, description }, idem);
      const txn = res.transaction;
      const status = txn ? txn.status : 'COMPLETED';
      window.WalletToast.show({
        type: status === 'FAILED' ? 'error' : 'success',
        title: status === 'PENDING' ? 'Withdrawal pending' : status === 'FAILED' ? 'Withdrawal failed' : 'Withdrawal successful',
        message: txn ? `Reference: ${txn.reference}` : '',
        timeout: 7000,
      });
      if (txn && txn.id) {
        setTimeout(() => { window.location.href = `transaction-details.html?id=${encodeURIComponent(txn.id)}`; }, 900);
      }
    } catch (err) {
      window.WalletToast.apiError(err, 'Withdrawal failed');
      throw err;
    } finally {
      btn.disabled = false;
    }
  }
})();
