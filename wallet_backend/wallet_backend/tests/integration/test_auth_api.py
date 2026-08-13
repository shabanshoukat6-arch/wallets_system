import pytest


@pytest.mark.django_db
def test_register_and_login(api_client):
    resp = api_client.post("/api/v1/auth/register/", {
        "name": "Carol", "email": "carol@example.com", "password": "StrongPass123",
    })
    assert resp.status_code == 201
    assert resp.data["success"] is True
    assert "tokens" in resp.data

    resp = api_client.post("/api/v1/auth/login/", {
        "email": "carol@example.com", "password": "StrongPass123",
    })
    assert resp.status_code == 200
    assert "access" in resp.data


@pytest.mark.django_db
def test_login_wrong_password(api_client, customer_user):
    resp = api_client.post("/api/v1/auth/login/", {
        "email": customer_user.email, "password": "wrong-password",
    })
    assert resp.status_code == 401


@pytest.mark.django_db
def test_me_requires_auth(api_client):
    resp = api_client.get("/api/v1/auth/me/")
    assert resp.status_code == 401


@pytest.mark.django_db
def test_me_authenticated(auth_client):
    resp = auth_client.get("/api/v1/auth/me/")
    assert resp.status_code == 200
    assert resp.data["user"]["email"] == "alice@example.com"
