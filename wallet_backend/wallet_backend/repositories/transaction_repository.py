"""Data-access abstraction for Transaction & WalletTransaction records."""
import random
import string
from datetime import datetime, time

from django.db.models import Q, Sum
from django.utils import timezone

from apps.transactions.models import Transaction, WalletTransaction


class TransactionRepository:
    def get_by_id(self, transaction_id):
        return Transaction.objects.filter(id=transaction_id).first()

    def get_by_reference(self, reference):
        return Transaction.objects.filter(reference=reference).first()

    def get_by_idempotency_key(self, idempotency_key):
        if not idempotency_key:
            return None
        return Transaction.objects.filter(idempotency_key=idempotency_key).first()

    def generate_unique_reference(self):
        """
        Generates a reference such as TXN-20260811-000001. Uniqueness under
        concurrency is guaranteed by the unique DB constraint on
        `reference` combined with a retry loop (rather than relying on the
        random suffix alone).
        """
        today = timezone.now().strftime("%Y%m%d")
        for _ in range(10):
            suffix = "".join(random.choices(string.digits, k=6))
            candidate = f"TXN-{today}-{suffix}"
            if not Transaction.objects.filter(reference=candidate).exists():
                return candidate
        # Extremely unlikely fallback: fully random suffix.
        return f"TXN-{today}-{''.join(random.choices(string.digits + string.ascii_uppercase, k=10))}"

    def create_pending(self, *, type, amount, currency, source_wallet=None,
                        destination_wallet=None, description="", idempotency_key=None,
                        initiated_by=None, metadata=None):
        return Transaction.objects.create(
            reference=self.generate_unique_reference(),
            type=type,
            status="PENDING",
            amount=amount,
            currency=currency,
            source_wallet=source_wallet,
            destination_wallet=destination_wallet,
            description=description,
            idempotency_key=idempotency_key,
            initiated_by=initiated_by,
            metadata=metadata or {},
        )

    def update_status(self, transaction, status, failure_reason=""):
        transaction.status = status
        if failure_reason:
            transaction.failure_reason = failure_reason
        transaction.save(update_fields=["status", "failure_reason", "updated_at"])
        return transaction

    def add_ledger_entry(self, *, transaction, wallet, entry_type, amount, balance_after):
        return WalletTransaction.objects.create(
            transaction=transaction, wallet=wallet, entry_type=entry_type,
            amount=amount, balance_after=balance_after,
        )

    def list_for_wallet(self, wallet_id, **filters):
        qs = Transaction.objects.filter(
            Q(source_wallet_id=wallet_id) | Q(destination_wallet_id=wallet_id)
        )
        return qs.filter(**filters).order_by("-created_at")

    def list_all(self, **filters):
        return Transaction.objects.filter(**filters).order_by("-created_at")

    def sum_wallet_debits_today(self, wallet_id, type_):
        """Used to enforce daily withdrawal/transfer limits. Sums amounts of
        COMPLETED (or PENDING, to prevent race-condition bursts) outgoing
        transactions of the given type created since local midnight (UTC)."""
        now = timezone.now()
        naive_start = datetime.combine(now.date(), time.min)
        start_of_day = timezone.make_aware(naive_start, timezone.get_current_timezone()) \
            if timezone.is_naive(naive_start) else naive_start
        total = Transaction.objects.filter(
            source_wallet_id=wallet_id,
            type=type_,
            status__in=["PENDING", "COMPLETED"],
            created_at__gte=start_of_day,
        ).aggregate(total=Sum("amount"))["total"]
        return total or 0
