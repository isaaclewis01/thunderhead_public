"""Explicit administrator-only CLI. No network bootstrap endpoint exists."""
import argparse
import re

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from .config import Settings
from .models import Base, Membership, User, Workspace


def main():
    parser = argparse.ArgumentParser(description="Thunderhead bootstrap (run in trusted deployment shell only)")
    parser.add_argument("--oidc-sub", required=True, help="Verified identity provider subject identifier")
    parser.add_argument("--email", required=True)
    parser.add_argument("--workspace-slug", default="cosmos")
    parser.add_argument("--workspace-name", default="Project Cosmos")
    parser.add_argument("--create-schema", action="store_true", help="Initial prototype only; migrate with Alembic before production upgrades")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z0-9-]{2,80}", args.workspace_slug):
        parser.error("Invalid workspace slug")
    settings = Settings()
    engine = create_engine(settings.database_url)
    if args.create_schema:
        Base.metadata.create_all(engine)
    with Session(engine) as session, session.begin():
        if session.scalar(select(Workspace).where(Workspace.slug == args.workspace_slug)):
            parser.error("Workspace already exists")
        if session.scalar(select(User).where(User.oidc_sub == args.oidc_sub)):
            parser.error("Identity already registered")
        user = User(oidc_sub=args.oidc_sub, email=args.email.strip().casefold())
        ws = Workspace(slug=args.workspace_slug, name=args.workspace_name)
        session.add_all([user, ws])
        session.flush()
        session.add(Membership(workspace_id=ws.id, user_id=user.id, role="owner"))
    print(f"Bootstrapped workspace {args.workspace_slug}; invite-only mode remains enforced.")


if __name__ == "__main__":
    main()
