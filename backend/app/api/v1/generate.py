from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from backend.app.schemas.generation import GenerateRequest, GenerateResponse
from backend.app.schemas.news import NewsItem
from backend.app.schemas.history import CreateHistoryRequest
from backend.app.services.image_renderer import image_renderer_service
from backend.app.services.template_engine import template_engine_service
from backend.app.api.v1.history import create_history

router = APIRouter()

@router.post("/generate", response_model=GenerateResponse)
async def generate_news_images(request: GenerateRequest):
    """
    Step 4: 生成新闻图片
    基于确认后的新闻列表和选择的模板生成图片
    """
    try:
        # 1. 获取模板详情（如果是 no_template 则创建空模板）
        if request.template_id == "no_template":
            template = None
        else:
            template = await template_engine_service.get_template(request.template_id)
            if not template:
                raise HTTPException(status_code=404, detail="Selected template not found")
        
        # 2. 调用渲染服务生成图片
        response = await image_renderer_service.generate_images(request, template)
        
        # 3. 自动保存历史记录
        if response.images:
            first_title = request.news_list[0].title if request.news_list else "未命名任务"
            # 截取标题前30字符
            if len(first_title) > 30:
                first_title = first_title[:30] + "..."
            history_request = CreateHistoryRequest(
                title=first_title,
                news_count=len(request.news_list),
                image_count=len(response.images),
                template_id=request.template_id,
                template_name=template.name if template else "无模板",
                images=[img.url for img in response.images],
                thumbnail_url=response.images[0].url if response.images else None
            )
            await create_history(history_request)
            print(f"[Generate] 历史记录已保存: {first_title}")
        
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class RegenerateSingleRequest(BaseModel):
    """单张图片重新生成请求"""
    image_type: str  # "overview" 或 "detail"
    index: int = 0   # 详情图的索引（0-based），总览图固定为0
    news_list: List[NewsItem]
    template_id: str = "no_template"
    text_ratio: int = 20
    overview_style: str = "dashboard"


class RegenerateSingleResponse(BaseModel):
    """单张图片重新生成响应"""
    url: str
    type: str
    index: int


@router.post("/regenerate-single", response_model=RegenerateSingleResponse)
async def regenerate_single_image(request: RegenerateSingleRequest):
    """
    单张图片重新生成
    - image_type: "overview" 重新生成总览图，"detail" 重新生成指定索引的详情图
    """
    try:
        # 获取模板
        if request.template_id == "no_template":
            template = None
        else:
            template = await template_engine_service.get_template(request.template_id)
        
        # 调用单张生成
        new_url = await image_renderer_service.regenerate_single(
            image_type=request.image_type,
            index=request.index,
            news_list=request.news_list,
            template=template,
            text_ratio=request.text_ratio,
            overview_style=request.overview_style
        )
        
        if not new_url:
            raise HTTPException(status_code=500, detail="生成失败")
        
        return RegenerateSingleResponse(
            url=f"/static/generated/{new_url}",
            type=request.image_type,
            index=request.index
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
