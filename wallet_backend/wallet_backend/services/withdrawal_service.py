"""WithdrawalService — owns all withdrawal business rules."""
from decimal import Decimal

from django.db import transaction as db_transaction

from domain.exceptions import (
    DailyLimitExceededError,
    InsufficientBalanceError,
    PermissionDeniedDomainError,
    SingleTransactionLimitExceededError,
    WalletNotFoundError,
)
from domain.rules import assert_positive_amount, assert_wallet_operable
from domain.states import TransactionStatus, TransactionType
from repositories.configuration_repository import ConfigurationRepository
from repositories.transaction_repository import TransactionRepository
from repositories.wallet_repository import WalletRepository
from services.idempotency_mixin import IdempotencyMixin


class WithdrawalService(IdempotencyMixin):
    def __init__(self, wallet_repository: WalletRepository = None,
                 transaction_repository: TransactionRepository = None,
                 configuration_repository: ConfigurationRepository = None):
        self.wallet_repository = wallet_repository or WalletRepository()
        self.transaction_repository = transaction_repository or TransactionRepository()
        self.configuration_repository = configuration_repository or ConfigurationRepository()

    @db_transaction.atomic
    def withdraw(self, *, wallet_id, user, amount: Decimal, description="", idempotency_key=None):
        amount = Decimal(amount)
        assert_positive_amount(amount)

        cached = self.check_idempotency(
            idempotency_key=idempotency_key,
            fingerprint={"type": TransactionType.WITHDRAWAL, "amount": amount,
                         "currency": None, "source_wallet_id": wallet_id,
                         "destination_wallet_id": None},
        )
        if cached:
            return cached

        wallet = self.wallet_repository.get_for_update(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")
        if wallet.user_id != user.id:
            raise PermissionDeniedDomainError("You can only withdraw from your own wallet.")

        assert_wallet_operable(wallet)
        self.check_recent_duplicate(wallet_id=wallet.id, type_=TransactionType.WITHDRAWAL, amount=amount)

        limits = self.configuration_repository.get_or_default(wallet.currency)

        if amount > limits.max_single_withdrawal:
            raise SingleTransactionLimitExceededError(
                f"Withdrawal exceeds maximum single withdrawal limit of "
                f"{limits.max_single_withdrawal} {wallet.currency}."
            )

        if wallet.balance < amount:
            raise InsufficientBalanceError(
                f"Wallet balance {wallet.balance} is insufficient for a withdrawal of {amount}."
            )

        already_withdrawn_today = self.transaction_repository.sum_wallet_debits_today(
            wallet.id, TransactionType.WITHDRAWAL
        )
        if already_withdrawn_today + amount > limits.max_daily_withdrawal:
            raise DailyLimitExceededError(
                f"Daily withdrawal limit of {limits.max_daily_withdrawal} {wallet.currency} would be exceeded."
            )

        txn = self.transaction_repository.create_pending(
            type=TransactionType.WITHDRAWAL, amount=amount, currency=wallet.currency,
            source_wallet=wallet, description=description,
            idempotency_key=idempotency_key, initiated_by=user,
        )

        wallet = self.wallet_repository.adjust_balance(wallet, -amount)
        self.transaction_repository.add_ledger_entry(
            transaction=txn, wallet=wallet, entry_type="DEBIT",
            amount=amount, balance_after=wallet.balance,
        )
        self.transaction_repository.update_status(txn, TransactionStatus.COMPLETED)
        return txn
