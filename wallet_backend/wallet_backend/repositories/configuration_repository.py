"""Data-access abstraction for WalletConfiguration (daily/single limits)."""
from decimal import Decimal

from django.conf import settings

from apps.wallets.models import WalletConfiguration


class ConfigurationRepository:
    def get_for_currency(self, currency):
        return WalletConfiguration.objects.filter(currency=currency).first()

    def get_or_default(self, currency):
        """
        Returns a WalletConfiguration for the currency if one exists in the
        database; otherwise returns a lightweight, unsaved default object
        built from settings.DEFAULT_WALLET_LIMITS so the system never
        hard-codes limits directly inside a service.
        """
        config = self.get_for_currency(currency)
        if config:
            return config
        defaults = settings.DEFAULT_WALLET_LIMITS
        return WalletConfiguration(
            currency=currency,
            max_single_deposit=Decimal(defaults["MAX_SINGLE_DEPOSIT"]),
            max_single_withdrawal=Decimal(defaults["MAX_SINGLE_WITHDRAWAL"]),
            max_daily_withdrawal=Decimal(defaults["MAX_DAILY_WITHDRAWAL"]),
            max_single_transfer=Decimal(defaults["MAX_SINGLE_TRANSFER"]),
            max_daily_transfer=Decimal(defaults["MAX_DAILY_TRANSFER"]),
        )

    def upsert(self, currency, **limits):
        config, _ = WalletConfiguration.objects.update_or_create(
            currency=currency, defaults=limits,
        )
        return config
