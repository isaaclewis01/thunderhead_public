"""Verified third-party identity only. No dev bypass or user-supplied identity headers."""
from dataclasses import dataclass

import jwt
from fastapi import HTTPException, status
from jwt import PyJWKClient

from .config import Settings


@dataclass(frozen=True)
class Identity:
    subject: str
    email: str


class OIDCVerifier:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.jwks = PyJWKClient(settings.oidc_jwks_url, cache_keys=True, lifespan=300)

    def verify(self, token: str) -> Identity:
        try:
            signing_key = self.jwks.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                audience=self.settings.oidc_audience,
                issuer=self.settings.oidc_issuer,
                options={"require": ["exp", "iat", "sub", "iss", "aud"]},
                leeway=30,
            )
        except (jwt.PyJWTError, ValueError, OSError):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid bearer token") from None
        if claims.get("email_verified") is not True or not isinstance(claims.get("email"), str):
            raise HTTPException(status_code=403, detail="A verified email is required")
        subject = claims.get("sub")
        email = claims["email"].strip().casefold()
        if not isinstance(subject, str) or not subject or not email or len(email) > 320:
            raise HTTPException(status_code=401, detail="Invalid identity claims")
        return Identity(subject=subject, email=email)
