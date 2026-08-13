/**
 * assets/js/pages/admin-balance-adjustment.js
 * Lookup: GET /wallet/{id}/ -> { success, wallet }
 *   (WalletService.get_wallet allows admins to fetch ANY wallet by id —
 *   confirmed in services/wallet_service.py; there is no separate
 *   /admin/wallets/{id}/ detail route, so this is the correct call.)
 * Submit: POST /admin/wallets/{id}/adjust-balance/ body { amount, reason }
 *   -> { success, transaction }
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;
  let wallet = null;

  document.addEventListener('walletlayoutready', init);

  function init() {
    const preselect = U.qs('walletId');
    if (preselect) { document.getElementById('walletId').value = preselect; lookup(); }
    document.getElementById('lookupBtn').addEventListener('click', lookup);
    document.getElementById('walletId').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lookup(); } });
    document.getElementById('adjustForm').addEventListener('submit', onReview);
  }

  async function lookup() {
    const id = document.getElementById('walletId').value.trim();
    const preview = document.getElementById('walletPreview');
    const fieldset = document.getElementById('adjustFieldset');
    if (!id) return;
    preview.innerHTML = `<div class="state-block" style="padding:20px 0;"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Looking up wallet…</h6></div>`;
    fieldset.disabled = true;
    wallet = null;
    try {
      const res = await window.WalletApi.getWallet(id);
      wallet = res.wallet;
      const frozen = String(wallet.status).toUpperCase() === 'FROZEN';
      preview.innerHTML = `
        <div class="card" style="margin:14px 0;background:var(--surface-2);">
          <div class="card-body" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-weight:800;">${U.escapeHtml(U.walletName(wallet))}</div>
              <small>Owner: User #${U.escapeHtml(wallet.user)}</small>
            </div>
            <div style="text-align:right;">
              <div class="tabular" style="font-weight:800;font-size:18px;">${U.formatMoney(wallet.balance, wallet.currency)}</div>
              ${U.statusBadge(wallet.status)}
            </div>
          </div>
        </div>
        ${frozen ? '<div class="form-hint" style="margin-bottom:10px;"><i class="fa-solid fa-circle-info"></i> This wallet is frozen — adjustments are still permitted for admins (freeze only blocks customer-initiated deposits/withdrawals/transfers).</div>' : ''}
      `;
      fieldset.disabled = false;
    } catch (err) {
      preview.innerHTML = `<div class="state-block" style="padding:20px 0;"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Wallet not found</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
    }
  }

  function onReview(e) {
    e.preventDefault();
    if (!wallet) return;
    const amount = parseFloat(document.getElementById('amount').value);
    const reason = document.getElementById('reason').value.trim();
    let valid = true;
    const amtErr = document.querySelector('[data-error-for="amount"]');
    if (!amount || amount === 0) { amtErr.classList.add('show'); valid = false; } else amtErr.classList.remove('show');
    const reasonErr = document.querySelector('[data-error-for="reason"]');
    if (!reason) { reasonErr.classList.add('show'); valid = false; } else reasonErr.classList.remove('show');
    if (!valid) return;

    const direction = amount > 0 ? 'credit' : 'debit';
    window.WalletConfirm.open({
      title: `Confirm ${direction}`,
      message: `${direction === 'credit' ? 'Add' : 'Remove'} ${U.formatMoney(Math.abs(amount), wallet.currency)} ${direction === 'credit' ? 'to' : 'from'} ${U.walletName(wallet)}? Reason: "${reason}". This is permanently recorded on the audit trail.`,
      confirmLabel: `Confirm ${direction}`,
      variant: direction === 'debit' ? 'danger' : 'accent',
      onConfirm: () => submit(amount, reason),
    });
  }

  async function submit(amount, reason) {
    const btn = document.getElementById('adjustSubmit');
    btn.disabled = true;
    try {
      const res = await window.WalletApi.adminAdjustBalance(wallet.id, { amount, reason });
      window.WalletToast.show({ type: 'success', title: 'Balance adjusted', message: `Reference: ${res.transaction ? res.transaction.reference : '—'}`, timeout: 7000 });
      document.getElementById('adjustForm').reset();
      lookup();
    } catch (err) {
      window.WalletToast.apiError(err, 'Adjustment failed');
      throw err;
    } finally {
      btn.disabled = false;
    }
  }
})();
