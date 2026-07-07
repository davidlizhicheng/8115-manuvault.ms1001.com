from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    database_url: str = "postgresql+psycopg://manuvault:manuvault_dev_password@localhost:5432/manuvault"
    jwt_secret: str = "change-this-dev-secret"
    jwt_expires_minutes: int = 60 * 24 * 7
    cors_origins_raw: str = Field(default="http://localhost:3000", alias="CORS_ORIGINS")
    local_storage_root: Path = Path("../../storage")
    pandoc_bin: str = "pandoc"
    latex_docker_image: str = "manuvault-texlive:latest"
    latex_timeout_seconds: int = 30
    latex_memory: str = "512m"
    latex_cpus: str = "1"
    latex_output_max_bytes: int = 10 * 1024 * 1024

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

