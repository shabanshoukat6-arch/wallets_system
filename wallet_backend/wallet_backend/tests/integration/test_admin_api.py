import pytest


@pytest.mark.django_db
def test_customer_cannot_access_admin_endpoints(auth_client):
    resp = auth_client.get("/api/v1/admin/users/")
    assert resp.status_code == 403


@pytest.mark.django_db
def test_admin_can_freeze_and_unfreeze_wallet(admin_client, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")

    resp = admin_client.post(f"/api/v1/admin/wallets/{wallet.id}/freeze/")
    assert resp.status_code == 200
    assert resp.data["wallet"]["status"] == "FROZEN"

    resp = admin_client.post(f"/api/v1/admin/wallets/{wallet.id}/unfreeze/")
    assert resp.status_code == 200
    assert resp.data["wallet"]["status"] == "ACTIVE"


@pytest.mark.django_db
def test_admin_adjust_balance_requires_reason(admin_client, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    resp = admin_client.post(f"/api/v1/admin/wallets/{wallet.id}/adjust-balance/", {"amount": "5.00"})
    assert resp.status_code == 400


@pytest.mark.django_db
def test_admin_adjust_balance_success(admin_client, customer_user, wallet_factory):
    wallet = wallet_factory(customer_user, currency="USD", balance="10.00")
    resp = admin_client.post(f"/api/v1/admin/wallets/{wallet.id}/adjust-balance/", {
        "amount": "15.00", "reason": "Manual correction after payment investigation",
    })
    assert resp.status_code == 201
    wallet.refresh_from_db()
    assert wallet.balance == 25


@pytest.mark.django_db
def test_admin_can_list_all_transactions(api_client, admin_user, customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="0.00")

    # Use two independent client instances: force_authenticate mutates the
    # client in place, so a single shared client can't represent two users.
    from rest_framework.test import APIClient
    customer_client = APIClient()
    customer_client.force_authenticate(user=customer_user)
    customer_client.post("/api/v1/wallet/deposit/", {"wallet_id": wallet.id, "amount": "10.00"})

    api_client.force_authenticate(user=admin_user)
    resp = api_client.get("/api/v1/admin/transactions/")
    assert resp.status_code == 200
    assert resp.data["count"] >= 1
