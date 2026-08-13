/**
 * assets/js/render-transaction.js
 * Shared renderer for a TransactionDetailSerializer object — used by both
 * the customer transaction-details page and the admin failed-transaction
 * investigation page, so the markup stays in exactly one place.
 */
(function () {
  const U = window.WalletUtils;

  function detailRow(label, value) {
    return `<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span style="color:var(--text-faint);">${label}</span><span style="font-weight:600;text-align:right;">${U.escapeHtml(value ?? '—')}</span>
    </div>`;
  }

  function renderTransaction(t) {
    return `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-body">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            ${U.typeIcon(t.type)}
            <div style="flex:1;min-width:180px;">
              <div style="font-size:20px;font-weight:800;">${U.escapeHtml(t.type)}</div>
              <small>Reference: <span class="copyable" data-copy="${U.escapeHtml(t.reference)}">${U.escapeHtml(t.reference)} <i class="fa-regular fa-copy"></i></span></small>
            </div>
            <div style="text-align:right;">
              <div class="tabular" style="font-size:24px;font-weight:800;">${U.typeSign(t.type)}${U.formatMoney(t.amount, t.currency)}</div>
              ${U.statusBadge(t.status)}
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;"><div class="card-header"><h6>Details</h6></div><div class="card-body">
        ${detailRow('Transaction ID', t.id)}
        ${detailRow('Type', t.type)}
        ${detailRow('Status', t.status)}
        ${detailRow('Amount', U.formatMoney(t.amount, t.currency))}
        ${detailRow('Currency', t.currency)}
        ${detailRow('Created', U.formatDate(t.created_at))}
        ${detailRow('Last updated', U.formatDate(t.updated_at))}
        ${detailRow('Description', t.description || '—')}
        ${t.source_wallet ? detailRow('Source wallet', `#${t.source_wallet}`) : ''}
        ${t.destination_wallet ? detailRow('Destination wallet', `#${t.destination_wallet}`) : ''}
        ${t.failure_reason ? detailRow('Failure reason', t.failure_reason) : ''}
      </div></div>

      ${Array.isArray(t.ledger_entries) && t.ledger_entries.length ? `
      <div class="section-title" style="margin-top:0;"><h6>Ledger entries (audit trail)</h6></div>
      <div class="card"><div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Entry</th><th>Wallet</th><th>Amount</th><th>Balance after</th><th>When</th></tr></thead><tbody>
        ${t.ledger_entries.map(l => `<tr>
          <td data-label="Entry"><span class="badge-pill ${l.entry_type === 'DEBIT' ? 'badge-danger' : 'badge-success'}"><i class="fa-solid ${l.entry_type === 'DEBIT' ? 'fa-minus' : 'fa-plus'}"></i>${U.escapeHtml(l.entry_type)}</span></td>
          <td data-label="Wallet">#${U.escapeHtml(l.wallet)}</td>
          <td data-label="Amount" class="tabular">${U.formatMoney(l.amount, t.currency)}</td>
          <td data-label="Balance after" class="tabular">${U.formatMoney(l.balance_after, t.currency)}</td>
          <td data-label="When">${U.formatDate(l.created_at)}</td>
        </tr>`).join('')}
      </tbody></table></div></div>` : ''}

      ${t.metadata && Object.keys(t.metadata).length ? `
      <div class="section-title"><h6>Metadata</h6></div>
      <div class="card"><div class="card-body"><pre style="white-space:pre-wrap;font-size:12px;color:var(--text-muted);margin:0;">${U.escapeHtml(JSON.stringify(t.metadata, null, 2))}</pre></div></div>` : ''}
    `;
  }

  function emptyState(title, msg) {
    return `<div class="card"><div class="state-block">
      <div class="state-icon"><i class="fa-solid fa-receipt"></i></div>
      <h6>${title}</h6><p>${U.escapeHtml(msg)}</p>
    </div></div>`;
  }

  function wireCopy(container) {
    container.querySelector('[data-copy]')?.addEventListener('click', (e) => U.copyToClipboard(e.currentTarget.dataset.copy));
  }

  window.WalletTxRender = { renderTransaction, emptyState, detailRow, wireCopy };
})();
