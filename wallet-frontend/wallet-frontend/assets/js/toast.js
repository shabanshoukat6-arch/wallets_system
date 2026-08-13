/**
 * assets/js/toast.js
 * Lightweight toast notifications (no external UI dependency).
 */
(function () {
  let stack;

  function ensureStack() {
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  const ICONS = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info',
  };

  function show({ type = 'info', title, message, timeout = 5000 }) {
    const el = document.createElement('div');
    el.className = `wtoast ${type}`;
    el.innerHTML = `
      <i class="ti fa-solid ${ICONS[type] || ICONS.info}"></i>
      <div>
        <div class="tt">${window.WalletUtils.escapeHtml(title || '')}</div>
        ${message ? `<div class="tm">${window.WalletUtils.escapeHtml(message)}</div>` : ''}
      </div>
      <button class="tx" aria-label="Dismiss notification">&times;</button>
    `;
    const remove = () => { el.style.opacity = '0'; setTimeout(() => el.remove(), 160); };
    el.querySelector('.tx').addEventListener('click', remove);
    ensureStack().appendChild(el);
    if (timeout) setTimeout(remove, timeout);
    return el;
  }

  function apiError(err, fallbackTitle = 'Something went wrong') {
    show({
      type: 'error',
      title: fallbackTitle,
      message: err && err.message ? err.message : 'Please try again.',
    });
  }

  window.WalletToast = { show, apiError };
})();
