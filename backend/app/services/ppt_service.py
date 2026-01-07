"""PPT 生成服务"""
import os
import json
import base64
import uuid
import zipfile
import asyncio
import httpx
from typing import List, Optional
from PIL import Image
from io import BytesIO

from backend.app.config import settings
from backend.app.schemas.ppt import (
    SlideContent, SlideType, PPTOutline, 
    PPT_STYLE_CONFIG, GeneratedSlide, PPTMeta, SlideContext
)

# 输出目录
OUTPUT_DIR = os.path.join(settings.LOCAL_STORAGE_PATH, "ppt")
EXPORT_DIR = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(EXPORT_DIR, exist_ok=True)


class PPTService:
    """PPT 生成服务"""
    
    async def parse_content(self, content: str, page_count: int) -> PPTOutline:
        """使用 LLM 解析内容生成 PPT 大纲"""
        
        # 固定页面：封面(1) + 目录(1) + 结尾(1) = 3 页
        fixed_pages = 3
        # 可用于章节的页数
        available_pages = page_count - fixed_pages
        
        # 计算合理的章节数（每章至少需要1个标题页+1个内容页=2页）
        max_chapters = available_pages // 2
        chapter_count = min(4, max(2, max_chapters))  # 2-4个章节
        
        # 每章占用的页数（包括标题页）
        pages_per_chapter = available_pages // chapter_count
        # 内容页数 = 章节总页数 - 标题页数
        content_per_chapter = pages_per_chapter - 1
        
        prompt = f"""你是一个专业的PPT大纲生成专家。

请根据用户提供的内容，生成一个 **严格 {page_count} 页** 的PPT大纲。

【⚠️ 页码分配规则 - 必须严格遵守】

总页数：{page_count} 页

页码分配：
- 第1页：封面页 (cover)
- 第2页：目录页 (toc)，包含 {chapter_count} 个大章节
- 第3-{page_count-1}页：章节内容，共 {available_pages} 页
- 第{page_count}页：结尾页 (ending)

每个章节的结构：
- 1个章节标题页 (section)
- {content_per_chapter}个内容页 (content)

【具体页码安排 - {page_count}页/{chapter_count}个章节】
- 第1页 = 封面 (cover)
- 第2页 = 目录 (toc)
- 第3页 = 第1章标题页 (section): "01 章节名"
- 第4-{3+content_per_chapter}页 = 第1章内容页 (content)
- 第{4+content_per_chapter}页 = 第2章标题页 (section): "02 章节名"
- ...依此类推...
- 第{page_count}页 = 结尾 (ending)

【页面类型说明】
- cover: 封面页，包含主标题和副标题
- toc: 目录页，items 数组列出所有大章节（共 {chapter_count} 个）
- section: 章节标题页，格式如 "01 产品简介"
- content: 内容页，包含 3-5 个要点，**必须包含 visualization_type 和 visualization_reason 字段**
- ending: 结尾页，感谢语

【⭐ 内容页可视化类型 - 必须为每个 content 页面智能选择】
可选类型：
- "flow_chart": 流程图，适用于步骤、流程、方法
- "architecture": 架构图，适用于系统结构、组织架构
- "comparison": 对比图，适用于比较分析、优劣势
- "data_chart": 数据图表，适用于数据、统计、趋势
- "feature_cards": 特性卡片，适用于功能特点、产品优势
- "case_study": 案例展示，适用于客户案例、应用场景
- "timeline": 时间线，适用于发展历程、里程碑
- "mindmap": 思维导图，适用于概念分析、知识体系
- "pyramid": 金字塔图，适用于层次结构、优先级
- "cycle": 循环图，适用于循环流程、生态系统
- "matrix": 矩阵图，适用于二维分析、象限分析

分析要求：
1. 根据标题和要点的语义智能选择
2. 考虑内容的逻辑关系（顺序、层级、对比、循环等）
3. 不同页面应使用不同类型，增加视觉多样性

【示例（10页PPT，3个章节，每章2页内容）】
{{{{
  "title": "AI产品介绍",
  "slides": [
    {{{{"page": 1, "type": "cover", "title": "AI智能助手", "subtitle": "让工作更高效"}}}},
    {{{{"page": 2, "type": "toc", "title": "目录", "items": ["产品简介", "核心功能", "应用案例"]}}}},
    {{{{"page": 3, "type": "section", "title": "01 产品简介"}}}},
    {{{{"page": 4, "type": "content", "title": "产品定位", "points": ["面向企业用户", "提升办公效率"]}}}},
    {{{{"page": 5, "type": "section", "title": "02 核心功能"}}}},
    {{{{"page": 6, "type": "content", "title": "智能对话", "points": ["多轮对话", "上下文理解"]}}}},
    {{{{"page": 7, "type": "content", "title": "文档处理", "points": ["自动摘要", "智能翻译"]}}}},
    {{{{"page": 8, "type": "section", "title": "03 应用案例"}}}},
    {{{{"page": 9, "type": "content", "title": "金融行业", "points": ["智能客服", "风险评估"]}}}},
    {{{{"page": 10, "type": "ending", "title": "谢谢观看", "subtitle": "欢迎咨询"}}}}
  ]
}}}}

【⚠️ 必须严格遵守】
1. slides 数组必须 **恰好 {page_count} 个元素**
2. 第 {page_count} 页必须是 type: "ending"
3. page 字段必须从 1 到 {page_count} 连续编号
4. 不要超出页数限制，内容不够可以精简

用户内容：
{content}

请返回JSON格式，共 **{page_count}** 页。"""

        # 调用 LLM
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}"
        }
        
        payload = {
            "model": settings.OPENAI_MODEL,
            "messages": [
                {"role": "system", "content": "你是一个专业的PPT大纲生成专家，只返回JSON格式的数据，不要有任何其他文字。"},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7
        }
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(
                    f"{settings.OPENAI_BASE_URL}/chat/completions",
                    headers=headers,
                    json=payload
                )
                resp.raise_for_status()
                data = resp.json()
                
                content_text = data["choices"][0]["message"]["content"]
                
                # 提取 JSON
                json_str = content_text
                if "```json" in content_text:
                    json_str = content_text.split("```json")[1].split("```")[0]
                elif "```" in content_text:
                    json_str = content_text.split("```")[1].split("```")[0]
                
                outline_data = json.loads(json_str.strip())
                slides = outline_data.get("slides", [])
                
                # 验证页数
                if len(slides) != page_count:
                    if len(slides) < page_count:
                        for i in range(len(slides), page_count):
                            slides.append({
                                "page": i + 1,
                                "type": "content",
                                "title": f"补充内容{i}",
                                "points": ["内容待补充"]
                            })
                    elif len(slides) > page_count:
                        slides = slides[:page_count]
                    outline_data["slides"] = slides
                
                # 确保页码正确
                for i, slide in enumerate(outline_data["slides"]):
                    slide["page"] = i + 1
                
                # 增强大纲：添加上下文和提示词预览
                outline = PPTOutline(**outline_data)
                outline = self._enhance_outline(outline, content)
                return outline
                
            except Exception as e:
                print(f"[PPT Service] LLM 解析错误: {e}")
                return self._enhance_outline(self._create_default_outline(page_count), content)
    
    def _enhance_outline(self, outline: PPTOutline, original_content: str) -> PPTOutline:
        """增强大纲：添加元信息、上下文和详细的提示词描述"""
        total_pages = len(outline.slides)
        
        # 添加元信息
        outline.meta = PPTMeta(
            original_content=original_content[:500] + "..." if len(original_content) > 500 else original_content,
            language="zh-CN",
            total_pages=total_pages
        )
        
        # 构建大纲摘要（用于生成每页描述）
        outline_summary = "\n".join([f"第{s.page}页: {s.title}" for s in outline.slides])
        
        # 找出所有章节标题页，用于确定当前章节
        current_chapter = None
        for i, slide in enumerate(outline.slides):
            # 获取上下文
            prev_page = outline.slides[i-1].title if i > 0 else None
            next_page = outline.slides[i+1].title if i < total_pages - 1 else None
            
            # 如果是章节标题页，更新当前章节
            if slide.type == SlideType.SECTION:
                current_chapter = slide.title
            
            # 添加上下文
            slide.context = SlideContext(
                chapter=current_chapter,
                prev_page=prev_page,
                next_page=next_page
            )
            
            # 基于原始需求生成详细的提示词描述
            slide.prompt_preview = self._generate_detailed_prompt_preview(
                slide, original_content, outline_summary, outline.title, total_pages
            )
        
        return outline
    
    def _generate_detailed_prompt_preview(
        self, slide: SlideContent, original_content: str, 
        outline_summary: str, ppt_title: str, total_pages: int
    ) -> str:
        """基于原始需求生成详细的提示词描述 - 强调风格一致性"""
        type_name = {
            SlideType.COVER: "封面页",
            SlideType.TOC: "目录页",
            SlideType.SECTION: "章节过渡页",
            SlideType.CONTENT: "内容页",
            SlideType.ENDING: "结尾页"
        }.get(slide.type, "内容页")
        
        # 从原始需求中提取关键词和主题
        content_keywords = self._extract_keywords_from_content(original_content, slide.title)
        
        # 风格一致性声明
        style_consistency = f"""
⚠️ 风格一致性要求：
• 必须与封面页风格完全一致
• 背景样式/配色/字体保持统一
• 如果使用模板，严格遵循模板风格"""
        
        if slide.type == SlideType.COVER:
            desc = f"""【{type_name}】第1页/{total_pages}页
主题：{ppt_title}
标题：{slide.title}
副标题：{slide.subtitle or '精彩内容预览'}

设计要点：
• 大气专业的封面设计，突出主题
• 体现"{content_keywords}"的核心价值
• 此页确定整套PPT的视觉风格基调"""
            
        elif slide.type == SlideType.TOC:
            items = slide.items or []
            desc = f"""【{type_name}】第{slide.page}页/{total_pages}页
大纲概览：展示{len(items)}个核心章节
章节列表：{"、".join(items)}

设计要点：
• 清晰的导航结构
• 章节编号与名称对应
{style_consistency}"""
            
        elif slide.type == SlideType.SECTION:
            # 提取章节编号
            chapter_num = ""
            if slide.title:
                parts = slide.title.split()
                if parts and (parts[0].isdigit() or parts[0] in ['01','02','03','04','05','06','07','08','09']):
                    chapter_num = parts[0]
            
            desc = f"""【{type_name}】第{slide.page}页/{total_pages}页
章节：{slide.title}
编号：{chapter_num or '当前章节'}

设计要点：
• 章节编号使用与封面相同的字体风格
• 布局与其他章节过渡页完全统一
• 极简留白，突出章节名称
{style_consistency}"""
            
        elif slide.type == SlideType.CONTENT:
            points = slide.points or []
            points_text = "\n".join([f"  • {p}" for p in points[:5]])
            
            # 根据标题和内容智能推荐可视化方式
            viz_type, viz_reason = self._suggest_visualization(slide.title, points, original_content)
            
            desc = f"""【{type_name}】第{slide.page}页/{total_pages}页
标题：{slide.title}
核心要点：
{points_text}

可视化建议：{viz_type}
推荐原因：{viz_reason}
{style_consistency}"""
            
        elif slide.type == SlideType.ENDING:
            desc = f"""【{type_name}】第{slide.page}页/{total_pages}页
感谢语：{slide.title}
副标题：{slide.subtitle or '期待合作'}

设计要点：
• 与封面呼应的结束页
• 简洁大气，传达专业印象
{style_consistency}"""
            
        else:
            desc = f"""【{type_name}】第{slide.page}页/{total_pages}页
标题：{slide.title}

设计要点：
• 信息图风格展示
{style_consistency}"""
        
        return desc
    
    def _extract_keywords_from_content(self, original_content: str, slide_title: str) -> str:
        """从原始内容中提取与当前页面相关的关键词"""
        # 简单的关键词提取：取标题中的核心词
        title_words = slide_title.replace("0", "").replace("1", "").replace("2", "").replace("3", "").replace("4", "").replace("5", "").replace("6", "").replace("7", "").replace("8", "").replace("9", "").strip()
        
        # 在原始内容中查找相关片段
        content_lower = original_content.lower()
        title_lower = title_words.lower()
        
        # 提取一些关键词
        keywords = []
        if "产品" in title_lower or "product" in title_lower:
            keywords.append("产品价值")
        if "功能" in title_lower or "feature" in title_lower:
            keywords.append("核心功能")
        if "技术" in title_lower or "tech" in title_lower:
            keywords.append("技术创新")
        if "案例" in title_lower or "case" in title_lower:
            keywords.append("实践案例")
        if "优势" in title_lower or "advantage" in title_lower:
            keywords.append("竞争优势")
        if "流程" in title_lower or "process" in title_lower:
            keywords.append("操作流程")
        if "架构" in title_lower or "architecture" in title_lower:
            keywords.append("系统架构")
        
        if keywords:
            return "、".join(keywords)
        return title_words if title_words else "核心内容"
    
    def _extract_theme_keywords(self, slide: SlideContent, all_slides: List[SlideContent] = None) -> str:
        """从幻灯片中提取主题关键词用于生成创意背景"""
        title = slide.title.lower()
        keywords = []
        
        if any(kw in title for kw in ['ai', '人工智能', '智能', 'artificial']):
            keywords.extend(['AI神经网络', '数据流', '机器学习'])
        if any(kw in title for kw in ['tech', '技术', '科技', 'digital']):
            keywords.extend(['科技电路', '数字化', '创新'])
        if any(kw in title for kw in ['data', '数据', '分析', 'analytics']):
            keywords.extend(['数据可视化', '图表', '统计'])
        if any(kw in title for kw in ['cloud', '云', '服务', 'service']):
            keywords.extend(['云计算', '服务器', '网络'])
        if any(kw in title for kw in ['产品', 'product', '介绍', 'intro']):
            keywords.extend(['产品展示', '商务', '专业'])
        if any(kw in title for kw in ['报告', 'report', '总结', 'summary']):
            keywords.extend(['商务汇报', '数据报表', '专业'])
        
        return '、'.join(keywords[:3]) if keywords else '科技、创新、专业'
    
    def _get_visualization_config(self, viz_type: Optional[str], viz_reason: Optional[str], title: str) -> tuple:
        """根据 LLM 推荐的可视化类型获取详细设计配置"""
        
        # 可视化类型配置映射
        viz_configs = {
            "flow_chart": ("【流程图】", """使用水平或垂直流程图：
   - 每个步骤用圆角矩形框，内有图标+文字
   - 步骤之间用发光箭头连接
   - 可以用数字编号(01, 02, 03...)标识顺序
   - 当前步骤可以高亮显示"""),
            
            "architecture": ("【架构图】", """使用分层架构图或组件关系图：
   - 不同层级用不同颜色区分
   - 组件用卡片或方块表示
   - 用连接线显示数据流向
   - 核心组件居中或高亮显示"""),
            
            "comparison": ("【对比图】", """使用左右对比或表格对比：
   - 两列或多列并排展示
   - 相同维度用同一行对齐
   - 优势用绿色勾、劣势用红色叉
   - 差异点用高亮色标注"""),
            
            "data_chart": ("【数据可视化】", """使用图表展示数据：
   - 趋势用折线图或面积图
   - 占比用环形图或饼图
   - 对比用柱状图
   - 数据用大号数字+上升/下降箭头
   - 图表配合关键数据标注"""),
            
            "feature_cards": ("【特性卡片】", """使用卡片式布局展示特性：
   - 3-4个特性卡片并排或网格排列
   - 每个卡片包含：图标+标题+简述
   - 图标使用扁平化风格，有发光效果
   - 卡片有微妙的渐变背景或边框"""),
            
            "case_study": ("【案例展示】", """使用案例卡片或场景图：
   - 展示真实场景截图或示意图
   - 配合客户logo或行业图标
   - 突出关键成果数据
   - 可以使用前后对比效果"""),
            
            "timeline": ("【时间线】", """使用水平或垂直时间线：
   - 时间节点用圆点或图标标记
   - 每个节点配年份/时间+事件描述
   - 重要节点可以放大或高亮
   - 连接线有渐变色或发光效果"""),
            
            "mindmap": ("【思维导图】", """使用发散式思维导图：
   - 中心放核心概念/主题
   - 分支向外发散，层级递进
   - 不同分支用不同颜色
   - 每个节点配简洁文字+小图标"""),
            
            "pyramid": ("【金字塔图】", """使用层次金字塔结构：
   - 顶层最重要/最高级
   - 向下逐层展开
   - 每层用不同颜色区分
   - 层级间有清晰分隔"""),
            
            "cycle": ("【循环图】", """使用环形循环流程：
   - 箭头连接形成闭环
   - 每个节点代表一个阶段
   - 可以是圆形或椭圆形布局
   - 中心可以放核心概念"""),
            
            "matrix": ("【矩阵图】", """使用2x2或多维矩阵：
   - 横纵轴代表两个维度
   - 四个象限/多个格子分类
   - 每个格子内放对应内容
   - 用颜色区分不同区域"""),
        }
        
        # 如果 LLM 提供了有效的可视化类型，使用它
        if viz_type and viz_type in viz_configs:
            type_label, detail = viz_configs[viz_type]
            # 添加 LLM 的推荐理由
            if viz_reason:
                detail = f"{detail}\n\n（AI推荐理由：{viz_reason}）"
            return type_label, detail
        
        # 如果没有有效类型，使用默认的信息图卡片
        return ("【智能信息图】", f"""根据标题"{title}"的语义，智能选择最合适的可视化方式：
   - 如果内容涉及步骤→使用流程图
   - 如果内容涉及结构→使用架构图
   - 如果内容涉及对比→使用对比图
   - 如果内容涉及数据→使用图表
   - 如果内容涉及特性→使用卡片
   - 其他情况→使用图标+文字的信息图样式
   
   请根据内容自行判断最佳可视化方式！""")
    
    def _suggest_visualization(self, title: str, points: List[str], original_content: str) -> tuple:
        """根据内容智能推荐可视化方式（用于 prompt_preview 展示）"""
        title_lower = title.lower()
        points_text = " ".join(points).lower() if points else ""
        
        if any(kw in title_lower for kw in ['流程', '步骤', 'process', 'step', '方法', '操作']):
            return "流程图", "内容涉及步骤或流程，使用流程图可以清晰展示先后顺序"
        elif any(kw in title_lower for kw in ['架构', '结构', 'architecture', '框架', 'framework', '系统']):
            return "架构图", "内容涉及系统结构，使用架构图展示组件关系"
        elif any(kw in title_lower for kw in ['对比', '比较', 'vs', 'compare', '差异']):
            return "对比图", "内容涉及比较分析，使用对比图突出差异"
        elif any(kw in title_lower for kw in ['数据', '统计', 'data', '分析', '趋势', '增长']):
            return "数据图表", "内容涉及数据展示，使用图表可视化数据"
        elif any(kw in title_lower for kw in ['优势', '特点', '功能', 'feature', '亮点']):
            return "特性卡片", "内容涉及多个特点，使用卡片式布局展示各项优势"
        elif any(kw in title_lower for kw in ['案例', '实例', 'case', '应用', '场景']):
            return "案例展示图", "内容涉及实际案例，使用案例卡片或场景图"
        elif any(kw in title_lower for kw in ['原理', '机制', 'how', 'why', '原因']):
            return "原理图", "内容涉及工作原理，使用因果关系图或机制示意图"
        elif any(kw in title_lower for kw in ['时间', '历程', '里程碑', 'timeline', '发展']):
            return "时间线", "内容涉及时间顺序，使用时间线展示发展历程"
        else:
            return "信息图卡片", "通用内容展示，使用图标+文字的信息图样式"
    
    def _create_default_outline(self, page_count: int) -> PPTOutline:
        """创建默认大纲"""
        content_pages = page_count - 3
        chapters = [f"章节{i+1}" for i in range(content_pages)]
        
        slides = [
            SlideContent(page=1, type=SlideType.COVER, title="演示文稿", subtitle="请编辑内容"),
            SlideContent(page=2, type=SlideType.TOC, title="目录", items=chapters),
        ]
        
        for i, chapter in enumerate(chapters):
            slides.append(SlideContent(
                page=i + 3,
                type=SlideType.CONTENT,
                title=chapter,
                points=["要点1", "要点2", "要点3"]
            ))
        
        slides.append(SlideContent(page=page_count, type=SlideType.ENDING, title="谢谢观看"))
        
        return PPTOutline(title="演示文稿", slides=slides)
    
    async def regenerate_single_slide(
        self,
        slide: SlideContent,
        style_type: str = "builtin",
        style_id: str = "business_blue",
        template_url: Optional[str] = None,
        extra_requirements: Optional[str] = None,
        outline: Optional[PPTOutline] = None
    ) -> GeneratedSlide:
        """重新生成单张幻灯片"""
        
        # 获取风格配置
        if style_type == "builtin":
            style_config = PPT_STYLE_CONFIG.get(style_id, PPT_STYLE_CONFIG["business_blue"])
        else:
            style_config = {"name": "自定义模板", "prompt": "专业PPT幻灯片设计"}
        
        # 构建项目上下文
        total_pages = len(outline.slides) if outline else 1
        project_context = self._build_project_context(outline, style_config, style_type, style_id) if outline else ""
        
        # 判断是否模板模式
        is_template_mode = (style_type == "template" and template_url)
        
        # 使用现有的 _build_slide_prompt 方法构建提示词
        prompt = self._build_slide_prompt(
            slide, style_config, extra_requirements, is_template_mode, total_pages,
            project_context=project_context, all_slides=outline.slides if outline else [slide]
        )
        
        print(f"[PPT Service] 重新生成第 {slide.page} 页")
        
        # 调用生成 API
        if is_template_mode:
            image_url = await self._call_lyra_edit_api(prompt, template_url)
        else:
            image_url = await self._call_lyra_api(prompt)
        
        if image_url:
            return GeneratedSlide(page=slide.page, url=image_url)
        else:
            raise Exception("生成失败")
    
    async def generate_slides(
        self, 
        slides: List[SlideContent], 
        style_type: str = "builtin",
        style_id: str = "business_blue",
        template_url: Optional[str] = None,
        extra_requirements: Optional[str] = None,
        outline: Optional[PPTOutline] = None  # 新增：完整大纲信息
    ) -> List[GeneratedSlide]:
        """生成幻灯片图片"""
        
        if style_type == "builtin":
            style_config = PPT_STYLE_CONFIG.get(style_id, PPT_STYLE_CONFIG["business_blue"])
        else:
            style_config = {"name": "自定义模板", "prompt": "专业PPT幻灯片设计"}
        
        total_pages = len(slides)
        
        # 构建完整项目上下文
        project_context = self._build_project_context(outline, style_config, style_type, style_id)
        
        async def generate_single_slide(slide: SlideContent) -> Optional[GeneratedSlide]:
            is_template_mode = (style_type == "template" and template_url)
            prompt = self._build_slide_prompt(
                slide, style_config, extra_requirements, is_template_mode, total_pages,
                project_context=project_context, all_slides=slides
            )
            
            try:
                if is_template_mode:
                    print(f"[PPT Service] 第 {slide.page} 页: 使用模板图生图模式")
                    image_url = await self._call_lyra_edit_api(prompt, template_url)
                else:
                    print(f"[PPT Service] 第 {slide.page} 页: 使用文生图模式")
                    image_url = await self._call_lyra_api(prompt)
                
                if image_url:
                    return GeneratedSlide(page=slide.page, url=image_url)
            except Exception as e:
                print(f"[PPT Service] 生成第 {slide.page} 页失败: {e}")
            return None
        
        tasks = [generate_single_slide(slide) for slide in slides]
        results = await asyncio.gather(*tasks)
        # 过滤 None 并按页码排序，确保顺序正确
        valid_results = [r for r in results if r is not None]
        return sorted(valid_results, key=lambda x: x.page)
    
    def _build_project_context(self, outline: Optional[PPTOutline], style_config: dict, style_type: str, style_id: str) -> str:
        """构建完整项目上下文，供每页生成时参考"""
        if not outline:
            return ""
        
        # 构建大纲摘要
        outline_summary_lines = []
        for slide in outline.slides:
            type_label = {
                SlideType.COVER: "封面",
                SlideType.TOC: "目录",
                SlideType.SECTION: "章节",
                SlideType.CONTENT: "内容",
                SlideType.ENDING: "结尾"
            }.get(slide.type, "内容")
            outline_summary_lines.append(f"第{slide.page}页[{type_label}]: {slide.title}")
        
        outline_text = "\n".join(outline_summary_lines)
        
        # 原始需求
        original_content = ""
        if outline.meta:
            original_content = outline.meta.original_content or ""
        
        # 风格描述
        style_name = style_config.get("name", "默认风格")
        style_prompt = style_config.get("prompt", "")
        
        context = f"""【项目背景】
PPT 主题：{outline.title}
总页数：{len(outline.slides)} 页
风格：{style_name} ({style_type}/{style_id})
语言：中文

【用户原始需求】
{original_content[:300]}{"..." if len(original_content) > 300 else ""}

【完整大纲】
{outline_text}

【风格描述】
{style_prompt}
"""
        return context
    
    def _build_slide_prompt(self, slide: SlideContent, style_config: dict, extra_requirements: Optional[str] = None, is_template_mode: bool = False, total_pages: int = 1, project_context: str = "", all_slides: List[SlideContent] = None) -> str:
        """构建幻灯片生成提示词 - 包含完整项目上下文和用户编辑的提示词预览"""
        style_prompt = style_config.get("prompt", "专业商务风格")
        extra_text = f"\n用户额外要求：{extra_requirements}" if extra_requirements else ""
        
        # 统一的禁止约束
        forbidden_constraint = """
❌ 【严禁生成以下内容】
1. 禁止出现 PPT 软件界面、工具栏、操作按钮
2. 禁止显示页码、幻灯片编号（如 1/10、Page 1）
3. 禁止显示尺寸标注（如 1920x1080、16:9）
4. 禁止显示任何元信息（如文件名、作者、日期时间戳）
5. 禁止显示编辑器网格线、参考线、边框标记
6. 只展示纯净的内容画面，如同最终演示效果"""
        
        # 获取用户在页面中看到的提示词预览（如果有的话）
        user_prompt_preview = ""
        if slide.prompt_preview:
            user_prompt_preview = f"""
【🔍 页面设计预览 - 请严格参考】
{slide.prompt_preview}

"""
        
        # 有模板时的严格指令
        if is_template_mode:
            style_instruction = f"""【⚠️ 严格图生图模式】
你必须 100% 严格按照参考图片的风格生成：
- 背景样式：与参考图完全一致
- 配色方案：与参考图完全一致
- 字体风格：与参考图完全一致
- 布局结构：与参考图完全一致
- 装饰元素：与参考图完全一致
❌ 禁止任何风格发散！只对内容进行创意设计！

{user_prompt_preview}"""
        else:
            # 无模板时的系列风格指令
            style_instruction = f"""【⚠️ 系列风格统一要求】
这是一套 {total_pages} 页的系列PPT，第 {slide.page}/{total_pages} 页。
必须保持整套 PPT 风格一致，字体丝滑、配色和谐、布局统一。

{user_prompt_preview}"""
        
        # 项目上下文（包含原始需求）
        context_section = ""
        if project_context:
            context_section = f"""{project_context}

"""
        
        # 根据页面类型构建提示词
        if slide.type == SlideType.COVER:
            # 从原始需求中提取主题关键词用于生成背景
            theme_keywords = self._extract_theme_keywords(slide, all_slides)
            content = f"""{context_section}生成一张震撼的PPT封面页：

{style_instruction}【内容】
主标题：{slide.title}
副标题：{slide.subtitle or ''}

【⭐ 封面设计要求 - 必须视觉冲击力强】
1. 背景：根据主题"{slide.title}"生成创意背景
   - 如果是科技类：深色背景+发光电路/数据流/AI神经网络
   - 如果是商务类：城市天际线/抽象几何/渐变光效
   - 如果是教育类：知识图谱/书籍/启发性元素
   
2. 标题设计：
   - 主标题超大号，居中，使用渐变色或发光效果
   - 可以使用3D效果或艺术字体
   - 副标题优雅地置于下方

3. 视觉元素：
根据t
   - 添加与主题相关的装饰性图形
   - 光效、粒子、线条增加科技感
   - 整体大气、专业、有冲击力

{forbidden_constraint}
{extra_text}"""

        elif slide.type == SlideType.TOC:
            items_with_num = [f"{i+1:02d} {item}" for i, item in enumerate(slide.items or [])]
            items_text = "\n".join(items_with_num)
            content = f"""{context_section}生成一张PPT目录页：

{style_instruction}【内容】
标题：{slide.title}
章节列表：
{items_text}

【设计】
- 标题在顶部居中
- 章节列表使用卡片或时间线布局
- 每个章节前显示编号（01、02、03...）
- 每个章节配一个科技图标
{forbidden_constraint}
{extra_text}"""

        elif slide.type == SlideType.SECTION:
            # 提取章节编号，确保格式一致
            section_title = slide.title
            
            # 根据模板模式选择不同的颜色建议
            if is_template_mode:
                color_suggestion = "编号颜色必须与参考模板保持完全一致，禁止自行添加渐变色"
            else:
                color_suggestion = "编号颜色使用与封面主标题相同的颜色风格"
            
            content = f"""{context_section}生成一张PPT章节过渡页：

{style_instruction}【内容】
章节标题：{section_title}

【⚠️ 章节过渡页设计要求 - 必须严格遵守】
1. 整体风格：
   - 必须与封面页/目录页的视觉风格完全统一
   - 背景样式、颜色基调、字体风格全部保持一致
   - 如果使用模板，100%复制模板的背景和配色

2. 章节编号（如 01、02、03）：
   - 使用超大号字体，粗体
   - 位置居中或偏左上
   - {color_suggestion}

3. 章节名称：
   - 在编号下方或右侧
   - 使用中号字体
   - 字体样式与封面副标题一致

4. 布局要求：
   - 极简风格，大量留白
   - 只有编号+名称，无其他元素
   - 所有章节过渡页必须采用相同排版

{forbidden_constraint}
{extra_text}"""

        elif slide.type == SlideType.CONTENT:
            points = slide.points or []
            points_text = "\n".join([f"• {p}" for p in points[:5]])
            
            # 优先使用 LLM 智能推荐的可视化类型
            viz_type, viz_detail = self._get_visualization_config(
                slide.visualization_type,
                slide.visualization_reason,
                slide.title
            )
            
            content = f"""{context_section}生成一张充满创意的PPT内容页：

{style_instruction}【内容】
标题：{slide.title}
要点：
{points_text}

{viz_type}
{viz_detail}

【⭐ 创意设计要求】
1. 绝对禁止纯文字堆砌！必须使用可视化图形
2. 每个要点都要有对应的图形表达
3. 图形设计要有科技感：发光效果、渐变、粒子
4. 标题在顶部，醒目但不压过内容
5. 整体布局平衡，重点突出
6. 可以适当添加装饰性元素（线条、光效）

{forbidden_constraint}
{extra_text}"""

        elif slide.type == SlideType.ENDING:
            content = f"""{context_section}生成一张PPT结尾页：

{style_instruction}【内容】
感谢语：{slide.title}
副标题：{slide.subtitle or ''}

【设计】
- 感谢语居中大气
- 极简风格，大量留白
- 与封面页风格呼应
{forbidden_constraint}
{extra_text}"""

        else:
            content = f"""{context_section}生成一张PPT内容页：

{style_instruction}【内容】
标题：{slide.title}

【设计】
- 生成与标题相关的信息图
{forbidden_constraint}
{extra_text}"""
        
        return content
    
    async def _fetch_image_as_base64_with_size(self, url: str) -> tuple:
        """将图片 URL 转为 base64 并返回尺寸"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.get(url)
                resp.raise_for_status()
                image_bytes = resp.content
                img = Image.open(BytesIO(image_bytes))
                width, height = img.size
                b64_str = base64.b64encode(image_bytes).decode("utf-8")
                return f"data:image/png;base64,{b64_str}", width, height
        except Exception as e:
            print(f"[PPT Service] 下载图片失败: {e}")
            return "", 0, 0
    
    async def _fetch_image_as_base64(self, url: str) -> str:
        result, _, _ = await self._fetch_image_as_base64_with_size(url)
        return result
    
    async def _call_lyra_edit_api(self, prompt: str, template_url: str) -> Optional[str]:
        """调用 Lyra API 图生图"""
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.IMAGE_API_KEY}"
        }
        
        print(f"[PPT Service] 正在下载模板图片: {template_url[:50]}...")
        template_base64, width, height = await self._fetch_image_as_base64_with_size(template_url)
        if not template_base64:
            print(f"[PPT Service] 模板图片下载失败，回退到文生图模式")
            return await self._call_lyra_api(prompt)
        
        print(f"[PPT Service] 模板图片已转为 base64，尺寸: {width}x{height}")
        
        # 图生图不传 size 参数，让 API 根据输入图片自动决定
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "image": template_base64,
            "response_format": "b64_json"
        }
        
        # 图生图使用 /images/edits 接口
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/edits"
        print(f"[PPT Service] 调用 Lyra Edit API: {api_url}")
        async with httpx.AsyncClient(timeout=180.0) as client:
            try:
                resp = await client.post(api_url, headers=headers, json=payload)
                print(f"[PPT Service] Lyra Edit API 响应状态: {resp.status_code}")
                if resp.status_code != 200:
                    print(f"[PPT Service] Lyra Edit API 错误，回退到文生图模式")
                    print(f"[PPT Service] 错误详情: {resp.text[:200]}")
                    return await self._call_lyra_api(prompt)
                
                data = resp.json()
                b64_str = data.get("data", [{}])[0].get("b64_json")
                if not b64_str:
                    return await self._call_lyra_api(prompt)
                
                image_bytes = base64.b64decode(b64_str)
                filename = f"ppt_{uuid.uuid4().hex[:8]}.png"
                save_path = os.path.join(OUTPUT_DIR, filename)
                with open(save_path, "wb") as f:
                    f.write(image_bytes)
                return f"/static/ppt/{filename}"
            except Exception as e:
                print(f"[PPT Service] Lyra Edit API 异常: {e}")
                return await self._call_lyra_api(prompt)
    
    async def _call_lyra_api(self, prompt: str) -> Optional[str]:
        """调用 Lyra API 文生图"""
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.IMAGE_API_KEY}"
        }
        
        # 文生图使用 /images/generations 接口
        api_url = f"{settings.IMAGE_API_BASE_URL}/images/generations"
        
        # PPT 使用 16:9 比例，1792x1024 是 API 支持的尺寸
        payload = {
            "model": settings.IMAGE_MODEL,
            "prompt": prompt,
            "size": "1792x1024",  # API 支持的尺寸
            "response_format": "b64_json"
        }
        
        print(f"[PPT Service] 调用 Lyra API: {api_url}")
        
        async with httpx.AsyncClient(timeout=180.0) as client:
            try:
                resp = await client.post(api_url, headers=headers, json=payload)
                if resp.status_code != 200:
                    return None
                
                data = resp.json()
                b64_str = data.get("data", [{}])[0].get("b64_json")
                if not b64_str:
                    return None
                
                image_bytes = base64.b64decode(b64_str)
                filename = f"ppt_{uuid.uuid4().hex[:8]}.png"
                save_path = os.path.join(OUTPUT_DIR, filename)
                with open(save_path, "wb") as f:
                    f.write(image_bytes)
                return f"/static/ppt/{filename}"
            except Exception as e:
                print(f"[PPT Service] Lyra API 异常: {e}")
                return None
    
    async def export_pptx(self, images: List[str]) -> str:
        """导出为 PPTX"""
        try:
            from pptx import Presentation
            from pptx.util import Inches
            
            prs = Presentation()
            prs.slide_width = Inches(13.333)
            prs.slide_height = Inches(7.5)
            
            for img_url in images:
                local_path = img_url.replace("/static/", f"{settings.LOCAL_STORAGE_PATH}/")
                if os.path.exists(local_path):
                    slide = prs.slides.add_slide(prs.slide_layouts[6])
                    slide.shapes.add_picture(local_path, Inches(0), Inches(0), prs.slide_width, prs.slide_height)
            
            filename = f"ppt_{uuid.uuid4().hex[:8]}.pptx"
            output_path = os.path.join(EXPORT_DIR, filename)
            prs.save(output_path)
            return f"/static/exports/{filename}"
        except ImportError:
            return ""
    
    async def export_pdf(self, images: List[str]) -> str:
        """导出为 PDF"""
        try:
            image_list = []
            for img_url in images:
                local_path = img_url.replace("/static/", f"{settings.LOCAL_STORAGE_PATH}/")
                if os.path.exists(local_path):
                    img = Image.open(local_path).convert('RGB')
                    image_list.append(img)
            
            if not image_list:
                return ""
            
            filename = f"ppt_{uuid.uuid4().hex[:8]}.pdf"
            output_path = os.path.join(EXPORT_DIR, filename)
            image_list[0].save(output_path, save_all=True, append_images=image_list[1:])
            return f"/static/exports/{filename}"
        except Exception as e:
            print(f"[PPT Service] PDF 导出错误: {e}")
            return ""
    
    async def export_zip(self, images: List[str]) -> str:
        """导出为 ZIP"""
        try:
            filename = f"ppt_{uuid.uuid4().hex[:8]}.zip"
            output_path = os.path.join(EXPORT_DIR, filename)
            
            with zipfile.ZipFile(output_path, 'w') as zf:
                for i, img_url in enumerate(images):
                    local_path = img_url.replace("/static/", f"{settings.LOCAL_STORAGE_PATH}/")
                    if os.path.exists(local_path):
                        zf.write(local_path, f"slide_{i+1:02d}.png")
            
            return f"/static/exports/{filename}"
        except Exception as e:
            print(f"[PPT Service] ZIP 导出错误: {e}")
            return ""


ppt_service = PPTService()
