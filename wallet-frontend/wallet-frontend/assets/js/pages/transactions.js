/**
 * assets/js/pages/transactions.js
 * GET /wallet/transactions/?wallet_id=&type=&status=&reference=&date_from=&date_to=&amount_min=&amount_max=&page=
 * -> DRF paginated envelope directly: { count, next, previous, results }
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;
  let state = { page: 1 };

  document.addEventListener('walletlayoutready', init);

  function init() {
    const walletId = U.qs('walletId');
    if (walletId) state.wallet_id = walletId;
    document.getElementById('applyFilters').addEventListener('click', () => { readFilters(); state.page = 1; load(); });
    document.getElementById('clearFilters').addEventListener('click', clearFilters);
    load();
  }

  function readFilters() {
    state.type = document.getElementById('fType').value || undefined;
    state.status = document.getElementById('fStatus').value || undefined;
    state.date_from = document.getElementById('fFrom').value || undefined;
    state.date_to = document.getElementById('fTo').value || undefined;
    state.amount_min = document.getElementById('fMin').value || undefined;
    state.amount_max = document.getElementById('fMax').value || undefined;
    state.reference = document.getElementById('fSearch').value.trim() || undefined;
  }

  function clearFilters() {
    ['fType', 'fStatus', 'fFrom', 'fTo', 'fMin', 'fMax', 'fSearch'].forEach(id => { document.getElementById(id).value = ''; });
    state = { page: 1, wallet_id: state.wallet_id };
    load();
  }

  async function load() {
    const wrap = document.getElementById('txTableWrap');
    wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading transactions…</h6></div>`;
    try {
      const res = await window.WalletApi.getTransactions(state);
      renderTable(res.results || []);
      renderPagination(res.count || 0);
    } catch (err) {
      wrap.innerHTML = `<div class="state-block">
        <div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h6>Could not load transactions</h6><p>${U.escapeHtml(err.message || '')}</p>
      </div>`;
    }
  }

  function renderTable(items) {
    const wrap = document.getElementById('txTableWrap');
    if (!items.length) {
      wrap.innerHTML = `<div class="state-block">
        <div class="state-icon"><i class="fa-solid fa-inbox"></i></div>
        <h6>No transactions found</h6>
        <p>Try adjusting your filters or date range.</p>
      </div>`;
      return;
    }
    wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr>
        <th>Transaction</th><th>Reference</th><th>Amount</th><th>Status</th><th>Date</th><th></th>
      </tr></thead><tbody>
      ${items.map(t => `<tr data-id="${t.id}" style="cursor:pointer;">
        <td data-label="Transaction"><div style="display:flex;align-items:center;gap:10px;">${U.typeIcon(t.type)}<div style="font-weight:700;">${U.escapeHtml(t.type)}</div></div></td>
        <td data-label="Reference">${U.escapeHtml(t.reference)}</td>
        <td data-label="Amount" class="tabular">${U.typeSign(t.type)}${U.formatMoney(t.amount, t.currency)}</td>
        <td data-label="Status">${U.statusBadge(t.status)}</td>
        <td data-label="Date">${U.formatDate(t.created_at)}</td>
        <td data-label=""><i class="fa-solid fa-chevron-right" style="color:var(--text-faint);"></i></td>
      </tr>`).join('')}
      </tbody></table>`;
    wrap.querySelectorAll('tr[data-id]').forEach(tr => {
      tr.addEventListener('click', () => { window.location.href = `transaction-details.html?id=${encodeURIComponent(tr.dataset.id)}`; });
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
