"""素材库 API"""
import os
import json
import uuid
import httpx
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
from backend.app.config import settings

router = APIRouter()

ASSETS_DIR = os.path.join(settings.LOCAL_STORAGE_PATH, "assets")
ASSETS_JSON = os.path.join(ASSETS_DIR, "assets.json")

# 确保目录存在
os.makedirs(ASSETS_DIR, exist_ok=True)

class Asset(BaseModel):
    id: str
    name: str
    type: str
    url: str
    external_url: Optional[str] = None
    size: int
    created_at: str

class AddByUrlRequest(BaseModel):
    url: str
    name: Optional[str] = "外部图片"

def load_assets() -> List[dict]:
    """加载素材列表"""
    if os.path.exists(ASSETS_JSON):
        with open(ASSETS_JSON, "r", encoding="utf-8") as f:
            return json.load(f)
    return []

def save_assets(assets: List[dict]):
    """保存素材列表"""
    with open(ASSETS_JSON, "w", encoding="utf-8") as f:
        json.dump(assets, f, ensure_ascii=False, indent=2)


@router.get("")
async def get_assets():
    """获取所有素材"""
    assets = load_assets()
    return {"items": assets, "total": len(assets)}


@router.post("/upload")
async def upload_asset(file: UploadFile = File(...)):
    """上传素材"""
    # 验证文件类型
    allowed_types = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="不支持的文件类型")
    
    # 限制文件大小 (10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="文件大小不能超过10MB")
    
    # 生成文件名
    ext = os.path.splitext(file.filename)[1] or ".png"
    filename = f"{uuid.uuid4().hex[:8]}{ext}"
    filepath = os.path.join(ASSETS_DIR, filename)
    
    # 保存文件
    with open(filepath, "wb") as f:
        f.write(content)
    
    # 创建素材记录
    asset = {
        "id": uuid.uuid4().hex,
        "name": file.filename,
        "type": "image",
        "url": f"/static/assets/{filename}",
        "size": len(content),
        "created_at": datetime.now().isoformat()
    }
    
    # 更新素材列表
    assets = load_assets()
    assets.insert(0, asset)
    save_assets(assets)
    
    return asset


@router.post("/add-by-url")
async def add_asset_by_url(request: AddByUrlRequest):
    """通过 URL 添加素材"""
    # 创建素材记录（不下载文件，直接保存外部 URL）
    asset = {
        "id": uuid.uuid4().hex,
        "name": request.name or "外部图片",
        "type": "image",
        "url": "",  # 本地不存储
        "external_url": request.url,  # 保存外部 URL
        "size": 0,  # 外部资源不计算大小
        "created_at": datetime.now().isoformat()
    }
    
    # 更新素材列表
    assets = load_assets()
    assets.insert(0, asset)
    save_assets(assets)
    
    return asset


@router.get("/proxy-download")
async def proxy_download(
    url: str = Query(..., description="要下载的图片URL"),
    filename: str = Query("image.png", description="下载的文件名")
):
    """代理下载外部图片（解决跨域问题）"""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            
            # 获取内容类型
            content_type = response.headers.get("content-type", "image/png")
            
            # 返回流式响应
            return StreamingResponse(
                iter([response.content]),
                media_type=content_type,
                headers={
                    "Content-Disposition": f'attachment; filename="{filename}"',
                    "Access-Control-Allow-Origin": "*",
                }
            )
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="下载超时")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail="下载失败")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{asset_id}")
async def delete_asset(asset_id: str):
    """删除素材"""
    assets = load_assets()
    
    # 查找素材
    asset = None
    for a in assets:
        if a["id"] == asset_id:
            asset = a
            break
    
    if not asset:
        raise HTTPException(status_code=404, detail="素材不存在")
    
    # 删除文件（仅当有本地文件时）
    if asset.get("url") and not asset.get("external_url"):
        filename = asset["url"].split("/")[-1]
        filepath = os.path.join(ASSETS_DIR, filename)
        if os.path.exists(filepath):
            os.remove(filepath)
    
    # 更新列表
    assets = [a for a in assets if a["id"] != asset_id]
    save_assets(assets)
    
    return {"success": True}
