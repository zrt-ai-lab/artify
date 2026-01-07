"""
内容生成API - 每个模块独立的接口
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from backend.app.services.template_engine import template_engine_service
from backend.app.services.image_renderer import image_renderer_service
from backend.app.schemas.generation import GenerateResponse, GeneratedImage
from backend.app.schemas.history import CreateHistoryRequest
from backend.app.api.v1.history import create_history
import httpx
import base64
import uuid
import os
from backend.app.config import settings

router = APIRouter()

# 风格配置
STYLES = {
    # 新闻封面风格
    "news-cover": {
        "tech": {
            "name": "科技蓝",
            "prompt": "科技感蓝色风格，未来感设计，简洁大气，深蓝色调，几何线条，科技感光效"
        },
        "business": {
            "name": "商务灰",
            "prompt": "商务灰色风格，专业稳重，简约设计，灰色调，现代商务感"
        },
        "hot": {
            "name": "热点红",
            "prompt": "热点红色风格，醒目突出，吸引眼球，红色渐变，动感设计"
        },
        "fresh": {
            "name": "清新绿",
            "prompt": "清新绿色风格，自然清爽，舒适配色，绿色调，清新自然"
        },
    },
    # 社交海报风格
    "social-poster": {
        "xiaohongshu": {
            "name": "小红书风格",
            "prompt": "小红书风格，粉色系，精致可爱，时尚潮流，ins风格，清新甜美"
        },
        "wechat": {
            "name": "微信公众号",
            "prompt": "微信公众号风格，简洁大方，阅读友好，白色背景，专业排版"
        },
        "weibo": {
            "name": "微博热点",
            "prompt": "微博热点风格，醒目夺眼，热门话题感，橙红色调，动态感"
        },
        "douyin": {
            "name": "抖音封面",
            "prompt": "抖音风格，竖版设计，年轻活力，动感十足，霓虹灯效果"
        },
    },
    # 视频封面风格
    "video-cover": {
        "youtube": {
            "name": "YouTube风格",
            "prompt": "YouTube风格，横版16:9，醒目标题，高点击率设计，红色主题"
        },
        "bilibili": {
            "name": "B站封面",
            "prompt": "B站风格，动漫感，二次元元素，年轻化设计，粉蓝配色"
        },
        "short": {
            "name": "短视频封面",
            "prompt": "短视频风格，竖版9:16，大字标题，冲击力强，夸张表情"
        },
        "tutorial": {
            "name": "教程封面",
            "prompt": "教程封面风格，清晰专业，步骤感，信息明确，渐变背景"
        },
    },
    # 文章配图风格
    "article-image": {
        "tech-blog": {
            "name": "技术博客",
            "prompt": "技术博客风格，代码元素，科技感，专业严谨，深色背景"
        },
        "lifestyle": {
            "name": "生活随笔",
            "prompt": "生活随笔风格，温馨舒适，自然光线，文艺清新，暖色调"
        },
        "business-analysis": {
            "name": "商业分析",
            "prompt": "商业分析风格，图表数据，专业商务，简洁明了，蓝色调"
        },
        "popular-science": {
            "name": "科普插画",
            "prompt": "科普插画风格，趣味生动，简单易懂，色彩丰富，卡通元素"
        },
    },
}

# 请求模型
class ContentGenerateRequest(BaseModel):
    content: str = Field(..., description="用户输入的内容")
    style_id: str = Field(..., description="风格ID")
    template_id: Optional[str] = Field(None, description="可选的模板ID")
    count: int = Field(default=4, description="生成图片数量，默认4张")

# 输出目录
OUTPUT_DIR = os.path.join(settings.LOCAL_STORAGE_PATH, "generated")
os.makedirs(OUTPUT_DIR, exist_ok=True)


async def url_to_base64_data_uri(url: str) -> Optional[str]:
    """将图片 URL 转换为 Base64 Data URI"""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            content_type = resp.headers.get("content-type", "image/png")
            if ";" in content_type:
                content_type = content_type.split(";")[0]
            b64_str = base64.b64encode(resp.content).decode("utf-8")
            return f"data:{content_type};base64,{b64_str}"
    except Exception as e:
        print(f"[Lyra API] 图片转换失败: {e}")
        return None


async def call_lyra_api(prompt: str, base_image_url: Optional[str] = None) -> str:
    """调用 Lyra API 生成图片
    - 有模板图片 → 调用 /images/edits (图片编辑)
    - 无模板图片 → 调用 /images/generations (纯文生图)
    """
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {settings.IMAGE_API_KEY}"
    }
    
    # 根据是否有模板图片，选择不同的 API 端点和参数
    if base_image_url:
        # 有模板 → 调用 /images/edits
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/edits"
        
        # 处理图片参数 - 转为 Base64 Data URI
        image_data = None
        if base_image_url.startswith("data:"):
            image_data = base_image_url
        elif base_image_url.startswith("http"):
            print(f"[Lyra API] 下载图片并转换为 Base64: {base_image_url[:50]}...")
            image_data = await url_to_base64_data_uri(base_image_url)
        else:
            try:
                local_path = base_image_url
                if base_image_url.startswith("/static/"):
                    local_path = os.path.join(settings.LOCAL_STORAGE_PATH, base_image_url.replace("/static/", ""))
                with open(local_path, "rb") as f:
                    b64_str = base64.b64encode(f.read()).decode("utf-8")
                    image_data = f"data:image/png;base64,{b64_str}"
            except Exception as e:
                print(f"[Lyra API] 读取本地图片失败: {e}")
        
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "response_format": "b64_json",
            "image": image_data
        }
    else:
        # 无模板 → 调用 /images/generations
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/generations"
        
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "response_format": "b64_json"
        }

    import json
    print(f"[Lyra API] ======= 请求开始 =======")
    print(f"[Lyra API] URL: {api_url}")
    print(f"[Lyra API] 有模板: {bool(base_image_url)}")
    print(f"[Lyra API] Headers: {json.dumps({k: v[:20] + '...' if k == 'Authorization' else v for k, v in headers.items()}, ensure_ascii=False)}")
    # 打印 payload 时截断 image 字段
    payload_log = {k: (v[:100] + '...' if k == 'image' and len(str(v)) > 100 else v) for k, v in payload.items()}
    print(f"[Lyra API] Payload: {json.dumps(payload_log, ensure_ascii=False)}")
    
    async with httpx.AsyncClient(timeout=180.0) as client:
        try:
            resp = await client.post(api_url, headers=headers, json=payload)
            print(f"[Lyra API] 响应状态码: {resp.status_code}")
            
            if resp.status_code != 200:
                print(f"[Lyra API] 错误响应: {resp.text[:500]}")
                return ""
            
            data = resp.json()
            
            b64_str = data.get("data", [{}])[0].get("b64_json")
            if not b64_str:
                print(f"[Lyra API] 响应中无图片数据: {str(data)[:300]}")
                return ""

            image_bytes = base64.b64decode(b64_str)
            filename = f"lyra_{uuid.uuid4().hex[:8]}.png"
            save_path = os.path.join(OUTPUT_DIR, filename)
            
            with open(save_path, "wb") as f:
                f.write(image_bytes)
            
            print(f"[Lyra API] 图片已保存: {filename}")
            return filename
        except httpx.HTTPStatusError as e:
            print(f"[Lyra API] HTTP错误: {e.response.status_code} - {e.response.text[:300]}")
            return ""
        except httpx.TimeoutException as e:
            print(f"[Lyra API] 超时错误: {e}")
            return ""
        except Exception as e:
            import traceback
            print(f"[Lyra API] 异常: {type(e).__name__}: {e}")
            print(f"[Lyra API] 堆栈: {traceback.format_exc()}")
            return ""


async def generate_content(
    scene_type: str,
    request: ContentGenerateRequest
) -> GenerateResponse:
    """通用生成逻辑"""
    # 获取风格配置
    scene_styles = STYLES.get(scene_type, {})
    style = scene_styles.get(request.style_id)
    
    if not style:
        raise HTTPException(status_code=400, detail=f"无效的风格ID: {request.style_id}")
    
    # 构建详细提示词 - 根据内容生成
    scene_prompts = {
        "news-cover": f"""生成一张专业的新闻封面图片。

设计风格：{style['name']}
风格要求：{style['prompt']}

新闻内容：
{request.content}

要求：
1. 图片需要体现新闻的核心主题和情感
2. 配色和设计元素要符合{style['name']}风格
3. 要有视觉冲击力，吸引读者点击
4. 画面干净整洁，主题突出
5. 适合作为新闻文章的封面图""",

        "social-poster": f"""生成一张精美的社交媒体海报。

设计风格：{style['name']}
风格要求：{style['prompt']}

海报内容：
{request.content}

要求：
1. 设计风格要符合{style['name']}的调性
2. 图片要有分享欲望，适合社交传播
3. 配色鲜明，视觉效果出众
4. 信息传达清晰，一眼看懂主题
5. 适合发布到小红书、微信、微博等平台""",

        "video-cover": f"""生成一张高点击率的视频封面图。

设计风格：{style['name']}
风格要求：{style['prompt']}

视频内容：
{request.content}

要求：
1. 封面要有强烈的点击欲望
2. 设计风格符合{style['name']}平台调性
3. 主题元素突出，一目了然
4. 可以有夸张的视觉效果
5. 适合作为视频的封面缩略图""",

        "article-image": f"""生成一张专业的文章配图。

设计风格：{style['name']}
风格要求：{style['prompt']}

文章内容：
{request.content}

要求：
1. 配图要与文章内容高度相关
2. 设计风格符合{style['name']}的调性
3. 画面精美，提升文章质感
4. 不要有文字，纯图片设计
5. 适合作为博客或文章的配图""",
    }
    
    prompt = scene_prompts.get(scene_type, f"根据以下内容生成图片。风格：{style['prompt']}。\n内容：{request.content}")
    
    # 获取模板图片（如果有）
    base_image_url = None
    template_name = "无模板"
    if request.template_id and request.template_id != "no_template":
        template = await template_engine_service.get_template(request.template_id)
        if template:
            base_image_url = template.style_config.get("base_image_url")
            template_name = template.name
    
    # 并行调用 Lyra API 生成多张图片
    import asyncio
    
    count = min(request.count, 4)  # 最多4张
    print(f"[ContentGenerate] 开始并行生成 {count} 张图片...")
    
    tasks = [call_lyra_api(prompt, base_image_url) for _ in range(count)]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    
    images = []
    for idx, result in enumerate(results):
        if isinstance(result, Exception):
            print(f"[ContentGenerate] 图片 {idx + 1} 生成失败: {result}")
        elif result:
            images.append(GeneratedImage(url=f"/static/generated/{result}", type="overview"))
            print(f"[ContentGenerate] 图片 {idx + 1} 生成成功: {result}")
    
    if not images:
        raise HTTPException(status_code=500, detail="图片生成失败")
    
    print(f"[ContentGenerate] 并行生成完成，共 {len(images)} 张图片")
    
    # 保存历史记录
    title = request.content[:30] + "..." if len(request.content) > 30 else request.content
    history_request = CreateHistoryRequest(
        title=f"[{style['name']}] {title}",
        news_count=1,
        image_count=1,
        template_id=request.template_id or "no_template",
        template_name=template_name,
        images=[img.url for img in images],
        thumbnail_url=images[0].url
    )
    await create_history(history_request)
    
    return GenerateResponse(images=images, zip_url=None)


# ============ 新闻封面 ============
@router.post("/generate/news-cover", response_model=GenerateResponse)
async def generate_news_cover(request: ContentGenerateRequest):
    """
    生成新闻封面
    - style_id: tech(科技蓝), business(商务灰), hot(热点红), fresh(清新绿)
    """
    return await generate_content("news-cover", request)


# ============ 社交海报 ============
@router.post("/generate/social-poster", response_model=GenerateResponse)
async def generate_social_poster(request: ContentGenerateRequest):
    """
    生成社交媒体海报
    - style_id: xiaohongshu(小红书), wechat(微信公众号), weibo(微博), douyin(抖音)
    """
    return await generate_content("social-poster", request)


# ============ 视频封面 ============
@router.post("/generate/video-cover", response_model=GenerateResponse)
async def generate_video_cover(request: ContentGenerateRequest):
    """
    生成视频封面
    - style_id: youtube(YouTube), bilibili(B站), short(短视频), tutorial(教程)
    """
    return await generate_content("video-cover", request)


# ============ 文章配图 ============
@router.post("/generate/article-image", response_model=GenerateResponse)
async def generate_article_image(request: ContentGenerateRequest):
    """
    生成文章配图
    - style_id: tech-blog(技术博客), lifestyle(生活随笔), business-analysis(商业分析), popular-science(科普插画)
    """
    return await generate_content("article-image", request)
