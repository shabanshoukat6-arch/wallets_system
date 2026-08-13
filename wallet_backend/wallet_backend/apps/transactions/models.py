"""Transaction & WalletTransaction (ledger entry) models."""
from decimal import Decimal

from django.conf import settings
from django.db import models

from domain.states import TransactionStatus, TransactionType


class Transaction(models.Model):
    """
    A single financial operation: deposit, withdrawal, transfer, or admin
    adjustment. Transfers reference both a source and destination wallet;
    deposits only a destination; withdrawals only a source.
    """

    id = models.BigAutoField(primary_key=True)
    reference = models.CharField(max_length=40, unique=True, db_index=True)

    type = models.CharField(max_length=20, choices=TransactionType.choices)
    status = models.CharField(max_length=20, choices=TransactionStatus.choices,
                               default=TransactionStatus.PENDING)

    amount = models.DecimalField(max_digits=18, decimal_places=2)
    currency = models.CharField(max_length=3)

    source_wallet = models.ForeignKey(
        "wallets.Wallet", null=True, blank=True, on_delete=models.PROTECT,
        related_name="outgoing_transactions",
    )
    destination_wallet = models.ForeignKey(
        "wallets.Wallet", null=True, blank=True, on_delete=models.PROTECT,
        related_name="incoming_transactions",
    )

    description = models.CharField(max_length=255, blank=True, default="")

    # Idempotency: a client-supplied key that guarantees a financial
    # operation is processed at most once, even if the HTTP request is
    # retried. Uniqueness is enforced at the database level.
    idempotency_key = models.CharField(max_length=100, unique=True, null=True, blank=True)

    # For failure investigation / auditability (e.g. admin adjustment
    # reason, failure cause, originating request metadata).
    failure_reason = models.CharField(max_length=255, blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)

    initiated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="initiated_transactions",
    )

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "transactions"
        constraints = [
            models.CheckConstraint(condition=models.Q(amount__gt=0), name="transaction_amount_positive"),
        ]
        indexes = [
            models.Index(fields=["type"]),
            models.Index(fields=["status"]),
            models.Index(fields=["created_at"]),
            models.Index(fields=["source_wallet", "created_at"]),
            models.Index(fields=["destination_wallet", "created_at"]),
        ]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.reference} [{self.type}/{self.status}] {self.amount} {self.currency}"


class WalletTransaction(models.Model):
    """
    Immutable ledger entry recording a single balance movement on a single
    wallet, linked to the parent Transaction. A TRANSFER produces two
    WalletTransaction rows (debit + credit); a DEPOSIT/WITHDRAWAL produces
    one. This is the auditable append-only ledger used for balance
    reconciliation, independent of the mutable running `Wallet.balance`.
    """

    class EntryType(models.TextChoices):
        DEBIT = "DEBIT", "Debit"
        CREDIT = "CREDIT", "Credit"

    id = models.BigAutoField(primary_key=True)
    transaction = models.ForeignKey(Transaction, on_delete=models.CASCADE, related_name="ledger_entries")
    wallet = models.ForeignKey("wallets.Wallet", on_delete=models.PROTECT, related_name="ledger_entries")

    entry_type = models.CharField(max_length=10, choices=EntryType.choices)
    amount = models.DecimalField(max_digits=18, decimal_places=2)
    balance_after = models.DecimalField(max_digits=18, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "wallet_transactions"
        indexes = [models.Index(fields=["wallet", "created_at"])]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.entry_type} {self.amount} on wallet {self.wallet_id} (txn {self.transaction_id})"
