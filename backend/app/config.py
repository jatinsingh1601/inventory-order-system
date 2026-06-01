"""Application configuration loaded from environment variables.

No credentials are hardcoded. Every value can be overridden via the
environment (see .env.example). This makes the app safe to deploy to
Railway, Render, Docker, etc.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Full database URL. If empty we fall back to a local SQLite file so the
    # project runs even before Postgres is configured.
    DATABASE_URL: str = "sqlite:///./stockflow.db"

    # Comma-separated list of allowed CORS origins. "*" allows everything.
    CORS_ORIGINS: str = "*"

    # App metadata
    APP_NAME: str = "StockFlow API"
    APP_VERSION: str = "1.0.0"

    # Threshold below which a product is flagged as "low stock".
    LOW_STOCK_THRESHOLD: int = 10

    @property
    def cors_origins_list(self) -> list[str]:
        if self.CORS_ORIGINS.strip() == "*":
            return ["*"]
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
