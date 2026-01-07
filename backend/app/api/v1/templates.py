from typing import List, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from backend.app.schemas.template import Template
from backend.app.services.template_engine import template_engine_service
import os
import uuid
from backend.app.config import settings

router = APIRouter()

class CreateTemplateRequest(BaseModel):
    name: str
    description: str = ""
    thumbnail_url: str = ""
    style_config: dict = {}

class UpdateTemplateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    style_config: Optional[dict] = None

@router.get("/templates", response_model=List[Template])
async def get_templates():
    """
    获取所有可用模板列表
    """
    try:
        return await template_engine_service.get_templates()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/templates/{template_id}", response_model=Template)
async def get_template_detail(template_id: str):
    """
    获取单个模板详情
    """
    try:
        template = await template_engine_service.get_template(template_id)
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        return template
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/templates", response_model=Template)
async def create_template(request: CreateTemplateRequest):
    """
    创建新模板
    """
    try:
        template = await template_engine_service.create_template(
            name=request.name,
            description=request.description,
            thumbnail_url=request.thumbnail_url,
            style_config=request.style_config
        )
        return template
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/templates/{template_id}", response_model=Template)
async def update_template(template_id: str, request: UpdateTemplateRequest):
    """
    更新模板
    """
    try:
        template = await template_engine_service.update_template(
            template_id=template_id,
            name=request.name,
            description=request.description,
            thumbnail_url=request.thumbnail_url,
            style_config=request.style_config
        )
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        return template
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/templates/{template_id}")
async def delete_template(template_id: str):
    """
    删除模板
    """
    try:
        success = await template_engine_service.delete_template(template_id)
        if not success:
            raise HTTPException(status_code=404, detail="Template not found")
        return {"message": "Template deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/templates/upload-thumbnail")
async def upload_thumbnail(file: UploadFile = File(...)):
    """
    上传模板缩略图
    """
    try:
        # 确保目录存在
        thumbnails_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "templates", "thumbnails")
        os.makedirs(thumbnails_dir, exist_ok=True)
        
        # 生成唯一文件名
        file_ext = os.path.splitext(file.filename)[1] or ".png"
        file_name = f"{uuid.uuid4().hex}{file_ext}"
        file_path = os.path.join(thumbnails_dir, file_name)
        
        # 保存文件
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)
        
        # 返回可访问的 URL
        url = f"/static/templates/thumbnails/{file_name}"
        return {"url": url, "filename": file_name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
