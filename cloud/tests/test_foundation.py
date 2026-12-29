"""End-to-end API authorization tests with no external identity service or network access."""
import datetime as dt
import sys
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.auth import Identity
from app.config import Settings
from app.main import create_app
from app.models import Base, AuditEvent, Invitation, Membership, User, Workspace, utcnow


@pytest.fixture
def scene():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        owner = User(oidc_sub="sub-owner", email="owner@example.com")
        outsider = User(oidc_sub="sub-outsider", email="outsider@example.com")
        workspace = Workspace(slug="cosmos", name="Cosmos")
        db.add_all([owner, outsider, workspace])
        db.flush()
        db.add(Membership(user_id=owner.id, workspace_id=workspace.id, role="owner"))
        db.commit()
        ws_id, owner_id, outsider_id = workspace.id, owner.id, outsider.id

    def verifier(token: str) -> Identity:
        identities = {
            "owner": Identity("sub-owner", "owner@example.com"),
            "outsider": Identity("sub-outsider", "outsider@example.com"),
            "invitee": Identity("sub-invitee", "guest@example.com"),
            "wrong-email": Identity("sub-wrong", "other@example.com"),
            "imposter": Identity("sub-owner", "changed@example.com"),
        }
        if token not in identities:
            raise HTTPException(status_code=401, detail="Invalid token")
        return identities[token]

    settings = Settings(database_url="sqlite://", oidc_issuer="https://id.example.com/", oidc_audience="api", oidc_jwks_url="https://id.example.com/jwks", environment="test")
    client = TestClient(create_app(settings=settings, engine=engine, verify_identity=verifier))
    yield client, engine, ws_id, owner_id, outsider_id
    client.close()
    engine.dispose()


def headers(name):
    return {"Authorization": f"Bearer {name}"}


def test_public_health_and_missing_auth(scene):
    client, _, ws, _, _ = scene
    assert client.get("/health/live").json()["status"] == "alive"
    assert client.get("/health/ready").status_code == 200
    for route in ["/v1/me", "/v1/workspaces", f"/v1/workspaces/{ws}/members"]:
        assert client.get(route).status_code == 401
    assert client.get("/v1/me", headers=headers("bad-token")).status_code == 401
    assert client.get("/v1/me", headers=headers("imposter")).status_code == 403


def test_default_deny_cross_workspace_and_role(scene):
    client, _, ws, _, _ = scene
    assert client.get("/v1/workspaces", headers=headers("outsider")).json() == []
    assert client.get(f"/v1/workspaces/{ws}/members", headers=headers("outsider")).status_code == 404
    assert client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("outsider"), json={"email": "guest@example.com"}).status_code == 404
    assert client.get(f"/v1/workspaces/{ws}/members", headers=headers("owner")).status_code == 200


def test_invitation_lifecycle_and_cross_user_isolation(scene):
    client, engine, ws, owner, _ = scene
    created = client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("owner"), json={"email": "GUEST@EXAMPLE.COM"})
    assert created.status_code == 201, created.text
    invitation = created.json()
    assert len(invitation["token"]) >= 40
    assert client.post("/v1/invitations/accept", headers=headers("wrong-email"), json={"token": invitation["token"]}).status_code == 403
    assert client.get("/v1/me", headers=headers("invitee")).status_code == 403
    accepted = client.post("/v1/invitations/accept", headers=headers("invitee"), json={"token": invitation["token"]})
    assert accepted.status_code == 200, accepted.text
    assert accepted.json()["role"] == "member"
    assert client.post("/v1/invitations/accept", headers=headers("invitee"), json={"token": invitation["token"]}).status_code == 404
    assert client.get("/v1/workspaces", headers=headers("invitee")).json()[0]["id"] == ws
    assert client.get(f"/v1/workspaces/{ws}/members", headers=headers("invitee")).status_code == 404
    assert client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("invitee"), json={"email": "more@example.com"}).status_code == 404
    with Session(engine) as db:
        row = db.scalar(select(Invitation))
        assert row.token_hash != invitation["token"]
        assert db.query(AuditEvent).count() == 2
        member = db.scalar(select(User).where(User.oidc_sub == "sub-invitee"))
        member_id = member.id
    assert client.delete(f"/v1/workspaces/{ws}/members/{member_id}", headers=headers("owner")).status_code == 204
    assert client.get("/v1/workspaces", headers=headers("invitee")).json() == []
    assert client.delete(f"/v1/workspaces/{ws}/members/{owner}", headers=headers("owner")).status_code == 404


def test_expired_and_revoked_invites(scene):
    client, engine, ws, *_ = scene
    response = client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("owner"), json={"email": "guest@example.com"})
    data = response.json()
    assert client.delete(f"/v1/workspaces/{ws}/invitations/{data['invitation_id']}", headers=headers("outsider")).status_code == 404
    assert client.delete(f"/v1/workspaces/{ws}/invitations/{data['invitation_id']}", headers=headers("owner")).status_code == 204
    assert client.post("/v1/invitations/accept", headers=headers("invitee"), json={"token": data["token"]}).status_code == 404
    response = client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("owner"), json={"email": "guest@example.com"})
    data = response.json()
    with Session(engine) as db:
        row = db.get(Invitation, data["invitation_id"])
        row.expires_at = utcnow() - dt.timedelta(days=1)
        db.commit()
    assert client.post("/v1/invitations/accept", headers=headers("invitee"), json={"token": data["token"]}).status_code == 404


def test_production_config_fails_closed():
    base = dict(database_url="sqlite:///foo.db", oidc_issuer="http://local", oidc_audience="test", oidc_jwks_url="http://local/jwks")
    with pytest.raises(ValueError):
        Settings(**base, environment="production")
    with pytest.raises(ValueError):
        Settings(**{**base, "allowed_origins": "*"}, environment="test")


def test_oidc_signature_claims_and_verified_email(monkeypatch):
    from types import SimpleNamespace
    import jwt
    from cryptography.hazmat.primitives.asymmetric import rsa
    from app.auth import OIDCVerifier

    settings = Settings(database_url="sqlite://", oidc_issuer="https://issuer.example/", oidc_audience="cosmos-api", oidc_jwks_url="https://issuer.example/jwks", environment="test")
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    verifier = OIDCVerifier(settings)
    monkeypatch.setattr(verifier.jwks, "get_signing_key_from_jwt", lambda _: SimpleNamespace(key=key.public_key()))
    now = int(utcnow().timestamp())
    claims = {"iss": "https://issuer.example/", "aud": "cosmos-api", "iat": now, "exp": now + 600, "sub": "test-sub", "email": "Me@Example.com", "email_verified": True}

    good = jwt.encode(claims, key, algorithm="RS256")
    assert verifier.verify(good) == Identity("test-sub", "me@example.com")
    for changes, status_code in [
        ({"aud": "other-app"}, 401),
        ({"iss": "https://other.example/"}, 401),
        ({"exp": now - 3600}, 401),
        ({"email_verified": False}, 403),
    ]:
        altered = jwt.encode({**claims, **changes}, key, algorithm="RS256")
        with pytest.raises(HTTPException) as e:
            verifier.verify(altered)
        assert e.value.status_code == status_code
    another_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    forged = jwt.encode(claims, another_key, algorithm="RS256")
    with pytest.raises(HTTPException) as e:
        verifier.verify(forged)
    assert e.value.status_code == 401


def test_email_validation(scene):
    client, _, ws, *_ = scene
    response = client.post(f"/v1/workspaces/{ws}/invitations", headers=headers("owner"), json={"email": "not an email"})
    assert response.status_code == 422
