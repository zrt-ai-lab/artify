"""文字绘境相关数据结构"""
from typing import List, Optional
from pydantic import BaseModel


# 文章类型预设（扩展小说类型）
ARTICLE_TYPES = {
    # 资讯类
    "tech": {"name": "科技文章", "icon": "🔬", "style": "tech_future", "desc": "AI、互联网、硬件等"},
    "news": {"name": "日常新闻", "icon": "📰", "style": "news_simple", "desc": "时事、热点、资讯"},
    "science": {"name": "科普知识", "icon": "🧬", "style": "fun_illustration", "desc": "科普、百科、知识"},
    "business": {"name": "商业分析", "icon": "💼", "style": "business_minimal", "desc": "商业、金融、创业"},
    "finance": {"name": "理财投资", "icon": "📈", "style": "finance_data", "desc": "理财、股票、基金"},
    
    # 生活类
    "emotion": {"name": "情感聊天", "icon": "💬", "style": "warm_healing", "desc": "情感、心理、两性"},
    "travel": {"name": "旅行游记", "icon": "✈️", "style": "photo_realistic", "desc": "旅行、风景、攻略"},
    "food": {"name": "美食分享", "icon": "🍜", "style": "food_tempting", "desc": "美食、食谱、探店"},
    "fashion": {"name": "时尚穿搭", "icon": "👗", "style": "fashion_magazine", "desc": "穿搭、美妆、潮流"},
    "health": {"name": "健康养生", "icon": "🏥", "style": "natural_health", "desc": "健康、医疗、养生"},
    "parenting": {"name": "亲子育儿", "icon": "👶", "style": "warm_family", "desc": "育儿、亲子、教育"},
    "pet": {"name": "宠物萌宠", "icon": "🐱", "style": "cute_kawaii", "desc": "宠物、萌宠、动物"},
    "diy": {"name": "DIY手工", "icon": "✂️", "style": "hand_drawn", "desc": "手工、DIY、创意"},
    
    # 娱乐类
    "game": {"name": "游戏电竞", "icon": "🎮", "style": "cyber_cool", "desc": "游戏、电竞、攻略"},
    "sports": {"name": "体育运动", "icon": "⚽", "style": "dynamic_energy", "desc": "体育、健身、户外"},
    "music": {"name": "音乐艺术", "icon": "🎵", "style": "artistic_atmosphere", "desc": "音乐、艺术、展览"},
    "comic": {"name": "漫画二次元", "icon": "📚", "style": "anime_style", "desc": "漫画、同人、二次元"},
    "edu": {"name": "教育学习", "icon": "📝", "style": "fresh_education", "desc": "教育、学习、考试"},
    
    # 小说类型（新增）
    "xuanhuan": {"name": "玄幻小说", "icon": "🔮", "style": "xuanhuan_fantasy", "desc": "玄幻、修炼、异世界"},
    "qihuan": {"name": "奇幻小说", "icon": "🐉", "style": "western_fantasy", "desc": "奇幻、魔法、精灵"},
    "wuxia": {"name": "武侠小说", "icon": "⚔️", "style": "wuxia_ink", "desc": "武侠、江湖、侠客"},
    "xianxia": {"name": "仙侠小说", "icon": "☁️", "style": "xianxia_clouds", "desc": "仙侠、修真、飞升"},
    "dushi": {"name": "都市小说", "icon": "🏙️", "style": "urban_modern", "desc": "都市、现代、职场"},
    "reality": {"name": "现实小说", "icon": "📰", "style": "photo_realistic", "desc": "现实主义、社会题材"},
    "military": {"name": "军事小说", "icon": "🎖️", "style": "military_style", "desc": "军事、战争、热血"},
    "history": {"name": "历史小说", "icon": "📜", "style": "history_classic", "desc": "历史、架空、穿越"},
    "scifi": {"name": "科幻小说", "icon": "🚀", "style": "scifi_space", "desc": "科幻、星际、未来"},
    "xuyi": {"name": "悬疑小说", "icon": "🔍", "style": "suspense_dark", "desc": "悬疑、推理、侦探"},
    "lightnovel": {"name": "轻小说", "icon": "🎌", "style": "anime_style", "desc": "轻小说、二次元、日系"},
    "story": {"name": "故事叙事", "icon": "📖", "style": "movie_scene", "desc": "故事、经历、回忆"},
}

# 视觉风格预设（扩展小说风格）
VISUAL_STYLES = {
    # 通用风格
    "tech_future": {
        "name": "科技未来风",
        "prompt_prefix": "科技未来风格，蓝紫色调，发光效果，数据可视化元素，简洁现代，"
    },
    "news_simple": {
        "name": "简约信息风",
        "prompt_prefix": "简约信息设计风格，干净排版，清晰易读，专业配色，"
    },
    "anime_style": {
        "name": "日系动漫风",
        "prompt_prefix": "日系动漫风格，精致细腻，色彩鲜艳，二次元角色，动漫画风，"
    },
    "artistic_mood": {
        "name": "唯美意境风",
        "prompt_prefix": "唯美意境风格，柔和光影，诗意氛围，艺术感构图，"
    },
    "fun_illustration": {
        "name": "趣味插画风",
        "prompt_prefix": "趣味插画风格，可爱卡通，色彩丰富，轻松活泼，"
    },
    "warm_healing": {
        "name": "温暖治愈风",
        "prompt_prefix": "温暖治愈风格，柔和暖色调，舒适氛围，治愈系插画，"
    },
    "photo_realistic": {
        "name": "摄影纪实风",
        "prompt_prefix": "摄影纪实风格，真实自然，高清细节，专业摄影，"
    },
    "food_tempting": {
        "name": "美食诱人风",
        "prompt_prefix": "美食诱人风格，色泽诱人，细节丰富，暖色调光影，"
    },
    "fashion_magazine": {
        "name": "时尚杂志风",
        "prompt_prefix": "时尚杂志风格，高级感，大片质感，潮流设计，"
    },
    "business_minimal": {
        "name": "商务简约风",
        "prompt_prefix": "商务简约风格，专业稳重，白灰蓝配色，极简设计，"
    },
    "fresh_education": {
        "name": "清新教育风",
        "prompt_prefix": "清新教育风格，明亮活泼，知识感，蓝绿色调，"
    },
    "natural_health": {
        "name": "自然健康风",
        "prompt_prefix": "自然健康风格，绿色生态，清新自然，健康活力，"
    },
    "dynamic_energy": {
        "name": "动感活力风",
        "prompt_prefix": "动感活力风格，运动感，充满能量，鲜艳配色，"
    },
    "cyber_cool": {
        "name": "赛博炫酷风",
        "prompt_prefix": "赛博朋克风格，霓虹灯效果，暗色调，炫酷未来感，"
    },
    "artistic_atmosphere": {
        "name": "艺术氛围风",
        "prompt_prefix": "艺术氛围风格，高雅格调，柔和光影，艺术气息，"
    },
    "cute_kawaii": {
        "name": "可爱萌系风",
        "prompt_prefix": "可爱萌系风格，粉嫩配色，圆润造型，治愈可爱，"
    },
    "warm_family": {
        "name": "温馨家庭风",
        "prompt_prefix": "温馨家庭风格，暖色调，温馨场景，幸福感，"
    },
    "hand_drawn": {
        "name": "手绘插画风",
        "prompt_prefix": "手绘插画风格，铅笔质感，水彩效果，自然随性，"
    },
    "finance_data": {
        "name": "金融数据风",
        "prompt_prefix": "金融数据风格，图表可视化，专业商务，蓝绿配色，"
    },
    "movie_scene": {
        "name": "电影分镜风",
        "prompt_prefix": "电影分镜风格，电影感构图，戏剧性光影，叙事感，"
    },
    
    # 艺术表现风格（新增）
    "3d_render": {
        "name": "3D渲染风",
        "prompt_prefix": "3D渲染风格，三维立体，光滑材质，精致建模，逼真光影，高质量渲染，Blender风格，"
    },
    "3d_cartoon": {
        "name": "3D卡通风",
        "prompt_prefix": "3D卡通风格，皮克斯风格，可爱圆润，明亮色彩，卡通角色，高品质3D，"
    },
    "anime_classic": {
        "name": "经典动漫风",
        "prompt_prefix": "日本动漫风格，经典赛璐璐画法，精致线条，鲜艳色彩，动画截图质感，"
    },
    "anime_modern": {
        "name": "现代动漫风",
        "prompt_prefix": "现代新番风格，精致作画，光影细腻，动态感强，京都动画质感，"
    },
    "line_art": {
        "name": "线稿勾勒风",
        "prompt_prefix": "黑白线稿风格，干净利落的线条，勾勒轮廓，极简主义，钢笔画质感，"
    },
    "sketch_style": {
        "name": "素描速写风",
        "prompt_prefix": "素描风格，铅笔质感，明暗对比，写实速写，素描纸纹理，手绘感，"
    },
    "comic_funny": {
        "name": "搞笑漫画风",
        "prompt_prefix": "搞笑漫画风格，夸张表情，简笔画，幽默感，Q版人物，表情包风格，"
    },
    "watercolor_ink": {
        "name": "水彩水墨风",
        "prompt_prefix": "水彩画风格，晕染效果，透明感，柔和色彩，纸张纹理，艺术感，"
    },
    "pixel_art": {
        "name": "像素复古风",
        "prompt_prefix": "像素艺术风格，复古游戏，马赛克质感，16位色彩，怀旧像素，"
    },
    "oil_painting": {
        "name": "油画厚涂风",
        "prompt_prefix": "油画风格，厚涂质感，笔触明显，浓郁色彩，艺术画廊质感，"
    },
    "soul_abstract": {
        "name": "灵魂画手风",
        "prompt_prefix": "灵魂画手抽象风格，极简线条，随性涂鸦，儿童画质感，粗糙笔触，不讲究比例透视，搞笑可爱，沙雕风格，表情夸张，灵魂画作，"
    },
    "abstract_art": {
        "name": "抽象艺术风",
        "prompt_prefix": "抽象艺术风格，几何图形，色块拼接，毕加索风格，立体主义，解构重组，艺术表现主义，"
    },
    
    # 小说风格
    "xuanhuan_fantasy": {
        "name": "玄幻修炼风",
        "prompt_prefix": "东方玄幻风格，仙气飘渺，法宝灵器，修炼功法，金色紫色光芒，磅礴气势，"
    },
    "western_fantasy": {
        "name": "西方奇幻风",
        "prompt_prefix": "西方奇幻风格，魔法元素，精灵龙族，史诗感，奇幻大陆，魔法阵，"
    },
    "wuxia_ink": {
        "name": "水墨武侠风",
        "prompt_prefix": "中国水墨武侠风格，写意山水，侠客剑影，古风意境，飘逸潇洒，江湖气息，"
    },
    "xianxia_clouds": {
        "name": "仙侠云霄风",
        "prompt_prefix": "仙侠修真风格，云海仙境，飞剑御风，道法自然，仙气缭绕，羽化登仙，"
    },
    "urban_modern": {
        "name": "都市现代风",
        "prompt_prefix": "现代都市风格，繁华城市，高楼大厦，都市男女，时尚现代，都市生活，"
    },
    "military_style": {
        "name": "硬核军事风",
        "prompt_prefix": "军事题材风格，热血战场，钢铁战士，硬朗写实，战火纷飞，铁血军魂，"
    },
    "history_classic": {
        "name": "历史古典风",
        "prompt_prefix": "历史古典风格，宫廷殿堂，古装人物，历史厚重感，典雅华贵，古韵悠长，"
    },
    "scifi_space": {
        "name": "科幻星际风",
        "prompt_prefix": "科幻星际风格，太空飞船，未来科技，星球宇宙，机械美学，星辰大海，"
    },
    "suspense_dark": {
        "name": "悬疑暗黑风",
        "prompt_prefix": "悬疑暗黑风格，神秘氛围，暗色调，光影对比强烈，紧张悬疑，迷雾重重，"
    },
}


class ArticleAnalyzeRequest(BaseModel):
    """文章分析请求"""
    content: str                          # 文章全文
    user_requirement: Optional[str] = ""  # 用户需求描述
    image_count: int = 5                  # 配图数量 (3-20)
    image_size: str = "1:1"               # 图片比例：1:1, 16:9, 9:16, 4:3


class UnifiedContext(BaseModel):
    """统一视觉上下文（确保风格一致）"""
    theme: str                            # 整体主题
    visual_style: str                     # 视觉风格描述
    color_scheme: str                     # 配色方案
    mood: str                             # 情绪氛围
    key_elements: List[str]               # 关键视觉元素
    style_prompt_prefix: str              # 统一风格提示词前缀
    image_size: str = "1:1"               # 图片比例


class ImageSlot(BaseModel):
    """单张配图场景"""
    id: str                               # 唯一ID
    index: int                            # 第几张
    scene_name: str                       # 场景名称
    scene_reason: str                     # 为什么需要这张图
    content_summary: str                  # 对应内容摘要
    prompt: str                           # 完整提示词（已融合统一上下文）
    status: str = "pending"               # pending/generating/done/error
    image_url: Optional[str] = None       # 生成后的图片URL


class CharacterProfile(BaseModel):
    """人物画像（如果文章涉及人物）"""
    name: str = ""                        # 人物名称/代号（原文原名）
    role: str = ""                        # 角色定位（主角、配角等）
    appearance: str = ""                  # 外貌特征描述（组合：性别+种族+年龄+体型+外貌）
    personality: str = ""                 # 性格特点（从对话/行为推断）
    clothing_style: str = ""              # 服装风格（原文描述的服饰）
    source_quote: str = ""                # 依据原文（摘抄原文中描述该人物的句子）


class SceneProfile(BaseModel):
    """场景画像"""
    name: str = ""                        # 场景名称（原文描述的地点）
    scene_type: str = ""                  # 场景类型（室内/室外/混合）
    environment: str = ""                 # 环境特征（地形、建筑、植被等）
    atmosphere: str = ""                  # 氛围感受（天气、气候、季节等）
    lighting: str = ""                    # 光线情况（白天/黑夜、阳光/月光等）
    key_objects: str = ""                 # 关键物体
    source_quote: str = ""                # 依据原文


class StructuredContent(BaseModel):
    """结构化内容分析"""
    summary: str = ""                     # 文章摘要（200字以内）
    main_points: List[str] = []           # 核心要点列表
    story_arc: str = ""                   # 故事/论述线索
    key_quotes: List[str] = []            # 关键引用/金句


class ArticleProfile(BaseModel):
    """文章画像"""
    # 基础信息
    title: str                            # 提取的标题
    word_count: int                       # 字数
    
    # 多维度诊断
    article_type: str                     # 文章类型ID
    article_type_name: str                # 类型名称
    article_type_icon: str                # 类型图标
    emotion_tone: str                     # 情感基调
    target_audience: str                  # 目标受众
    content_style: str                    # 内容风格
    
    # 🆕 结构化内容分析
    structured_content: Optional[StructuredContent] = None
    
    # 🆕 人物画像列表（如果有）
    characters: List[CharacterProfile] = []
    
    # 🆕 场景画像列表
    scenes: List[SceneProfile] = []
    
    # 视觉建议
    recommended_style: str                # 推荐风格ID
    recommended_style_name: str           # 推荐风格名称
    
    # 统一上下文
    unified_context: UnifiedContext
    
    # 配图场景列表
    image_slots: List[ImageSlot]


class ArticleAnalyzeResponse(BaseModel):
    """文章分析响应"""
    success: bool
    article_profile: Optional[ArticleProfile] = None
    error: Optional[str] = None


class ArticleGenerateRequest(BaseModel):
    """生成配图请求"""
    unified_context: UnifiedContext       # 统一上下文
    image_slots: List[ImageSlot]          # 配图场景列表（可能被用户编辑过）


class GeneratedImage(BaseModel):
    """生成的图片"""
    slot_id: str
    scene_name: str
    url: str
    prompt: str


class ArticleGenerateResponse(BaseModel):
    """生成配图响应"""
    success: bool
    images: List[GeneratedImage] = []
    error: Optional[str] = None
