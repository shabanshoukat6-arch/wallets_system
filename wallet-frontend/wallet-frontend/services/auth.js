/**
 * services/auth.js
 * Session storage and page-guard helpers, matched to the real backend:
 *   - User object fields (UserSerializer): id, public_id, name, email,
 *     role ("CUSTOMER" | "ADMIN"), status, created_at, updated_at.
 *   - Login (SimpleJWT) returns { access, refresh, user } directly.
 *   - Register returns { success, user, tokens: { access, refresh } }.
 *   - Logout requires the refresh token in the request body (it gets
 *     blacklisted server-side), plus a valid access token for auth.
 */
(function () {
  const cfg = window.WALLET_CONFIG;

  function getToken() { return window.localStorage.getItem(cfg.TOKEN_STORAGE_KEY); }
  function getRefreshToken() { return window.localStorage.getItem(cfg.REFRESH_STORAGE_KEY); }

  function setSession({ token, refreshToken, user }) {
    if (token) window.localStorage.setItem(cfg.TOKEN_STORAGE_KEY, token);
    if (refreshToken) window.localStorage.setItem(cfg.REFRESH_STORAGE_KEY, refreshToken);
    if (user) window.localStorage.setItem(cfg.USER_STORAGE_KEY, JSON.stringify(user));
  }

  function getUser() {
    try {
      const raw = window.localStorage.getItem(cfg.USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function isAuthenticated() { return !!getToken(); }
  function isAdmin() {
    const u = getUser();
    return !!u && String(u.role).toUpperCase() === 'ADMIN';
  }

  function clearSession() {
    window.localStorage.removeItem(cfg.TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(cfg.REFRESH_STORAGE_KEY);
    window.localStorage.removeItem(cfg.USER_STORAGE_KEY);
  }

  async function logout(redirect = true) {
    const refresh = getRefreshToken();
    try { if (refresh) await window.WalletApi.logout(refresh); } catch (e) { /* best-effort; still clear locally */ }
    clearSession();
    if (redirect) window.location.href = 'login.html';
  }

  function handleUnauthorized() {
    clearSession();
    const here = window.location.pathname.split('/').pop();
    if (here !== 'login.html' && here !== 'register.html' && here !== 'index.html') {
      window.location.href = `login.html?expired=1&next=${encodeURIComponent(here)}`;
    }
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      const here = window.location.pathname.split('/').pop();
      window.location.href = `login.html?next=${encodeURIComponent(here)}`;
      return false;
    }
    return true;
  }

  function requireAdmin() {
    if (!requireAuth()) return false;
    if (!isAdmin()) {
      window.location.href = 'dashboard.html?denied=1';
      return false;
    }
    return true;
  }

  function redirectIfAuthenticated() {
    if (isAuthenticated()) {
      window.location.href = isAdmin() ? 'admin.html' : 'dashboard.html';
      return true;
    }
    return false;
  }

  window.WalletAuth = {
    getToken, getRefreshToken, setSession, getUser, isAuthenticated, isAdmin,
    clearSession, logout, handleUnauthorized, requireAuth, requireAdmin,
    redirectIfAuthenticated,
  };
})();
