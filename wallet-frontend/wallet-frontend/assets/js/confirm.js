/**
 * assets/js/confirm.js
 * Reusable confirmation dialog for destructive / financial actions
 * (sign out, freeze wallet, submit a transfer, etc.). Framework-free,
 * built on plain DOM so it works identically across every page.
 */
(function () {
  let overlay;

  function ensure() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'confirmOverlay';
    overlay.style.cssText = `
      position:fixed; inset:0; background:rgba(0,0,0,.6); z-index:1300;
      display:none; align-items:center; justify-content:center; padding:16px;
    `;
    overlay.innerHTML = `
      <div class="card" style="max-width:420px; width:100%;" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle">
        <div class="card-body">
          <div style="display:flex;gap:12px;align-items:flex-start;">
            <div class="stat-icon" id="confirmIcon" style="position:static;width:42px;height:42px;flex:none;"><i class="fa-solid fa-triangle-exclamation"></i></div>
            <div>
              <h6 id="confirmTitle" style="margin-bottom:4px;">Are you sure?</h6>
              <p id="confirmMessage" style="margin:0;font-size:13.5px;"></p>
            </div>
          </div>
          <div class="gap-row" style="justify-content:flex-end;margin-top:20px;">
            <button class="btn btn-ghost" id="confirmCancel">Cancel</button>
            <button class="btn btn-accent" id="confirmOk">Confirm</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('#confirmCancel').addEventListener('click', close);
    return overlay;
  }

  function close() { if (overlay) overlay.style.display = 'none'; }

  function open({ title, message, confirmLabel = 'Confirm', variant = 'accent', onConfirm }) {
    ensure();
    overlay.querySelector('#confirmTitle').textContent = title || 'Are you sure?';
    overlay.querySelector('#confirmMessage').textContent = message || '';
    const okBtn = overlay.querySelector('#confirmOk');
    okBtn.textContent = confirmLabel;
    okBtn.className = `btn ${variant === 'danger' ? 'btn-danger' : 'btn-accent'}`;
    const icon = overlay.querySelector('#confirmIcon');
    icon.style.color = variant === 'danger' ? 'var(--danger)' : 'var(--accent)';

    const newOk = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOk, okBtn);
    newOk.addEventListener('click', async () => {
      newOk.disabled = true;
      newOk.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Working…';
      try {
        await onConfirm?.();
        close();
      } catch (err) {
        window.WalletToast?.apiError(err);
      } finally {
        newOk.disabled = false;
        newOk.textContent = confirmLabel;
      }
    });

    overlay.style.display = 'flex';
  }

  window.WalletConfirm = { open, close };
})();
