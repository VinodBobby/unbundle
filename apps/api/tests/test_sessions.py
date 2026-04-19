import pytest


@pytest.mark.asyncio
async def test_health_check(client):
    response = await client.get("/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["data"]["status"] == "ok"
    assert data["data"]["version"] == "0.1.0"


@pytest.mark.asyncio
async def test_sessions_list_requires_auth(client):
    response = await client.get("/v1/sessions/")
    assert response.status_code == 403  # HTTPBearer returns 403 when no credentials


@pytest.mark.asyncio
async def test_dog_profiles_list_requires_auth(client):
    response = await client.get("/v1/dog-profiles/")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_sessions_create_requires_auth(client):
    response = await client.post("/v1/sessions/", json={
        "dog_profile_id": "00000000-0000-0000-0000-000000000001",
        "capture_mode": "audio-only",
        "device_info": {
            "platform": "ios",
            "os_version": "17.0",
            "device_model": "iPhone 15",
        },
    })
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_protected_endpoint_rejects_invalid_token(client):
    response = await client.get(
        "/v1/sessions/",
        headers={"Authorization": "Bearer invalid-token"},
    )
    assert response.status_code == 401
