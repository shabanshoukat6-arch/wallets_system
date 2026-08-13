from decimal import Decimal

import pytest

from domain.exceptions import InsufficientBalanceError, InvalidAmountError
from services.admin_wallet_service import AdminWalletService


@pytest.mark.django_db
def test_freeze_and_unfreeze_wallet(admin_user, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="50.00")
    svc = AdminWalletService()

    frozen = svc.freeze_wallet(wallet_id=wallet.id, admin_user=admin_user)
    assert frozen.status == "FROZEN"

    unfrozen = svc.unfreeze_wallet(wallet_id=wallet.id, admin_user=admin_user)
    assert unfrozen.status == "ACTIVE"


@pytest.mark.django_db
def test_adjust_balance_positive(admin_user, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="50.00")
    txn = AdminWalletService().adjust_balance(
        wallet_id=wallet.id, admin_user=admin_user, amount=Decimal("25.00"), reason="Manual correction"
    )
    wallet.refresh_from_db()
    assert wallet.balance == Decimal("75.00")
    assert txn.type == "ADJUSTMENT"
    assert txn.description == "Manual correction"


@pytest.mark.django_db
def test_adjust_balance_negative_cannot_go_below_zero(admin_user, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    with pytest.raises(InsufficientBalanceError):
        AdminWalletService().adjust_balance(
            wallet_id=wallet.id, admin_user=admin_user, amount=Decimal("-50.00"), reason="Correction"
        )


@pytest.mark.django_db
def test_adjust_balance_requires_reason(admin_user, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    with pytest.raises(InvalidAmountError):
        AdminWalletService().adjust_balance(
            wallet_id=wallet.id, admin_user=admin_user, amount=Decimal("5.00"), reason="   "
        )


@pytest.mark.django_db
def test_adjust_balance_zero_rejected(admin_user, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    with pytest.raises(InvalidAmountError):
        AdminWalletService().adjust_balance(
            wallet_id=wallet.id, admin_user=admin_user, amount=Decimal("0"), reason="No-op"
        )
