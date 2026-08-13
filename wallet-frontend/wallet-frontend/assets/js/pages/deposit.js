/**
 * assets/js/pages/deposit.js
 * POST /wallet/deposit/ body { wallet_id, amount, description }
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
        document.getElementById('depositFieldset').disabled = true;
        return;
      }
      const preselect = U.qs('walletId');
      select.innerHTML = wallets.map(w => `<option value="${w.id}" ${String(w.id) === preselect ? 'selected' : ''}>${U.escapeHtml(U.walletName(w))} · ${U.formatMoney(w.balance, w.currency)}</option>`).join('');
      onWalletChange();
    } catch (err) {
      window.WalletToast.apiError(err, 'Could not load wallets');
    }
    select.addEventListener('change', onWalletChange);
    document.getElementById('depositForm').addEventListener('submit', onSubmit);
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
    document.getElementById('depositFieldset').disabled = !!(frozen || closed);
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
      title: 'Confirm deposit',
      message: `Deposit ${U.formatMoney(amount, w ? w.currency : 'USD')} into ${w ? U.walletName(w) : ''}?`,
      confirmLabel: 'Confirm deposit',
      variant: 'accent',
      onConfirm: () => submitDeposit(w, amount, description),
    });
  }

  async function submitDeposit(w, amount, description) {
    const btn = document.getElementById('depositSubmit');
    btn.disabled = true;
    try {
      const idem = window.WalletApi.genIdempotencyKey();
      const res = await window.WalletApi.deposit({ wallet_id: w.id, amount, description }, idem);
      const txn = res.transaction;
      const status = txn ? txn.status : 'COMPLETED';
      window.WalletToast.show({
        type: status === 'FAILED' ? 'error' : 'success',
        title: status === 'PENDING' ? 'Deposit pending' : status === 'FAILED' ? 'Deposit failed' : 'Deposit successful',
        message: txn ? `Reference: ${txn.reference}` : '',
        timeout: 7000,
      });
      if (txn && txn.id) {
        setTimeout(() => { window.location.href = `transaction-details.html?id=${encodeURIComponent(txn.id)}`; }, 900);
      }
    } catch (err) {
      window.WalletToast.apiError(err, 'Deposit failed');
      throw err;
    } finally {
      btn.disabled = false;
    }
  }
})();
