from abc import ABC, abstractmethod
from typing import Any, Dict

class LLMBase(ABC):
    @abstractmethod
    async def chat_completion(self, prompt: str, system_prompt: str = None) -> str:
        pass
    
    @abstractmethod
    async def json_completion(self, prompt: str, system_prompt: str = None) -> Dict[str, Any]:
        pass
