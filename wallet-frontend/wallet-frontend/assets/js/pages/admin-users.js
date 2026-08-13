/**
 * assets/js/pages/admin-users.js
 * GET /admin/users/?role=&status=&is_active=&page= -> { count, next, previous, results }
 * (AdminUserListView, filterset_fields = ["role", "status", "is_active"])
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;
  let state = { page: 1 };

  document.addEventListener('walletlayoutready', init);

  function init() {
    document.getElementById('applyFilters').addEventListener('click', () => {
      state.role = document.getElementById('fRole').value || undefined;
      state.status = document.getElementById('fStatus').value || undefined;
      state.is_active = document.getElementById('fActive').value || undefined;
      state.page = 1;
      load();
    });
    load();
  }

  async function load() {
    const wrap = document.getElementById('usersTableWrap');
    wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading users…</h6></div>`;
    try {
      const res = await window.WalletApi.adminGetUsers(state);
      renderTable(res.results || []);
      renderPagination(res.count || 0);
    } catch (err) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Could not load users</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
    }
  }

  function renderTable(items) {
    const wrap = document.getElementById('usersTableWrap');
    if (!items.length) {
      wrap.innerHTML = `<div class="state-block"><div class="state-icon"><i class="fa-solid fa-users"></i></div><h6>No users match these filters</h6></div>`;
      return;
    }
    wrap.innerHTML = `<table class="data-table mobile-cards"><thead><tr>
        <th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th>
      </tr></thead><tbody>
      ${items.map(u => `<tr>
        <td data-label="User"><div style="display:flex;align-items:center;gap:9px;"><div class="av" style="width:28px;height:28px;border-radius:50%;background:var(--surface-2);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:var(--accent);">${U.initials(u.name)}</div>#${u.id} ${U.escapeHtml(u.name)}</div></td>
        <td data-label="Email">${U.escapeHtml(u.email)}</td>
        <td data-label="Role"><span class="badge-pill ${u.role === 'ADMIN' ? 'badge-accent' : 'badge-muted'}">${U.escapeHtml(u.role)}</span></td>
        <td data-label="Status">${U.statusBadge(u.status)}</td>
        <td data-label="Joined">${U.formatDate(u.created_at, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
      </tr>`).join('')}
      </tbody></table>`;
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
