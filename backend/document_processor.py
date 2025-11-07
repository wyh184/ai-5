from typing import List, Dict, Any, Optional
from datetime import datetime
import pymupdf as fitz  # PyMuPDF
# 暂时注释sentence_transformers，等安装完成后取消注释
# from sentence_transformers import SentenceTransformer
from qdrant_client import QdrantClient
from qdrant_client.http.models import PointStruct, VectorParams
import numpy as np
from sqlalchemy.orm import Session
from models import DocumentChunk, Document  # 从models.py导入数据库模型

class RelevantChunk:
    """相关文档块的模型"""
    def __init__(self, text: str, source: str, score: float, document_id: int):
        self.text = text
        self.source = source
        self.score = score
        self.document_id = document_id

class DocumentProcessor:
    """文档处理器类，用于PDF处理和文档查询"""
    
    def __init__(self):
        # 使用简单的Python内置文本分割方法
        self.chunk_size = 1000
        self.chunk_overlap = 200
        self.separators = ["\n\n", "\n", " ", ""]
        
        # 暂时不使用SentenceTransformer，使用模拟嵌入方法
        # self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        
        # 初始化Qdrant客户端 (使用内存存储，生产环境应使用实际的Qdrant实例)
        self.qdrant_client = QdrantClient(location=":memory:")
        
        # 创建集合（如果不存在）
        try:
            self.qdrant_client.create_collection(
                collection_name="documents",
                vectors_config=VectorParams(size=384, distance="Cosine")
            )
        except Exception as e:
            print(f"集合已存在或创建失败: {e}")
    
    def extract_text_from_pdf(self, file_path: str) -> str:
        """从PDF文件中提取文本"""
        try:
            doc = fitz.open(file_path)
            text = ""
            
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                text += page.get_text() + "\n"
            
            doc.close()
            return text
        except Exception as e:
            print(f"PDF文本提取失败: {e}")
            return ""
    
    def split_text(self, text: str) -> List[str]:
        """自定义文本分割函数，模拟RecursiveCharacterTextSplitter的功能"""
        chunks = []
        start = 0
        text_length = len(text)
        
        while start < text_length:
            # 计算当前块的结束位置
            end = min(start + self.chunk_size, text_length)
            
            # 尝试在分隔符处分割
            chunk_text = text[start:end]
            
            # 找到最适合的分隔符位置
            best_split = end
            for sep in self.separators:
                last_sep = chunk_text.rfind(sep)
                if last_sep > 0:
                    best_split = start + last_sep + len(sep)
                    break
            
            # 如果找不到合适的分隔符，就按固定长度分割
            if best_split == end:
                best_split = end
            
            chunks.append(text[start:best_split])
            
            # 设置下一个块的开始位置（考虑重叠）
            start = best_split - self.chunk_overlap
            if start < 0:
                start = 0
        
        return chunks
        
    def _generate_embedding(self, text: str) -> List[float]:
        """模拟生成文本的嵌入向量（暂时替代SentenceTransformer）"""
        # 生成一个简单的模拟向量
        import hashlib
        # 使用文本的哈希值生成一个384维的模拟向量
        hash_value = int(hashlib.sha256(text.encode()).hexdigest(), 16)
        vector = []
        for i in range(384):
            vector.append(((hash_value >> (i % 32)) & 0xFF) / 255.0)
        return vector
    
    def process_pdf(self, file_path: str, document_id: int, db: Session) -> List[DocumentChunk]:
        """处理PDF文件并返回文档块列表"""
        try:
            # 1. 使用PyMuPDF提取文本
            extracted_text = self.extract_text_from_pdf(file_path)
            
            if not extracted_text:
                raise ValueError("无法从PDF中提取文本")
            
            # 2. 使用自定义文本分割函数
            chunks = self.split_text(extracted_text)
            
            # 3. 生成向量并存储到数据库和Qdrant
            document_chunks = []
            for i, chunk_text in enumerate(chunks):
                # 生成向量
                embedding = self._generate_embedding(chunk_text)
                
                # 创建数据库记录
                chunk = DocumentChunk(
                    document_id=document_id,
                    chunk_index=i,
                    chunk_text=chunk_text,
                    embedding_vector=embedding
                )
                
                db.add(chunk)
                document_chunks.append(chunk)
                
                # 存储到Qdrant
                point = PointStruct(
                    id=f"{document_id}_{i}",
                    vector=embedding,
                    payload={
                        "document_id": document_id,
                        "chunk_index": i,
                        "text": chunk_text
                    }
                )
                
                self.qdrant_client.upsert(
                    collection_name="documents",
                    points=[point]
                )
            
            # 提交数据库更改
            db.commit()
            
            print(f"成功处理PDF，生成了 {len(document_chunks)} 个文档块")
            return document_chunks
            
        except Exception as e:
            print(f"PDF处理失败: {e}")
            db.rollback()
            raise
    
    def query_documents(self, question: str, project_id: str, db: Session, top_k: int = 5) -> List[RelevantChunk]:
        """查询文档获取相关信息"""
        try:
            # 1. 将问题向量化
            query_vector = self._generate_embedding(question)
            
            # 2. 在Qdrant中检索相关文档块
            search_result = self.qdrant_client.search(
                collection_name="documents",
                query_vector=query_vector,
                limit=top_k,
                with_payload=True
            )
            
            # 3. 获取相关文档信息并格式化结果
            relevant_chunks = []
            for result in search_result:
                if result.payload:
                    # 获取文档信息
                    document_id = result.payload.get("document_id")
                    chunk_text = result.payload.get("text", "")
                    chunk_index = result.payload.get("chunk_index", 0)
                    
                    # 获取文档名称作为来源
                    document = db.query(Document).filter(Document.id == document_id).first()
                    source = document.filename if document else f"文档 {document_id}"
                    
                    relevant_chunk = RelevantChunk(
                        text=chunk_text,
                        source=source,
                        score=result.score,
                        document_id=document_id
                    )
                    relevant_chunks.append(relevant_chunk)
            
            print(f"查询完成，找到 {len(relevant_chunks)} 个相关文档块")
            return relevant_chunks
            
        except Exception as e:
            print(f"文档查询失败: {e}")
            raise

# 示例用法
def main():
    processor = DocumentProcessor()
    print("DocumentProcessor 初始化成功")

if __name__ == "__main__":
    main()