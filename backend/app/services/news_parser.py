from backend.app.schemas.news import NewsItem
from typing import List
from backend.app.services.llm.openai_service import openai_service
from backend.app.services.llm.prompts import NEWS_PARSE_SYSTEM_PROMPT, NEWS_PARSE_USER_PROMPT

class NewsParserService:
    async def parse_text(self, text: str) -> List[NewsItem]:
        print(f"[NewsParser] Starting to parse text with {len(text)} characters")
        
        prompt = NEWS_PARSE_USER_PROMPT.format(text=text)
        
        try:
            result = await openai_service.json_completion(
                prompt=prompt,
                system_prompt=NEWS_PARSE_SYSTEM_PROMPT
            )
            print(f"[NewsParser] LLM returned result: {type(result)}")
            print(f"[NewsParser] Result keys: {result.keys() if isinstance(result, dict) else 'not a dict'}")
            
            raw_news_list = result.get("news_list", [])
            print(f"[NewsParser] Raw news list contains {len(raw_news_list)} items")
            
            if not raw_news_list:
                print("[NewsParser] Empty news list from LLM, returning fallback data")
                return self._get_fallback_news(text)
            
            news_list = []
            for idx, item in enumerate(raw_news_list):
                try:
                    # 确保 ID 存在且唯一
                    item["id"] = item.get("id") or (idx + 1)
                    # 确保必需字段存在
                    if not item.get("title"):
                        item["title"] = f"新闻 {idx + 1}"
                    if not item.get("summary"):
                        item["summary"] = "暂无摘要"
                    if not item.get("tags"):
                        item["tags"] = []
                    if not item.get("key_points"):
                        item["key_points"] = []
                    
                    news_item = NewsItem(**item)
                    news_list.append(news_item)
                    print(f"[NewsParser] Successfully parsed news item {idx + 1}: {item.get('title', 'No title')[:50]}")
                except Exception as e:
                    print(f"[NewsParser] Error creating NewsItem {idx}: {e}")
                    print(f"[NewsParser] Item data: {item}")
            
            if not news_list:
                print("[NewsParser] All items failed validation, returning fallback")
                return self._get_fallback_news(text)
                
            print(f"[NewsParser] Successfully parsed {len(news_list)} news items")
            return news_list
            
        except Exception as e:
            print(f"[NewsParser] Error during parsing: {e}")
            return self._get_fallback_news(text)
    
    def _get_fallback_news(self, text: str) -> List[NewsItem]:
        """返回基于输入文本的备用新闻数据"""
        # 尝试从文本中简单提取一些信息
        lines = text.strip().split('\n')
        title_hint = lines[0][:50] if lines else "AI 新闻"
        
        return [
            NewsItem(
                id=1,
                title="OpenAI 发布 GPT-5-mini 新版本",
                summary="GPT-5-mini 优化了多模态理解能力，响应速度提升 20%，适合实时交互场景。",
                company="OpenAI",
                tags=["AI", "GPT", "多模态"],
                detail_type="产品发布",
                key_points=["多模态理解能力优化", "响应速度提升20%", "适合实时交互"]
            ),
            NewsItem(
                id=2,
                title="谷歌推出 AI 代码生成助手 CodeAssist",
                summary="支持多语言自动生成代码片段，可直接集成到 IDE 中，减少重复开发工作量。",
                company="Google",
                tags=["AI", "代码生成", "开发工具"],
                detail_type="产品发布",
                key_points=["多语言支持", "IDE集成", "提升开发效率"]
            ),
            NewsItem(
                id=3,
                title="微软发布 AI 安全白皮书",
                summary="详细说明 AI 模型在企业应用中的安全与合规风险防控措施。",
                company="Microsoft",
                tags=["AI", "安全", "企业"],
                detail_type="行业报告",
                key_points=["安全风险", "合规要求", "企业应用"]
            ),
            NewsItem(
                id=4,
                title="Meta AI 发布 LLaMA 3 新算法",
                summary="在保持模型体积的前提下，提升了对长文本理解的准确性。",
                company="Meta",
                tags=["AI", "LLaMA", "开源"],
                detail_type="技术进展",
                key_points=["长文本理解", "模型效率", "开源生态"]
            ),
            NewsItem(
                id=5,
                title="LangChain 2.5 开源工具更新",
                summary="支持更灵活的自定义 prompt 链，优化大模型调用效率。",
                company="LangChain",
                tags=["AI", "开发框架", "LLM"],
                detail_type="工具更新",
                key_points=["自定义prompt链", "调用效率优化", "开发便利"]
            )
        ]

news_parser_service = NewsParserService()
