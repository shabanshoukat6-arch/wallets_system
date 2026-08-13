"""
TransferService — the most important business feature.

Guarantees atomicity: debit sender, credit receiver, and create the
transaction record all succeed together or the whole operation rolls back
(no partial transfer). Uses select_for_update with a deterministic lock
order (lowest wallet id first) to prevent deadlocks under concurrent
transfers between the same two wallets.
"""
from decimal import Decimal

from django.db import transaction as db_transaction

from domain.exceptions import (
    DailyLimitExceededError,
    InsufficientBalanceError,
    PermissionDeniedDomainError,
    SingleTransactionLimitExceededError,
    WalletNotFoundError,
)
from domain.rules import (
    assert_not_self_transfer,
    assert_positive_amount,
    assert_same_currency,
    assert_wallet_operable,
)
from domain.states import TransactionStatus, TransactionType
from repositories.configuration_repository import ConfigurationRepository
from repositories.transaction_repository import TransactionRepository
from repositories.wallet_repository import WalletRepository
from services.idempotency_mixin import IdempotencyMixin


class TransferService(IdempotencyMixin):
    def __init__(self, wallet_repository: WalletRepository = None,
                 transaction_repository: TransactionRepository = None,
                 configuration_repository: ConfigurationRepository = None):
        self.wallet_repository = wallet_repository or WalletRepository()
        self.transaction_repository = transaction_repository or TransactionRepository()
        self.configuration_repository = configuration_repository or ConfigurationRepository()

    @db_transaction.atomic
    def transfer(self, *, sender_wallet_id, recipient_wallet_id, user, amount: Decimal,
                 description="", idempotency_key=None):
        amount = Decimal(amount)
        assert_positive_amount(amount)
        assert_not_self_transfer(sender_wallet_id, recipient_wallet_id)

        cached = self.check_idempotency(
            idempotency_key=idempotency_key,
            fingerprint={"type": TransactionType.TRANSFER, "amount": amount,
                         "currency": None, "source_wallet_id": sender_wallet_id,
                         "destination_wallet_id": recipient_wallet_id},
        )
        if cached:
            return cached

        # Deterministic lock order avoids deadlocks when two concurrent
        # transfers touch the same wallet pair in opposite directions.
        first_id, second_id = sorted([sender_wallet_id, recipient_wallet_id])
        first_wallet = self.wallet_repository.get_for_update(first_id)
        second_wallet = self.wallet_repository.get_for_update(second_id)

        locked_by_id = {w.id: w for w in (first_wallet, second_wallet) if w is not None}
        sender_wallet = locked_by_id.get(sender_wallet_id)
        receiver_wallet = locked_by_id.get(recipient_wallet_id)

        if not sender_wallet:
            raise WalletNotFoundError(f"Sender wallet {sender_wallet_id} does not exist.")
        if not receiver_wallet:
            raise WalletNotFoundError(f"Recipient wallet {recipient_wallet_id} does not exist.")

        if sender_wallet.user_id != user.id:
            raise PermissionDeniedDomainError("You can only transfer from your own wallet.")

        assert_wallet_operable(sender_wallet)
        assert_wallet_operable(receiver_wallet)
        assert_same_currency(sender_wallet.currency, receiver_wallet.currency)

        self.check_recent_duplicate(wallet_id=sender_wallet.id, type_=TransactionType.TRANSFER, amount=amount)

        limits = self.configuration_repository.get_or_default(sender_wallet.currency)

        if amount > limits.max_single_transfer:
            raise SingleTransactionLimitExceededError(
                f"Transfer exceeds maximum single transfer limit of "
                f"{limits.max_single_transfer} {sender_wallet.currency}."
            )

        if sender_wallet.balance < amount:
            raise InsufficientBalanceError(
                f"Wallet balance {sender_wallet.balance} is insufficient for a transfer of {amount}."
            )

        already_transferred_today = self.transaction_repository.sum_wallet_debits_today(
            sender_wallet.id, TransactionType.TRANSFER
        )
        if already_transferred_today + amount > limits.max_daily_transfer:
            raise DailyLimitExceededError(
                f"Daily transfer limit of {limits.max_daily_transfer} {sender_wallet.currency} would be exceeded."
            )

        txn = self.transaction_repository.create_pending(
            type=TransactionType.TRANSFER, amount=amount, currency=sender_wallet.currency,
            source_wallet=sender_wallet, destination_wallet=receiver_wallet,
            description=description, idempotency_key=idempotency_key, initiated_by=user,
        )

        # Debit sender, credit receiver, record ledger entries — all inside
        # the same atomic block. Any exception below rolls back everything,
        # including the PENDING transaction row created above.
        sender_wallet = self.wallet_repository.adjust_balance(sender_wallet, -amount)
        self.transaction_repository.add_ledger_entry(
            transaction=txn, wallet=sender_wallet, entry_type="DEBIT",
            amount=amount, balance_after=sender_wallet.balance,
        )

        receiver_wallet = self.wallet_repository.adjust_balance(receiver_wallet, amount)
        self.transaction_repository.add_ledger_entry(
            transaction=txn, wallet=receiver_wallet, entry_type="CREDIT",
            amount=amount, balance_after=receiver_wallet.balance,
        )

        self.transaction_repository.update_status(txn, TransactionStatus.COMPLETED)
        return txn
