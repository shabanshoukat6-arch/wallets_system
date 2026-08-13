"""Admin-facing serializers."""
from rest_framework import serializers

from apps.wallets.models import WalletConfiguration


class WalletConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = WalletConfiguration
        fields = [
            "id", "currency", "max_single_deposit", "max_single_withdrawal",
            "max_daily_withdrawal", "max_single_transfer", "max_daily_transfer",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
