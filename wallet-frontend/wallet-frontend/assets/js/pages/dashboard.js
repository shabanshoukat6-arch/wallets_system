/**
 * assets/js/pages/dashboard.js
 * GET /wallet/            -> { success, wallets: [...] }
 * GET /wallet/transactions/?page=1 -> { count, next, previous, results }
 *   (no "success" wrapper — DRF's default ListAPIView pagination envelope)
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;

  if (new URLSearchParams(window.location.search).get('denied')) {
    document.addEventListener('walletlayoutready', () => {
      document.getElementById('deniedNotice').style.display = 'flex';
    });
  }

  document.addEventListener('walletlayoutready', init);

  async function init() {
    await Promise.all([loadPrimaryWallet(), loadStats(), loadRecentTx()]);
  }

  async function loadPrimaryWallet() {
    const zone = document.getElementById('walletCardZone');
    try {
      const res = await window.WalletApi.getWallets();
      const list = res.wallets || [];
      if (!list.length) {
        zone.innerHTML = `
          <div class="card"><div class="state-block">
            <div class="state-icon"><i class="fa-solid fa-wallet"></i></div>
            <h6>No wallet yet</h6>
            <p>Create your first wallet to start depositing, withdrawing, and transferring money.</p>
            <a href="create-wallet.html" class="btn btn-accent"><i class="fa-solid fa-plus"></i> Create wallet</a>
          </div></div>`;
        return;
      }
      const w = list[0];
      const frozen = String(w.status).toUpperCase() === 'FROZEN';
      zone.innerHTML = `
        <div class="wallet-card">
          <div class="wc-top">
            <div>
              <div class="wc-brand">${U.escapeHtml(U.walletName(w))}</div>
              <div class="wc-chip"></div>
            </div>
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
        ${list.length > 1 ? `<p style="margin-top:10px;font-size:12px;"><a href="wallet.html">You have ${list.length} wallets — view all <i class="fa-solid fa-arrow-right"></i></a></p>` : ''}
        ${frozen ? `<div class="freeze-banner" style="margin-top:14px;"><i class="fa-solid fa-snowflake"></i><div><strong style="font-size:13px;">This wallet is frozen</strong><div style="font-size:12.5px;color:var(--text-muted);">Deposits, withdrawals and transfers are disabled until an administrator unfreezes it. You can still view your balance and history.</div></div></div>` : ''}
      `;
    } catch (err) {
      zone.innerHTML = errorBlock('Could not load your wallet', err);
    }
  }

  async function loadStats() {
    const row = document.getElementById('statsRow');
    try {
      const res = await window.WalletApi.getTransactions({ page: 1 });
      const items = res.results || [];
      const completed = items.filter(t => String(t.status).toUpperCase() === 'COMPLETED').length;
      const pending = items.filter(t => String(t.status).toUpperCase() === 'PENDING').length;
      const failed = items.filter(t => String(t.status).toUpperCase() === 'FAILED').length;
      const total = res.count ?? items.length;
      row.innerHTML = `
        ${statCard('Total transactions', total, 'fa-receipt')}
        ${statCard('Completed (this page)', completed, 'fa-circle-check')}
        ${statCard('Pending (this page)', pending, 'fa-clock')}
        ${statCard('Failed (this page)', failed, 'fa-circle-xmark')}
      `;
    } catch (err) {
      row.innerHTML = `<div class="stat-card" style="grid-column:1/-1;">${errorInline('Could not load transaction statistics', err)}</div>`;
    }
  }

  function statCard(label, value, icon) {
    return `<div class="stat-card">
      <div class="stat-icon"><i class="fa-solid ${icon}"></i></div>
      <div class="stat-label">${label}</div>
      <div class="stat-value tabular">${value}</div>
    </div>`;
  }

  async function loadRecentTx() {
    const wrap = document.getElementById('recentTxWrap');
    try {
      const res = await window.WalletApi.getTransactions({ page: 1 });
      const items = (res.results || []).slice(0, 6);
      if (!items.length) {
        wrap.innerHTML = `<div class="state-block">
          <div class="state-icon"><i class="fa-solid fa-inbox"></i></div>
          <h6>No transactions yet</h6>
          <p>Your deposits, withdrawals and transfers will show up here.</p>
        </div>`;
        return;
      }
      wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr>
          <th>Transaction</th><th>Amount</th><th>Status</th><th>Date</th><th></th>
        </tr></thead><tbody>
        ${items.map(rowHtml).join('')}
      </tbody></table>`;
      wrap.querySelectorAll('[data-tx-id]').forEach(tr => {
        tr.addEventListener('click', () => { window.location.href = `transaction-details.html?id=${encodeURIComponent(tr.dataset.txId)}`; });
        tr.style.cursor = 'pointer';
      });
    } catch (err) {
      wrap.innerHTML = errorBlock('Could not load recent activity', err);
    }
  }

  function rowHtml(t) {
    const sign = U.typeSign(t.type);
    return `<tr data-tx-id="${t.id}">
      <td data-label="Transaction">
        <div style="display:flex;align-items:center;gap:10px;">
          ${U.typeIcon(t.type)}
          <div><div style="font-weight:700;">${U.escapeHtml(t.type)}</div><small>${U.escapeHtml(t.reference)}</small></div>
        </div>
      </td>
      <td data-label="Amount" class="tabular">${sign}${U.formatMoney(t.amount, t.currency)}</td>
      <td data-label="Status">${U.statusBadge(t.status)}</td>
      <td data-label="Date">${U.formatDate(t.created_at)}</td>
      <td data-label=""><i class="fa-solid fa-chevron-right" style="color:var(--text-faint);"></i></td>
    </tr>`;
  }

  function errorBlock(title, err) {
    return `<div class="state-block">
      <div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <h6>${title}</h6>
      <p>${U.escapeHtml(err.message || 'Please try again.')}</p>
    </div>`;
  }
  function errorInline(title, err) {
    return `<div style="font-size:12.5px;color:var(--text-muted);"><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger);"></i> ${title}: ${U.escapeHtml(err.message || '')}</div>`;
  }
})();
