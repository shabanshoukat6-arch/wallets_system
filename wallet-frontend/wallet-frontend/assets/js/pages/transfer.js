/**
 * assets/js/pages/transfer.js
 * POST /wallet/transfer/ body { sender_wallet_id, recipient_wallet_id, amount, description }
 * header Idempotency-Key -> { success, transaction }
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;
  let wallets = [];
  let pending = null;
  let bsModal = null;

  document.addEventListener('walletlayoutready', init);

  async function init() {
    const select = document.getElementById('fromWalletId');
    try {
      const res = await window.WalletApi.getWallets();
      wallets = res.wallets || [];
      if (!wallets.length) {
        select.innerHTML = '<option value="">No wallets available</option>';
        document.getElementById('transferFieldset').disabled = true;
        return;
      }
      const preselect = U.qs('walletId');
      select.innerHTML = wallets.map(w => `<option value="${w.id}" ${String(w.id) === preselect ? 'selected' : ''}>${U.escapeHtml(U.walletName(w))} · ${U.formatMoney(w.balance, w.currency)}</option>`).join('');
      onWalletChange();
    } catch (err) {
      window.WalletToast.apiError(err, 'Could not load wallets');
    }
    select.addEventListener('change', onWalletChange);
    document.getElementById('transferForm').addEventListener('submit', onReview);

    const modalEl = document.getElementById('transferConfirmModal');
    bsModal = new bootstrap.Modal(modalEl);
    document.getElementById('transferConfirmBtn').addEventListener('click', onConfirmSend);
  }

  function currentWallet() {
    const id = document.getElementById('fromWalletId').value;
    return wallets.find(w => String(w.id) === String(id));
  }

  function onWalletChange() {
    const w = currentWallet();
    document.getElementById('currencyPrefix').textContent = w ? w.currency : 'USD';
    document.getElementById('balanceHint').textContent = w ? `Current balance: ${U.formatMoney(w.balance, w.currency)}` : 'Current balance: —';
    const frozen = w && String(w.status).toUpperCase() === 'FROZEN';
    const closed = w && String(w.status).toUpperCase() === 'CLOSED';
    document.getElementById('frozenNotice').style.display = frozen ? 'flex' : 'none';
    document.getElementById('transferFieldset').disabled = !!(frozen || closed);
  }

  function onReview(e) {
    e.preventDefault();
    const toWalletId = document.getElementById('toWalletId').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const description = document.getElementById('description').value.trim();
    const w = currentWallet();

    let valid = true;
    const toErr = document.querySelector('[data-error-for="toWalletId"]');
    if (!toWalletId || !/^\d+$/.test(toWalletId)) { toErr.classList.add('show'); valid = false; } else toErr.classList.remove('show');
    if (w && toWalletId && Number(toWalletId) === Number(w.id)) { toErr.textContent = "You can't transfer to the same wallet."; toErr.classList.add('show'); valid = false; }
    const amtErr = document.querySelector('[data-error-for="amount"]');
    if (!amount || amount <= 0) { amtErr.classList.add('show'); valid = false; } else amtErr.classList.remove('show');
    if (!valid) return;

    pending = { sender_wallet_id: w.id, recipient_wallet_id: Number(toWalletId), amount, description };
    document.getElementById('transferSummary').innerHTML = `
      <div class="row g-3">
        <div class="col-6"><small>From wallet</small><div style="font-weight:700;">${U.escapeHtml(U.walletName(w))}</div></div>
        <div class="col-6"><small>To wallet</small><div style="font-weight:700;">#${U.escapeHtml(toWalletId)}</div></div>
        <div class="col-6"><small>Amount</small><div style="font-weight:800;font-size:20px;" class="tabular">${U.formatMoney(amount, w.currency)}</div></div>
        <div class="col-6"><small>Description</small><div>${U.escapeHtml(description || '—')}</div></div>
      </div>
      <p style="margin-top:14px;font-size:12px;color:var(--text-faint);"><i class="fa-solid fa-circle-info"></i> Please review carefully — the actual result will be shown exactly as returned by the server.</p>
    `;
    bsModal.show();
  }

  async function onConfirmSend() {
    const btn = document.getElementById('transferConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending…';
    try {
      const idem = window.WalletApi.genIdempotencyKey();
      const res = await window.WalletApi.transfer(pending, idem);
      const txn = res.transaction;
      const status = txn ? txn.status : 'COMPLETED';
      bsModal.hide();
      window.WalletToast.show({
        type: status === 'FAILED' ? 'error' : 'success',
        title: status === 'PENDING' ? 'Transfer pending' : status === 'FAILED' ? 'Transfer failed' : 'Transfer sent',
        message: txn ? `Reference: ${txn.reference}` : '',
        timeout: 7000,
      });
      if (txn && txn.id) {
        setTimeout(() => { window.location.href = `transaction-details.html?id=${encodeURIComponent(txn.id)}`; }, 900);
      }
    } catch (err) {
      bsModal.hide();
      window.WalletToast.apiError(err, 'Transfer failed');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Send transfer';
    }
  }
})();
