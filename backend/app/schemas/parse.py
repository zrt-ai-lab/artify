from typing import List
from pydantic import BaseModel, Field
from backend.app.schemas.news import NewsItem

class ParseRequest(BaseModel):
    text: str = Field(..., description="用户输入的原始混乱文本")

class ParseResponse(BaseModel):
    news_list: List[NewsItem] = Field(..., description="解析后的结构化新闻列表")
