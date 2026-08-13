from django.contrib import admin

from .models import Wallet, WalletConfiguration


@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "balance", "currency", "status", "updated_at"]
    list_filter = ["status", "currency"]
    search_fields = ["user__email", "id"]
    readonly_fields = ["balance"]


@admin.register(WalletConfiguration)
class WalletConfigurationAdmin(admin.ModelAdmin):
    list_display = ["currency", "max_single_deposit", "max_single_withdrawal",
                     "max_daily_withdrawal", "max_single_transfer", "max_daily_transfer"]
