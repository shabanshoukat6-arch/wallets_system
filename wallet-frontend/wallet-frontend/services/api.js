/**
 * services/api.js
 * REST client wired to the actual Digital Wallet & Money Transfer System
 * Django backend (see config/urls.py + api/urls/*.py in the backend repo).
 *
 * Response shapes (verified against the backend source — NOT guessed):
 *   - APIView-based endpoints (login/register/logout/me, deposit, withdraw,
 *     transfer, wallet list/create/detail, admin freeze/unfreeze/adjust,
 *     config limits) return: { success: true, <key>: <payload> }
 *   - Login specifically (SimpleJWT TokenObtainPairView) returns the raw
 *     token payload with NO "success" wrapper: { access, refresh, user }
 *   - ListAPIView endpoints (transactions list, admin users/wallets/
 *     transactions list) return DRF's default paginated envelope with NO
 *     "success" wrapper: { count, next, previous, results }
 *   - RetrieveAPIView endpoints (transaction detail, admin transaction
 *     detail) return the serialized object directly, again with NO
 *     wrapper — fields are top-level.
 *   - Errors always come back as:
 *     { success: false, error: { code, message, details? } }
 *
 * Every UI component talks to the backend exclusively through this module.
 */
(function () {
  const cfg = window.WALLET_CONFIG;

  function baseUrl() {
    return (cfg.API_BASE_URL || '').replace(/\/+$/, '');
  }
  function getToken() { return window.localStorage.getItem(cfg.TOKEN_STORAGE_KEY); }
  function getRefreshToken() { return window.localStorage.getItem(cfg.REFRESH_STORAGE_KEY); }

  class ApiError extends Error {
    constructor(message, status, payload, fieldErrors) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.payload = payload;
      this.fieldErrors = fieldErrors || null;
    }
  }

  /** The backend flattens DRF validation errors into "field: msg | field2: msg2".
   *  Parse that back out so forms can optionally highlight the right input. */
  function parseFieldErrors(message) {
    if (!message || typeof message !== 'string' || !message.includes(':')) return null;
    const parts = message.split(' | ');
    const out = {};
    let matched = false;
    parts.forEach((p) => {
      const idx = p.indexOf(':');
      if (idx > 0 && idx < 40) {
        const field = p.slice(0, idx).trim();
        const msg = p.slice(idx + 1).trim();
        if (/^[a-zA-Z0-9_]+$/.test(field)) { out[field] = msg; matched = true; }
      }
    });
    return matched ? out : null;
  }

  async function request(path, opts = {}) {
    const { method = 'GET', body, auth = true, headers = {}, query, _retried = false } = opts;

    let url = baseUrl() + path;
    if (query && Object.keys(query).length) {
      const params = new URLSearchParams();
      Object.entries(query).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') params.append(k, v);
      });
      const qs = params.toString();
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }

    const finalHeaders = { 'Content-Type': 'application/json', Accept: 'application/json', ...headers };
    if (auth) {
      const token = getToken();
      if (token) finalHeaders['Authorization'] = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetch(url, {
        method,
        headers: finalHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (networkErr) {
      throw new ApiError(
        'Could not reach the server. Check that the Django backend is running and the API URL in Settings is correct.',
        0, null
      );
    }

    let data = null;
    const text = await response.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = { raw: text }; } }

    if (!response.ok) {
      // Access token expired mid-session: try one silent refresh, then retry.
      if (response.status === 401 && auth && !_retried && getRefreshToken()) {
        const refreshed = await tryRefresh();
        if (refreshed) return request(path, { ...opts, _retried: true });
      }
      if (response.status === 401) {
        window.WalletAuth && window.WalletAuth.handleUnauthorized();
      }
      const backendMsg = data && data.error && data.error.message;
      const message = backendMsg || defaultMessageForStatus(response.status);
      throw new ApiError(message, response.status, data, parseFieldErrors(backendMsg));
    }

    return data;
  }

  function defaultMessageForStatus(status) {
    switch (status) {
      case 400: return 'The request could not be understood by the server.';
      case 401: return 'Your session has expired. Please sign in again.';
      case 403: return 'You do not have permission to perform this action.';
      case 404: return 'The requested resource could not be found.';
      case 409: return 'This action conflicts with the current state of the resource.';
      case 422: return 'Some fields need your attention before this can continue.';
      case 500: return 'Something went wrong on the server. Please try again shortly.';
      default: return `Request failed (HTTP ${status}).`;
    }
  }

  let refreshInFlight = null;
  async function tryRefresh() {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      try {
        const refresh = getRefreshToken();
        if (!refresh) return false;
        const res = await fetch(baseUrl() + '/auth/refresh/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data.access) window.localStorage.setItem(cfg.TOKEN_STORAGE_KEY, data.access);
        if (data.refresh) window.localStorage.setItem(cfg.REFRESH_STORAGE_KEY, data.refresh);
        return !!data.access;
      } catch (e) { return false; } finally { refreshInFlight = null; }
    })();
    return refreshInFlight;
  }

  function genIdempotencyKey() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'idem-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  }

  const Api = {
    ApiError,
    genIdempotencyKey,

    // ---------- Auth : /api/v1/auth/ ----------
    login: (email, password) => request('/auth/login/', { method: 'POST', auth: false, body: { email, password } }),
    register: (payload) => request('/auth/register/', { method: 'POST', auth: false, body: payload }),
    refresh: (refresh) => request('/auth/refresh/', { method: 'POST', auth: false, body: { refresh } }),
    logout: (refresh) => request('/auth/logout/', { method: 'POST', body: { refresh } }),
    me: () => request('/auth/me/'),

    // ---------- Wallets : /api/v1/wallet/ ----------
    getWallets: () => request('/wallet/'),
    getWallet: (walletId) => request(`/wallet/${walletId}/`),
    createWallet: (payload) => request('/wallet/', { method: 'POST', body: payload }),
    deposit: (payload, idempotencyKey) =>
      request('/wallet/deposit/', { method: 'POST', body: payload, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {} }),
    withdraw: (payload, idempotencyKey) =>
      request('/wallet/withdraw/', { method: 'POST', body: payload, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {} }),
    transfer: (payload, idempotencyKey) =>
      request('/wallet/transfer/', { method: 'POST', body: payload, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {} }),

    // ---------- Transactions (customer) : /api/v1/wallet/transactions/ ----------
    getTransactions: (query) => request('/wallet/transactions/', { query }),
    getTransaction: (id) => request(`/wallet/transactions/${id}/`),

    // ---------- Admin : /api/v1/admin/ ----------
    adminGetUsers: (query) => request('/admin/users/', { query }),
    adminGetWallets: (query) => request('/admin/wallets/', { query }),
    adminFreezeWallet: (walletId) => request(`/admin/wallets/${walletId}/freeze/`, { method: 'POST' }),
    adminUnfreezeWallet: (walletId) => request(`/admin/wallets/${walletId}/unfreeze/`, { method: 'POST' }),
    adminAdjustBalance: (walletId, payload) => request(`/admin/wallets/${walletId}/adjust-balance/`, { method: 'POST', body: payload }),
    adminGetTransactions: (query) => request('/admin/transactions/', { query }),
    adminGetTransaction: (id) => request(`/admin/transactions/${id}/`),

    // ---------- Config (limits) : /api/v1/config/limits/{currency}/ ----------
    getLimits: (currency) => request(`/config/limits/${currency}/`),
    adminSetLimits: (currency, payload) => request(`/config/limits/${currency}/`, { method: 'PUT', body: payload }),
  };

  window.WalletApi = Api;
})();
