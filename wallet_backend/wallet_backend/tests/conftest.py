"""Shared pytest fixtures for the wallet backend test suite."""
import pytest
from decimal import Decimal
from rest_framework.test import APIClient

from apps.wallets.models import Wallet, WalletConfiguration
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(email="alice@example.com", name="Alice", password="StrongPass123")


@pytest.fixture
def other_customer_user(db):
    return User.objects.create_user(email="bob@example.com", name="Bob", password="StrongPass123")


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin@example.com", name="Admin", password="StrongPass123",
        role=User.Role.ADMIN, is_staff=True,
    )


@pytest.fixture
def usd_config(db):
    return WalletConfiguration.objects.create(
        currency="USD",
        max_single_deposit=Decimal("200000"),
        max_single_withdrawal=Decimal("50000"),
        max_daily_withdrawal=Decimal("100000"),
        max_single_transfer=Decimal("100000"),
        max_daily_transfer=Decimal("500000"),
    )


@pytest.fixture
def wallet_factory(db):
    def _make(user, currency="USD", balance="0.00", status="ACTIVE"):
        return Wallet.objects.create(user=user, currency=currency, balance=Decimal(balance), status=status)
    return _make


@pytest.fixture
def auth_client(api_client, customer_user):
    api_client.force_authenticate(user=customer_user)
    return api_client


@pytest.fixture
def admin_client(api_client, admin_user):
    api_client.force_authenticate(user=admin_user)
    return api_client
