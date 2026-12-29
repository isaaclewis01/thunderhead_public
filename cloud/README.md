# Thunderhead Cloud: foundation slice

**Status: implemented backend scaffold, not deployed.** No hosted database, OIDC provider, domain, web frontend, or AI connection is configured. The existing local terminal prototype is untouched.

## Design

- Cloud-first, invitation-only, multi-workspace architecture.
- Identity is cryptographically verified through an externally configured OpenID Connect RS256/JWKS issuer. There is **no dev authentication bypass**, no public self-registration, and no HTTP bootstrap route.
- Unknown users can only accept an invitation addressed to their verified email. Invitation secrets are generated securely, stored only as SHA-256 hashes, accepted once, and expire after seven days.
- Workspace data is read only through membership-checked endpoints. Owner/admin roles may invite and revoke; ordinary members cannot. Revocation removes access at the next request.
- All mutations leave minimal metadata audit events; never log invitation tokens or bearer tokens.
- Production startup requires HTTPS identity configuration and a PostgreSQL SQLAlchemy URL. No wildcard CORS.
- No chat conversations, user memory, AI integration, frontend, emails, or automatic provisioning yet. Keep personal data out of this public repository.

## Local setup

```bash
cd cloud
python -m venv .venv
. .venv/bin/activate  # Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements-dev.txt
cp .env.example .env  # adjust values; never commit .env
set -a; . ./.env; set +a  # Linux/macOS only
pytest -q
```

Bootstrap the *first* owner only from a trusted shell, using the real OIDC subject and verified email from your chosen identity provider:

```bash
alembic upgrade head
python -m app.bootstrap --oidc-sub '<trusted-sub>' --email 'owner@example.invalid' --workspace-slug cosmos
```

**Use the example email only as a placeholder.** Do not bootstrap with invented identities. Alembic now provides a versioned initial schema; review every subsequent migration before running it against production. Before live deployment, add constrained deployment IAM, token/invitation rate limits, a trusted OIDC provider, managed backups, health probes, production secrets, pinned dependencies, and a configured HTTPS frontend.

Start the app after configuring environment variables:

```bash
uvicorn app.asgi:app --host 127.0.0.1 --port 8000
```

Endpoints: `GET /health/live`, `GET /health/ready`, `GET /v1/me`, `GET /v1/workspaces`, `GET /v1/workspaces/{id}/members` (admin), `POST /v1/workspaces/{id}/invitations` (admin), `POST /v1/invitations/accept` (verified email), `DELETE /v1/workspaces/{id}/invitations/{invitation_id}` (admin), `DELETE /v1/workspaces/{id}/members/{user_id}` (admin). Admin invitation creation returns a **one-time token**; delivering it is a subsequent feature.

## Deployment gates

1. Select and configure a real OIDC issuer and validate its claim formats with integration tests.
2. Run and validate the Alembic baseline against the chosen managed PostgreSQL database; test rollback on disposable databases.
3. Add ingress-side per-identity and per-IP rate limiting (especially invitation attempts), spend limits, and alerts.
4. Deploy HTTPS frontend and API, managed PostgreSQL, migrations, secret management, backup/restore, and protected CI/CD.
5. Run integration and adversarial access tests with two real invitations before offering public internet access.

## Tests

`pytest -q cloud/tests` from repository root, or `pytest -q tests` from the cloud directory. Tests use SQLite in-memory and a **test-only injected identity verifier**. Production authentication never reads test identities from headers.
