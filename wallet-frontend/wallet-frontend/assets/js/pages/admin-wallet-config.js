/**
 * assets/js/pages/admin-wallet-config.js
 * GET /config/limits/{currency}/ (any authenticated user) -> { success, limits }
 * PUT /config/limits/{currency}/ (admin only) body {
 *   max_single_deposit, max_single_withdrawal, max_daily_withdrawal,
 *   max_single_transfer, max_daily_transfer
 * } -> { success, limits }
 *
 * GET is available to any authenticated user, but this page itself is
 * admin-only (editing is admin-only) — gated with requireAdmin() to match
 * the "Limits & Config" nav item's purpose.
 */
(function () {
  if (!window.WalletAuth.requireAdmin()) return;
  const U = window.WalletUtils;

  const FIELDS = [
    { key: 'max_single_deposit', label: 'Max single deposit', icon: 'fa-arrow-down' },
    { key: 'max_single_withdrawal', label: 'Max single withdrawal', icon: 'fa-arrow-up' },
    { key: 'max_daily_withdrawal', label: 'Max daily withdrawal', icon: 'fa-calendar-day' },
    { key: 'max_single_transfer', label: 'Max single transfer', icon: 'fa-right-left' },
    { key: 'max_daily_transfer', label: 'Max daily transfer', icon: 'fa-calendar-days' },
  ];

  document.addEventListener('walletlayoutready', () => {
    const select = document.getElementById('currencySelect');
    select.addEventListener('change', () => load(select.value));
    load(select.value);
  });

  async function load(currency) {
    const body = document.getElementById('limitsBody');
    body.innerHTML = `<div class="state-block" style="padding:24px 0;"><div class="state-icon"><i class="fa-solid fa-spinner fa-spin"></i></div><h6>Loading ${currency} limits…</h6></div>`;
    try {
      const res = await window.WalletApi.getLimits(currency);
      renderForm(currency, res.limits);
    } catch (err) {
      body.innerHTML = `<div class="state-block" style="padding:24px 0;"><div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div><h6>Could not load limits</h6><p>${U.escapeHtml(err.message || '')}</p></div>`;
    }
  }

  function renderForm(currency, limits) {
    const body = document.getElementById('limitsBody');
    body.innerHTML = `
      <p style="font-size:12.5px;">These limits are enforced by the backend for every ${currency} wallet. Last updated ${limits.updated_at ? U.formatDate(limits.updated_at) : '—'}.</p>
      <form id="limitsForm">
        ${FIELDS.map(f => `
          <div style="margin-bottom:14px;">
            <label class="form-label" for="${f.key}"><i class="fa-solid ${f.icon}" style="color:var(--text-faint);margin-right:6px;"></i>${f.label}</label>
            <div class="input-group">
              <span class="input-group-text">${currency}</span>
              <input class="form-control" type="number" min="0" step="0.01" id="${f.key}" value="${limits[f.key] ?? ''}" required />
            </div>
          </div>
        `).join('')}
        <button type="submit" class="btn btn-accent btn-block" id="limitsSubmit"><i class="fa-solid fa-floppy-disk"></i> Save limits</button>
      </form>
    `;
    document.getElementById('limitsForm').addEventListener('submit', (e) => onSave(e, currency));
  }

  async function onSave(e, currency) {
    e.preventDefault();
    const payload = {};
    for (const f of FIELDS) {
      const v = parseFloat(document.getElementById(f.key).value);
      if (Number.isNaN(v) || v < 0) {
        window.WalletToast.show({ type: 'warning', title: 'Check your numbers', message: `${f.label} must be zero or a positive amount.` });
        return;
      }
      payload[f.key] = v;
    }
    const btn = document.getElementById('limitsSubmit');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
    try {
      const res = await window.WalletApi.adminSetLimits(currency, payload);
      window.WalletToast.show({ type: 'success', title: 'Limits updated', message: `${currency} limits saved successfully.` });
      renderForm(currency, res.limits);
    } catch (err) {
      window.WalletToast.apiError(err, 'Could not save limits');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save limits';
    }
  }
})();
