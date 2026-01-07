"""PPT 生成 API"""
from fastapi import APIRouter, HTTPException
from backend.app.schemas.ppt import (
    PPTParseRequest, PPTParseResponse,
    PPTGenerateRequest, PPTGenerateResponse,
    PPTExportRequest, PPTExportResponse,
    PPTRegenerateSlideRequest, GeneratedSlide,
    PPTStylesResponse, PPTStyleInfo, PPTStyleCategory,
    PPT_STYLE_CONFIG, SlideContent
)
from backend.app.services.ppt_service import ppt_service

router = APIRouter()


@router.get("/styles", response_model=PPTStylesResponse)
async def get_ppt_styles():
    """获取可用的 PPT 风格列表（按分类组织）"""
    # 所有风格列表
    styles = [
        PPTStyleInfo(
            id=key, 
            name=config["name"], 
            description=config["description"],
            category=config.get("category", "")
        )
        for key, config in PPT_STYLE_CONFIG.items()
    ]
    
    # 按分类组织
    category_map = {}
    for style in styles:
        cat = style.category or "其他"
        if cat not in category_map:
            category_map[cat] = []
        category_map[cat].append(style)
    
    # 定义分类顺序
    category_order = ["商务办公", "科技互联网", "教育学术", "营销展示", "创意设计", "行业专用", "高端大气"]
    
    categories = []
    for cat_name in category_order:
        if cat_name in category_map:
            categories.append(PPTStyleCategory(name=cat_name, styles=category_map[cat_name]))
    
    # 添加未归类的
    for cat_name, cat_styles in category_map.items():
        if cat_name not in category_order:
            categories.append(PPTStyleCategory(name=cat_name, styles=cat_styles))
    
    return PPTStylesResponse(styles=styles, categories=categories)


@router.post("/parse", response_model=PPTParseResponse)
async def parse_ppt_content(request: PPTParseRequest):
    """
    解析内容生成 PPT 大纲
    - 根据用户输入的内容和指定页数生成大纲
    - 严格按照指定页数生成，不多不少
    """
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="内容不能为空")
    
    print(f"[PPT API] 解析内容，目标页数: {request.page_count}")
    
    outline = await ppt_service.parse_content(request.content, request.page_count)
    
    print(f"[PPT API] 生成大纲成功，实际页数: {len(outline.slides)}")
    
    return PPTParseResponse(outline=outline)


@router.post("/generate", response_model=PPTGenerateResponse)
async def generate_ppt_slides(request: PPTGenerateRequest):
    """
    生成 PPT 幻灯片图片
    - 根据大纲和风格生成每页图片
    - 支持内置风格和模板两种方式
    - 支持额外生成要求
    - 传递完整项目上下文（原始需求、大纲、风格）
    """
    if not request.slides:
        raise HTTPException(status_code=400, detail="幻灯片列表不能为空")
    
    print(f"[PPT API] 开始生成 {len(request.slides)} 页幻灯片")
    print(f"[PPT API] 类型: {request.style_type}, ID: {request.style_id}")
    if request.template_url:
        print(f"[PPT API] 模板URL: {request.template_url}")
    if request.extra_requirements:
        print(f"[PPT API] 额外要求: {request.extra_requirements}")
    if request.original_content:
        print(f"[PPT API] 原始内容: {request.original_content[:50]}...")
    
    # 转换为 SlideContent 对象列表
    slides = [SlideContent(**s.dict()) for s in request.slides]
    
    # 构建完整的 PPTOutline 用于项目上下文
    from backend.app.schemas.ppt import PPTOutline, PPTMeta
    outline = PPTOutline(
        title=request.outline_title or "PPT演示文稿",
        slides=slides,
        meta=PPTMeta(
            original_content=request.original_content or "",
            language="zh-CN",
            total_pages=len(slides),
            style_type=request.style_type,
            style_id=request.style_id
        ) if request.original_content else None
    )
    
    images = await ppt_service.generate_slides(
        slides=slides,
        style_type=request.style_type,
        style_id=request.style_id,
        template_url=request.template_url,
        extra_requirements=request.extra_requirements,
        outline=outline  # 传递完整大纲
    )
    
    if not images:
        raise HTTPException(status_code=500, detail="幻灯片生成失败")
    
    print(f"[PPT API] 生成完成，成功 {len(images)} 页")
    
    return PPTGenerateResponse(images=images)


@router.post("/regenerate-slide", response_model=GeneratedSlide)
async def regenerate_single_slide(request: PPTRegenerateSlideRequest):
    """
    重新生成单张幻灯片
    - 使用当前页面的提示词预览重新生成
    - 支持传入完整大纲以构建项目上下文
    """
    print(f"[PPT API] 重新生成第 {request.slide.page} 页")
    print(f"[PPT API] 类型: {request.style_type}, ID: {request.style_id}")
    
    try:
        result = await ppt_service.regenerate_single_slide(
            slide=request.slide,
            style_type=request.style_type,
            style_id=request.style_id,
            template_url=request.template_url,
            extra_requirements=request.extra_requirements,
            outline=request.outline
        )
        print(f"[PPT API] 重新生成成功: {result.url}")
        return result
    except Exception as e:
        print(f"[PPT API] 重新生成失败: {e}")
        raise HTTPException(status_code=500, detail=f"重新生成失败: {str(e)}")


@router.post("/export", response_model=PPTExportResponse)
async def export_ppt(request: PPTExportRequest):
    """
    导出 PPT
    - 支持 pptx、pdf、zip 三种格式
    """
    if not request.images:
        raise HTTPException(status_code=400, detail="图片列表不能为空")
    
    if request.format not in ["pptx", "pdf", "zip"]:
        raise HTTPException(status_code=400, detail="不支持的导出格式")
    
    print(f"[PPT API] 导出 {len(request.images)} 张图片为 {request.format}")
    
    if request.format == "pptx":
        download_url = await ppt_service.export_pptx(request.images)
    elif request.format == "pdf":
        download_url = await ppt_service.export_pdf(request.images)
    else:  # zip
        download_url = await ppt_service.export_zip(request.images)
    
    if not download_url:
        raise HTTPException(status_code=500, detail="导出失败")
    
    print(f"[PPT API] 导出成功: {download_url}")
    
    return PPTExportResponse(download_url=download_url)
