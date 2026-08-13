from django.contrib import admin

from .models import Transaction, WalletTransaction


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ["reference", "type", "status", "amount", "currency", "source_wallet",
                     "destination_wallet", "created_at"]
    list_filter = ["type", "status", "currency"]
    search_fields = ["reference", "idempotency_key"]
    readonly_fields = [f.name for f in Transaction._meta.fields]


@admin.register(WalletTransaction)
class WalletTransactionAdmin(admin.ModelAdmin):
    list_display = ["id", "transaction", "wallet", "entry_type", "amount", "balance_after", "created_at"]
    readonly_fields = [f.name for f in WalletTransaction._meta.fields]
