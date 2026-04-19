from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://unbundle:unbundle@localhost:5432/unbundle"
    redis_url: str = "redis://localhost:6379/0"
    secret_key: str = "change-me-in-production"
    clip_storage_path: str = "./tmp/clips"
    cors_origins: str = "http://localhost:8081"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
