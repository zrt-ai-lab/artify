from typing import List, Optional
from pydantic import BaseModel, Field
from backend.app.schemas.news import NewsItemBase

class GenerateRequest(BaseModel):
    news_list: List[NewsItemBase] = Field(..., description="确认后的新闻列表")
    template_id: str = Field(..., description="选择的模板ID")
    custom_options: Optional[dict] = Field(default_factory=dict, description="自定义选项")
    text_ratio: int = Field(default=20, ge=10, le=80, description="详情图文字比例：10-80，数值越大文字越多")
    overview_style: str = Field(default="dashboard", description="总览图风格")

class GeneratedImage(BaseModel):
    url: str = Field(..., description="图片下载URL")
    type: str = Field(..., description="图片类型 (overview/detail)")
    news_id: Optional[int] = Field(None, description="关联的新闻ID (仅详情图)")

class GenerateResponse(BaseModel):
    images: List[GeneratedImage] = Field(..., description="生成的图片列表")
    zip_url: Optional[str] = Field(None, description="打包下载URL")
