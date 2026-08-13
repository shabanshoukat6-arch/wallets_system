/**
 * config.js
 * Centralised, environment-style configuration for the frontend.
 *
 * API_BASE_URL points at the real Django backend included in this project
 * (wallet_backend/, run with `python manage.py runserver`). Its URL
 * conf mounts the API at /api/v1/ — see config/urls.py:
 *   /api/v1/auth/   /api/v1/wallet/   /api/v1/admin/   /api/v1/config/
 *
 * IMPORTANT — CORS: the backend's default CORS_ALLOWED_ORIGINS only
 * allows http://localhost:3000 and http://127.0.0.1:3000. If you serve
 * this frontend from a different origin/port, add it to the
 * CORS_ALLOWED_ORIGINS environment variable before starting Django,
 * or serve this frontend on port 3000. See README.md.
 */
window.WALLET_CONFIG = {
  API_BASE_URL: window.localStorage.getItem('wallet.apiBaseUrl') || 'http://127.0.0.1:8000/api/v1',

  APP_NAME: 'Digital Wallet & Money Transfer System',
  APP_SHORT: 'WalletX',
  DEVELOPED_BY: 'Muhammad Shaban Shoukat',

  DEFAULT_THEME: 'midnight-blue',
  DEFAULT_FONT: 'inter',

  // The backend uses DRF's PageNumberPagination with a fixed PAGE_SIZE=20
  // (see REST_FRAMEWORK settings) — the query param is "page" only, there
  // is no page-size override, so this constant is display-only.
  SERVER_PAGE_SIZE: 20,

  // Currencies supported by the backend's Wallet.CURRENCY_CHOICES.
  CURRENCIES: ['USD', 'PKR', 'EUR', 'GBP'],

  TOKEN_STORAGE_KEY: 'wallet.authToken',
  REFRESH_STORAGE_KEY: 'wallet.refreshToken',
  USER_STORAGE_KEY: 'wallet.currentUser',
};

window.WALLET_CONFIG.setApiBaseUrl = function (url) {
  window.localStorage.setItem('wallet.apiBaseUrl', url);
  window.WALLET_CONFIG.API_BASE_URL = url;
};
