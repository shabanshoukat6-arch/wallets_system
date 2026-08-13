from decimal import Decimal

import pytest

from domain.exceptions import (
    DailyLimitExceededError,
    InsufficientBalanceError,
    SingleTransactionLimitExceededError,
    WalletFrozenError,
)
from services.withdrawal_service import WithdrawalService


@pytest.mark.django_db
def test_withdraw_success(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="100.00")
    txn = WithdrawalService().withdraw(wallet_id=wallet.id, user=customer_user, amount=Decimal("40.00"))
    wallet.refresh_from_db()
    assert wallet.balance == Decimal("60.00")
    assert txn.type == "WITHDRAWAL"
    assert txn.status == "COMPLETED"


@pytest.mark.django_db
def test_withdraw_insufficient_balance(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    with pytest.raises(InsufficientBalanceError):
        WithdrawalService().withdraw(wallet_id=wallet.id, user=customer_user, amount=Decimal("50.00"))
    wallet.refresh_from_db()
    assert wallet.balance == Decimal("10.00")  # unchanged


@pytest.mark.django_db
def test_withdraw_frozen_wallet_rejected(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="100.00", status="FROZEN")
    with pytest.raises(WalletFrozenError):
        WithdrawalService().withdraw(wallet_id=wallet.id, user=customer_user, amount=Decimal("10.00"))


@pytest.mark.django_db
def test_withdraw_exceeds_max_single_limit(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="999999.00")
    with pytest.raises(SingleTransactionLimitExceededError):
        WithdrawalService().withdraw(wallet_id=wallet.id, user=customer_user, amount=Decimal("60000.00"))


@pytest.mark.django_db
def test_withdraw_exceeds_daily_limit(customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="999999.00")
    # max_daily_withdrawal = 100000, max_single_withdrawal = 50000
    WithdrawalService().withdraw(
        wallet_id=wallet.id, user=customer_user, amount=Decimal("50000.00"), idempotency_key="k1"
    )
    WithdrawalService().withdraw(
        wallet_id=wallet.id, user=customer_user, amount=Decimal("40000.00"), idempotency_key="k2"
    )
    with pytest.raises(DailyLimitExceededError):
        WithdrawalService().withdraw(
            wallet_id=wallet.id, user=customer_user, amount=Decimal("20000.00"), idempotency_key="k3"
        )
