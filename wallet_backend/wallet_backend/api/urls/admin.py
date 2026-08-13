from django.urls import path

from api.views.admin import (
    AdminTransactionDetailView,
    AdminTransactionListView,
    AdminUserListView,
    AdminWalletAdjustBalanceView,
    AdminWalletFreezeView,
    AdminWalletListView,
    AdminWalletUnfreezeView,
)

urlpatterns = [
    path("users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("wallets/", AdminWalletListView.as_view(), name="admin-wallet-list"),
    path("wallets/<int:wallet_id>/freeze/", AdminWalletFreezeView.as_view(), name="admin-wallet-freeze"),
    path("wallets/<int:wallet_id>/unfreeze/", AdminWalletUnfreezeView.as_view(), name="admin-wallet-unfreeze"),
    path("wallets/<int:wallet_id>/adjust-balance/", AdminWalletAdjustBalanceView.as_view(), name="admin-wallet-adjust-balance"),
    path("transactions/", AdminTransactionListView.as_view(), name="admin-transaction-list"),
    path("transactions/<int:transaction_id>/", AdminTransactionDetailView.as_view(), name="admin-transaction-detail"),
]
