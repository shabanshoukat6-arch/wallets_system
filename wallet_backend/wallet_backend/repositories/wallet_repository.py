"""Data-access abstraction for Wallet records."""
from django.db import transaction as db_transaction

from apps.wallets.models import Wallet


class WalletRepository:
    def get_by_id(self, wallet_id):
        return Wallet.objects.filter(id=wallet_id).first()

    def get_for_update(self, wallet_id):
        """Row-locked fetch for use inside an atomic block to protect
        balances under concurrent requests."""
        return Wallet.objects.select_for_update().filter(id=wallet_id).first()

    def get_active_wallet_for_currency(self, user_id, currency):
        return Wallet.objects.filter(user_id=user_id, currency=currency,
                                      status__in=["ACTIVE", "FROZEN"]).first()

    def list_for_user(self, user_id):
        return Wallet.objects.filter(user_id=user_id).order_by("-created_at")

    def list_all(self, **filters):
        return Wallet.objects.filter(**filters).order_by("-created_at")

    def create(self, *, user_id, currency, status="ACTIVE"):
        return Wallet.objects.create(user_id=user_id, currency=currency, status=status)

    @db_transaction.atomic
    def adjust_balance(self, wallet, delta):
        """Apply `delta` (positive or negative Decimal) to a locked wallet's
        balance and persist it. Caller is responsible for locking the row
        first via get_for_update() within the same atomic block."""
        wallet.balance = wallet.balance + delta
        wallet.save(update_fields=["balance", "updated_at"])
        return wallet

    def save(self, wallet, update_fields=None):
        wallet.save(update_fields=update_fields)
        return wallet
