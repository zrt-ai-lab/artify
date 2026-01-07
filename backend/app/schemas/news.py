from typing import List, Optional
from pydantic import BaseModel, Field

class NewsItemBase(BaseModel):
    title: str = Field(..., description="新闻标题")
    summary: str = Field(..., description="新闻简要摘要")
    company: Optional[str] = Field(None, description="相关公司/组织")
    tags: List[str] = Field(default_factory=list, description="标签列表")
    detail_type: str = Field(default="快讯", description="新闻类型 (e.g., 原理解析, 快讯, 发布会)")
    key_points: List[str] = Field(default_factory=list, description="核心要点")

class NewsItemCreate(NewsItemBase):
    pass

class NewsItemUpdate(NewsItemBase):
    id: int

class NewsItem(NewsItemBase):
    id: int

    class Config:
        from_attributes = True
