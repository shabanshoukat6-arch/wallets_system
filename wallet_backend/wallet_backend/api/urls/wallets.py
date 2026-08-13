from django.urls import path

from api.views.transactions import MyTransactionListView, TransactionDetailView
from api.views.wallets import (
    DepositView,
    TransferView,
    WalletDetailView,
    WalletListCreateView,
    WithdrawView,
)

urlpatterns = [
    path("", WalletListCreateView.as_view(), name="wallet-list-create"),
    path("<int:wallet_id>/", WalletDetailView.as_view(), name="wallet-detail"),
    path("deposit/", DepositView.as_view(), name="wallet-deposit"),
    path("withdraw/", WithdrawView.as_view(), name="wallet-withdraw"),
    path("transfer/", TransferView.as_view(), name="wallet-transfer"),
    path("transactions/", MyTransactionListView.as_view(), name="wallet-transactions"),
    path("transactions/<int:transaction_id>/", TransactionDetailView.as_view(), name="wallet-transaction-detail"),
]
