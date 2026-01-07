from fastapi import APIRouter, HTTPException
from typing import List
import json
import os
import uuid
from datetime import datetime
from backend.app.schemas.history import HistoryItem, HistoryListResponse, CreateHistoryRequest
from backend.app.config import settings

router = APIRouter()

HISTORY_FILE = os.path.join(settings.LOCAL_STORAGE_PATH, "history", "history.json")

def ensure_history_file():
    os.makedirs(os.path.dirname(HISTORY_FILE), exist_ok=True)
    if not os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'w') as f:
            json.dump([], f)

def load_history() -> List[dict]:
    ensure_history_file()
    with open(HISTORY_FILE, 'r') as f:
        return json.load(f)

def save_history(data: List[dict]):
    ensure_history_file()
    with open(HISTORY_FILE, 'w') as f:
        json.dump(data, f, ensure_ascii=False, indent=2, default=str)

@router.get("", response_model=HistoryListResponse)
async def get_history(page: int = 1, page_size: int = 20):
    """获取历史记录列表"""
    history = load_history()
    # 按创建时间倒序
    history.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    
    total = len(history)
    start = (page - 1) * page_size
    end = start + page_size
    items = history[start:end]
    
    return HistoryListResponse(
        items=[HistoryItem(**item) for item in items],
        total=total,
        page=page,
        page_size=page_size
    )

@router.post("", response_model=HistoryItem)
async def create_history(request: CreateHistoryRequest):
    """创建历史记录"""
    history = load_history()
    
    new_item = {
        "id": str(uuid.uuid4()),
        "title": request.title,
        "type": request.type,
        "news_count": request.news_count,
        "image_count": request.image_count,
        "template_id": request.template_id,
        "template_name": request.template_name,
        "style_name": request.style_name,
        "article_type": request.article_type,
        "created_at": datetime.now().isoformat(),
        "thumbnail_url": request.thumbnail_url,
        "images": request.images,
        "status": "completed"
    }
    
    history.append(new_item)
    save_history(history)
    
    return HistoryItem(**new_item)

@router.get("/{history_id}", response_model=HistoryItem)
async def get_history_item(history_id: str):
    """获取单条历史记录"""
    history = load_history()
    for item in history:
        if item.get('id') == history_id:
            return HistoryItem(**item)
    raise HTTPException(status_code=404, detail="History not found")

@router.delete("/{history_id}")
async def delete_history(history_id: str):
    """删除历史记录"""
    history = load_history()
    history = [item for item in history if item.get('id') != history_id]
    save_history(history)
    return {"message": "Deleted"}

@router.delete("")
async def clear_history():
    """清空所有历史记录"""
    save_history([])
    return {"message": "All history cleared"}
