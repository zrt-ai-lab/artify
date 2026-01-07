"""文字绘境 API"""
import json
from typing import List
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from backend.app.schemas.article import (
    ArticleAnalyzeRequest, ArticleAnalyzeResponse,
    ArticleGenerateRequest, ARTICLE_TYPES, VISUAL_STYLES
)
from backend.app.services.article_illustrator import article_illustrator_service

router = APIRouter(prefix="/article", tags=["article"])


@router.get("/types")
async def get_article_types():
    """获取文章类型列表"""
    return {
        "types": [
            {"id": tid, **info}
            for tid, info in ARTICLE_TYPES.items()
        ]
    }


@router.get("/styles")
async def get_visual_styles():
    """获取视觉风格列表"""
    return {
        "styles": [
            {"id": sid, **info}
            for sid, info in VISUAL_STYLES.items()
        ]
    }


@router.post("/analyze", response_model=ArticleAnalyzeResponse)
async def analyze_article(request: ArticleAnalyzeRequest):
    """
    智能分析文章，返回文章画像和配图方案（非流式）
    """
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="文章内容不能为空")
    
    if request.image_count < 1:
        raise HTTPException(status_code=400, detail="配图数量至少为1张")
    
    result = await article_illustrator_service.analyze_article(request)
    
    if not result.success:
        raise HTTPException(status_code=500, detail=result.error)
    
    return result


@router.post("/analyze-stream")
async def analyze_article_stream(request: ArticleAnalyzeRequest):
    """
    智能分析文章（SSE流式返回进度）
    
    事件类型：
    - progress: 进度更新，包含 stage, progress, message
    - complete: 分析完成，包含 article_profile
    - error: 错误信息
    """
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="文章内容不能为空")
    
    if request.image_count < 1:
        raise HTTPException(status_code=400, detail="配图数量至少为1张")
    
    async def event_generator():
        async for event in article_illustrator_service.analyze_article_stream(request):
            yield f"event: {event['event']}\n"
            yield f"data: {json.dumps(event['data'], ensure_ascii=False)}\n\n"
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@router.post("/generate")
async def generate_images(request: ArticleGenerateRequest):
    """
    生成系列配图（SSE流式返回）
    """
    if not request.image_slots:
        raise HTTPException(status_code=400, detail="配图场景列表不能为空")
    
    async def event_generator():
        async for event in article_illustrator_service.generate_images(request):
            yield f"event: {event['event']}\n"
            yield f"data: {json.dumps(event['data'], ensure_ascii=False)}\n\n"
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@router.post("/generate-sync")
async def generate_images_sync(request: ArticleGenerateRequest):
    """
    生成系列配图（同步返回，用于不支持SSE的场景）
    """
    if not request.image_slots:
        raise HTTPException(status_code=400, detail="配图场景列表不能为空")
    
    images = []
    async for event in article_illustrator_service.generate_images(request):
        if event["event"] == "image_done":
            images.append(event["data"])
    
    return {
        "success": True,
        "images": images
    }


# ============ 导出功能 ============

class ExportImageItem(BaseModel):
    """导出图片项"""
    url: str
    scene_name: str
    index: int
    content_summary: str = ""


class ExportRequest(BaseModel):
    """导出请求"""
    title: str = ""
    images: List[ExportImageItem]


@router.post("/export/zip")
async def export_to_zip(request: ExportRequest):
    """
    将生成的图片打包成 ZIP 文件
    """
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    # 转换为 dict 列表
    images_data = [img.dict() for img in request.images]
    
    # 调用服务导出
    zip_url = article_illustrator_service.export_to_zip(
        title=request.title,
        images=images_data
    )
    
    return {
        "success": True,
        "url": zip_url,
        "filename": zip_url.split("/")[-1]
    }


@router.post("/export/pdf")
async def export_to_pdf(request: ExportRequest):
    """
    将生成的图片导出为 PDF 文件
    """
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    # 转换为 dict 列表
    images_data = [img.dict() for img in request.images]
    
    # 调用服务导出
    pdf_url = article_illustrator_service.export_to_pdf(
        title=request.title,
        images=images_data
    )
    
    return {
        "success": True,
        "url": pdf_url,
        "filename": pdf_url.split("/")[-1]
    }


class ExportFormatRequest(BaseModel):
    """格式化导出请求"""
    title: str = ""
    images: List[ExportImageItem]
    format: str = "wechat_long"  # wechat_long | grid_comic | xiaohongshu
    layout: str = "2x2"  # 用于 grid_comic
    mode: str = "images_only"  # images_only | with_title | with_content


@router.post("/export/wechat")
async def export_wechat_long(request: ExportFormatRequest):
    """导出微信长图
    mode:
      - images_only: 纯图片拼接
      - with_title: 带标题
      - with_content: 带标题 + 画面内容
    """
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    images_data = [img.dict() for img in request.images]
    url = article_illustrator_service.export_wechat_long(request.title, images_data, request.mode)
    
    return {"success": True, "url": url, "filename": url.split("/")[-1]}


@router.post("/export/comic")
async def export_grid_comic(request: ExportFormatRequest):
    """导出分格漫画"""
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    images_data = [img.dict() for img in request.images]
    url = article_illustrator_service.export_grid_comic(request.title, images_data, request.layout)
    
    return {"success": True, "url": url, "filename": url.split("/")[-1]}


@router.post("/export/xiaohongshu")
async def export_xiaohongshu(request: ExportFormatRequest):
    """导出小红书笔记"""
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    images_data = [img.dict() for img in request.images]
    url = article_illustrator_service.export_xiaohongshu(request.title, images_data)
    
    return {"success": True, "url": url, "filename": url.split("/")[-1]}
