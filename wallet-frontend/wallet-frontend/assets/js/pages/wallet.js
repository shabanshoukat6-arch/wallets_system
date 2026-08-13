/**
 * assets/js/pages/wallet.js
 * GET /wallet/ -> { success, wallets: [...] }
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;

  document.addEventListener('walletlayoutready', load);

  async function load() {
    const grid = document.getElementById('walletGrid');
    try {
      const res = await window.WalletApi.getWallets();
      const wallets = res.wallets || [];
      if (!wallets.length) {
        grid.innerHTML = `<div class="col-12"><div class="card"><div class="state-block">
          <div class="state-icon"><i class="fa-solid fa-wallet"></i></div>
          <h6>No wallets yet</h6>
          <p>Create a wallet to start depositing, withdrawing and transferring money.</p>
          <a href="create-wallet.html" class="btn btn-accent"><i class="fa-solid fa-plus"></i> Create wallet</a>
        </div></div></div>`;
        return;
      }
      grid.innerHTML = wallets.map(cardHtml).join('');
    } catch (err) {
      grid.innerHTML = `<div class="col-12"><div class="card"><div class="state-block">
        <div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h6>Could not load your wallets</h6>
        <p>${U.escapeHtml(err.message || '')}</p>
      </div></div></div>`;
    }
  }

  function cardHtml(w) {
    const frozen = String(w.status).toUpperCase() === 'FROZEN';
    const closed = String(w.status).toUpperCase() === 'CLOSED';
    const locked = frozen || closed;
    return `<div class="col-md-6">
      <div class="wallet-card" style="margin-bottom:12px;">
        <div class="wc-top">
          <div><div class="wc-brand">${U.escapeHtml(U.walletName(w))}</div><div class="wc-chip"></div></div>
          ${U.statusBadge(w.status)}
        </div>
        <div class="wc-balance-label">Balance</div>
        <div class="wc-balance tabular">${U.formatMoney(w.balance, w.currency)}</div>
        <div class="wc-meta">
          <div>Wallet ID<strong>#${U.escapeHtml(w.id)}</strong></div>
          <div>Currency<strong>${U.escapeHtml(w.currency)}</strong></div>
          <div>Opened<strong>${U.formatDate(w.created_at, { year: 'numeric', month: 'short', day: 'numeric' })}</strong></div>
        </div>
      </div>
      <div class="gap-row">
        <a class="btn btn-outline btn-sm ${locked ? 'disabled' : ''}" href="deposit.html?walletId=${encodeURIComponent(w.id)}"><i class="fa-solid fa-arrow-down"></i> Deposit</a>
        <a class="btn btn-outline btn-sm ${locked ? 'disabled' : ''}" href="withdraw.html?walletId=${encodeURIComponent(w.id)}"><i class="fa-solid fa-arrow-up"></i> Withdraw</a>
        <a class="btn btn-outline btn-sm ${locked ? 'disabled' : ''}" href="transfer.html?walletId=${encodeURIComponent(w.id)}"><i class="fa-solid fa-right-left"></i> Transfer</a>
        <a class="btn btn-ghost btn-sm" href="transactions.html?walletId=${encodeURIComponent(w.id)}"><i class="fa-solid fa-receipt"></i> History</a>
      </div>
      ${frozen ? `<div class="freeze-banner" style="margin-top:12px;"><i class="fa-solid fa-snowflake"></i><div><strong style="font-size:13px;">Frozen</strong><div style="font-size:12.5px;color:var(--text-muted);">Financial actions are disabled by an administrator. Viewing is still available.</div></div></div>` : ''}
    </div>`;
  }
})();
