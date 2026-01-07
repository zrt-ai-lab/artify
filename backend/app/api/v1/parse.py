from fastapi import APIRouter, HTTPException
from backend.app.schemas.parse import ParseRequest, ParseResponse
from backend.app.services.news_parser import news_parser_service

router = APIRouter()

@router.post("/parse", response_model=ParseResponse)
async def parse_news_text(request: ParseRequest):
    """
    Step 2: LLM 解析整理
    将用户输入的混乱文本解析为结构化新闻数据
    """
    print(f"[Parse API] Received request with text length: {len(request.text)}")
    
    try:
        news_list = await news_parser_service.parse_text(request.text)
        print(f"[Parse API] Parser returned {len(news_list)} items")
        return ParseResponse(news_list=news_list)
    except Exception as e:
        print(f"[Parse API] Exception caught: {e}")
        raise HTTPException(status_code=500, detail=str(e))
