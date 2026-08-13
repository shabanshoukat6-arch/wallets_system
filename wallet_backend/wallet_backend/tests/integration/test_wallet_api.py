import pytest


@pytest.mark.django_db
def test_create_wallet_via_api(auth_client):
    resp = auth_client.post("/api/v1/wallet/", {"currency": "USD"})
    assert resp.status_code == 201
    assert resp.data["wallet"]["currency"] == "USD"
    assert "balance" in resp.data["wallet"]


@pytest.mark.django_db
def test_deposit_and_withdraw_via_api(auth_client, customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="0.00")

    resp = auth_client.post("/api/v1/wallet/deposit/", {"wallet_id": wallet.id, "amount": "100.00"})
    assert resp.status_code == 201
    assert resp.data["transaction"]["status"] == "COMPLETED"

    resp = auth_client.post("/api/v1/wallet/withdraw/", {"wallet_id": wallet.id, "amount": "40.00"})
    assert resp.status_code == 201

    resp = auth_client.get(f"/api/v1/wallet/{wallet.id}/")
    assert resp.status_code == 200
    assert resp.data["wallet"]["balance"] == "60.00"


@pytest.mark.django_db
def test_transfer_via_api(auth_client, customer_user, other_customer_user, wallet_factory, usd_config):
    sender = wallet_factory(customer_user, currency="USD", balance="100.00")
    receiver = wallet_factory(other_customer_user, currency="USD", balance="0.00")

    resp = auth_client.post("/api/v1/wallet/transfer/", {
        "sender_wallet_id": sender.id, "recipient_wallet_id": receiver.id, "amount": "25.00",
        "description": "Payment for services",
    })
    assert resp.status_code == 201
    assert resp.data["transaction"]["type"] == "TRANSFER"


@pytest.mark.django_db
def test_cannot_access_other_users_wallet(api_client, customer_user, other_customer_user, wallet_factory):
    wallet = wallet_factory(other_customer_user, currency="USD", balance="10.00")
    api_client.force_authenticate(user=customer_user)
    resp = api_client.get(f"/api/v1/wallet/{wallet.id}/")
    assert resp.status_code == 403


@pytest.mark.django_db
def test_transaction_history_filtering(auth_client, customer_user, wallet_factory, usd_config):
    wallet = wallet_factory(customer_user, currency="USD", balance="0.00")
    auth_client.post("/api/v1/wallet/deposit/", {"wallet_id": wallet.id, "amount": "10.00"})
    auth_client.post("/api/v1/wallet/deposit/", {"wallet_id": wallet.id, "amount": "20.00"})
    auth_client.post("/api/v1/wallet/withdraw/", {"wallet_id": wallet.id, "amount": "5.00"})

    resp = auth_client.get(f"/api/v1/wallet/transactions/?wallet_id={wallet.id}&type=DEPOSIT")
    assert resp.status_code == 200
    assert resp.data["count"] == 2
