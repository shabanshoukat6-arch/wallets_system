/**
 * assets/js/pages/transaction-details.js
 * GET /wallet/transactions/{id}/ -> the TransactionDetailSerializer object
 * directly (no wrapper). Rendering markup lives in render-transaction.js
 * so the customer and admin detail views share exactly one template.
 */
(function () {
  if (!window.WalletAuth.requireAuth()) return;
  const U = window.WalletUtils;
  const R = window.WalletTxRender;

  document.addEventListener('walletlayoutready', load);

  async function load() {
    const zone = document.getElementById('detailZone');
    const id = U.qs('id');
    if (!id) {
      zone.innerHTML = R.emptyState('No transaction selected', 'Choose a transaction from your history to see its details.');
      return;
    }
    try {
      const t = await window.WalletApi.getTransaction(id);
      zone.innerHTML = R.renderTransaction(t);
      R.wireCopy(zone);
    } catch (err) {
      zone.innerHTML = R.emptyState('Could not load this transaction', err.message || 'It may have been removed, or you may not have access.');
    }
  }
})();
