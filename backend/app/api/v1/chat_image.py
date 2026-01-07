"""文生图聊天 API"""
import os
import base64
import uuid
import httpx
import io
from datetime import datetime
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from openai import AsyncOpenAI
from PIL import Image
from backend.app.config import settings

router = APIRouter()

# 存储目录
OUTPUT_DIR = os.path.join(settings.LOCAL_STORAGE_PATH, "generated")
os.makedirs(OUTPUT_DIR, exist_ok=True)


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    image_url: Optional[str] = None


class ChatImageRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []
    image_base64: Optional[str] = None  # 上传图片的 Base64（不含前缀）
    image_url: Optional[str] = None     # 上传图片的 URL
    mask_base64: Optional[str] = None   # 蒙版图的 Base64（不含前缀），白色/透明区域将被重绘


class ChatImageResponse(BaseModel):
    message: str
    image_url: Optional[str] = None
    image_urls: Optional[List[str]] = []
    mode: Optional[str] = None  # "generate" 或 "edit"


async def call_image_api(prompt: str, image_data: Optional[str] = None, mask_data: Optional[str] = None) -> Optional[str]:
    """
    统一的图片生成/编辑 API 调用
    - 无图片 → 调用 /images/generations (纯生成)
    - 有图片 → 调用 /images/edits (编辑)
    - 有图片+mask → 调用 /images/edits (局部重绘)
    """
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {settings.IMAGE_API_KEY}"
    }
    
    if image_data:
        # 有图片 → 编辑模式
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/edits"
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "image": image_data,
            "response_format": "b64_json"
        }
        
        # 如果有 mask，添加到请求中
        if mask_data:
            payload["mask"] = mask_data
            print(f"[ChatImage] 局部重绘模式，调用 /images/edits + mask")
        else:
            print(f"[ChatImage] 整图编辑模式，调用 /images/edits")
    else:
        # 无图片 → 生成模式
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/generations"
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "response_format": "b64_json"
        }
        print(f"[ChatImage] 生成模式，调用 /images/generations")
    
    print(f"[ChatImage] URL: {api_url}")
    print(f"[ChatImage] Prompt: {prompt[:100]}...")
    
    async with httpx.AsyncClient(timeout=180.0) as client:
        try:
            resp = await client.post(api_url, headers=headers, json=payload)
            print(f"[ChatImage] 响应状态码: {resp.status_code}")
            
            if resp.status_code != 200:
                print(f"[ChatImage] 错误响应: {resp.text[:300]}")
                return None
            
            data = resp.json()
            b64_str = data.get("data", [{}])[0].get("b64_json")
            
            if not b64_str:
                print(f"[ChatImage] 响应中无图片数据")
                return None
            
            # 保存图片 - 处理 EXIF 方向
            image_bytes = base64.b64decode(b64_str)
            filename = f"chat_{uuid.uuid4().hex[:8]}.png"
            save_path = os.path.join(OUTPUT_DIR, filename)
            
            try:
                # 使用 Pillow 处理图片方向
                img = Image.open(io.BytesIO(image_bytes))
                
                # 处理 EXIF 方向
                if hasattr(img, '_getexif') and img._getexif():
                    exif = img._getexif()
                    if exif and 274 in exif:  # 274 是方向标签
                        orientation = exif[274]
                        if orientation == 3:
                            img = img.rotate(180, expand=True)
                        elif orientation == 6:
                            img = img.rotate(270, expand=True)
                        elif orientation == 8:
                            img = img.rotate(90, expand=True)
                
                # 确保是 RGB 模式
                if img.mode in ('RGBA', 'LA', 'P'):
                    background = Image.new('RGB', img.size, (255, 255, 255))
                    if img.mode == 'P':
                        img = img.convert('RGBA')
                    background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                    img = background
                elif img.mode != 'RGB':
                    img = img.convert('RGB')
                
                # 保存处理后的图片
                img.save(save_path, 'PNG', optimize=True)
                print(f"[ChatImage] 图片处理后保存: {filename}, 尺寸: {img.size}")
            except Exception as e:
                # 如果处理失败，直接保存原始字节
                print(f"[ChatImage] Pillow处理失败，直接保存: {e}")
                with open(save_path, "wb") as f:
                    f.write(image_bytes)
            
            print(f"[ChatImage] 图片已保存: {filename}")
            return f"/static/generated/{filename}"
            
        except Exception as e:
            print(f"[ChatImage] 异常: {e}")
            return None


@router.post("/generate", response_model=ChatImageResponse)
async def chat_generate_image(request: ChatImageRequest):
    """
    文生图/图片编辑 统一接口
    - 不上传图片：纯文生图
    - 上传图片：基于图片进行编辑
    """
    user_message = request.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="请输入图片描述")
    
    # 处理上传的图片
    image_data = None
    mask_data = None
    mode = "generate"
    
    # 处理 mask
    if request.mask_base64:
        mask_data = f"data:image/png;base64,{request.mask_base64}"
        print(f"[ChatImage] 收到遮罩图 (mask)")
        
        # 调试：保存 mask 图片到本地
        try:
            mask_bytes = base64.b64decode(request.mask_base64)
            mask_filename = f"debug_mask_{uuid.uuid4().hex[:8]}.png"
            mask_path = os.path.join(OUTPUT_DIR, mask_filename)
            with open(mask_path, "wb") as f:
                f.write(mask_bytes)
            print(f"[ChatImage] 调试：mask 已保存到 {mask_path}")
        except Exception as e:
            print(f"[ChatImage] 保存 mask 失败: {e}")
    
    if request.image_base64:
        # 前端传来的 Base64（不含前缀）
        image_data = f"data:image/png;base64,{request.image_base64}"
        mode = "edit"
        print(f"[ChatImage] 收到上传图片 (Base64)")
    elif request.image_url:
        # URL 形式，需要下载转换
        if request.image_url.startswith("data:"):
            image_data = request.image_url
        else:
            try:
                # 处理相对路径和绝对路径
                download_url = request.image_url
                if download_url.startswith("/static/"):
                    # 相对路径转为绝对路径
                    download_url = f"http://localhost:8001{download_url}"
                elif not download_url.startswith("http"):
                    download_url = f"http://localhost:8001{download_url}"
                
                print(f"[ChatImage] 下载图片 URL: {download_url}")
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.get(download_url)
                    resp.raise_for_status()
                    b64_str = base64.b64encode(resp.content).decode("utf-8")
                    image_data = f"data:image/png;base64,{b64_str}"
                    print(f"[ChatImage] 图片下载成功，大小: {len(resp.content)} bytes")
            except Exception as e:
                print(f"[ChatImage] 下载图片失败: {e}")
        mode = "edit"
        print(f"[ChatImage] 收到上传图片 (URL: {request.image_url})")
    
    # 构建历史上下文（包含图片引用）
    history_context = ""
    if request.history:
        history_lines = []
        for h in request.history[-5:]:  # 最多取最近5条
            role_label = "用户" if h.role == "user" else "AI"
            line = f"{role_label}: "
            if h.image_url:
                line += "[上传了一张图片] "
            if h.content:
                line += h.content
            if h.content or h.image_url:
                history_lines.append(line)
        if history_lines:
            history_context = "之前的对话：\n" + "\n".join(history_lines) + "\n\n"
            print(f"[ChatImage] 历史上下文: {len(history_lines)} 条消息")
            print(f"[ChatImage] 上下文内容:\n{history_context}")
    
    # 构建提示词
    if mode == "edit":
        if mask_data:
            # 局部重绘模式 - 增强背景融合
            enhanced_prompt = f"""{history_context}在图片的选中区域进行无缝修改：

{user_message}

⚠️ 关键约束：
1. 背景融合要求（最重要）：
   - 修改区域必须与原图背景完美融合
   - 继承原图的背景颜色、纹理、光照、渐变
   - 不得出现白色底色、灰色底色、纯色底色
   - 不得出现独立图层、卡片、贴纸效果
   
2. 边界过渡：
   - 修改区域边缘自然过渡，无明显切割痕迹
   - 颜色、亮度、饱和度与周围背景完全一致
   
3. 风格统一：
   - 保持原图整体视觉风格、配色方案
   - 新内容必须看起来是原图的一部分
   - 对字体一定要斟酌到位，与原周围字体风格一致

❌ 禁止生成：
- 白底/灰底/纯色底
- 独立图层效果
- 卡片式/贴纸式设计
- 任何明显边界线

✅ 正确做法：
- 深色背景图 → 生成内容也用深色底
- 渐变背景 → 新内容融合进渐变
- 纹理背景 → 延续纹理风格
- 字体背景 → 保持字体样式和颜色

输出高清画质图片，确保修改区域与原图浑然一体。
"""
        else:
            # 整图编辑模式
            enhanced_prompt = f"""{history_context}根据用户需求修改这张图片：

{user_message}

要求：
- 保留原图的主要元素和构图
- 按照用户要求进行修改
- 如果有上下文对话，理解用户的连续意图
- 输出高清画质的图片
"""
    else:
        enhanced_prompt = f"""{history_context}请根据以下描述生成一张高质量的图片：

{user_message}

要求：
- 高清画质，精美设计
- 如果是海报/封面，使用专业的排版布局
- 如果有上下文对话，理解用户的连续需求
- 颜色搭配和谐，视觉效果出色
"""
    
    # 调用 API
    image_url = await call_image_api(enhanced_prompt, image_data, mask_data)
    
    if not image_url:
        return ChatImageResponse(
            message="抱歉，图片生成失败了，请稍后重试。",
            image_url=None,
            mode=mode
        )
    
    # 返回结果
    if mode == "edit":
        response_message = f"好的，我已经按照您的要求修改了图片：「{user_message[:30]}...」"
    else:
        response_message = f"好的，我已经根据您的描述生成了图片：「{user_message[:30]}...」"
    
    return ChatImageResponse(
        message=response_message,
        image_url=image_url,
        image_urls=[image_url],
        mode=mode
    )


@router.post("/generate-multiple")
async def chat_generate_multiple_images(request: ChatImageRequest):
    """
    生成多张图片（并发调用）
    支持纯生成或基于图片编辑
    """
    import asyncio
    
    user_message = request.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="请输入图片描述")
    
    # 处理上传的图片
    image_data = None
    if request.image_base64:
        image_data = f"data:image/png;base64,{request.image_base64}"
        print(f"[ChatImage Multiple] 收到上传图片 (Base64)")
    elif request.image_url:
        if request.image_url.startswith("data:"):
            image_data = request.image_url
        else:
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.get(request.image_url)
                    resp.raise_for_status()
                    b64_str = base64.b64encode(resp.content).decode("utf-8")
                    image_data = f"data:image/png;base64,{b64_str}"
            except Exception as e:
                print(f"[ChatImage Multiple] 下载图片失败: {e}")
        print(f"[ChatImage Multiple] 收到上传图片 (URL)")
    
    # 构建历史上下文（包含图片引用）
    history_context = ""
    if request.history:
        history_lines = []
        for h in request.history[-5:]:
            role_label = "用户" if h.role == "user" else "AI"
            line = f"{role_label}: "
            if h.image_url:
                line += "[上传了一张图片] "
            if h.content:
                line += h.content
            if h.content or h.image_url:
                history_lines.append(line)
        if history_lines:
            history_context = "之前的对话：\n" + "\n".join(history_lines) + "\n\n当前需求：\n"
            print(f"[ChatImage Multiple] 历史上下文: {len(history_lines)} 条消息")
            print(f"[ChatImage Multiple] 上下文内容:\n{history_context}")
    
    # 构建增强的提示词
    if image_data:
        # 基于图片编辑模式
        enhanced_prompt = f"""{history_context}根据用户需求修改这张图片：

{user_message}

要求：
- 保留原图的主要元素和构图
- 按照用户要求进行修改
- 如果有上下文对话，理解用户的连续意图
- 高清画质，精美设计
- 颜色搭配和谐，视觉效果出色
- 超清画质，4K分辨率级别
"""
    else:
        # 纯文生图模式
        enhanced_prompt = f"""{history_context}请根据以下描述生成一张高质量的图片：

{user_message}

要求：
- 高清画质，精美设计
- 如果是海报/封面，使用专业的排版布局
- 如果有上下文对话，理解用户的连续需求
- 颜色搭配和谐，视觉效果出色
- 超清画质，4K分辨率级别
- 细节丰富，质感出众
"""
    
    # 4 次并发调用相同的 prompt（API 本身会有随机性，生成不同结果）
    style_prompts = [enhanced_prompt, enhanced_prompt, enhanced_prompt, enhanced_prompt]
    
    async def generate_single(prompt: str):
        """生成单张图片（支持有图编辑或纯生成）"""
        return await call_image_api(prompt, image_data, None)
    
    mode = "edit" if image_data else "generate"
    print(f"[ChatImage Multiple] 开始并发生成 {len(style_prompts)} 张图片... 模式: {mode}")
    
    # 并发生成 4 张图片
    results = await asyncio.gather(*[generate_single(p) for p in style_prompts])
    image_urls = [url for url in results if url]
    
    print(f"[ChatImage Multiple] 生成完成，成功 {len(image_urls)} 张")
    
    if not image_urls:
        return ChatImageResponse(
            message="抱歉，图片生成失败了，请稍后重试。",
            image_urls=[]
        )
    
    if image_data:
        msg = f"好的，我根据您上传的图片生成了 {len(image_urls)} 张不同风格的变体，点击任意一张进行编辑"
    else:
        msg = f"好的，我为您生成了 {len(image_urls)} 张不同风格的图片，点击任意一张进行编辑"
    
    return ChatImageResponse(
        message=msg,
        image_urls=image_urls
    )
