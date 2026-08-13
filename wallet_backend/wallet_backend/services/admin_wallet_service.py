"""
AdminWalletService — controlled administrative operations on wallets:
freeze/unfreeze and auditable manual balance adjustment.

These operations bypass normal customer-facing limit checks (an admin
correction may legitimately exceed a daily limit) but every adjustment is
still atomic, still creates a Transaction + WalletTransaction ledger entry,
and always requires and stores a `reason`.
"""
from decimal import Decimal

from django.db import transaction as db_transaction

from domain.exceptions import InvalidAmountError, WalletNotFoundError
from domain.states import TransactionStatus, TransactionType, WalletStatus
from repositories.transaction_repository import TransactionRepository
from repositories.wallet_repository import WalletRepository


class AdminWalletService:
    def __init__(self, wallet_repository: WalletRepository = None,
                 transaction_repository: TransactionRepository = None):
        self.wallet_repository = wallet_repository or WalletRepository()
        self.transaction_repository = transaction_repository or TransactionRepository()

    @db_transaction.atomic
    def freeze_wallet(self, *, wallet_id, admin_user):
        wallet = self.wallet_repository.get_for_update(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")
        wallet.status = WalletStatus.FROZEN
        self.wallet_repository.save(wallet, update_fields=["status", "updated_at"])
        return wallet

    @db_transaction.atomic
    def unfreeze_wallet(self, *, wallet_id, admin_user):
        wallet = self.wallet_repository.get_for_update(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")
        wallet.status = WalletStatus.ACTIVE
        self.wallet_repository.save(wallet, update_fields=["status", "updated_at"])
        return wallet

    @db_transaction.atomic
    def adjust_balance(self, *, wallet_id, admin_user, amount: Decimal, reason: str):
        """
        `amount` may be positive (credit correction) or negative (debit
        correction), but never zero. The resulting balance must never go
        negative — enforced via the DB CHECK constraint and validated here
        for a clean error message.
        """
        amount = Decimal(amount)
        if amount == 0:
            raise InvalidAmountError("Adjustment amount must not be zero.")
        if not reason or not reason.strip():
            raise InvalidAmountError("An adjustment reason is required.")

        wallet = self.wallet_repository.get_for_update(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")

        new_balance = wallet.balance + amount
        if new_balance < 0:
            from domain.exceptions import InsufficientBalanceError
            raise InsufficientBalanceError(
                f"Adjustment would make wallet balance negative ({new_balance})."
            )

        txn = self.transaction_repository.create_pending(
            type=TransactionType.ADJUSTMENT,
            amount=abs(amount),
            currency=wallet.currency,
            source_wallet=wallet if amount < 0 else None,
            destination_wallet=wallet if amount > 0 else None,
            description=reason,
            initiated_by=admin_user,
            metadata={"reason": reason, "adjusted_by": admin_user.email, "signed_amount": str(amount)},
        )

        wallet = self.wallet_repository.adjust_balance(wallet, amount)
        self.transaction_repository.add_ledger_entry(
            transaction=txn, wallet=wallet,
            entry_type="CREDIT" if amount > 0 else "DEBIT",
            amount=abs(amount), balance_after=wallet.balance,
        )
        self.transaction_repository.update_status(txn, TransactionStatus.COMPLETED)
        return txn
