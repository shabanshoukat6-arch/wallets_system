/**
 * assets/js/pages/admin.js
 * There is no dedicated /admin/overview/ endpoint on the backend, so this
 * dashboard aggregates the "count" field DRF's pagination envelope already
 * returns from the real list endpoints — no invented endpoints, no fake
 * numbers.
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;

  document.addEventListener('walletlayoutready', init);

  async function init() {
    await Promise.all([loadStats(), loadRecentWallets(), loadRecentFailed()]);
  }

  async function loadStats() {
    const row = document.getElementById('statsRow');
    try {
      const [users, wallets, frozen, failed] = await Promise.all([
        window.WalletApi.adminGetUsers({ page: 1 }),
        window.WalletApi.adminGetWallets({ page: 1 }),
        window.WalletApi.adminGetWallets({ page: 1, status: 'FROZEN' }),
        window.WalletApi.adminGetTransactions({ page: 1, status: 'FAILED' }),
      ]);
      row.innerHTML = `
        ${statCard('Total users', users.count ?? 0, 'fa-users')}
        ${statCard('Total wallets', wallets.count ?? 0, 'fa-building-columns')}
        ${statCard('Frozen wallets', frozen.count ?? 0, 'fa-snowflake')}
        ${statCard('Failed transactions', failed.count ?? 0, 'fa-triangle-exclamation')}
      `;
    } catch (err) {
      row.innerHTML = `<div class="stat-card" style="grid-column:1/-1;"><div style="font-size:12.5px;color:var(--text-muted);"><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger);"></i> Could not load overview stats: ${U.escapeHtml(err.message || '')}</div></div>`;
    }
  }

  function statCard(label, value, icon) {
    return `<div class="stat-card">
      <div class="stat-icon"><i class="fa-solid ${icon}"></i></div>
      <div class="stat-label">${label}</div>
      <div class="stat-value tabular">${value}</div>
    </div>`;
  }

  async function loadRecentWallets() {
    const wrap = document.getElementById('recentWalletsWrap');
    try {
      const res = await window.WalletApi.adminGetWallets({ page: 1 });
      const items = (res.results || []).slice(0, 6);
      if (!items.length) { wrap.innerHTML = emptyRow('No wallets yet'); return; }
      wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr><th>Wallet</th><th>User</th><th>Balance</th><th>Status</th></tr></thead><tbody>
        ${items.map(w => `<tr style="cursor:pointer;" data-goto="admin-wallets.html?walletId=${w.id}">
          <td data-label="Wallet">#${w.id} · ${U.escapeHtml(w.currency)}</td>
          <td data-label="User">User #${U.escapeHtml(w.user)}</td>
          <td data-label="Balance" class="tabular">${U.formatMoney(w.balance, w.currency)}</td>
          <td data-label="Status">${U.statusBadge(w.status)}</td>
        </tr>`).join('')}
      </tbody></table>`;
      wireGoto(wrap);
    } catch (err) {
      wrap.innerHTML = errorRow(err);
    }
  }

  async function loadRecentFailed() {
    const wrap = document.getElementById('recentFailedWrap');
    try {
      const res = await window.WalletApi.adminGetTransactions({ page: 1, status: 'FAILED' });
      const items = (res.results || []).slice(0, 6);
      if (!items.length) { wrap.innerHTML = emptyRow('No failed transactions — all clear'); return; }
      wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr><th>Reference</th><th>Type</th><th>Amount</th><th>When</th></tr></thead><tbody>
        ${items.map(t => `<tr style="cursor:pointer;" data-goto="admin-failed-transactions.html?id=${t.id}">
          <td data-label="Reference">${U.escapeHtml(t.reference)}</td>
          <td data-label="Type">${U.escapeHtml(t.type)}</td>
          <td data-label="Amount" class="tabular">${U.formatMoney(t.amount, t.currency)}</td>
          <td data-label="When">${U.formatDate(t.created_at)}</td>
        </tr>`).join('')}
      </tbody></table>`;
      wireGoto(wrap);
    } catch (err) {
      wrap.innerHTML = errorRow(err);
    }
  }

  function wireGoto(wrap) {
    wrap.querySelectorAll('[data-goto]').forEach(tr => tr.addEventListener('click', () => { window.location.href = tr.dataset.goto; }));
  }
  function emptyRow(msg) {
    return `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-inbox"></i></div><h6>${msg}</h6></div>`;
  }
  function errorRow(err) {
    return `<div class="state-block"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Could not load</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
  }
})();
