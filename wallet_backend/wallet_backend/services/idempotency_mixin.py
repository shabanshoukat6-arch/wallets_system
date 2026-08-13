"""Shared idempotency-key handling used by all financial services."""
from domain.exceptions import DuplicateTransactionError, IdempotencyConflictError
from domain.states import TransactionType


class IdempotencyMixin:
    """
    Provides `check_idempotency` — call this first inside a financial
    service before doing any balance mutation.

    Behaviour:
      * No idempotency key supplied -> proceed normally (None returned).
      * Key exists and matches the same operation fingerprint -> return the
        previously created Transaction so the caller can short-circuit and
        return it again without reprocessing.
      * Key exists but the fingerprint differs -> raise IdempotencyConflictError
        (key reuse across different requests is a client bug/attack, not a retry).
    """

    def check_idempotency(self, *, idempotency_key, fingerprint: dict):
        if not idempotency_key:
            return None
        existing = self.transaction_repository.get_by_idempotency_key(idempotency_key)
        if not existing:
            return None

        # Currency is intentionally excluded from the fingerprint: it is
        # derived server-side from the wallet(s) involved, not supplied by
        # the client, so it cannot be part of what the client is retrying.
        expected = {
            "type": fingerprint.get("type"),
            "amount": str(fingerprint.get("amount")),
            "source_wallet_id": fingerprint.get("source_wallet_id"),
            "destination_wallet_id": fingerprint.get("destination_wallet_id"),
        }
        actual = {
            "type": existing.type,
            "amount": str(existing.amount),
            "source_wallet_id": existing.source_wallet_id,
            "destination_wallet_id": existing.destination_wallet_id,
        }
        if expected != actual:
            raise IdempotencyConflictError()
        return existing

    def check_recent_duplicate(self, *, wallet_id, type_, amount, window_seconds=5):
        """
        Coarse duplicate-transaction guard for clients that do not supply an
        idempotency key: rejects an identical (wallet, type, amount) request
        submitted again within `window_seconds`.
        """
        from django.utils import timezone

        cutoff = timezone.now() - timezone.timedelta(seconds=window_seconds)
        recent = self.transaction_repository.list_for_wallet(wallet_id, type=type_, amount=amount)
        recent = recent.filter(created_at__gte=cutoff, status__in=["PENDING", "COMPLETED"])
        if recent.exists():
            raise DuplicateTransactionError(
                "An identical transaction was just submitted. Please wait before retrying."
            )
