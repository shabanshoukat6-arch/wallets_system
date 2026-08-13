from decimal import Decimal

import pytest

from domain.exceptions import (
    InvalidAmountError,
    PermissionDeniedDomainError,
    SingleTransactionLimitExceededError,
    WalletFrozenError,
    WalletNotFoundError,
)
from services.deposit_service import DepositService


@pytest.mark.django_db
def test_deposit_success(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="100.00")
    txn = DepositService().deposit(wallet_id=wallet.id, user=customer_user, amount=Decimal("50.00"))
    wallet.refresh_from_db()
    assert wallet.balance == Decimal("150.00")
    assert txn.status == "COMPLETED"
    assert txn.type == "DEPOSIT"
    assert txn.reference.startswith("TXN-")


@pytest.mark.django_db
def test_deposit_rejects_non_positive_amount(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD")
    with pytest.raises(InvalidAmountError):
        DepositService().deposit(wallet_id=wallet.id, user=customer_user, amount=Decimal("0"))


@pytest.mark.django_db
def test_deposit_rejects_frozen_wallet(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", status="FROZEN")
    with pytest.raises(WalletFrozenError):
        DepositService().deposit(wallet_id=wallet.id, user=customer_user, amount=Decimal("10.00"))


@pytest.mark.django_db
def test_deposit_rejects_wrong_owner(customer_user, other_customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD")
    with pytest.raises(PermissionDeniedDomainError):
        DepositService().deposit(wallet_id=wallet.id, user=other_customer_user, amount=Decimal("10.00"))


@pytest.mark.django_db
def test_deposit_missing_wallet(customer_user, usd_config):
    with pytest.raises(WalletNotFoundError):
        DepositService().deposit(wallet_id=99999, user=customer_user, amount=Decimal("10.00"))


@pytest.mark.django_db
def test_deposit_exceeds_max_single_limit(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD")
    with pytest.raises(SingleTransactionLimitExceededError):
        DepositService().deposit(wallet_id=wallet.id, user=customer_user, amount=Decimal("999999"))


@pytest.mark.django_db
def test_deposit_idempotency_returns_same_transaction(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD")
    txn1 = DepositService().deposit(
        wallet_id=wallet.id, user=customer_user, amount=Decimal("25.00"), idempotency_key="abc123"
    )
    txn2 = DepositService().deposit(
        wallet_id=wallet.id, user=customer_user, amount=Decimal("25.00"), idempotency_key="abc123"
    )
    assert txn1.id == txn2.id
    wallet.refresh_from_db()
    assert wallet.balance == Decimal("25.00")  # only applied once
