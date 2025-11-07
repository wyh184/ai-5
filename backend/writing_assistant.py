from typing import Dict, Any
import openai
import os
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

class WritingAssistant:
    """写作助手类，提供论文大纲生成和学术文本改写功能"""
    
    def __init__(self):
        # 初始化OpenAI客户端
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        if self.api_key:
            openai.api_key = self.api_key
        else:
            print("警告: 未设置OPENAI_API_KEY环境变量")
        
        # 支持的模型列表
        self.supported_models = ["gpt-4o", "gpt-3.5-turbo", "gpt-4"]
        self.default_model = "gpt-3.5-turbo"
    
    def llm_invoke(self, prompt: str, model: str = None) -> Any:
        """调用大语言模型"""
        try:
            # 如果未提供模型，使用默认模型
            if model is None:
                model = self.default_model
            
            # 验证模型是否支持
            if model not in self.supported_models:
                raise ValueError(f"不支持的模型: {model}. 支持的模型: {', '.join(self.supported_models)}")
            
            # 调用OpenAI API
            response = openai.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "你是一位专业的学术写作助手，擅长论文写作和学术表达。"},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=2000,
                temperature=0.7,
                response_format={"type": "json_object"} if "generate_outline" in prompt else None
            )
            
            # 返回响应内容
            if response.choices and response.choices[0].message.content:
                # 对于大纲生成，尝试解析为JSON
                if "generate_outline" in prompt:
                    try:
                        import json
                        return json.loads(response.choices[0].message.content)
                    except json.JSONDecodeError:
                        # 如果不是有效的JSON，返回原始文本
                        return response.choices[0].message.content
                else:
                    return response.choices[0].message.content
            
            return {"error": "未获取到有效响应"}
            
        except Exception as e:
            print(f"LLM调用失败: {e}")
            # 由于API可能不可用，返回模拟响应
            return self._generate_mock_response(prompt)
    
    def _generate_mock_response(self, prompt: str) -> Any:
        """生成模拟响应，当API不可用时使用"""
        if "生成详细大纲" in prompt:
            # 提取主题和领域
            topic_start = prompt.find('"')