"""文字绘境服务 - 分析文章 + 生成系列图"""
import os
import json
import asyncio
import uuid
import base64
import zipfile
import re
from typing import List, AsyncGenerator
from openai import AsyncOpenAI
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from PIL import Image
from backend.app.services.llm.openai_service import OpenAIService
from backend.app.config import settings
from backend.app.schemas.article import (
    ArticleAnalyzeRequest, ArticleProfile, ArticleAnalyzeResponse,
    ArticleGenerateRequest, ImageSlot, UnifiedContext,
    CharacterProfile, SceneProfile, StructuredContent,
    ARTICLE_TYPES, VISUAL_STYLES
)
from backend.app.services.llm.article_prompts import (
    PHASE1_GLOBAL_ANALYSIS_PROMPT,
    PHASE2_CONTENT_SEGMENTATION_PROMPT,
    ANALYSIS_PROGRESS_EVENTS
)


class ArticleIllustratorService:
    """文字绘境服务"""
    
    def __init__(self):
        self.llm_service = OpenAIService()
        self.output_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "generated")
        os.makedirs(self.output_dir, exist_ok=True)
        self.image_client = AsyncOpenAI(
            base_url=settings.IMAGE_API_BASE_URL,
            api_key=settings.IMAGE_API_KEY
        )
    
    async def analyze_article_stream(self, request: ArticleAnalyzeRequest) -> AsyncGenerator[dict, None]:
        """两阶段分析文章（流式返回进度）"""
        try:
            content_image_count = request.image_count - 1
            
            # ==================== 阶段一：全局理解 ====================
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["phase1_start"]}
            
            type_list = "\n".join([f"- {tid}: {info['name']}（{info['desc']}）" for tid, info in ARTICLE_TYPES.items()])
            style_list = "\n".join([f"- {sid}: {info['name']}" for sid, info in VISUAL_STYLES.items()])
            
            phase1_prompt = PHASE1_GLOBAL_ANALYSIS_PROMPT.format(
                user_requirement=request.user_requirement or "无特殊要求",
                image_count=request.image_count,
                content_image_count=content_image_count,
                article_types=type_list,
                visual_styles=style_list,
                content=request.content
            )
            
            phase1_result = await self.llm_service.chat_completion(
                prompt=phase1_prompt,
                system_prompt="你是一个专业的内容分析师和视觉策划师。请严格按照JSON格式返回结果。"
            )
            
            phase1_data = self._parse_json_robust(self._extract_json(phase1_result))
            print(f"[ArticleIllustrator] 阶段一完成: {list(phase1_data.keys())}")
            
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["phase1_done"]}
            
            # ==================== 阶段二：智能分段 ====================
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["phase2_start"]}
            
            # 增强人物信息传递，简化格式避免提示词过长
            key_characters_str = ", ".join([
                f"{c.get('name', '')}({c.get('role', '')}，{c.get('fixed_appearance', '')})"
                for c in phase1_data.get("key_characters", [])
            ]) or "无"
            print(f"[ArticleIllustrator] 阶段二人物信息: {key_characters_str[:200]}...")
            key_scenes_str = ", ".join([f"{s.get('name', '')}({s.get('type', '')})" for s in phase1_data.get("key_scenes", [])]) or "无"
            visual_suggestions = phase1_data.get("visual_suggestions", {})
            
            phase2_prompt = PHASE2_CONTENT_SEGMENTATION_PROMPT.format(
                content_image_count=content_image_count,
                title=phase1_data.get("title", ""),
                article_type=phase1_data.get("article_type", ""),
                global_summary=phase1_data.get("global_summary", ""),
                story_arc=phase1_data.get("story_arc", ""),
                key_characters=key_characters_str,
                key_scenes=key_scenes_str,
                visual_style=visual_suggestions.get("recommended_style", ""),
                color_scheme=visual_suggestions.get("color_scheme", ""),
                content=request.content
            )
            
            phase2_result = await self.llm_service.chat_completion(
                prompt=phase2_prompt,
                system_prompt="你是一个专业的内容分析师。请严格按照JSON格式返回结果，确保片段连续覆盖全文。"
            )
            
            try:
                print(f"[ArticleIllustrator] 阶段二原始返回（前500字符）: {phase2_result[:500] if phase2_result else 'None'}...")
                extracted_json = self._extract_json(phase2_result)
                print(f"[ArticleIllustrator] 阶段二提取JSON（前500字符）: {extracted_json[:500] if extracted_json else 'None'}...")
                phase2_data = self._parse_json_robust(extracted_json) if extracted_json.strip() else {"segments": []}
            except json.JSONDecodeError as e:
                print(f"[ArticleIllustrator] 阶段二JSON解析失败: {e}")
                phase2_data = {"segments": []}
            except Exception as e:
                print(f"[ArticleIllustrator] 阶段二异常: {e}")
                phase2_data = {"segments": []}
            
            print(f"[ArticleIllustrator] 阶段二完成: {len(phase2_data.get('segments', []))} 个片段")
            if phase2_data.get('segments'):
                print(f"[ArticleIllustrator] 第一个片段: {phase2_data['segments'][0].get('scene_name', 'N/A')}")
            
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["phase2_done"]}
            
            # ==================== 合并结果 ====================
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["building"]}
            
            article_profile = self._build_article_profile(phase1_data, phase2_data, request.content)
            
            yield {"event": "progress", "data": ANALYSIS_PROGRESS_EVENTS["complete"]}
            yield {"event": "complete", "data": {"success": True, "article_profile": article_profile.dict()}}
            
        except Exception as e:
            import traceback
            print(f"[ArticleIllustrator] 分析异常: {e}")
            print(f"[ArticleIllustrator] 堆栈: {traceback.format_exc()}")
            yield {"event": "error", "data": {"error": str(e)}}
    
    async def analyze_article(self, request: ArticleAnalyzeRequest) -> ArticleAnalyzeResponse:
        """分析文章（非流式，兼容旧接口）"""
        try:
            result = None
            async for event in self.analyze_article_stream(request):
                if event["event"] == "complete":
                    result = event["data"]
                elif event["event"] == "error":
                    return ArticleAnalyzeResponse(success=False, error=event["data"]["error"])
            
            if result and result.get("success"):
                profile_data = result.get("article_profile", {})
                article_profile = ArticleProfile(**profile_data) if isinstance(profile_data, dict) else profile_data
                return ArticleAnalyzeResponse(success=True, article_profile=article_profile)
            return ArticleAnalyzeResponse(success=False, error="分析失败")
        except Exception as e:
            return ArticleAnalyzeResponse(success=False, error=str(e))
    
    def _build_article_profile(self, phase1_data: dict, phase2_data: dict, content: str) -> ArticleProfile:
        """合并两阶段结果，构建完整的文章画像"""
        article_type = phase1_data.get("article_type", "tech")
        type_info = ARTICLE_TYPES.get(article_type, ARTICLE_TYPES["tech"])
        
        visual_suggestions = phase1_data.get("visual_suggestions", {})
        recommended_style = visual_suggestions.get("recommended_style", type_info["style"])
        style_info = VISUAL_STYLES.get(recommended_style, VISUAL_STYLES["tech_future"])
        
        unified_context = UnifiedContext(
            theme=visual_suggestions.get("mood", ""),
            visual_style=style_info["name"],
            color_scheme=visual_suggestions.get("color_scheme", ""),
            mood=visual_suggestions.get("mood", ""),
            key_elements=[],
            style_prompt_prefix=style_info["prompt_prefix"]
        )
        
        # 构建人物画像
        characters = []
        for c in phase1_data.get("key_characters", []):
            appearance_parts = []
            for field in ["gender", "species", "age_stage", "body_type", "fixed_appearance"]:
                val = c.get(field, "")
                if val and val not in ["未知", "人类", "原文未提及"]:
                    appearance_parts.append(val)
            char = CharacterProfile(
                name=c.get("name", ""),
                role=c.get("role", ""),
                appearance="、".join(appearance_parts) or c.get("fixed_traits", ""),
                personality=c.get("personality_hint", ""),
                clothing_style=c.get("fixed_clothing", ""),
                source_quote=c.get("source_quote", "")
            )
            characters.append(char)
        
        # 构建场景画像
        scenes = []
        for s in phase1_data.get("key_scenes", []):
            scene = SceneProfile(
                name=s.get("name", ""),
                scene_type=s.get("type", ""),
                environment=s.get("environment", ""),
                atmosphere=s.get("atmosphere", ""),
                lighting=s.get("lighting", ""),
                key_objects=s.get("key_objects", ""),
                source_quote=s.get("source_quote", "")
            )
            scenes.append(scene)
        
        image_slots = []
        
        # 1. 封面图
        cover_design = phase1_data.get("cover_design", {})
        global_summary = phase1_data.get("global_summary", "")
        key_chars = phase1_data.get("key_characters", [])[:2]
        key_scene_list = phase1_data.get("key_scenes", [])[:2]
        
        # 封面画面内容：综合全文摘要、人物、场景
        cover_parts = []
        if global_summary:
            cover_parts.append(f"【全文摘要】{global_summary}")
        if key_chars:
            char_descs = [f"{c.get('name', '')}：{c.get('fixed_appearance', '')}，{c.get('fixed_clothing', '')}" for c in key_chars]
            cover_parts.append(f"【主要人物】" + "；".join(char_descs))
        if key_scene_list:
            scene_descs = [f"{s.get('name', '')}：{s.get('environment', '')}" for s in key_scene_list]
            cover_parts.append(f"【代表场景】" + "；".join(scene_descs))
        if cover_design.get("source_excerpt"):
            cover_parts.append(f"【原文精华】{cover_design.get('source_excerpt', '')}")
        if cover_design.get("creative_prompt"):
            cover_parts.append(f"【创意构思】{cover_design.get('creative_prompt', '')}")
        
        # 如果 cover_parts 为空，使用 global_summary 或 creative_prompt 作为兜底
        if not cover_parts:
            if cover_design.get("creative_prompt"):
                cover_parts.append(cover_design.get("creative_prompt", ""))
            elif global_summary:
                cover_parts.append(global_summary)
            else:
                cover_parts.append("全文核心场景封面")
        
        cover_content_summary = "\n".join(cover_parts)
        print(f"[ArticleIllustrator] 封面 content_summary: {cover_content_summary[:200] if cover_content_summary else 'None'}...")
        
        # 封面人物描述
        cover_char_desc = ""
        if key_chars:
            char_parts = []
            for c in key_chars:
                name = c.get("name", "")
                info = [c.get(f, "") for f in ["gender", "age_stage", "body_type", "fixed_appearance", "fixed_clothing"] if c.get(f) and c.get(f) not in ["未知", "原文未提及"]]
                if name and info:
                    char_parts.append(f"【{name}】{'，'.join(info)}")
            if char_parts:
                cover_char_desc = "人物形象: " + "; ".join(char_parts) + "。"
        
        # 封面场景描述
        cover_scene_desc = ""
        if key_scene_list:
            s = key_scene_list[0]
            parts = [s.get(f, "") for f in ["environment", "atmosphere", "lighting"] if s.get(f)]
            if s.get("name") and parts:
                cover_scene_desc = f"场景氛围（{s.get('name', '')}）: {'，'.join(parts)}。"
        
        cover_prompt = self._build_image_prompt(
            style_prefix=style_info["prompt_prefix"],
            style_name=style_info["name"],
            color_scheme=visual_suggestions.get("color_scheme", ""),
            content_summary=cover_content_summary,
            character_desc=cover_char_desc,
            scene_desc=cover_scene_desc,
            scene_prompt=cover_design.get("creative_prompt", ""),
            is_cover=True
        )
        print(f"[ArticleIllustrator] 封面提示词: {cover_prompt[:500]}...")
        
        image_slots.append(ImageSlot(
            id=f"img_{uuid.uuid4().hex[:8]}",
            index=1,
            scene_name="封面图",
            scene_reason="全文最具视觉冲击力的场景",
            content_summary=cover_content_summary,
            prompt=cover_prompt,
            status="pending"
        ))
        
        # 2. 正文配图 - 人物状态追踪（三层继承）
        phase1_characters = phase1_data.get("key_characters", [])
        
        # 人物状态追踪器：记录每个人物的累积状态
        # 结构：{人物名: {identity: 不变身份, current_state: 当前状态（会随片段更新）}}
        character_states = {}
        for p1_char in phase1_characters:
            name = p1_char.get('name', '')
            if name:
                identity_parts = []
                for field in ['gender', 'species', 'age_stage', 'body_type', 'fixed_appearance']:
                    val = p1_char.get(field, '')
                    if val and val not in ['未知', '原文未提及', '人类', '无', '']:
                        identity_parts.append(val)
                character_states[name] = {
                    'identity': '、'.join(identity_parts),  # 身份标识（不变）
                    'current_state': p1_char.get('fixed_clothing', ''),  # 初始状态
                    'accessories': '',  # 首饰/道具
                    'condition': ''  # 伤势/状态
                }
        
        segments = phase2_data.get("segments", [])
        for idx, segment in enumerate(segments):
            char_desc = ""
            local_chars = segment.get("local_characters", [])
            if local_chars:
                char_parts = []
                for c in local_chars:
                    name = c.get('name', '')
                    if not name:
                        continue
                    
                    # 获取全局人物信息
                    p1_char = next((x for x in phase1_characters if x.get('name') == name), {})
                    
                    # ========== 分层结构：全局基础 + 当前状态 ==========
                    
                    # 1. 全局基础画像（完整全身形象）
                    global_parts = []
                    
                    # 基本信息
                    basic_info = []
                    for field in ['gender', 'species', 'age_stage', 'height', 'body_type']:
                        val = p1_char.get(field, '')
                        if val and val not in ['原文未提及', '未知', '人类', '无', '']:
                            basic_info.append(val)
                    if basic_info:
                        global_parts.append('、'.join(basic_info))
                    
                    # 面部特征（脸型、眼睛、鼻子、嘴巴）
                    face_parts = []
                    for field in ['face', 'eyes', 'nose', 'mouth']:
                        val = p1_char.get(field, '')
                        if val and val not in ['原文未提及', '未知', '无', '']:
                            face_parts.append(val)
                    if face_parts:
                        global_parts.append(f"面部：{'、'.join(face_parts)}")
                    
                    # 肤色、发型、特殊标志
                    for field, label in [('skin', '肤色'), ('hair', '发型'), ('special_features', '特征')]:
                        val = p1_char.get(field, '')
                        if val and val not in ['原文未提及', '未知', '无', '']:
                            global_parts.append(f"{label}：{val}")
                    
                    # 固定服饰
                    fixed_clothing = p1_char.get('fixed_clothing', '')
                    if fixed_clothing and fixed_clothing not in ['原文未提及', '无', '']:
                        global_parts.append(f"服饰：{fixed_clothing}")
                    
                    # 初始装备
                    initial_equipment = p1_char.get('initial_equipment', '')
                    if initial_equipment and initial_equipment not in ['原文未提及', '无', '']:
                        global_parts.append(f"初始装备：{initial_equipment}")
                    
                    global_desc = '；'.join(global_parts) if global_parts else ''
                    
                    # 2. 当前画像（以此为主）
                    current_parts = []
                    
                    # 当前外貌（如果有变身）
                    current_appearance = c.get('current_appearance', '')
                    if current_appearance and current_appearance != 'unchanged':
                        current_parts.append(f"外貌：{current_appearance}")
                    
                    # 当前服饰
                    current_clothing = c.get('current_clothing', '')
                    if current_clothing and current_clothing != 'unchanged':
                        current_parts.append(f"服饰：{current_clothing}")
                    
                    # 当前装备（数组形式）
                    current_equipment = c.get('current_equipment', [])
                    if isinstance(current_equipment, list) and current_equipment:
                        current_parts.append(f"装备：{'、'.join(current_equipment)}")
                    elif isinstance(current_equipment, list) and len(current_equipment) == 0:
                        current_parts.append("装备：无")
                    
                    # 当前身体状态
                    current_condition = c.get('current_condition', '')
                    if current_condition and current_condition not in ['正常', '']:
                        current_parts.append(f"状态：{current_condition}")
                    
                    # 动作姿态
                    action_pose = c.get('action_pose', '')
                    if action_pose:
                        current_parts.append(f"动作：{action_pose}")
                    
                    current_desc = '；'.join(current_parts) if current_parts else ''
                    
                    # 3. 组合：全局基础（辅）+ 当前状态（主）
                    if global_desc and current_desc:
                        full_desc = f"基础画像：{global_desc}。当前状态：{current_desc}"
                    elif current_desc:
                        full_desc = f"当前状态：{current_desc}"
                    elif global_desc:
                        full_desc = global_desc
                    else:
                        full_desc = ''
                    
                    if full_desc:
                        char_parts.append(f"【{name}】{full_desc}")
                
                if char_parts:
                    char_desc = "人物形象: " + "; ".join(char_parts) + "。"
            
            scene_desc = ""
            local_scene = segment.get("local_scene", {})
            if local_scene and local_scene.get("description"):
                scene_desc = f"场景氛围（{local_scene.get('name', '')}）: {local_scene.get('description', '')}。"
            
            # 构建画面关键
            key_points = ""
            key_action = segment.get("key_action", "")
            key_elements = segment.get("key_elements", [])
            if key_action or key_elements:
                key_parts = []
                if key_action:
                    key_parts.append(f"动作：{key_action}")
                if key_elements:
                    elements_str = "、".join(key_elements) if isinstance(key_elements, list) else key_elements
                    key_parts.append(f"元素：{elements_str}")
                key_points = "【画面关键】" + "；".join(key_parts) + "。"
            
            # 使用 scene_description 作为主要画面描述（阶段二返回的字段名）
            scene_description = segment.get("scene_description", "") or segment.get("content_summary", "")
            
            # 调试日志：确认 scene_description 是否有值
            if not scene_description:
                print(f"[ArticleIllustrator] 警告：第{idx+1}幕 scene_description 为空！segment keys: {list(segment.keys())}")
                # 尝试从其他字段获取
                if segment.get("scene_name"):
                    scene_description = f"场景：{segment.get('scene_name', '')}"
                if key_action:
                    scene_description = f"{scene_description}，{key_action}"
            else:
                print(f"[ArticleIllustrator] 第{idx+1}幕 scene_description: {scene_description[:100]}...")
            
            # 构建承上启下信息
            prev_scene = ""
            next_hint = ""
            if idx > 0:
                prev_seg = segments[idx - 1]
                prev_scene = prev_seg.get("scene_name", "") + ": " + (prev_seg.get("key_action", "") or "")
            if idx < len(segments) - 1:
                next_seg = segments[idx + 1]
                next_hint = next_seg.get("scene_name", "") + ": " + (next_seg.get("key_action", "") or "")
            
            full_prompt = self._build_image_prompt(
                style_prefix=style_info["prompt_prefix"],
                style_name=style_info["name"],
                color_scheme=visual_suggestions.get("color_scheme", ""),
                content_summary=scene_description,
                character_desc=char_desc,
                scene_desc=scene_desc,
                key_points=key_points,
                prev_scene=prev_scene,
                next_hint=next_hint
            )
            
            image_slots.append(ImageSlot(
                id=f"img_{uuid.uuid4().hex[:8]}",
                index=idx + 2,
                scene_name=segment.get("scene_name", f"第{idx+1}幕"),
                scene_reason="",
                content_summary=scene_description,  # 修复：使用 scene_description 作为 content_summary
                prompt=full_prompt,
                status="pending"
            ))
        
        structured_content = StructuredContent(
            summary=phase1_data.get("global_summary", ""),
            main_points=[],
            story_arc=phase1_data.get("story_arc", ""),
            key_quotes=[]
        )
        
        return ArticleProfile(
            title=phase1_data.get("title", "未命名文章"),
            word_count=len(content),
            article_type=article_type,
            article_type_name=type_info["name"],
            article_type_icon=type_info["icon"],
            emotion_tone=phase1_data.get("emotion_tone", ""),
            target_audience=phase1_data.get("target_audience", ""),
            content_style="",
            structured_content=structured_content,
            characters=characters,
            scenes=scenes,
            recommended_style=recommended_style,
            recommended_style_name=style_info["name"],
            unified_context=unified_context,
            image_slots=image_slots
        )
    
    def _build_image_prompt(self, style_prefix: str, style_name: str = "", color_scheme: str = "", 
                           content_summary: str = "", character_desc: str = "", scene_desc: str = "", 
                           key_points: str = "", scene_prompt: str = "", is_cover: bool = False,
                           prev_scene: str = "", next_hint: str = "") -> str:
        """
        构建生图提示词，强调风格一致性、人物一致性、情节连贯性
        """
        parts = []
        
        # 1. 风格锁定（开头强调）
        style_lock = f"【风格锁定】{style_name}风格，全系列统一风格，禁止切换到其他风格。"
        parts.append(style_lock)
        
        # 2. 风格前缀（具体风格特征）
        if style_prefix:
            parts.append(style_prefix)
        
        # 3. 人物锁定（如果有人物描述）
        if character_desc:
            parts.append(f"【人物锁定】{character_desc}本图人物与系列其他图保持完全一致。")
        
        # 4. 画面内容
        if content_summary:
            parts.append(f"【本幕画面】{content_summary}")
        
        # 5. 场景描述
        if scene_desc:
            parts.append(scene_desc)
        
        # 6. 配色方案
        if color_scheme:
            parts.append(f"配色: {color_scheme}。")
        
        # 7. 关键动作/元素
        if key_points:
            parts.append(key_points)
        
        # 8. 情节连贯（承上启下）
        if prev_scene or next_hint:
            continuity_parts = []
            if prev_scene:
                continuity_parts.append(f"承上：{prev_scene}")
            if next_hint:
                continuity_parts.append(f"启下：{next_hint}")
            parts.append(f"【情节连贯】{'; '.join(continuity_parts)}")
        
        # 9. 具体场景提示
        if scene_prompt:
            parts.append(scene_prompt)
        
        # 10. 画质要求
        quality_suffix = "超清画质，高分辨率，细节丰富，masterpiece"
        if is_cover:
            quality_suffix = "封面图，视觉冲击力强，" + quality_suffix
        parts.append(quality_suffix)
        
        # 11. 禁止项（移除了重复的【风格一致性】，因为【风格锁定】已包含）
        parts.append("【禁止】画面上不要出现任何文字、标签、水印、现代元素（除非原文有）、风格切换。")
        
        return "".join(parts)
    
    def _extract_json(self, text: str) -> str:
        text = text.strip()
        if "```" in text:
            json_match = re.search(r'```(?:json)?\s*\n?([\s\S]*?)\n?```', text)
            if json_match:
                return json_match.group(1).strip()
        return text
    
    def _parse_json_robust(self, json_content: str) -> dict:
        try:
            return json.loads(json_content)
        except json.JSONDecodeError:
            pass
        fixed = json_content.strip()
        last_brace = max(fixed.rfind('}'), fixed.rfind(']'))
        if last_brace > 0:
            try:
                return json.loads(fixed[:last_brace + 1])
            except:
                pass
        open_b = fixed.count('{') - fixed.count('}')
        open_sq = fixed.count('[') - fixed.count(']')
        if open_b > 0 or open_sq > 0:
            completion = ']' * max(0, open_sq) + '}' * max(0, open_b)
            try:
                return json.loads(fixed + completion)
            except:
                pass
        raise json.JSONDecodeError("无法修复JSON", json_content[:200], 0)
    
    async def generate_images(self, request: ArticleGenerateRequest) -> AsyncGenerator[dict, None]:
        total = len(request.image_slots)
        completed = 0
        
        # 获取比例和分辨率配置
        image_size = "1:1"
        resolution = "2K"  # 默认 2K
        if request.unified_context:
            if hasattr(request.unified_context, 'image_size'):
                image_size = request.unified_context.image_size
            elif isinstance(request.unified_context, dict):
                image_size = request.unified_context.get('image_size', '1:1')
            
            if hasattr(request.unified_context, 'resolution'):
                resolution = request.unified_context.resolution
            elif isinstance(request.unified_context, dict):
                resolution = request.unified_context.get('resolution', '2K')
        
        async def generate_single(slot) -> dict:
            nonlocal completed
            try:
                slot_id = slot.get('id') if isinstance(slot, dict) else slot.id
                slot_index = slot.get('index') if isinstance(slot, dict) else slot.index
                scene_name = slot.get('scene_name') if isinstance(slot, dict) else slot.scene_name
                slot_prompt = slot.get('prompt') if isinstance(slot, dict) else slot.prompt
                content_summary = slot.get('content_summary', '') if isinstance(slot, dict) else getattr(slot, 'content_summary', '')
                
                filename = await self._generate_image(slot_prompt, image_size, resolution)
                completed += 1
                if filename:
                    return {"slot_id": slot_id, "index": slot_index, "scene_name": scene_name, "url": f"/static/generated/{filename}", "prompt": slot_prompt, "content_summary": content_summary, "success": True}
                return {"slot_id": slot_id, "index": slot_index, "scene_name": scene_name, "error": "生成失败", "success": False}
            except Exception as e:
                completed += 1
                return {"slot_id": "", "index": 0, "scene_name": "", "error": str(e), "success": False}
        
        semaphore = asyncio.Semaphore(3)
        async def gen_with_sem(slot):
            async with semaphore:
                return await generate_single(slot)
        
        tasks = [gen_with_sem(s) for s in request.image_slots]
        for coro in asyncio.as_completed(tasks):
            result = await coro
            yield {"event": "image_done" if result["success"] else "image_error", "data": result, "progress": {"current": completed, "total": total}}
        yield {"event": "complete", "data": {"success": completed, "total": total}}
    
    def _parse_size_to_config(self, image_size: str, resolution: str = "2K") -> dict:
        """将像素值或比例转换为 image_config 格式
        
        Args:
            image_size: 比例（如 "1:1", "16:9"）或像素值（如 "1024x1024"）
            resolution: 分辨率（"1K", "2K", "4K"），仅 gemini-3.0-pro-image-preview 支持
        
        Returns:
            image_config 字典
        """
        # 像素值到比例的映射
        size_to_ratio = {
            "1024x1024": "1:1",
            "1536x1024": "3:2",
            "1792x1024": "16:9",
            "1024x1536": "2:3",
            "1024x1792": "9:16",
            "1344x768": "16:9",
            "768x1344": "9:16",
            "1248x832": "3:2",
            "832x1248": "2:3",
            "1184x864": "4:3",
            "864x1184": "3:4",
            "1152x896": "4:3",
            "896x1152": "3:4",
            "1536x672": "21:9",
        }
        
        # 直接比例映射
        direct_ratios = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"]
        
        # 确定比例
        if image_size in direct_ratios:
            aspect_ratio = image_size
        elif image_size in size_to_ratio:
            aspect_ratio = size_to_ratio[image_size]
        else:
            aspect_ratio = "1:1"
        
        # 构建 image_config
        config = {"aspect_ratio": aspect_ratio}
        
        # 添加分辨率（仅 gemini-3.0-pro-image-preview 支持）
        if resolution in ["1K", "2K", "4K"]:
            config["image_size"] = resolution
        
        return config
    
    def _get_size_description(self, image_size: str) -> str:
        """获取尺寸的中文描述，用于提示词"""
        ratio_desc = {
            "1:1": "正方形构图",
            "2:3": "竖屏构图（2:3）",
            "3:2": "横屏构图（3:2）",
            "3:4": "竖屏构图（3:4）",
            "4:3": "横屏构图（4:3）",
            "4:5": "竖屏构图（4:5）",
            "5:4": "横屏构图（5:4）",
            "9:16": "竖屏长图（9:16）",
            "16:9": "横屏宽图（16:9）",
            "21:9": "超宽屏构图（21:9）",
        }
        
        size_to_ratio = {
            "1024x1024": "1:1",
            "1536x1024": "3:2",
            "1792x1024": "16:9",
            "1024x1536": "2:3",
            "1024x1792": "9:16",
        }
        
        if image_size in ratio_desc:
            return ratio_desc[image_size]
        elif image_size in size_to_ratio:
            return ratio_desc.get(size_to_ratio[image_size], "")
        else:
            return ""
    
    def _ratio_to_pixel_size(self, ratio: str) -> str:
        """将比例转换为对应的像素值"""
        ratio_to_size = {
            "1:1": "1024x1024",
            "2:3": "1024x1536",
            "3:2": "1536x1024",
            "3:4": "1024x1344",
            "4:3": "1344x1024",
            "4:5": "896x1120",
            "5:4": "1120x896",
            "9:16": "1024x1792",
            "16:9": "1792x1024",
            "21:9": "1536x672",
        }
        return ratio_to_size.get(ratio, "1024x1024")
    
    async def _generate_image(self, prompt: str, image_size: str = "1:1", resolution: str = "2K") -> str:
        # 解析尺寸配置（包含比例和分辨率）
        image_config = self._parse_size_to_config(image_size, resolution)
        
        # 注意：不再在这里添加【尺寸要求】，因为前端已经在 prompt 中添加了【尺寸】标签
        # 这样可以保证前端显示的 prompt 和实际发送的完全一致
        
        # 将比例转换为像素值（兼容不同 API）
        if 'x' in image_size:
            size = image_size
        else:
            size = self._ratio_to_pixel_size(image_size)
        
        # 打印完整的 API 调用参数
        print("=" * 80)
        print("[ArticleIllustrator] 图片生成 API 调用参数:")
        print(f"  model: {settings.IMAGE_MODEL}")
        print(f"  prompt: {prompt}")
        print(f"  size: {size}")
        print(f"  image_config: {image_config}")
        print(f"  response_format: b64_json")
        print(f"  base_url: {settings.IMAGE_API_BASE_URL}")
        print("=" * 80)
        
        try:
            # 同时使用 size 和 image_config（兼容不同 API）
            response = await self.image_client.images.generate(
                model=settings.IMAGE_MODEL, 
                prompt=prompt, 
                size=size,  # 兼容其他模型
                response_format="b64_json",
                extra_body={
                    "image_config": image_config  # Gemini 模型使用
                }
            )
            b64_str = response.data[0].b64_json
            if not b64_str:
                return ""
            image_bytes = base64.b64decode(b64_str)
            filename = f"article_{uuid.uuid4().hex[:8]}.png"
            with open(os.path.join(self.output_dir, filename), "wb") as f:
                f.write(image_bytes)
            return filename
        except Exception as e:
            print(f"[ArticleIllustrator] 图片生成错误: {e}")
            return ""
    
    def export_to_zip(self, title: str, images: List[dict]) -> str:
        export_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
        os.makedirs(export_dir, exist_ok=True)
        zip_filename = f"article_{uuid.uuid4().hex[:8]}.zip"
        with zipfile.ZipFile(os.path.join(export_dir, zip_filename), 'w') as zf:
            for img in sorted(images, key=lambda x: x.get('index', 0)):
                url = img.get('url', '')
                if url.startswith('/static/generated/'):
                    filename = url.replace('/static/generated/', '')
                    file_path = os.path.join(self.output_dir, filename)
                    if os.path.exists(file_path):
                        zf.write(file_path, f"{img.get('index', 0):02d}_{img.get('scene_name', '')}.png")
        return f"/static/exports/{zip_filename}"
    
    def _get_chinese_font(self, size: int):
        """获取中文字体，优先使用系统中文字体"""
        from PIL import ImageFont
        font_paths = [
            "/System/Library/Fonts/PingFang.ttc",
            "/System/Library/Fonts/STHeiti Light.ttc",
            "/System/Library/Fonts/Hiragino Sans GB.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "C:/Windows/Fonts/msyh.ttc",
            "C:/Windows/Fonts/simsun.ttc",
        ]
        for fp in font_paths:
            if os.path.exists(fp):
                try:
                    return ImageFont.truetype(fp, size)
                except:
                    continue
        return ImageFont.load_default()
    
    def _wrap_text(self, text: str, font, max_width: int, draw) -> List[str]:
        """将文本按宽度自动换行"""
        lines = []
        if not text:
            return lines
        
        # 按换行符分割
        paragraphs = text.split('\n')
        for para in paragraphs:
            if not para.strip():
                continue
            
            current_line = ""
            for char in para:
                test_line = current_line + char
                bbox = draw.textbbox((0, 0), test_line, font=font)
                if bbox[2] - bbox[0] <= max_width:
                    current_line = test_line
                else:
                    if current_line:
                        lines.append(current_line)
                    current_line = char
            if current_line:
                lines.append(current_line)
        
        return lines
    
    def export_wechat_long(self, title: str, images: List[dict], mode: str = "images_only") -> str:
        """导出微信长图
        mode:
          - "images_only": 纯图片拼接
          - "with_title": 每张图上方显示该幕标题（scene_name）
          - "with_content": 每张图上方显示该幕标题 + 下方显示完整画面内容
        """
        from PIL import Image as PILImage, ImageDraw
        
        GAP = 12  # 图片间隔
        PADDING = 30  # 内容区域左右边距
        LINE_HEIGHT = 32  # 行高
        SCENE_TITLE_HEIGHT = 50  # 每幕标题高度
        
        # 加载所有图片（保持原尺寸）
        loaded_images = []
        sorted_imgs = sorted(images, key=lambda x: x.get('index', 0))
        
        for img in sorted_imgs:
            url = img.get('url', '')
            if url.startswith('/static/generated/'):
                file_path = os.path.join(self.output_dir, url.replace('/static/generated/', ''))
                if os.path.exists(file_path):
                    try:
                        pil_img = PILImage.open(file_path)
                        loaded_images.append({
                            "image": pil_img,
                            "content_summary": img.get("content_summary", ""),
                            "scene_name": img.get("scene_name", f"第{img.get('index', 0)}幕"),
                            "index": img.get("index", 0)
                        })
                    except:
                        pass
        
        if not loaded_images:
            return ""
        
        # 使用第一张图的宽度作为画布宽度
        canvas_width = loaded_images[0]["image"].size[0]
        
        # 获取字体
        scene_title_font = self._get_chinese_font(28)  # 每幕标题字体
        content_font = self._get_chinese_font(22)  # 内容字体
        
        # 创建临时画布用于计算文本换行
        temp_canvas = PILImage.new('RGB', (canvas_width, 100), color='#FFFFFF')
        temp_draw = ImageDraw.Draw(temp_canvas)
        
        # 计算每张图的标题高度和内容高度
        scene_title_heights = []
        content_heights = []
        content_lines_list = []
        
        for item in loaded_images:
            # 标题高度（with_title 和 with_content 模式都显示）
            if mode in ["with_title", "with_content"]:
                scene_title_heights.append(SCENE_TITLE_HEIGHT)
            else:
                scene_title_heights.append(0)
            
            # 内容高度（仅 with_content 模式）
            if mode == "with_content":
                content = item["content_summary"]
                if content:
                    lines = self._wrap_text(content, content_font, canvas_width - PADDING * 2, temp_draw)
                    content_lines_list.append(lines)
                    # 每行32px + 上下边距
                    height = len(lines) * LINE_HEIGHT + 30
                    content_heights.append(height)
                else:
                    content_lines_list.append([])
                    content_heights.append(0)
            else:
                content_heights.append(0)
                content_lines_list.append([])
        
        # 计算总高度
        total_height = 0
        for i, item in enumerate(loaded_images):
            total_height += scene_title_heights[i] + item["image"].size[1] + content_heights[i] + GAP
        total_height -= GAP  # 最后一张图不需要间隔
        
        # 创建画布
        canvas = PILImage.new('RGB', (canvas_width, total_height), color='#FFFFFF')
        draw = ImageDraw.Draw(canvas)
        
        y = 0
        
        # 绘制每张图（标题 + 图片 + 内容）
        for i, item in enumerate(loaded_images):
            pil_img = item["image"]
            scene_name = item["scene_name"]
            index = item["index"]
            
            # 1. 绘制该幕标题（居中，带序号）
            if mode in ["with_title", "with_content"]:
                draw.rectangle([0, y, canvas_width, y + SCENE_TITLE_HEIGHT], fill='#f0f0f0')
                title_text = f"【{index}】{scene_name}"
                draw.text((canvas_width // 2, y + SCENE_TITLE_HEIGHT // 2), title_text, font=scene_title_font, fill='#333333', anchor='mm')
                y += SCENE_TITLE_HEIGHT
            
            # 2. 粘贴图片
            canvas.paste(pil_img, (0, y))
            y += pil_img.size[1]
            
            # 3. 绘制画面内容（完整内容，自动换行，不省略）
            if mode == "with_content" and content_heights[i] > 0:
                draw.rectangle([0, y, canvas_width, y + content_heights[i]], fill='#fafafa')
                text_y = y + 15
                for line in content_lines_list[i]:
                    draw.text((PADDING, text_y), line, font=content_font, fill='#555555')
                    text_y += LINE_HEIGHT
                y += content_heights[i]
            
            # 4. 添加间隔（最后一张图不加）
            if i < len(loaded_images) - 1:
                y += GAP
            
            pil_img.close()
        
        # 保存
        export_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
        os.makedirs(export_dir, exist_ok=True)
        filename = f"wechat_{uuid.uuid4().hex[:8]}.png"
        canvas.save(os.path.join(export_dir, filename), 'PNG')
        
        return f"/static/exports/{filename}"
    
    def export_grid_comic(self, title: str, images: List[dict], layout: str = "2x2") -> str:
        """导出分格漫画 - 保持原图比例，高质量"""
        from PIL import Image, ImageDraw
        
        cols, rows = map(int, layout.split('x'))
        
        CELL_SIZE = 500  # 更大的格子
        GAP = 12
        TITLE_BAR = 70
        SCENE_BAR = 40
        
        WIDTH = cols * CELL_SIZE + (cols + 1) * GAP
        HEIGHT = rows * (CELL_SIZE + SCENE_BAR) + (rows + 1) * GAP + TITLE_BAR
        
        canvas = Image.new('RGB', (WIDTH, HEIGHT), color='#1a1a2e')
        draw = ImageDraw.Draw(canvas)
        
        title_font = self._get_chinese_font(32)
        scene_font = self._get_chinese_font(18)
        
        draw.text((WIDTH // 2, 35), title[:15], font=title_font, fill='#FFFFFF', anchor='mm')
        
        sorted_images = sorted(images, key=lambda x: x.get('index', 0))
        for idx, img in enumerate(sorted_images[:cols * rows]):
            row = idx // cols
            col = idx % cols
            x = GAP + col * (CELL_SIZE + GAP)
            y = TITLE_BAR + GAP + row * (CELL_SIZE + SCENE_BAR + GAP)
            
            draw.rectangle([x, y, x + CELL_SIZE, y + CELL_SIZE], fill='#2d2d44')
            
            url = img.get('url', '')
            if url.startswith('/static/generated/'):
                file_path = os.path.join(self.output_dir, url.replace('/static/generated/', ''))
                if os.path.exists(file_path):
                    try:
                        with Image.open(file_path) as pil_img:
                            img_w, img_h = pil_img.size
                            cell_inner = CELL_SIZE - 10
                            # 等比缩放，适应格子
                            scale = min(cell_inner / img_w, cell_inner / img_h)
                            new_w = int(img_w * scale)
                            new_h = int(img_h * scale)
                            resized = pil_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
                            # 居中粘贴
                            paste_x = x + (CELL_SIZE - new_w) // 2
                            paste_y = y + (CELL_SIZE - new_h) // 2
                            canvas.paste(resized, (paste_x, paste_y))
                    except:
                        pass
            
            scene_name = img.get('scene_name', f'#{idx + 1}')[:12]
            draw.text((x + CELL_SIZE // 2, y + CELL_SIZE + 20), scene_name, font=scene_font, fill='#CCCCCC', anchor='mm')
        
        # 保存
        export_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
        os.makedirs(export_dir, exist_ok=True)
        filename = f"comic_{uuid.uuid4().hex[:8]}.png"
        canvas.save(os.path.join(export_dir, filename), 'PNG')
        
        return f"/static/exports/{filename}"
    
    def export_xiaohongshu(self, title: str, images: List[dict]) -> str:
        """导出小红书笔记 - 保持原图比例，高质量"""
        from PIL import Image, ImageDraw
        
        WIDTH = 1080
        HEIGHT = 1440
        
        canvas = Image.new('RGB', (WIDTH, HEIGHT), color='#FFF5F5')
        draw = ImageDraw.Draw(canvas)
        
        title_font = self._get_chinese_font(36)
        tag_font = self._get_chinese_font(20)
        
        sorted_images = sorted(images, key=lambda x: x.get('index', 0))
        
        # 1. 主图区域 - 保持原图比例
        main_height = int(HEIGHT * 0.65)
        if sorted_images:
            url = sorted_images[0].get('url', '')
            if url.startswith('/static/generated/'):
                file_path = os.path.join(self.output_dir, url.replace('/static/generated/', ''))
                if os.path.exists(file_path):
                    try:
                        with Image.open(file_path) as pil_img:
                            img_w, img_h = pil_img.size
                            # 等比缩放，适应主图区域
                            scale = min(WIDTH / img_w, main_height / img_h)
                            new_w = int(img_w * scale)
                            new_h = int(img_h * scale)
                            resized = pil_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
                            # 居中粘贴
                            paste_x = (WIDTH - new_w) // 2
                            paste_y = (main_height - new_h) // 2
                            canvas.paste(resized, (paste_x, paste_y))
                    except:
                        pass
        
        # 标题气泡
        bubble_w, bubble_h = 350, 60
        bubble_x, bubble_y = WIDTH - bubble_w - 30, main_height - bubble_h - 30
        draw.rounded_rectangle([bubble_x, bubble_y, bubble_x + bubble_w, bubble_y + bubble_h], radius=15, fill='#FFFFFF')
        draw.text((bubble_x + bubble_w // 2, bubble_y + bubble_h // 2), title[:10], font=title_font, fill='#333333', anchor='mm')
        
        # 2. 小图预览条 - 保持原图比例
        preview_y = main_height + 30
        preview_h = 180
        thumb_w = 160
        gap = 25
        start_x = 60
        
        for idx, img in enumerate(sorted_images[1:6]):
            url = img.get('url', '')
            if url.startswith('/static/generated/'):
                file_path = os.path.join(self.output_dir, url.replace('/static/generated/', ''))
                if os.path.exists(file_path):
                    try:
                        with Image.open(file_path) as pil_img:
                            img_w, img_h = pil_img.size
                            # 等比缩放
                            scale = min(thumb_w / img_w, preview_h / img_h)
                            new_w = int(img_w * scale)
                            new_h = int(img_h * scale)
                            resized = pil_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
                            # 居中粘贴到缩略图位置
                            paste_x = start_x + idx * (thumb_w + gap) + (thumb_w - new_w) // 2
                            paste_y = preview_y + (preview_h - new_h) // 2
                            canvas.paste(resized, (paste_x, paste_y))
                    except:
                        pass
        
        # 3. 底部标签
        draw.text((WIDTH // 2, HEIGHT - 50), "#AI #AI", font=tag_font, fill='#FF6B6B', anchor='mm')
        
        # 保存
        export_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
        os.makedirs(export_dir, exist_ok=True)
        filename = f"xhs_{uuid.uuid4().hex[:8]}.png"
        canvas.save(os.path.join(export_dir, filename), 'PNG')
        
        return f"/static/exports/{filename}"
    
    def export_to_pdf(self, title: str, images: List[dict], content_summaries: List[str] = None) -> str:
        export_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
        os.makedirs(export_dir, exist_ok=True)
        pdf_filename = f"article_{uuid.uuid4().hex[:8]}.pdf"
        pdf_path = os.path.join(export_dir, pdf_filename)
        c = canvas.Canvas(pdf_path, pagesize=A4)
        width, height = A4
        
        try:
            for fp in ["/System/Library/Fonts/PingFang.ttc", "/System/Library/Fonts/STHeiti Light.ttc"]:
                if os.path.exists(fp):
                    pdfmetrics.registerFont(TTFont('Chinese', fp))
                    break
        except:
            pass
        
        font_name = 'Chinese' if 'Chinese' in pdfmetrics.getRegisteredFontNames() else 'Helvetica'
        c.setFont(font_name, 24)
        c.drawCentredString(width/2, height - 5*cm, title or "文字绘境")
        c.setFont(font_name, 12)
        c.drawCentredString(width/2, height - 6*cm, f"共 {len(images)} 张配图")
        c.showPage()
        
        for idx, img in enumerate(sorted(images, key=lambda x: x.get('index', 0))):
            url = img.get('url', '')
            if url.startswith('/static/generated/'):
                file_path = os.path.join(self.output_dir, url.replace('/static/generated/', ''))
                if os.path.exists(file_path):
                    try:
                        with Image.open(file_path) as pil_img:
                            iw, ih = pil_img.size
                        scale = min((width - 4*cm) / iw, (height - 10*cm) / ih)
                        dw, dh = iw * scale, ih * scale
                        c.setFont(font_name, 16)
                        c.drawCentredString(width/2, height - 2*cm, f"{img.get('index', idx+1)}. {img.get('scene_name', '')}")
                        c.drawImage(file_path, (width - dw) / 2, height - 3*cm - dh, width=dw, height=dh)
                        if img.get('content_summary'):
                            c.setFont(font_name, 9)
                            text_y = height - 3*cm - dh - 1*cm
                            for line in [img['content_summary'][i:i+55] for i in range(0, min(len(img['content_summary']), 330), 55)]:
                                if text_y > 1.5*cm:
                                    c.drawString(2*cm, text_y, line)
                                    text_y -= 0.45*cm
                        c.showPage()
                    except:
                        pass
        c.save()
        return f"/static/exports/{pdf_filename}"


article_illustrator_service = ArticleIllustratorService()
