"""Regression checks for deployment config boundaries."""
import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.config import Settings


@pytest.mark.parametrize("origins", ["*", " *", "https://example.org, * ", "*,https://example.org"])
def test_wildcard_cors_fails_closed(origins):
    with pytest.raises(ValueError):
        Settings(
            database_url="sqlite://",
            oidc_issuer="https://id.example.org/",
            oidc_audience="test",
            oidc_jwks_url="https://id.example.org/jwks",
            environment="test",
            allowed_origins=origins,
        )
