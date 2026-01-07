import os
import base64
import uuid
import asyncio
import httpx
from datetime import datetime, timedelta
from openai import AsyncOpenAI
from backend.app.schemas.generation import GenerateRequest, GenerateResponse, GeneratedImage
from backend.app.schemas.template import Template
from backend.app.config import settings
from typing import List, Optional, Callable

# 总览图风格配置（21种）
OVERVIEW_STYLES = {
    "dashboard": {
        "name": "默认风格",
        "desc": "Dashboard卡片网格，深色背景",
        "icon": "📊",
    },
    "tech_media": {
        "name": "科技媒体封面风",
        "desc": "像36氪/The Verge头版封面",
        "icon": "📰",
    },
    "cyberpunk": {
        "name": "赛博未来风",
        "desc": "霓虹灯+HUD界面，视觉冲击",
        "icon": "🌃",
    },
    "minimal": {
        "name": "极简信息设计风",
        "desc": "瑞士设计/研究报告风格",
        "icon": "⬜",
    },
    "ai_dashboard": {
        "name": "AI操作系统界面风",
        "desc": "JARVIS控制台风格",
        "icon": "🤖",
    },
    "magazine": {
        "name": "杂志封面风",
        "desc": "WIRED/MIT TR风格",
        "icon": "📕",
    },
    "infographic": {
        "name": "信息图表风",
        "desc": "扁平图标+模块分类",
        "icon": "📈",
    },
    "finance": {
        "name": "深色金融终端风",
        "desc": "Bloomberg终端风格",
        "icon": "💹",
    },
    "lab": {
        "name": "未来实验室风",
        "desc": "科研/实验室风格",
        "icon": "🔬",
    },
    "social": {
        "name": "社交媒体爆款风",
        "desc": "高传播性，强视觉中心",
        "icon": "🔥",
    },
    "newspaper": {
        "name": "未来报纸头版",
        "desc": "2035年AI报纸风格",
        "icon": "📜",
    },
    # 新增 10 种创意风格
    "space": {
        "name": "太空宇宙风",
        "desc": "星空背景、星云粒子、宇航员视角",
        "icon": "🚀",
    },
    "retro": {
        "name": "复古像素风",
        "desc": "8-bit像素、CRT电视效果、红白机色板",
        "icon": "🕹️",
    },
    "hologram": {
        "name": "全息投影风",
        "desc": "半透明玻璃、3D悬浮、Minority Report界面",
        "icon": "🌐",
    },
    "ink": {
        "name": "水墨国风",
        "desc": "中国风水墨晕染、宣纸纹理、留白意境",
        "icon": "🎨",
    },
    "neon_pop": {
        "name": "霓虹波普风",
        "desc": "高饱和撞色、波普艺术、涂鸦元素",
        "icon": "🌈",
    },
    "blueprint": {
        "name": "工程蓝图风",
        "desc": "蓝底白线、工程图纸、建筑手稿感",
        "icon": "📐",
    },
    "comic": {
        "name": "漫画分镜风",
        "desc": "漫画格子、对话框、动态线条",
        "icon": "💬",
    },
    "quantum": {
        "name": "量子科幻风",
        "desc": "粒子波动、概率云、薛定谔配色",
        "icon": "⚛️",
    },
    "nature": {
        "name": "自然有机风",
        "desc": "叶脉纹理、有机线条、生态绿色调",
        "icon": "🌿",
    },
    "glass": {
        "name": "毛玻璃拟态风",
        "desc": "Glassmorphism、模糊透明、柔光叠加",
        "icon": "🪟",
    },
}

class ImageRendererService:
    def __init__(self):
        self.output_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "generated")
        os.makedirs(self.output_dir, exist_ok=True)
        
        # 初始化 OpenAI 客户端
        self.openai_client = AsyncOpenAI(
            base_url=settings.IMAGE_API_BASE_URL,
            api_key=settings.IMAGE_API_KEY
        )

    def _get_overview_prompt(self, style: str, news_list, date_str: str) -> str:
        """根据风格生成总览图提示词"""
        news_count = len(news_list)
        
        # 生成新闻列表文本（只有标题，不显示摘要）
        news_items = []
        for i, news in enumerate(news_list, 1):
            title = news.title  # 标题完整显示
            news_items.append(f"{i}. {title}")
        news_list_text = "\n".join(news_items)
        
        # 通用布局要求（标题+插画+水印）
        visual_requirements = """

【水印】⚠️ 必须添加
- 水印文字：翟星人的实验室
- 位置：图片最下方居中
- 样式：半透明小字，不影响正文新闻内容"""
        
        # 通用字体和渲染要求（会添加到每个风格提示词末尾）
        font_requirements = """

【字体要求】⚠️ 必须严格遵守
- 使用统一的绝对丝滑字体风格
- 字体粗细一致，字距均匀，风格一致
- 禁止异体字、模糊字、变形字
- 字体清晰可读，不要有任何扭曲，确保每个字都完整、清晰、可读

【渲染优先级】⚠️ 必须严格遵守
- 文字清晰度优先于视觉特效
- 当发生冲突时，减少光效而不是压缩文字
- """
        
        if style == "tech_media":
            return f"""生成一张AI新闻早报图（类似36氪/The Verge头版封面）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 深色背景 + 蓝紫色科技光效
- 干净、理性、专业

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "cyberpunk":
            return f"""生成一张AI新闻早报图（赛博朋克视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 赛博朋克、未来城市、霓虹灯
- 紫色、青色、电蓝色高对比光效
- 全息卡片悬浮效果

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "minimal":
            return f"""生成一张AI新闻早报图（极简瑞士设计风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 白色/浅灰背景
- 黑色文字 + 单一强调色
- 极简、冷静、理性

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "ai_dashboard":
            return f"""生成一张AI新闻早报图（JARVIS控制台视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 深色系统界面
- AI控制台/Agent Dashboard
- 发光边框、状态指示器

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "magazine":
            return f"""生成一张AI新闻早报图（科技杂志封面视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 高端科技杂志封面
- 高级灰 + 金属质感

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "infographic":
            return f"""生成一张AI新闻早报图（信息图表视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 扁平化信息图
- 图标 + 模块分类

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "finance":
            return f"""生成一张AI新闻早报图（金融终端视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 深色背景 + 荧光绿/橙强调色
- Bloomberg终端风格

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "lab":
            return f"""生成一张AI新闻早报图（未来实验室视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 科研感、实验室风格
- 蓝白色调

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "social":
            return f"""生成一张AI新闻早报图（社交媒体爆款视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 高对比、强视觉中心
- 适合朋友圈/微博传播

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "newspaper":
            return f"""生成一张AI新闻早报图（未来报纸头版视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 报纸布局 + 未来科技视觉
- 黑白为主，局部高亮

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        # ===== 新增 10 种创意风格 =====
        elif style == "space":
            return f"""生成一张AI新闻早报图（太空宇宙视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 深邃星空背景、星云粒子效果
- 宇航员视角、太空舱HUD界面
- 深蓝/紫色渐变 + 星点闪烁

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "retro":
            return f"""生成一张AI新闻早报图（复古像素视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 8-bit像素艺术风格
- CRT电视扫描线效果
- 红白机经典色板、复古边框

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "hologram":
            return f"""生成一张AI新闻早报图（全息投影视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 半透明玻璃材质、3D悬浮卡片
- Minority Report式全息界面
- 青/紫全息渐变、扫描网格

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "ink":
            return f"""生成一张AI新闻早报图（水墨国风视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 中国传统水墨晕染效果
- 宣纸纹理、留白意境
- 黑白水墨 + 朱红/金色点缀

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "neon_pop":
            return f"""生成一张AI新闻早报图（霓虹波普视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 高饱和撞色、波普艺术风格
- 涂鸦元素、贴纸效果
- 粉/黄/青霓虹配色

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "blueprint":
            return f"""生成一张AI新闻早报图（工程蓝图视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 普鲁士蓝底 + 白色线条
- 工程图纸网格、尺寸标注
- 建筑手稿感、技术图纸风格

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "comic":
            return f"""生成一张AI新闻早报图（漫画分镜视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 漫画格子分割布局
- 对话框、速度线、动态效果
- CMYK高对比印刷色

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "quantum":
            return f"""生成一张AI新闻早报图（量子科幻视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 粒子波动、概率云效果
- 深紫/暗青量子配色
- 波函数可视化、叠加态视觉

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "nature":
            return f"""生成一张AI新闻早报图（自然有机视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- 叶脉纹理、有机曲线
- 森林绿/大地棕/天空蓝配色
- 自然光影、生态感

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        elif style == "glass":
            return f"""生成一张AI新闻早报图（毛玻璃拟态视觉风格）

【标题】AI早报 · {date_str}
⚠️ 图片中只显示这一个标题，禁止显示风格名称、风格描述等元信息！

【风格】（仅供设计参考，不要在图片中显示）
- Glassmorphism毛玻璃效果
- 高斯模糊、透明白卡片
- 柔和渐变背景、柔光边缘

【新闻内容】（共{news_count}条）
{news_list_text}
{visual_requirements}

⚠️ 禁止在图片中添加任何风格标签、风格名称等元信息！

输出尺寸：2560x1440 横版 16:9 2K
{font_requirements}"""

        else:  # dashboard (默认)
            # 只显示标题，不显示摘要
            news_items_dashboard = []
            for i, news in enumerate(news_list, 1):
                news_items_dashboard.append(f"{i}. {news.title}")
            news_list_dashboard = "\n".join(news_items_dashboard)
            
            return f"""生成一张AI新闻早报总览图（Dashboard卡片风格）

【标题】AI早报 · {date_str}


【新闻列表】（共{news_count}条，标题+插画展示）
{news_list_dashboard}

【布局要求】⚠️ 标题+插画，不显示摘要
- 宫格布局，渐进线条分割，按照AI/大模型等技术含量，绘制不同规格的宫格。含量越大，宫格越大，布局要合理。
- 每条新闻一个卡片：突出标题放大，每个新闻宫格元素只有: 配合可视化插图+超清清晰大新闻标题
- 不显示摘要文字
- 根据新闻标题和内容自动配可视化插图
- 插图风格：根据内容自适应扁平化/3D科技风格
- 丝滑手写体

【水印】⚠️ 必须添加
- 水印文字：翟星人的实验室
- 位置：图片最下方居中，清晰可读
- 样式：半透明小字，不影响正文新闻内容

输出尺寸：2560x1440 横版 16:9 2K
"""

    async def generate_images(
        self, 
        request: GenerateRequest, 
        template: Optional[Template],
        progress_callback: Optional[Callable[[int, int, str], None]] = None
    ) -> GenerateResponse:
        total_tasks = 1 + len(request.news_list)
        text_ratio = getattr(request, 'text_ratio', 20)
        overview_style = getattr(request, 'overview_style', 'dashboard')
        
        print(f"[ImageRenderer] 开始生成 {total_tasks} 张图片，详情图文字比例: {text_ratio}%，总览图风格: {overview_style}")
        
        if template:
            return await self._generate_with_template(request, template, text_ratio, overview_style)
        else:
            return await self._generate_without_template(request, text_ratio, overview_style)

    async def _generate_without_template(self, request: GenerateRequest, text_ratio: int = 20, overview_style: str = "dashboard") -> GenerateResponse:
        """无模板生成 - 全并发"""
        yesterday = (datetime.now() - timedelta(days=1)).strftime("%Y年%m月%d日")
        
        # 构建所有任务（总览图 + 详情图）
        all_tasks = []
        
        # 总览图任务
        print(f"[ImageRenderer] 生成总览图，风格: {overview_style}...")
        overview_prompt = self._get_overview_prompt(overview_style, request.news_list, yesterday)
        all_tasks.append(self._call_openai_images_api(overview_prompt))
        
        # 详情图任务
        for idx, news_item in enumerate(request.news_list):
            all_tasks.append(self._generate_detail_with_openai(news_item, idx + 1, yesterday, text_ratio, overview_style))
        
        # 全部并发执行
        all_results = await asyncio.gather(*all_tasks, return_exceptions=True)
        
        # 处理结果
        generated_images: List[GeneratedImage] = []
        
        # 第一个是总览图
        overview_result = all_results[0]
        if not isinstance(overview_result, Exception) and overview_result:
            generated_images.append(
                GeneratedImage(url=f"/static/generated/{overview_result}", type="overview")
            )
        else:
            print(f"[ImageRenderer] 总览图生成失败: {overview_result}")
        
        # 剩下的是详情图
        for idx, result in enumerate(all_results[1:]):
            if isinstance(result, Exception):
                print(f"[ImageRenderer] 详情图 {idx + 1} 生成失败: {result}")
            elif result:
                generated_images.append(
                    GeneratedImage(url=f"/static/generated/{result}", type="detail")
                )
        
        return GenerateResponse(images=generated_images, zip_url=None)

    def _get_detail_style_desc(self, overview_style: str) -> dict:
        """根据总览图风格返回详情图的风格描述"""
        style_configs = {
            "dashboard": {
                "style": "Dashboard风格",
                "colors": "深蓝紫渐变背景+亮青/亮紫点缀",
                "desc": "根据内容自适应布局，不要呆板，要创意，图文结合，布局合理，生动有趣，科技感"
            },
            "tech_media": {
                "style": "科技媒体封面风",
                "colors": "深色背景+蓝紫色科技光效",
                "desc": "专业、理性、现代感，像36氪/The Verge"
            },
            "cyberpunk": {
                "style": "赛博朋克风",
                "colors": "紫色/青色/电蓝霓虹灯效果",
                "desc": "未来感、HUD界面、霓虹灯效果"
            },
            "minimal": {
                "style": "极简设计风",
                "colors": "白色/浅灰背景+单一强调色",
                "desc": "冷静、理性、瑞士设计风格"
            },
            "ai_dashboard": {
                "style": "AI操作系统界面风",
                "colors": "深色系统界面+发光边框",
                "desc": "JARVIS控制台风格"
            },
            "magazine": {
                "style": "科技杂志封面风",
                "colors": "高级灰+金属质感",
                "desc": "WIRED/MIT TR风格"
            },
            "infographic": {
                "style": "信息图表风",
                "colors": "扁平化多彩配色",
                "desc": "图标+模块+流程线"
            },
            "finance": {
                "style": "金融终端风",
                "colors": "深色背景+荧光绿/橙强调",
                "desc": "Bloomberg终端风格"
            },
            "lab": {
                "style": "实验室风",
                "colors": "蓝白科研色调",
                "desc": "科研/实验室风格"
            },
            "social": {
                "style": "社交媒体爆款风",
                "colors": "高对比+强视觉中心",
                "desc": "高传播性设计"
            },
            "newspaper": {
                "style": "未来报纸风",
                "colors": "黑白为主+局部高亮",
                "desc": "2035年AI报纸风格"
            },
            # 新增 10 种创意风格
            "space": {
                "style": "太空宇宙风",
                "colors": "深蓝/紫星空背景+星云粒子",
                "desc": "宇航员视角、太空舱HUD、星点闪烁"
            },
            "retro": {
                "style": "复古像素风",
                "colors": "红白机经典色板+CRT荧光",
                "desc": "8-bit像素艺术、扫描线效果"
            },
            "hologram": {
                "style": "全息投影风",
                "colors": "青/紫全息渐变+半透明",
                "desc": "3D悬浮卡片、扫描网格、Minority Report"
            },
            "ink": {
                "style": "水墨国风",
                "colors": "黑白水墨+朱红/金色点缀",
                "desc": "宣纸纹理、留白意境、中国传统美学"
            },
            "neon_pop": {
                "style": "霓虹波普风",
                "colors": "粉/黄/青高饱和霓虹色",
                "desc": "波普艺术、涂鸦元素、贴纸效果"
            },
            "blueprint": {
                "style": "工程蓝图风",
                "colors": "普鲁士蓝底+白色线条",
                "desc": "工程图纸网格、尺寸标注、技术感"
            },
            "comic": {
                "style": "漫画分镜风",
                "colors": "CMYK高对比印刷色",
                "desc": "漫画格子、对话框、速度线"
            },
            "quantum": {
                "style": "量子科幻风",
                "colors": "深紫/暗青+粒子波动",
                "desc": "概率云效果、波函数可视化"
            },
            "nature": {
                "style": "自然有机风",
                "colors": "森林绿/大地棕/天空蓝",
                "desc": "叶脉纹理、有机曲线、生态感"
            },
            "glass": {
                "style": "毛玻璃拟态风",
                "colors": "柔和渐变+透明白卡片",
                "desc": "高斯模糊、玻璃折射、柔光边缘"
            },
        }
        return style_configs.get(overview_style, style_configs["dashboard"])

    async def _generate_detail_with_openai(self, news_item, index: int, date_str: str, text_ratio: int = 20, overview_style: str = "dashboard") -> str:
        """生成详情图 - 根据 text_ratio 和 overview_style 动态调整"""
        detail_type = news_item.detail_type or "产品发布"
        key_points = news_item.key_points[:5] if news_item.key_points else ["核心亮点", "技术创新", "行业影响"]
        
        # 获取风格配置
        style_config = self._get_detail_style_desc(overview_style)
        
        # 根据 text_ratio 决定展示风格
        if text_ratio <= 25:
            style_desc = "极简可视化信息图，文字极少"
            text_instruction = f"文字占比：<{text_ratio}%，主要靠图形、图标、流程图传达信息"
            content_format = f"""核心要点（用图标展示）：
• {key_points[0]}
• {key_points[1] if len(key_points) > 1 else '技术突破'}
• {key_points[2] if len(key_points) > 2 else '行业影响'}"""
        elif text_ratio <= 45:
            style_desc = "图文结合信息图，均衡展示"
            text_instruction = f"文字占比：{text_ratio}%左右，图形和文字各占一半"
            content_format = f"""核心要点：
• {key_points[0]}
• {key_points[1] if len(key_points) > 1 else '技术突破'}
• {key_points[2] if len(key_points) > 2 else '行业影响'}

摘要：{news_item.summary[:80] if news_item.summary else '暂无摘要'}..."""
        else:
            style_desc = "详细文字海报，信息丰富"
            text_instruction = f"文字占比：{text_ratio}%左右，详细展示所有信息"
            key_points_text = "\n".join([f"{i+1}. {p}" for i, p in enumerate(key_points)])
            content_format = f"""【新闻摘要】
{news_item.summary or '暂无摘要'}

【核心要点】
{key_points_text}"""
        
        prompt = f"""生成一张单条AI新闻详情图（{style_config['style']}）：：

⚠️ 重要：这是单条新闻的详情图，图片标题必须是下面这条新闻的标题，禁止使用"每日重磅新闻"、"AI早报"等总览性标题！

【新闻标题】（必须在图片顶部醒目展示）
"{news_item.title}"

【日期】{date_str}（放在标题右下方）

{content_format}

【来源】{news_item.company or '科技媒体'}（水印放右下角，不要放正文）

【设计风格】
- 配色：{style_config['colors']}
- 风格：{style_config['style']}
- 整体感觉：{style_config['desc']}
- {text_instruction}
- 尺寸：1920x1080 横版 16:9 高清

⚠️ 再次强调：标题必须是 "{news_item.title}"，不要生成其他标题！
"""
        
        # 打印详情图提示词
        print(f"\n{'='*60}")
        print(f"[详情图 {index}] 生成提示词:")
        print(f"{'='*60}")
        print(prompt)
        print(f"{'='*60}\n")
        
        return await self._call_openai_images_api(prompt)

    async def _call_openai_images_api(self, prompt: str) -> str:
        """调用 OpenAI images.generate API"""
        try:
            response = await self.openai_client.images.generate(
                model=settings.IMAGE_MODEL,
                prompt=prompt,
                response_format="b64_json"
            )
            
            b64_str = response.data[0].b64_json
            if not b64_str:
                return ""
            
            image_bytes = base64.b64decode(b64_str)
            filename = f"openai_{uuid.uuid4().hex[:8]}.png"
            save_path = os.path.join(self.output_dir, filename)
            
            with open(save_path, "wb") as f:
                f.write(image_bytes)
            
            print(f"[OpenAI] Image saved: {filename}")
            return filename
            
        except Exception as e:
            print(f"[OpenAI] Exception: {e}")
            return ""

    async def _generate_with_template(self, request: GenerateRequest, template: Template, text_ratio: int = 20, overview_style: str = "dashboard") -> GenerateResponse:
        """有模板生成"""
        yesterday = (datetime.now() - timedelta(days=1)).strftime("%Y年%m月%d日")
        
        all_tasks = []
        
        # 总览图（根据 overview_style 选择提示词，但会结合模板）
        all_tasks.append(self._generate_overview_image(request, template, yesterday, overview_style))
        
        # 详情图（根据 text_ratio 和 overview_style 调整）
        for idx, news_item in enumerate(request.news_list):
            all_tasks.append(self._generate_detail_with_template(news_item, template, idx + 1, yesterday, text_ratio, overview_style))
        
        all_results = await asyncio.gather(*all_tasks, return_exceptions=True)
        
        generated_images: List[GeneratedImage] = []
        
        overview_result = all_results[0]
        if not isinstance(overview_result, Exception) and overview_result:
            generated_images.append(
                GeneratedImage(url=f"/static/generated/{overview_result}", type="overview")
            )
        
        for idx, result in enumerate(all_results[1:]):
            if not isinstance(result, Exception) and result:
                generated_images.append(
                    GeneratedImage(url=f"/static/generated/{result}", type="detail")
                )
        
        return GenerateResponse(images=generated_images, zip_url=None)

    async def _generate_overview_image(self, request: GenerateRequest, template: Template, date_str: str, overview_style: str = "dashboard") -> str:
        """生成总览图（有模板）"""
        prompt_prefix = template.style_config.get("prompt_prefix", "")
        
        # 生成新闻列表文本（只有标题，不显示摘要）
        news_items = []
        for i, news in enumerate(request.news_list, 1):
            news_items.append(f"{i}. {news.title}")
        news_list_text = "\n".join(news_items)
        
        if overview_style == "dashboard":
            # 默认风格 + 有模板：标题+插画
            full_prompt = f"""
⚠️⚠️⚠️ 最高优先级指令：严格参照【参考图片】的视觉风格！⚠️⚠️⚠️

【标题】AI早报 · {date_str}

【新闻列表】（共{len(request.news_list)}条，标题+插画展示）
{news_list_text}

【布局要求】⚠️ 标题+插画，不显示摘要
- 宫格布局，渐进线条分割，按照AI/大模型等技术含量，绘制不同规格的宫格。含量越大，宫格越大，布局要合理。
- 每条新闻一个卡片：突出标题放大，每个新闻宫格元素只有: 配合可视化插图+超清清晰大新闻标题
- 不显示摘要文字
- 根据新闻标题和内容自动配可视化插图
- 插图风格：根据内容自适应扁平化/3D科技风格
- 丝滑粉笔手写体

【水印】⚠️ 必须添加
- 水印文字：翟星人的实验室
- 位置：图片最下方居中
- 样式：半透明小字，不影响正文新闻内容

"""
        else:
            # 其他风格：强模板参考 + 风格提示词
            style_prompt = self._get_overview_prompt(overview_style, request.news_list, date_str)
            full_prompt = f"""⚠️⚠️⚠️ 最高优先级指令：严格参照【参考图片】的视觉风格！⚠️⚠️⚠️

你收到了一张【参考图片】，请务必：
1. 使用与参考图片完全相同的【配色方案】（背景色、强调色、文字色）
2. 使用与参考图片完全相同的【视觉风格】（光效、纹理、边框样式）
3. 仅替换文字内容为下面的新闻信息

{style_prompt}
"""
        
        # 使用图生图 API
        return await self._call_lyra_api(template, full_prompt)

    async def _generate_detail_with_template(self, news_item, template: Template, index: int, date_str: str, text_ratio: int = 20, overview_style: str = "dashboard") -> str:
        """生成详情图（有模板）- 根据 text_ratio 和 overview_style 调整"""
        prompt_prefix = template.style_config.get("prompt_prefix", "")
        key_points = news_item.key_points[:5] if news_item.key_points else ["核心亮点", "技术创新", "行业影响"]
        
        # 获取风格配置
        style_config = self._get_detail_style_desc(overview_style)
        
        # 根据 text_ratio 决定展示风格
        if text_ratio <= 25:
            text_instruction = f"文字占比：<{text_ratio}%，主要靠图形传达"
            content_format = f"""核心要点（用图标展示）：
• {key_points[0]}
• {key_points[1] if len(key_points) > 1 else '技术突破'}
• {key_points[2] if len(key_points) > 2 else '行业影响'}"""
        elif text_ratio <= 45:
            text_instruction = f"文字占比：{text_ratio}%左右，图文均衡"
            content_format = f"""核心要点：
• {key_points[0]}
• {key_points[1] if len(key_points) > 1 else '技术突破'}
• {key_points[2] if len(key_points) > 2 else '行业影响'}

摘要：{news_item.summary[:80] if news_item.summary else '暂无'}..."""
        else:
            text_instruction = f"文字占比：{text_ratio}%左右，详细展示"
            key_points_text = "\n".join([f"{i+1}. {p}" for i, p in enumerate(key_points)])
            content_format = f"""【摘要】{news_item.summary or '暂无'}

【核心要点】
{key_points_text}"""
        
        # 所有风格都参考模板的配色，但使用各自的风格描述
        prompt = f"""⚠️⚠️⚠️ 最高优先级指令：严格参照【参考图片】的视觉风格！⚠️⚠️⚠️

你收到了一张【参考图片】，请务必：
1. 使用与参考图片完全相同的【配色方案】（背景色、强调色、文字色）
2. 使用与参考图片完全相同的【视觉风格】（光效、纹理、边框样式）
3. 仅替换文字内容为下面的新闻信息

{prompt_prefix}

生成一张单条AI新闻详情图（{style_config['style']}）：

【新闻标题】（必须在图片顶部醒目展示）
"{news_item.title}"

【日期】{date_str}

{content_format}

【来源】{news_item.company or '科技媒体'}（右下角水印）

【设计要求】
- 风格：{style_config['style']}
- 配色：必须与参考图片保持一致！
- 整体感觉：{style_config['desc']}
- {text_instruction}
- 尺寸：1920x1080 横版 16:9 高清
- ⚠️ 标题必须是 "{news_item.title}"，禁止使用"AI早报"等总览性标题！
"""
        
        # 打印详情图提示词（有模板）
        print(f"\n{'='*60}")
        print(f"[详情图 {index} - 有模板] 生成提示词:")
        print(f"{'='*60}")
        print(prompt)
        print(f"{'='*60}\n")
        
        return await self._call_lyra_api(template, prompt)

    async def _fetch_image_as_base64(self, url: str) -> str:
        """将图片 URL 转为 base64"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.get(url)
                resp.raise_for_status()
                b64_str = base64.b64encode(resp.content).decode("utf-8")
                return f"data:image/png;base64,{b64_str}"
        except Exception as e:
            print(f"[ImageRenderer] 下载图片失败: {e}")
            return ""
    
    async def _call_lyra_api(self, template: Template, prompt: str) -> str:
        """调用 Lyra API（图生图）"""
        
        base_image_url = template.style_config.get("base_image_url") if template else None
        
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "response_format": "b64_json"
        }
        
        if base_image_url:
            base64_data = await self._fetch_image_as_base64(base_image_url)
            if base64_data:
                payload["image"] = base64_data
        
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.IMAGE_API_KEY}"
        }

        api_url = f"{settings.IMAGE_API_BASE_URL}/images/edits"

        async with httpx.AsyncClient(timeout=180.0) as client:
            for attempt in range(3):
                try:
                    resp = await client.post(api_url, headers=headers, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    
                    b64_str = data.get("data", [{}])[0].get("b64_json")
                    if not b64_str:
                        return ""

                    image_bytes = base64.b64decode(b64_str)
                    filename = f"lyra_{uuid.uuid4().hex[:8]}.png"
                    save_path = os.path.join(self.output_dir, filename)
                    
                    with open(save_path, "wb") as f:
                        f.write(image_bytes)
                    
                    print(f"[Lyra] Image saved: {filename}")
                    return filename
                except Exception as e:
                    print(f"[Lyra] Error (Attempt {attempt + 1}/3): {e}")
                    if attempt == 2:
                        return ""
        return ""

    async def regenerate_single(
        self,
        image_type: str,
        index: int,
        news_list: list,
        template,
        text_ratio: int = 20,
        overview_style: str = "dashboard"
    ) -> str:
        """单张图片重新生成"""
        from datetime import datetime, timedelta
        yesterday = (datetime.now() - timedelta(days=1)).strftime("%Y年%m月%d日")
        
        if image_type == "overview":
            # 重新生成总览图
            if template:
                return await self._generate_overview_image(
                    type('Request', (), {'news_list': news_list})(),
                    template, yesterday, overview_style
                )
            else:
                overview_prompt = self._get_overview_prompt(overview_style, news_list, yesterday)
                return await self._call_openai_images_api(overview_prompt)
        else:
            # 重新生成详情图
            if index >= len(news_list):
                return ""
            news_item = news_list[index]
            if template:
                return await self._generate_detail_with_template(
                    news_item, template, index + 1, yesterday, text_ratio, overview_style
                )
            else:
                return await self._generate_detail_with_openai(
                    news_item, index + 1, yesterday, text_ratio, overview_style
                )


image_renderer_service = ImageRendererService()
