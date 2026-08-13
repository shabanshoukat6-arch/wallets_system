/**
 * assets/js/pages/profile.js
 * GET /auth/me/ -> { success, user }
 * There is no update-profile or change-password endpoint in the connected
 * backend (apps/users/views.py is an unused stub and MeView only defines
 * GET) — this page is intentionally read-only. See README "Remaining
 * issues" for details.
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;

  document.addEventListener('walletlayoutready', () => {
    load();
    document.getElementById('openAppearance').addEventListener('click', () => window.WalletThemePanel.open());
    document.getElementById('signOutBtn').addEventListener('click', () => {
      window.WalletConfirm.open({
        title: 'Sign out?',
        message: 'You will need to sign in again to access your wallet.',
        confirmLabel: 'Sign out',
        variant: 'danger',
        onConfirm: () => window.WalletAuth.logout(),
      });
    });
  });

  async function load() {
    const zone = document.getElementById('profileZone');
    try {
      const res = await window.WalletApi.me();
      const u = res.user;
      zone.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
          <div class="av" style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent-2));display:flex;align-items:center;justify-content:center;color:var(--accent-ink);font-weight:800;font-size:18px;">${U.initials(u.name)}</div>
          <div>
            <div style="font-size:17px;font-weight:800;">${U.escapeHtml(u.name)}</div>
            <div style="font-size:12.5px;color:var(--text-faint);">${U.escapeHtml(u.email)}</div>
          </div>
        </div>
        ${row('Role', u.role === 'ADMIN' ? 'Administrator' : 'Customer')}
        ${row('Account status', u.status)}
        ${row('User ID', `#${u.id}`)}
        ${row('Public ID', u.public_id)}
        ${row('Member since', U.formatDate(u.created_at, { year: 'numeric', month: 'long', day: 'numeric' }))}
      `;
    } catch (err) {
      zone.innerHTML = `<div class="state-block" style="padding:20px 0;">
        <div class="state-icon" style="color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h6>Could not load your profile</h6><p>${U.escapeHtml(err.message || '')}</p>
      </div>`;
    }
  }

  function row(label, value) {
    return `<div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span style="color:var(--text-faint);">${label}</span><span style="font-weight:600;">${window.WalletUtils.escapeHtml(value ?? '—')}</span>
    </div>`;
  }
})();
