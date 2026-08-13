"""Wallet & WalletConfiguration models."""
from decimal import Decimal

from django.conf import settings
from django.db import models

from domain.states import WalletStatus

CURRENCY_CHOICES = [
    ("USD", "US Dollar"),
    ("PKR", "Pakistani Rupee"),
    ("EUR", "Euro"),
    ("GBP", "British Pound"),
]


class Wallet(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="wallets")
    balance = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    status = models.CharField(max_length=10, choices=WalletStatus.choices, default=WalletStatus.ACTIVE)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "wallets"
        constraints = [
            # Enforces the "one active wallet per currency per user" rule at
            # the database level. A user may later have a CLOSED wallet in
            # the same currency, but only one ACTIVE/FROZEN wallet.
            models.UniqueConstraint(
                fields=["user", "currency"],
                condition=models.Q(status__in=["ACTIVE", "FROZEN"]),
                name="uniq_active_wallet_per_user_currency",
            ),
            models.CheckConstraint(condition=models.Q(balance__gte=0), name="wallet_balance_non_negative"),
        ]
        indexes = [
            models.Index(fields=["user", "currency"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"Wallet({self.id}) user={self.user_id} {self.balance} {self.currency} [{self.status}]"


class WalletConfiguration(models.Model):
    """
    Configurable financial limits per currency. Read exclusively through the
    ConfigurationService/ConfigurationRepository — services must never
    hard-code limit values.
    """

    id = models.BigAutoField(primary_key=True)
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES, unique=True)

    max_single_deposit = models.DecimalField(max_digits=18, decimal_places=2)
    max_single_withdrawal = models.DecimalField(max_digits=18, decimal_places=2)
    max_daily_withdrawal = models.DecimalField(max_digits=18, decimal_places=2)
    max_single_transfer = models.DecimalField(max_digits=18, decimal_places=2)
    max_daily_transfer = models.DecimalField(max_digits=18, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "wallet_configurations"

    def __str__(self):
        return f"WalletConfiguration({self.currency})"
