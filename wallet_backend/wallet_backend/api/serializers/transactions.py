"""Transaction-related serializers."""
from rest_framework import serializers

from apps.transactions.models import Transaction, WalletTransaction


class WalletTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = WalletTransaction
        fields = ["id", "wallet", "entry_type", "amount", "balance_after", "created_at"]
        read_only_fields = fields


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = [
            "id", "reference", "type", "status", "amount", "currency",
            "source_wallet", "destination_wallet", "description",
            "failure_reason", "created_at", "updated_at",
        ]
        read_only_fields = fields


class TransactionDetailSerializer(TransactionSerializer):
    ledger_entries = WalletTransactionSerializer(many=True, read_only=True)

    class Meta(TransactionSerializer.Meta):
        fields = TransactionSerializer.Meta.fields + ["ledger_entries", "metadata"]
        read_only_fields = fields
