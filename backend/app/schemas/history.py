from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class HistoryItem(BaseModel):
    id: str
    title: str
    type: str = "news"                    # news | article_image
    news_count: int = 0
    image_count: int = 0
    template_id: str = ""
    template_name: str = ""
    style_name: str = ""                  # 文字绘境专用：视觉风格
    article_type: str = ""                # 文字绘境专用：文章类型
    created_at: datetime
    thumbnail_url: Optional[str] = None
    images: List[str] = []
    status: str = "completed"             # completed, failed, pending

class HistoryListResponse(BaseModel):
    items: List[HistoryItem]
    total: int
    page: int
    page_size: int

class CreateHistoryRequest(BaseModel):
    title: str
    type: str = "news"                    # news | article_image
    news_count: int = 0
    image_count: int = 0
    template_id: str = ""
    template_name: str = ""
    style_name: str = ""                  # 文字绘境专用
    article_type: str = ""                # 文字绘境专用
    images: List[str] = []
    thumbnail_url: Optional[str] = None
