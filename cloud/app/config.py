"""Runtime configuration; required secrets stay in the deployment environment."""
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="THUNDERHEAD_", extra="ignore")

    database_url: str = Field(min_length=1)
    oidc_issuer: str = Field(min_length=1)
    oidc_audience: str = Field(min_length=1)
    oidc_jwks_url: str = Field(min_length=1)
    allowed_origins: str = ""
    environment: str = "production"

    @model_validator(mode="after")
    def validate_cloud_config(self):
        if self.environment not in {"production", "development", "test"}:
            raise ValueError("THUNDERHEAD_ENVIRONMENT must be production, development or test")
        if self.environment == "production":
            if not self.database_url.startswith("postgresql+"):
                raise ValueError("Production requires a PostgreSQL SQLAlchemy connection URL")
            if not (self.oidc_issuer.startswith("https://") and self.oidc_jwks_url.startswith("https://")):
                raise ValueError("Production OIDC issuer and JWKS URL must use HTTPS")
        if "*" in [origin.strip() for origin in self.allowed_origins.split(",")]:
            raise ValueError("Wildcard CORS origins are not allowed")
        return self

    @property
    def origins(self) -> list[str]:
        return [item.strip() for item in self.allowed_origins.split(",") if item.strip()]
