"""测试WritingAssistant类的功能"""
from writing_assistant import WritingAssistant

def test_outline_generation():
    """测试大纲生成功能"""
    print("\n===== 测试大纲生成功能 =====")
    assistant = WritingAssistant()
    
    # 测试用例1：基本大纲生成
    topic = "人工智能在医疗诊断中的应用"
    field = "计算机科学"
    print(f"\n测试主题: {topic}, 领域: {field}")
    
    # 由于可能没有OpenAI API密钥，应该会使用模拟响应
    outline = assistant.generate_outline(topic, field)
    print("\n生成的大纲:")
    if isinstance(outline, dict):
        print(f"标题: {outline.get('title')}")
        print("大纲结构:")
        for section, subsections in outline.get('outline', {}).items():
            print(f"  - {section}:")
            for item in subsections:
                print(f"    * {item}")
    else:
        print(outline)

def test_academic_rewrite():
    """测试学术改写功能"""
    print("\n===== 测试学术改写功能 =====")
    assistant = WritingAssistant()
    
    # 测试用例1：简单文本改写
    original_text = "AI在看病方面很厉害，能帮助医生更快找到问题。"
    print(f"\n原始文本: {original_text}")
    
    rewritten_text = assistant.academic_rewrite(original_text)
    print(f"\n改写后的文本: {rewritten_text}")

def test_citation_generation():
    """测试引用生成功能"""
    print("\n===== 测试引用生成功能 =====")
    assistant = WritingAssistant()
    
    # 测试用例1：简单引用生成
    text = "这是一段需要引用的重要内容"
    document_info = {
        "title": "人工智能研究综述",
        "author": "张三",
        "year": "2024",
        "source": "计算机学报"
    }
    
    print(f"\n引用文本: {text}")
    print(f"文献信息: {document_info}")
    
    citation = assistant.generate_citation(text, document_info)
    print(f"\n生成的引用: {citation}")

def test_plagiarism_check():
    """测试抄袭检查功能"""
    print("\n===== 测试抄袭检查功能 =====")
    assistant = WritingAssistant()
    
    # 测试用例1：简单抄袭检查
    text = "人工智能是计算机科学的一个分支，它试图理解智能的本质，并生产出一种新的能以人类智能相似的方式做出反应的智能机器。"
    
    print(f"\n检查文本: {text}")
    
    result = assistant.check_plagiarism(text)
    print(f"\n抄袭检查结果: {result}")

def main():
    """运行所有测试"""
    print("开始测试WritingAssistant类...")
    
    # 运行所有测试
    test_outline_generation()
    test_academic_rewrite()
    test_citation_generation()
    test_plagiarism_check()
    
    print("\n所有测试完成！")

if __name__ == "__main__":
    main()