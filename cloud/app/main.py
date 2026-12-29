"""Cloud foundation endpoints: health, verified identity, membership, and invitation lifecycle."""
import datetime as dt
import hashlib
import secrets
from collections.abc import Callable, Generator

from fastapi import Depends, FastAPI, Header, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from .auth import Identity, OIDCVerifier
from .config import Settings
from .models import AuditEvent, Invitation, Membership, User, Workspace, utcnow


class InviteInput(BaseModel):
    email: EmailStr


class TokenInput(BaseModel):
    token: str = Field(min_length=20, max_length=200)


def normalized_email(value: str) -> str:
    email = value.strip().casefold()
    if "@" not in email or len(email.split("@", 1)[1]) < 3 or any(c.isspace() for c in email):
        raise HTTPException(status_code=422, detail="Invalid email address")
    return email


def aware(value: dt.datetime) -> dt.datetime:
    """SQLite may return naive timestamps, while PostgreSQL returns aware ones."""
    return value.replace(tzinfo=dt.timezone.utc) if value.tzinfo is None else value


def create_app(
    settings: Settings | None = None,
    engine: Engine | None = None,
    verify_identity: Callable[[str], Identity] | None = None,
) -> FastAPI:
    settings = settings or Settings()
    engine = engine or create_engine(settings.database_url, pool_pre_ping=True)
    verifier = verify_identity or OIDCVerifier(settings).verify
    app = FastAPI(title="Thunderhead Cloud", version="0.1.0-foundation", docs_url=None if settings.environment == "production" else "/docs")
    app.add_middleware(CORSMiddleware, allow_origins=settings.origins, allow_credentials=False, allow_methods=["GET", "POST", "DELETE"], allow_headers=["Authorization", "Content-Type"])

    def db() -> Generator[Session]:
        with Session(engine) as session:
            yield session

    def identity(authorization: str | None = Header(default=None)) -> Identity:
        if not authorization or not authorization.startswith("Bearer ") or not authorization[7:].strip():
            raise HTTPException(status_code=401, detail="Bearer token required", headers={"WWW-Authenticate": "Bearer"})
        return verifier(authorization[7:].strip())

    def user_for(session: Session, principal: Identity) -> User:
        user = session.scalar(select(User).where(User.oidc_sub == principal.subject))
        if not user or user.email != principal.email:
            raise HTTPException(status_code=403, detail="No active workspace account")
        return user

    def membership_for(session: Session, workspace_id: str, user: User, roles: set[str] | None = None) -> Membership:
        record = session.scalar(select(Membership).where(Membership.workspace_id == workspace_id, Membership.user_id == user.id))
        if not record or (roles and record.role not in roles):
            # Conceal workspace existence from outsiders; don't rely on UI-side permissions.
            raise HTTPException(status_code=404, detail="Workspace not found")
        return record

    def audit(session: Session, workspace_id: str, actor_id: str, action: str, resource_id: str):
        session.add(AuditEvent(workspace_id=workspace_id, actor_id=actor_id, action=action, resource_id=resource_id))

    @app.get("/health/live")
    def live():
        return {"status": "alive", "service": "thunderhead-cloud"}

    @app.get("/health/ready")
    def ready(session: Session = Depends(db)):
        try:
            session.execute(text("SELECT 1"))
        except Exception:
            raise HTTPException(status_code=503, detail="Database unavailable") from None
        return {"status": "ready"}

    @app.get("/v1/me")
    def me(principal: Identity = Depends(identity), session: Session = Depends(db)):
        user = user_for(session, principal)
        return {"id": user.id, "email": user.email}

    @app.get("/v1/workspaces")
    def workspaces(principal: Identity = Depends(identity), session: Session = Depends(db)):
        user = user_for(session, principal)
        rows = session.execute(select(Workspace, Membership.role).join(Membership, Membership.workspace_id == Workspace.id).where(Membership.user_id == user.id)).all()
        return [{"id": ws.id, "name": ws.name, "slug": ws.slug, "role": role} for ws, role in rows]

    @app.get("/v1/workspaces/{workspace_id}/members")
    def members(workspace_id: str, principal: Identity = Depends(identity), session: Session = Depends(db)):
        user = user_for(session, principal)
        membership_for(session, workspace_id, user, {"owner", "admin"})
        rows = session.execute(select(User, Membership.role).join(Membership, Membership.user_id == User.id).where(Membership.workspace_id == workspace_id)).all()
        return [{"id": member.id, "email": member.email, "role": role} for member, role in rows]

    @app.post("/v1/workspaces/{workspace_id}/invitations", status_code=201)
    def invite(workspace_id: str, data: InviteInput, principal: Identity = Depends(identity), session: Session = Depends(db)):
        actor = user_for(session, principal)
        membership_for(session, workspace_id, actor, {"owner", "admin"})
        email = normalized_email(data.email)
        existing = session.scalar(select(User).where(User.email == email))
        if existing and session.scalar(select(Membership).where(Membership.user_id == existing.id, Membership.workspace_id == workspace_id)):
            raise HTTPException(status_code=409, detail="Already a workspace member")
        raw_token = secrets.token_urlsafe(32)
        row = Invitation(workspace_id=workspace_id, email=email, token_hash=hashlib.sha256(raw_token.encode()).hexdigest(), issued_by=actor.id, expires_at=utcnow() + dt.timedelta(days=7))
        session.add(row)
        session.flush()
        audit(session, workspace_id, actor.id, "invitation.created", row.id)
        session.commit()
        # Returned once over HTTPS to the authorized inviter; never placed in audit logs.
        return {"invitation_id": row.id, "token": raw_token, "expires_at": row.expires_at.isoformat()}

    @app.post("/v1/invitations/accept", status_code=200)
    def accept(data: TokenInput, principal: Identity = Depends(identity), session: Session = Depends(db)):
        token_hash = hashlib.sha256(data.token.encode()).hexdigest()
        row = session.scalar(select(Invitation).where(Invitation.token_hash == token_hash).with_for_update())
        if not row or row.accepted_at or row.revoked_at or aware(row.expires_at) <= utcnow():
            raise HTTPException(status_code=404, detail="Invalid or expired invitation")
        if row.email != principal.email:
            raise HTTPException(status_code=403, detail="Invitation is assigned to another identity")
        user = session.scalar(select(User).where(User.oidc_sub == principal.subject))
        if not user:
            if session.scalar(select(User).where(User.email == principal.email)):
                raise HTTPException(status_code=409, detail="Email is linked to another account")
            user = User(oidc_sub=principal.subject, email=principal.email)
            session.add(user)
            session.flush()
        elif user.email != principal.email:
            raise HTTPException(status_code=403, detail="Identity email mismatch")
        already = session.scalar(select(Membership).where(Membership.user_id == user.id, Membership.workspace_id == row.workspace_id))
        if already:
            raise HTTPException(status_code=409, detail="Already a member")
        session.add(Membership(user_id=user.id, workspace_id=row.workspace_id, role="member"))
        row.accepted_at = utcnow()
        audit(session, row.workspace_id, user.id, "invitation.accepted", row.id)
        session.commit()
        return {"workspace_id": row.workspace_id, "role": "member"}

    @app.delete("/v1/workspaces/{workspace_id}/invitations/{invitation_id}", status_code=204)
    def revoke_invitation(workspace_id: str, invitation_id: str, principal: Identity = Depends(identity), session: Session = Depends(db)):
        actor = user_for(session, principal)
        membership_for(session, workspace_id, actor, {"owner", "admin"})
        row = session.scalar(select(Invitation).where(Invitation.workspace_id == workspace_id, Invitation.id == invitation_id).with_for_update())
        if not row or row.accepted_at or row.revoked_at:
            raise HTTPException(status_code=404, detail="Invitation not found")
        row.revoked_at = utcnow()
        audit(session, workspace_id, actor.id, "invitation.revoked", row.id)
        session.commit()
        return Response(status_code=204)

    @app.delete("/v1/workspaces/{workspace_id}/members/{member_id}", status_code=204)
    def remove_member(workspace_id: str, member_id: str, principal: Identity = Depends(identity), session: Session = Depends(db)):
        actor = user_for(session, principal)
        membership_for(session, workspace_id, actor, {"owner", "admin"})
        row = session.scalar(select(Membership).where(Membership.workspace_id == workspace_id, Membership.user_id == member_id).with_for_update())
        if not row or row.role == "owner":
            raise HTTPException(status_code=404, detail="Removable member not found")
        if row.role == "admin" and membership_for(session, workspace_id, actor).role != "owner":
            raise HTTPException(status_code=403, detail="Only an owner can remove an admin")
        session.delete(row)
        audit(session, workspace_id, actor.id, "membership.removed", member_id)
        session.commit()
        return Response(status_code=204)

    return app
