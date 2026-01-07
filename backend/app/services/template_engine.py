import json
import os
import uuid
from typing import List, Optional
from backend.app.schemas.template import Template
from backend.app.config import settings

class TemplateEngineService:
    def __init__(self):
        # 模板数据存储路径
        self.templates_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "templates")
        self.templates_file = os.path.join(self.templates_dir, "templates.json")
        self._ensure_directories()
        self._init_default_templates()
    
    def _ensure_directories(self):
        """确保模板目录存在"""
        os.makedirs(self.templates_dir, exist_ok=True)
        thumbnails_dir = os.path.join(self.templates_dir, "thumbnails")
        os.makedirs(thumbnails_dir, exist_ok=True)
    
    def _init_default_templates(self):
        """初始化模板文件（如果不存在）"""
        if not os.path.exists(self.templates_file):
            # 初始化空模板列表，用户可通过 API 创建自定义模板
            self._save_templates([])
    
    def _load_templates(self) -> List[dict]:
        """从文件加载模板数据"""
        try:
            if os.path.exists(self.templates_file):
                with open(self.templates_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
        except Exception as e:
            print(f"Error loading templates: {e}")
        return []
    
    def _save_templates(self, templates: List[dict]):
        """保存模板数据到文件"""
        try:
            with open(self.templates_file, 'w', encoding='utf-8') as f:
                json.dump(templates, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"Error saving templates: {e}")
    
    async def get_templates(self) -> List[Template]:
        """获取所有模板"""
        templates_data = self._load_templates()
        return [Template(**t) for t in templates_data]

    async def get_template(self, template_id: str) -> Optional[Template]:
        """获取单个模板"""
        templates = await self.get_templates()
        for t in templates:
            if t.id == template_id:
                return t
        return None
    
    async def create_template(self, name: str, description: str, thumbnail_url: str, style_config: dict) -> Template:
        """创建新模板"""
        templates_data = self._load_templates()
        
        # 生成唯一ID
        template_id = f"custom_{uuid.uuid4().hex[:8]}"
        
        new_template = {
            "id": template_id,
            "name": name,
            "description": description,
            "thumbnail_url": thumbnail_url,
            "style_config": style_config
        }
        
        templates_data.append(new_template)
        self._save_templates(templates_data)
        
        return Template(**new_template)
    
    async def update_template(self, template_id: str, name: str = None, description: str = None, 
                             thumbnail_url: str = None, style_config: dict = None) -> Optional[Template]:
        """更新模板"""
        templates_data = self._load_templates()
        
        for i, t in enumerate(templates_data):
            if t["id"] == template_id:
                if name:
                    t["name"] = name
                if description:
                    t["description"] = description
                if thumbnail_url:
                    t["thumbnail_url"] = thumbnail_url
                if style_config:
                    t["style_config"] = style_config
                templates_data[i] = t
                self._save_templates(templates_data)
                return Template(**t)
        
        return None
    
    async def delete_template(self, template_id: str) -> bool:
        """删除模板"""
        templates_data = self._load_templates()
        original_length = len(templates_data)
        templates_data = [t for t in templates_data if t["id"] != template_id]
        
        if len(templates_data) < original_length:
            self._save_templates(templates_data)
            return True
        return False

template_engine_service = TemplateEngineService()
