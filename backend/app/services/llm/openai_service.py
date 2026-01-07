import json
import re
from typing import Any, Dict, Optional
from openai import AsyncOpenAI
from backend.app.config import settings
from backend.app.services.llm.base import LLMBase

class OpenAIService(LLMBase):
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.OPENAI_API_KEY
        print(f"[OpenAI Service] API Key configured: {bool(self.api_key)}")
        print(f"[OpenAI Service] Base URL: {settings.OPENAI_BASE_URL}")
        print(f"[OpenAI Service] Model: {settings.OPENAI_MODEL}")
        
        if self.api_key:
            self.client = AsyncOpenAI(
                api_key=self.api_key,
                base_url=settings.OPENAI_BASE_URL
            )
        else:
            self.client = None

    async def chat_completion(self, prompt: str, system_prompt: str = None) -> str:
        if not self.client:
            print("[OpenAI Service] No client configured, returning mock response")
            return "OpenAI API key not configured. Mock response: News processed."
        
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})
        
        try:
            response = await self.client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=messages,
                temperature=0.7,
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"[OpenAI Service] Chat completion error: {e}")
            raise

    async def json_completion(self, prompt: str, system_prompt: str = None) -> Dict[str, Any]:
        if not self.client:
            print("[OpenAI Service] No client configured, returning mock data")
            # 返回 Mock 数据用于开发
            return {
                "news_list": [
                    {
                        "id": 1,
                        "title": "OpenAI 发布 GPT-5 - 性能大幅提升",
                        "summary": "OpenAI 今日宣布推出新一代语言模型 GPT-5，在推理能力、代码生成和多模态理解方面实现了重大突破。",
                        "company": "OpenAI",
                        "tags": ["AI", "GPT", "大模型"],
                        "detail_type": "产品发布",
                        "key_points": ["推理能力提升10倍", "支持更长上下文", "多模态能力增强"]
                    },
                    {
                        "id": 2,
                        "title": "Google 推出 Gemini 2.0 Ultra",
                        "summary": "Google DeepMind 发布 Gemini 2.0 Ultra 版本，在多项基准测试中超越竞争对手。",
                        "company": "Google",
                        "tags": ["AI", "Gemini", "Google"],
                        "detail_type": "产品发布",
                        "key_points": ["多模态原生支持", "代码能力增强", "推理速度提升"]
                    },
                    {
                        "id": 3,
                        "title": "Claude 3.5 Opus 正式发布",
                        "summary": "Anthropic 发布 Claude 3.5 系列最强模型 Opus，在安全性和有用性之间取得更好平衡。",
                        "company": "Anthropic",
                        "tags": ["AI", "Claude", "安全"],
                        "detail_type": "产品发布",
                        "key_points": ["安全性提升", "长文本处理", "多语言支持"]
                    }
                ]
            }
        
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})
        
        try:
            print(f"[OpenAI Service] Sending request to {settings.OPENAI_MODEL}...")
            # 不使用 response_format 参数，因为某些 API 可能不支持
            response = await self.client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=messages,
                temperature=0.2,
            )
            content = response.choices[0].message.content
            print(f"[OpenAI Service] Raw response length: {len(content) if content else 0} chars")
            print(f"[OpenAI Service] Raw response preview: {content[:300] if content else 'None'}...")
            
            # 清理 Markdown 代码块标记
            cleaned_content = content if content else ""
            
            # 移除可能的 markdown 代码块
            if "```" in cleaned_content:
                print(f"[OpenAI Service] Detected markdown code block, extracting JSON...")
                # 尝试提取 JSON 内容 - 使用贪婪匹配获取最大的代码块
                json_match = re.search(r'```(?:json)?\s*\n?([\s\S]*?)\n?```', cleaned_content)
                if json_match:
                    cleaned_content = json_match.group(1)
                    print(f"[OpenAI Service] Extracted content length: {len(cleaned_content)}")
                else:
                    # 如果正则没匹配到，直接移除标记
                    cleaned_content = cleaned_content.replace("```json", "").replace("```", "")
            
            cleaned_content = cleaned_content.strip()
            print(f"[OpenAI Service] Cleaned content preview: {cleaned_content[:200]}...")
            
            try:
                result = json.loads(cleaned_content)
                news_count = len(result.get("news_list", []))
                print(f"[OpenAI Service] Parsed {news_count} news items")
                return result
            except json.JSONDecodeError as e:
                print(f"[OpenAI Service] JSON Decode Error: {e}")
                print(f"[OpenAI Service] Raw content: {content[:500]}...")
                # 尝试修复常见的 JSON 错误
                try:
                    # 尝试查找 JSON 对象
                    json_start = cleaned_content.find('{')
                    json_end = cleaned_content.rfind('}') + 1
                    if json_start >= 0 and json_end > json_start:
                        json_str = cleaned_content[json_start:json_end]
                        result = json.loads(json_str)
                        print(f"[OpenAI Service] Recovered JSON with {len(result.get('news_list', []))} items")
                        return result
                except:
                    pass
                return {"news_list": []}
                
        except Exception as e:
            print(f"[OpenAI Service] API Error: {e}")
            # 返回 Mock 数据作为降级方案
            return {
                "news_list": [
                    {
                        "id": 1,
                        "title": "API 调用失败 - 使用示例数据",
                        "summary": f"API 调用出错: {str(e)[:100]}",
                        "company": "示例",
                        "tags": ["示例"],
                        "detail_type": "系统通知",
                        "key_points": ["请检查 API 配置"]
                    }
                ]
            }

openai_service = OpenAIService()
