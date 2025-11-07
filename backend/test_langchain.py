import langchain
print(f"Langchain版本: {langchain.__version__}")

# 检查langchain的模块结构
print("\nLangchain的顶级模块:")
import pkgutil
for importer, modname, ispkg in pkgutil.iter_modules(langchain.__path__):
    print(f"  - {modname}")

# 尝试直接导入text_splitter
print("\n尝试导入text_splitter...")
try:
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    print("成功导入 RecursiveCharacterTextSplitter!")
except ImportError as e:
    print(f"导入错误: {e}")
    # 尝试查找正确的导入路径
    print("\n尝试查找正确的导入路径...")
    try:
        from langchain_core.text_splitter import RecursiveCharacterTextSplitter
        print("在 langchain_core.text_splitter 中找到 RecursiveCharacterTextSplitter!")
    except ImportError:
        print("在 langchain_core 中也找不到")
    
    try:
        from langchain.text_splitter.base import RecursiveCharacterTextSplitter
        print("在 langchain.text_splitter.base 中找到 RecursiveCharacterTextSplitter!")
    except ImportError:
        print("在 langchain.text_splitter.base 中也找不到")