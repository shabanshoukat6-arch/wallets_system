/**
 * utils/utils.js
 * Shared, presentation-only helpers. No business rules — formatting,
 * badge markup, and small DOM utilities used across pages.
 */
(function () {
  function formatMoney(amount, currency) {
    const value = Number(amount);
    if (Number.isNaN(value)) return '—';
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency || 'USD',
        currencyDisplay: 'symbol',
      }).format(value);
    } catch (e) {
      return `${(currency || '').toUpperCase()} ${value.toFixed(2)}`;
    }
  }

  function formatDate(iso, opts) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-US', opts || {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function timeAgo(iso) {
    if (!iso) return '—';
    const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    const steps = [
      ['year', 31536000], ['month', 2592000], ['day', 86400],
      ['hour', 3600], ['minute', 60], ['second', 1],
    ];
    for (const [unit, secs] of steps) {
      const val = Math.floor(seconds / secs);
      if (val >= 1) return `${val} ${unit}${val > 1 ? 's' : ''} ago`;
    }
    return 'just now';
  }

  const STATUS_MAP = {
    COMPLETED: { cls: 'badge-success', icon: 'fa-circle-check' },
    PENDING: { cls: 'badge-warning', icon: 'fa-clock' },
    FAILED: { cls: 'badge-danger', icon: 'fa-circle-xmark' },
    CANCELLED: { cls: 'badge-muted', icon: 'fa-ban' },
    ACTIVE: { cls: 'badge-success', icon: 'fa-circle-check' },
    FROZEN: { cls: 'badge-info', icon: 'fa-snowflake' },
    CLOSED: { cls: 'badge-muted', icon: 'fa-lock' },
  };

  function statusBadge(status) {
    const key = String(status || '').toUpperCase();
    const meta = STATUS_MAP[key] || { cls: 'badge-muted', icon: 'fa-circle' };
    return `<span class="badge-pill ${meta.cls}"><i class="fa-solid ${meta.icon}"></i>${escapeHtml(key || 'UNKNOWN')}</span>`;
  }

  const TYPE_MAP = {
    DEPOSIT: { icon: 'fa-arrow-down', cls: 'deposit', sign: '+' },
    WITHDRAWAL: { icon: 'fa-arrow-up', cls: 'withdrawal', sign: '-' },
    TRANSFER: { icon: 'fa-right-left', cls: 'transfer', sign: '' },
    ADJUSTMENT: { icon: 'fa-scale-balanced', cls: 'transfer', sign: '' },
  };

  /** The backend has no wallet "label" field — wallets are identified by
   *  id + currency only. This gives every wallet card/select a readable name. */
  function walletName(w) {
    if (!w) return '—';
    return `Wallet #${w.id} · ${w.currency}`;
  }

  function typeIcon(type) {
    const key = String(type || '').toUpperCase();
    const meta = TYPE_MAP[key] || { icon: 'fa-circle-dot', cls: 'transfer', sign: '' };
    return `<span class="tx-icon ${meta.cls}"><i class="fa-solid ${meta.icon}"></i></span>`;
  }

  function typeSign(type) {
    const key = String(type || '').toUpperCase();
    return (TYPE_MAP[key] || {}).sign || '';
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function qs(params) {
    const obj = {};
    new URLSearchParams(window.location.search).forEach((v, k) => { obj[k] = v; });
    return params ? obj[params] : obj;
  }

  function debounce(fn, wait = 350) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    return (parts[0]?.[0] || '').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  }

  function copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        window.WalletToast && window.WalletToast.show({ type: 'success', title: 'Copied', message: text });
      }).catch(() => {});
    }
  }

  window.WalletUtils = {
    formatMoney, formatDate, timeAgo, statusBadge, typeIcon, typeSign, walletName,
    escapeHtml, qs, debounce, initials, copyToClipboard,
  };
})();
