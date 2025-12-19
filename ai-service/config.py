"""
Configuration management for AI Service
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Application settings"""
    
    # Google Cloud
    google_cloud_project: str = ""
    google_application_credentials: str = "./credentials.json"
    
    # OpenAI
    openai_api_key: str = ""
    
    # SerpAPI
    serpapi_key: str = ""
    
    # Database
    database_url: str = "postgresql://user:password@localhost:5432/food_compliance"
    
    # Redis
    redis_url: str = "redis://localhost:6379/0"
    
    # API Settings
    api_rate_limit: int = 100
    max_file_size_mb: int = 10
    cache_ttl_seconds: int = 86400  # 24 hours
    
    # Environment
    environment: str = "development"
    log_level: str = "INFO"
    
    # CORS
    allowed_origins: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173"
    ]
    
    # Storage
    storage_path: str = "./uploads"
    temp_storage_path: str = "./temp"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()
