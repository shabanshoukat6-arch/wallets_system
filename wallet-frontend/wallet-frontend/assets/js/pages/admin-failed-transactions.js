/**
 * assets/js/pages/admin-failed-transactions.js
 * GET /admin/transactions/?status=FAILED&type=&date_from=&date_to=&reference=&page=
 *   -> { count, next, previous, results }  (AdminTransactionListView)
 * GET /admin/transactions/{id}/ -> TransactionDetailSerializer object
 *   directly (AdminTransactionDetailView — this IS the "investigation" view;
 *   the backend has no separate /investigate/ or /resolve/ action).
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;
  const R = window.WalletTxRender;
  let state = { page: 1, status: 'FAILED' };

  document.addEventListener('walletlayoutready', init);

  function init() {
    document.getElementById('applyFilters').addEventListener('click', () => { readFilters(); state.page = 1; load(); });
    document.getElementById('clearFilters').addEventListener('click', () => {
      ['fType', 'fFrom', 'fTo', 'fReference'].forEach(id => { document.getElementById(id).value = ''; });
      state = { page: 1, status: 'FAILED' };
      load();
    });
    load();

    const preselect = U.qs('id');
    if (preselect) investigate(preselect);
  }

  function readFilters() {
    state.type = document.getElementById('fType').value || undefined;
    state.date_from = document.getElementById('fFrom').value || undefined;
    state.date_to = document.getElementById('fTo').value || undefined;
    state.reference = document.getElementById('fReference').value.trim() || undefined;
  }

  async function load() {
    const wrap = document.getElementById('failedTableWrap');
    wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading…</h6></div>`;
    try {
      const res = await window.WalletApi.adminGetTransactions(state);
      renderTable(res.results || []);
      renderPagination(res.count || 0);
    } catch (err) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Could not load failed transactions</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
    }
  }

  function renderTable(items) {
    const wrap = document.getElementById('failedTableWrap');
    if (!items.length) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-circle-check"></i></div><h6>No failed transactions</h6><p>Everything is processing cleanly.</p></div>`;
      return;
    }
    wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr><th>Reference</th><th>Type</th><th>Amount</th><th>When</th></tr></thead><tbody>
      ${items.map(t => `<tr data-id="${t.id}" style="cursor:pointer;">
        <td data-label="Reference">${U.escapeHtml(t.reference)}</td>
        <td data-label="Type">${U.escapeHtml(t.type)}</td>
        <td data-label="Amount" class="tabular">${U.formatMoney(t.amount, t.currency)}</td>
        <td data-label="When">${U.formatDate(t.created_at)}</td>
      </tr>`).join('')}
    </tbody></table>`;
    wrap.querySelectorAll('tr[data-id]').forEach(tr => tr.addEventListener('click', () => investigate(tr.dataset.id)));
  }

  async function investigate(id) {
    const zone = document.getElementById('investigateZone');
    zone.innerHTML = `<div class="card"><div class="state-block"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading transaction…</h6></div></div>`;
    try {
      const t = await window.WalletApi.adminGetTransaction(id);
      zone.innerHTML = R.renderTransaction(t);
      R.wireCopy(zone);
    } catch (err) {
      zone.innerHTML = R.emptyState('Could not load this transaction', err.message || '');
    }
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
