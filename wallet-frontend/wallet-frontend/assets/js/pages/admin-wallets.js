/**
 * assets/js/pages/admin-wallets.js
 * GET  /admin/wallets/?status=&currency=&user=&page= -> { count, next, previous, results }
 * POST /admin/wallets/{id}/freeze/    (no body) -> { success, wallet }
 * POST /admin/wallets/{id}/unfreeze/  (no body) -> { success, wallet }
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;
  let state = { page: 1 };

  document.addEventListener('walletlayoutready', init);

  function init() {
    const walletId = U.qs('walletId');
    if (walletId) state.user = undefined; // wallet-id highlighting handled client-side below
    document.getElementById('applyFilters').addEventListener('click', () => {
      state.status = document.getElementById('fStatus').value || undefined;
      state.currency = document.getElementById('fCurrency').value || undefined;
      state.user = document.getElementById('fUser').value || undefined;
      state.page = 1;
      load();
    });
    load();
  }

  async function load() {
    const wrap = document.getElementById('walletsTableWrap');
    wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading wallets…</h6></div>`;
    try {
      const res = await window.WalletApi.adminGetWallets(state);
      renderTable(res.results || []);
      renderPagination(res.count || 0);
    } catch (err) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Could not load wallets</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
    }
  }

  function renderTable(items) {
    const wrap = document.getElementById('walletsTableWrap');
    const highlight = U.qs('walletId');
    if (!items.length) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-building-columns"></i></div><h6>No wallets match these filters</h6></div>`;
      return;
    }
    wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr>
        <th>Wallet</th><th>User</th><th>Balance</th><th>Status</th><th>Opened</th><th style="text-align:right;">Actions</th>
      </tr></thead><tbody>
      ${items.map(w => rowHtml(w, String(w.id) === highlight)).join('')}
      </tbody></table>`;

    wrap.querySelectorAll('[data-freeze]').forEach(btn => btn.addEventListener('click', () => onFreeze(btn.dataset.freeze, btn.dataset.currency)));
    wrap.querySelectorAll('[data-unfreeze]').forEach(btn => btn.addEventListener('click', () => onUnfreeze(btn.dataset.unfreeze, btn.dataset.currency)));
  }

  function rowHtml(w, isHighlighted) {
    const frozen = String(w.status).toUpperCase() === 'FROZEN';
    const closed = String(w.status).toUpperCase() === 'CLOSED';
    return `<tr style="${isHighlighted ? 'background:var(--surface-2);' : ''}">
      <td data-label="Wallet">#${w.id} · ${U.escapeHtml(w.currency)}</td>
      <td data-label="User">User #${U.escapeHtml(w.user)}</td>
      <td data-label="Balance" class="tabular">${U.formatMoney(w.balance, w.currency)}</td>
      <td data-label="Status">${U.statusBadge(w.status)}</td>
      <td data-label="Opened">${U.formatDate(w.created_at, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
      <td data-label="Actions">
        <div class="gap-row" style="justify-content:flex-end;">
          <a class="btn btn-ghost btn-sm" href="admin-balance-adjustment.html?walletId=${w.id}"><i class="fa-solid fa-scale-balanced"></i> Adjust</a>
          ${!closed ? (frozen
            ? `<button class="btn btn-outline btn-sm" data-unfreeze="${w.id}" data-currency="${w.currency}"><i class="fa-solid fa-sun"></i> Unfreeze</button>`
            : `<button class="btn btn-danger btn-sm" data-freeze="${w.id}" data-currency="${w.currency}"><i class="fa-solid fa-snowflake"></i> Freeze</button>`
          ) : ''}
        </div>
      </td>
    </tr>`;
  }

  function onFreeze(walletId, currency) {
    window.WalletConfirm.open({
      title: 'Freeze this wallet?',
      message: `Wallet #${walletId} (${currency}) will be immediately blocked from deposits, withdrawals and transfers. The customer will still be able to view balance and history.`,
      confirmLabel: 'Freeze wallet',
      variant: 'danger',
      onConfirm: async () => {
        await window.WalletApi.adminFreezeWallet(walletId);
        window.WalletToast.show({ type: 'success', title: 'Wallet frozen', message: `Wallet #${walletId} is now frozen.` });
        load();
      },
    });
  }

  function onUnfreeze(walletId, currency) {
    window.WalletConfirm.open({
      title: 'Unfreeze this wallet?',
      message: `Wallet #${walletId} (${currency}) will regain access to deposits, withdrawals and transfers.`,
      confirmLabel: 'Unfreeze wallet',
      variant: 'accent',
      onConfirm: async () => {
        await window.WalletApi.adminUnfreezeWallet(walletId);
        window.WalletToast.show({ type: 'success', title: 'Wallet unfrozen', message: `Wallet #${walletId} is now active.` });
        load();
      },
    });
  }

  function renderPagination(total) {
    const bar = document.getElementById('paginationBar');
    const pageSize = window.WALLET_CONFIG.SERVER_PAGE_SIZE;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    bar.innerHTML = `
      <small>Page ${state.page} of ${totalPages} &middot; ${total} total</small>
      <div class="gap-row">
        <button class="page-btn" id="prevPage" ${state.page <= 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>
        <button class="page-btn" id="nextPage" ${state.page >= totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>
      </div>`;
    document.getElementById('prevPage').addEventListener('click', () => { if (state.page > 1) { state.page--; load(); } });
    document.getElementById('nextPage').addEventListener('click', () => { if (state.page < totalPages) { state.page++; load(); } });
  }
})();
