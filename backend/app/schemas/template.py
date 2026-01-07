from typing import Optional
from pydantic import BaseModel, Field

class TemplateBase(BaseModel):
    name: str = Field(..., description="模板名称")
    description: Optional[str] = Field(None, description="模板描述")
    thumbnail_url: Optional[str] = Field(None, description="缩略图URL")
    style_config: dict = Field(default_factory=dict, description="样式配置")

class Template(TemplateBase):
    id: str = Field(..., description="模板唯一ID")

    class Config:
        from_attributes = True
