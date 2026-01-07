"""PPT 生成相关数据模型"""
from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class SlideType(str, Enum):
    """幻灯片类型"""
    COVER = "cover"          # 封面
    TOC = "toc"              # 目录
    SECTION = "section"      # 章节标题页（过渡页）
    CONTENT = "content"      # 内容页
    IMAGE = "image"          # 图片页
    QUOTE = "quote"          # 引用页
    COMPARISON = "comparison" # 对比页
    ENDING = "ending"        # 结尾页


class PPTStyle(str, Enum):
    """PPT 风格"""
    # 商务办公类
    BUSINESS_BLUE = "business_blue"
    WORK_REPORT = "work_report"
    ANNUAL_SUMMARY = "annual_summary"
    PROJECT_PLAN = "project_plan"
    
    # 科技互联网类
    TECH_DARK = "tech_dark"
    AI_FUTURE = "ai_future"
    DATA_ANALYSIS = "data_analysis"
    INTERNET_STYLE = "internet_style"
    
    # 教育学术类
    EDUCATION = "education"
    ACADEMIC = "academic"
    TRAINING = "training"
    
    # 营销展示类
    MARKETING = "marketing"
    PRODUCT_LAUNCH = "product_launch"
    BRAND_PROMOTION = "brand_promotion"
    
    # 创意设计类
    CREATIVE_COLOR = "creative_color"
    MINIMALIST = "minimalist"
    GEOMETRIC = "geometric"
    GRADIENT = "gradient"
    
    # 行业专用类
    MEDICAL = "medical"
    FINANCE = "finance"
    REAL_ESTATE = "real_estate"
    
    # 高端大气类
    ELEGANT_GOLD = "elegant_gold"
    LUXURY_BLACK = "luxury_black"
    PREMIUM_GRAY = "premium_gray"


# 风格配置
PPT_STYLE_CONFIG = {
    # === 商务办公类 ===
    "business_blue": {
        "name": "商务蓝",
        "description": "专业稳重，适合日常商务",
        "category": "商务办公",
        "prompt": "商务风格PPT，深蓝渐变背景，专业简洁，白色文字，现代感设计，统一的蓝色系配色"
    },
    "work_report": {
        "name": "工作汇报",
        "description": "清晰条理，适合工作汇报",
        "category": "商务办公",
        "prompt": "工作汇报PPT，浅灰蓝背景，清晰的标题层级，数据图表风格，专业严谨，蓝灰色系"
    },
    "annual_summary": {
        "name": "年度总结",
        "description": "大气庄重，适合年终总结",
        "category": "商务办公",
        "prompt": "年度总结PPT，深蓝到紫色渐变，大气庄重，突出成就数据，金色点缀，企业风格"
    },
    "project_plan": {
        "name": "项目计划",
        "description": "结构清晰，适合项目规划",
        "category": "商务办公",
        "prompt": "项目计划PPT，白底蓝边框设计，时间线布局，清晰的模块划分，绿色进度指示"
    },
    
    # === 科技互联网类 ===
    "tech_dark": {
        "name": "科技黑",
        "description": "深色科技感，适合技术分享",
        "category": "科技互联网",
        "prompt": "科技风格PPT，深黑色背景，蓝紫色光效，霓虹灯效果，电路板纹理，未来感设计"
    },
    "ai_future": {
        "name": "AI智能",
        "description": "未来科幻，适合AI产品",
        "category": "科技互联网",
        "prompt": "AI人工智能风格PPT，深蓝紫渐变背景，神经网络图案，数据流光效，智能芯片元素，科幻未来感"
    },
    "data_analysis": {
        "name": "数据分析",
        "description": "专业图表，适合数据报告",
        "category": "科技互联网",
        "prompt": "数据分析PPT，深色背景配亮色数据可视化，专业图表设计，数据仪表盘风格，蓝绿荧光色"
    },
    "internet_style": {
        "name": "互联网风",
        "description": "扁平活力，适合互联网产品",
        "category": "科技互联网",
        "prompt": "互联网风格PPT，扁平化设计，亮丽的渐变色，手机APP界面元素，年轻活力，蓝紫粉渐变"
    },
    
    # === 教育学术类 ===
    "education": {
        "name": "教育培训",
        "description": "清新明快，适合教育教学",
        "category": "教育学术",
        "prompt": "教育培训PPT，浅蓝绿色调，清新明快，书本铅笔元素，卡通图标风格，亲和力设计"
    },
    "academic": {
        "name": "学术论文",
        "description": "严谨规范，适合学术答辩",
        "category": "教育学术",
        "prompt": "学术风格PPT，纯白背景深蓝文字，严谨规范，经典serif字体，简洁图表，学院派设计"
    },
    "training": {
        "name": "企业培训",
        "description": "专业系统，适合内部培训",
        "category": "教育学术",
        "prompt": "企业培训PPT，橙色蓝色搭配，清晰的知识模块，流程图设计，互动感强，专业系统"
    },
    
    # === 营销展示类 ===
    "marketing": {
        "name": "营销推广",
        "description": "吸引眼球，适合营销活动",
        "category": "营销展示",
        "prompt": "营销推广PPT，红橙黄暖色调，强烈视觉冲击，促销标签元素，数字突出显示，热情活力"
    },
    "product_launch": {
        "name": "产品发布",
        "description": "高端时尚，适合新品发布",
        "category": "营销展示",
        "prompt": "产品发布会PPT，深色背景产品聚光灯效果，苹果风格极简设计，大图少字，高端质感"
    },
    "brand_promotion": {
        "name": "品牌宣传",
        "description": "品牌调性，适合企业宣传",
        "category": "营销展示",
        "prompt": "品牌宣传PPT，品牌色为主调，大面积留白，高清品牌图片，企业形象展示，专业优雅"
    },
    
    # === 创意设计类 ===
    "creative_color": {
        "name": "创意彩虹",
        "description": "活泼多彩，适合创意展示",
        "category": "创意设计",
        "prompt": "创意风格PPT，彩虹渐变配色，活泼动感，手绘插画元素，年轻有趣，艺术感设计"
    },
    "minimalist": {
        "name": "极简主义",
        "description": "至简至美，适合高端展示",
        "category": "创意设计",
        "prompt": "极简主义PPT，大面积留白，黑白灰为主，超大字体，一页一重点，瑞士设计风格"
    },
    "geometric": {
        "name": "几何图形",
        "description": "现代抽象，适合设计展示",
        "category": "创意设计",
        "prompt": "几何风格PPT，抽象几何图形装饰，孟菲斯设计风格，撞色搭配，现代艺术感"
    },
    "gradient": {
        "name": "渐变炫彩",
        "description": "流行渐变，适合潮流展示",
        "category": "创意设计",
        "prompt": "渐变风格PPT，Instagram风格渐变，粉紫蓝橙渐变，玻璃拟态效果，现代流行设计"
    },
    
    # === 行业专用类 ===
    "medical": {
        "name": "医疗健康",
        "description": "专业清新，适合医疗行业",
        "category": "行业专用",
        "prompt": "医疗健康PPT，浅蓝绿色调，DNA双螺旋元素，心电图线条，医疗图标，专业可信赖"
    },
    "finance": {
        "name": "金融理财",
        "description": "稳健可靠，适合金融行业",
        "category": "行业专用",
        "prompt": "金融理财PPT，深蓝金色配色，上升曲线图表，货币金融元素，稳健专业，信任感设计"
    },
    "real_estate": {
        "name": "房产地产",
        "description": "高端大气，适合房产行业",
        "category": "行业专用",
        "prompt": "房产地产PPT，香槟金棕色调，建筑透视图，高端楼盘效果，奢华品质感，精英风格"
    },
    
    # === 高端大气类 ===
    "elegant_gold": {
        "name": "尊贵金",
        "description": "奢华尊贵，适合高端场合",
        "category": "高端大气",
        "prompt": "高端金色PPT，黑金配色，奢华尊贵，金色边框装饰，丝绸质感背景，皇家贵族风"
    },
    "luxury_black": {
        "name": "奢华黑",
        "description": "神秘高端，适合品牌展示",
        "category": "高端大气",
        "prompt": "奢华黑色PPT，纯黑背景，银色或白金线条，高级感光影，低调奢华，神秘优雅"
    },
    "premium_gray": {
        "name": "高级灰",
        "description": "沉稳内敛，适合商务高端",
        "category": "高端大气",
        "prompt": "高级灰PPT，莫兰迪灰色调，高级质感，简约线条，沉稳内敛，欧式简约设计"
    }
}


class SlideContext(BaseModel):
    """幻灯片上下文信息"""
    chapter: Optional[str] = Field(None, description="所属章节")
    prev_page: Optional[str] = Field(None, description="上一页标题")
    next_page: Optional[str] = Field(None, description="下一页标题")


class SlideContent(BaseModel):
    """单页幻灯片内容"""
    page: int = Field(..., description="页码")
    type: SlideType = Field(..., description="页面类型")
    title: str = Field(..., description="标题")
    subtitle: Optional[str] = Field(None, description="副标题")
    points: Optional[List[str]] = Field(None, description="要点列表")
    items: Optional[List[str]] = Field(None, description="目录项")
    quote: Optional[str] = Field(None, description="引用文字")
    notes: Optional[str] = Field(None, description="备注")
    visualization_type: Optional[str] = Field(None, description="LLM推荐的可视化类型")
    visualization_reason: Optional[str] = Field(None, description="可视化推荐理由")
    context: Optional[SlideContext] = Field(None, description="上下文信息")
    prompt_preview: Optional[str] = Field(None, description="生成提示词预览")


class PPTMeta(BaseModel):
    """PPT 元信息"""
    original_content: str = Field(..., description="用户原始输入内容")
    language: str = Field(default="zh-CN", description="语言")
    total_pages: int = Field(..., description="总页数")
    style_type: Optional[str] = Field(None, description="风格类型")
    style_id: Optional[str] = Field(None, description="风格ID")
    style_description: Optional[str] = Field(None, description="风格描述")


class PPTOutline(BaseModel):
    """PPT 大纲"""
    title: str = Field(..., description="PPT 标题")
    slides: List[SlideContent] = Field(..., description="幻灯片列表")
    meta: Optional[PPTMeta] = Field(None, description="元信息")


# === 请求模型 ===

class PPTParseRequest(BaseModel):
    """解析请求"""
    content: str = Field(..., description="用户输入的 PPT 内容")
    page_count: int = Field(default=10, ge=5, description="期望的页数（最少5页，无上限）")


class PPTGenerateRequest(BaseModel):
    """生成请求"""
    slides: List[SlideContent] = Field(..., description="幻灯片内容列表")
    style_type: str = Field(default="builtin", description="风格类型: builtin 或 template")
    style_id: str = Field(default="business_blue", description="风格ID或模板ID")
    template_url: Optional[str] = Field(None, description="模板图片URL（当 style_type=template 时使用）")
    extra_requirements: Optional[str] = Field(None, description="额外生成要求")
    # 新增：完整大纲信息，用于构建项目上下文
    outline_title: Optional[str] = Field(None, description="PPT 主标题")
    original_content: Optional[str] = Field(None, description="用户原始输入内容")


class PPTRegenerateSlideRequest(BaseModel):
    """重新生成单张幻灯片请求"""
    slide: SlideContent = Field(..., description="要重新生成的幻灯片内容")
    style_type: str = Field(default="builtin", description="风格类型")
    style_id: str = Field(default="business_blue", description="风格ID")
    template_url: Optional[str] = Field(None, description="模板图片URL")
    extra_requirements: Optional[str] = Field(None, description="额外要求")
    outline: Optional[PPTOutline] = Field(None, description="完整大纲（用于构建上下文）")


class PPTExportRequest(BaseModel):
    """导出请求"""
    images: List[str] = Field(..., description="图片 URL 列表")
    format: str = Field(..., description="导出格式: pptx, pdf, zip")


# === 响应模型 ===

class PPTParseResponse(BaseModel):
    """解析响应"""
    outline: PPTOutline


class GeneratedSlide(BaseModel):
    """生成的幻灯片"""
    page: int
    url: str


class PPTGenerateResponse(BaseModel):
    """生成响应"""
    images: List[GeneratedSlide]


class PPTExportResponse(BaseModel):
    """导出响应"""
    download_url: str


class PPTStyleInfo(BaseModel):
    """风格信息"""
    id: str
    name: str
    description: str
    category: str = ""


class PPTStyleCategory(BaseModel):
    """风格分类"""
    name: str
    styles: List[PPTStyleInfo]


class PPTStylesResponse(BaseModel):
    """风格列表响应"""
    styles: List[PPTStyleInfo]
    categories: List[PPTStyleCategory] = []
