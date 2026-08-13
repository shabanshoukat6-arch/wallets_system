import pytest
from domain.exceptions import PermissionDeniedDomainError, WalletAlreadyExistsError
from services.wallet_service import WalletService


@pytest.mark.django_db
def test_create_wallet_success(customer_user):
    wallet = WalletService().create_wallet(user=customer_user, currency="USD")
    assert wallet.id is not None
    assert wallet.currency == "USD"
    assert wallet.balance == 0
    assert wallet.status == "ACTIVE"


@pytest.mark.django_db
def test_only_one_active_wallet_per_currency(customer_user, wallet_factory):
    wallet_factory(customer_user, currency="USD")
    with pytest.raises(WalletAlreadyExistsError):
        WalletService().create_wallet(user=customer_user, currency="USD")


@pytest.mark.django_db
def test_get_wallet_denies_non_owner(customer_user, other_customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD")
    with pytest.raises(PermissionDeniedDomainError):
        WalletService().get_wallet(wallet_id=wallet.id, requesting_user=other_customer_user)


@pytest.mark.django_db
def test_admin_can_view_any_wallet(customer_user, admin_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD")
    fetched = WalletService().get_wallet(wallet_id=wallet.id, requesting_user=admin_user)
    assert fetched.id == wallet.id
