from decimal import Decimal

import pytest

from domain.exceptions import (
    CurrencyMismatchError,
    InsufficientBalanceError,
    SelfTransferError,
    WalletFrozenError,
    WalletNotFoundError,
)
from services.transfer_service import TransferService


@pytest.mark.django_db
def test_transfer_success_is_atomic(customer_user, other_customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="10.00")

    txn = TransferService().transfer(
        sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
        user=customer_user, amount=Decimal("30.00"),
    )
    sender.refresh_from_db()
    receiver.refresh_from_db()

    assert sender.balance == Decimal("70.00")
    assert receiver.balance == Decimal("40.00")
    assert txn.status == "COMPLETED"
    assert txn.ledger_entries.count() == 2


@pytest.mark.django_db
def test_self_transfer_rejected(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="100.00")
    with pytest.raises(SelfTransferError):
        TransferService().transfer(
            sender_wallet_id=wallet.id, recipient_wallet_id=wallet.id,
            user=customer_user, amount=Decimal("10.00"),
        )


@pytest.mark.django_db
def test_transfer_receiver_not_found(customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    with pytest.raises(WalletNotFoundError):
        TransferService().transfer(
            sender_wallet_id=sender.id, recipient_wallet_id=999999,
            user=customer_user, amount=Decimal("10.00"),
        )


@pytest.mark.django_db
def test_transfer_insufficient_balance(customer_user, other_customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="5.00")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="0.00")
    with pytest.raises(InsufficientBalanceError):
        TransferService().transfer(
            sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
            user=customer_user, amount=Decimal("50.00"),
        )
    sender.refresh_from_db()
    receiver.refresh_from_db()
    assert sender.balance == Decimal("5.00")
    assert receiver.balance == Decimal("0.00")


@pytest.mark.django_db
def test_transfer_frozen_wallet_rejected(customer_user, other_customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="100.00", status="FROZEN")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="0.00")
    with pytest.raises(WalletFrozenError):
        TransferService().transfer(
            sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
            user=customer_user, amount=Decimal("10.00"),
        )


@pytest.mark.django_db
def test_transfer_currency_mismatch(customer_user, other_customer_user, wallet_factory, usd_config):
    from apps.wallets.models import WalletConfiguration
    WalletConfiguration.objects.create(
        currency="EUR", max_single_deposit=1000, max_single_withdrawal=1000,
        max_daily_withdrawal=1000, max_single_transfer=1000, max_daily_transfer=1000,
    )
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    receiver = wallet_factory(other_customer_user, currency="EUR", balance="0.00")
    with pytest.raises(CurrencyMismatchError):
        TransferService().transfer(
            sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
            user=customer_user, amount=Decimal("10.00"),
        )


@pytest.mark.django_db
def test_transfer_atomic_rollback_on_failure(customer_user, other_customer_user, wallet_factory, usd_config, monkeypatch):
    """If a failure occurs mid-transfer, no partial balance change should persist."""
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="10.00")

    from repositories.transaction_repository import TransactionRepository

    def boom(*args, **kwargs):
        raise RuntimeError("simulated failure after debit")

    monkeypatch.setattr(TransactionRepository, "update_status", boom)

    with pytest.raises(RuntimeError):
        TransferService().transfer(
            sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
            user=customer_user, amount=Decimal("30.00"),
        )

    sender.refresh_from_db()
    receiver.refresh_from_db()
    assert sender.balance == Decimal("100.00")
    assert receiver.balance == Decimal("10.00")


@pytest.mark.django_db
def test_transfer_idempotency(customer_user, other_customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="0.00")

    txn1 = TransferService().transfer(
        sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
        user=customer_user, amount=Decimal("20.00"), idempotency_key="xyz",
    )
    txn2 = TransferService().transfer(
        sender_wallet_id=sender.id, recipient_wallet_id=receiver.id,
        user=customer_user, amount=Decimal("20.00"), idempotency_key="xyz",
    )
    assert txn1.id == txn2.id
    sender.refresh_from_db()
    assert sender.balance == Decimal("80.00")  # debited only once
