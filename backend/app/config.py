from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Artify"
    API_V1_STR: str = "/api/v1"
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    
    # ================================
    # LLM 配置 (用于文本处理: 新闻解析、PPT大纲生成等)
    # ================================
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_MODEL: str = "gpt-4"
    
    # ================================
    # 图片生成配置
    # ================================
    # 统一的图片生成 API (同时用于图生图和文生图)
    # 代码会自动拼接 /images/edits 或 /images/generations
    IMAGE_API_KEY: Optional[str] = None
    IMAGE_API_BASE_URL: str = "https://api.openai.com/v1"
    IMAGE_MODEL: str = "dall-e-3"
    
    # ================================
    # 存储配置
    # ================================
    LOCAL_STORAGE_PATH: str = "./storage"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()


def check_config():
    """启动时检查必要的配置项"""
    errors = []
    
    if not settings.OPENAI_API_KEY:
        errors.append("OPENAI_API_KEY 未配置")
    
    if not settings.IMAGE_API_KEY:
        errors.append("IMAGE_API_KEY 未配置 (图片生成需要)")
    
    if errors:
        print("\n" + "=" * 50)
        print("⚠️  配置警告：")
        for error in errors:
            print(f"   - {error}")
        print("\n请复制 .env.example 为 .env 并填写必要配置")
        print("=" * 50 + "\n")
