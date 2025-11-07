from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from pydantic_settings import BaseSettings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from datetime import datetime, timedelta
import uvicorn
import os
from dotenv import load_dotenv
from typing import List, Optional, Dict, Any
from passlib.context import CryptContext
from jose import JWTError, jwt
import tempfile
from document_processor import DocumentProcessor, RelevantChunk
from writing_assistant import WritingAssistant
from models import Base, User, Project, Document, DocumentChunk, ProjectContent, Citation

# 加载环境变量
load_dotenv()

# 配置管理
class Settings(BaseSettings):
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://admin:password@localhost:5432/example_db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-here-please-change-in-production")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    class Config:
        env_file = ".env"

settings = Settings()

# 密码哈希上下文
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# 数据库配置
engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# Base已从models.py导入

# 依赖项 - 获取数据库会话
def get_db():
    try:
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()
    except Exception as e:
        print(f"数据库会话创建失败: {e}")
        # 返回None，后续在API中处理
        yield None

# 密码处理工具函数
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

# JWT处理工具函数
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        return None

# 创建文档处理器实例
document_processor = DocumentProcessor()

# 创建写作助手实例
writing_assistant = WritingAssistant()

# 创建FastAPI应用实例
app = FastAPI(
    title="AI论文助手 API",
    description="为AI论文助手前端提供数据服务",
    version="1.0.0"
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中应该设置具体的前端地址
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 认证依赖函数
async def get_current_user(request: Request, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="无效的认证格式，请使用Bearer Token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = auth_header.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="无效的认证凭据",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id: int = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="无效的用户ID",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=404,
            detail="用户不存在",
        )
    
    return user

# 数据库模型
# 数据库模型已在models.py中定义，这里不再重复定义

# 尝试创建数据库表，添加错误处理
try:
    Base.metadata.create_all(bind=engine)
    print("数据库表创建成功")
except Exception as e:
    print(f"警告: 无法创建数据库表: {e}")
    print("服务将继续运行，但数据库功能可能受限")

# Pydantic模型（用于API响应和请求）
class UserBase(BaseModel):
    email: str
    username: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    user_id: int
    token: str

class User(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class ProjectBase(BaseModel):
    title: str
    description: str
    status: str = "active"

class ProjectCreate(ProjectBase):
    user_id: int

class Project(ProjectBase):
    id: int
    user_id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class DocumentBase(BaseModel):
    filename: str
    file_path: str
    file_size: int

class DocumentCreate(DocumentBase):
    project_id: int

class Document(DocumentBase):
    id: int
    project_id: int
    uploaded_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class ProjectContentBase(BaseModel):
    section_type: str
    content: str

class ProjectContentCreate(ProjectContentBase):
    project_id: int

class ProjectContent(ProjectContentBase):
    id: int
    project_id: int
    version: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

# 兼容前端的论文模型
class Paper(BaseModel):
    id: str
    title: str
    content: str
    created_at: str
    updated_at: str
    
    @classmethod
    def from_project(cls, project: Project) -> 'Paper':
        return cls(
            id=str(project.id),
            title=project.title,
            content=project.description or "",
            created_at=project.created_at.isoformat(),
            updated_at=project.created_at.isoformat()
        )

# 健康检查端点
@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "服务运行正常"}

# API端点 - 用户相关
@app.post("/api/auth/register", response_model=TokenResponse)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    # 检查用户是否已存在
    try:
        db_user = db.query(User).filter(User.email == user.email).first()
        if db_user:
            raise HTTPException(status_code=400, detail="该邮箱已被注册")
        
        # 创建新用户
        db_user = User(
            email=user.email, 
            username=user.username,
            password_hash=get_password_hash(user.password)
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        # 创建访问令牌
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(db_user.id)},
            expires_delta=access_token_expires
        )
        
        return TokenResponse(user_id=db_user.id, token=access_token)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 查找用户
        user = db.query(User).filter(User.email == login_data.email).first()
        if not user or not verify_password(login_data.password, user.password_hash):
            raise HTTPException(
                status_code=401,
                detail="邮箱或密码错误",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # 创建访问令牌
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(user.id)},
            expires_delta=access_token_expires
        )
        
        return TokenResponse(user_id=user.id, token=access_token)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_user = db.query(User).filter(User.id == user_id).first()
        if db_user is None:
            raise HTTPException(status_code=404, detail="用户不存在")
        return db_user
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# API端点 - 项目相关
@app.post("/api/projects")
async def create_project(
    title: str,
    description: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_project = Project(
            user_id=current_user.id,
            title=title,
            description=description,
            status="active"
        )
        db.add(db_project)
        db.commit()
        db.refresh(db_project)
        return {"project_id": db_project.id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/projects")
async def get_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        projects = db.query(Project).filter(Project.user_id == current_user.id).all()
        return [
            {
                "project_id": project.id,
                "title": project.title,
                "status": project.status,
                "updated_at": project.created_at
            }
            for project in projects
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/projects/{project_id}", response_model=Project)
async def get_project(project_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_project = db.query(Project).filter(Project.id == project_id).first()
        if db_project is None:
            raise HTTPException(status_code=404, detail="项目不存在")
        return db_project
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/projects/{project_id}")
async def update_project(
    project_id: int,
    title: Optional[str] = None,
    description: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_project = db.query(Project).filter(
            Project.id == project_id,
            Project.user_id == current_user.id
        ).first()
        
        if db_project is None:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        # 更新提供的字段
        if title is not None:
            db_project.title = title
        if description is not None:
            db_project.description = description
        if status is not None:
            db_project.status = status
        
        db.commit()
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/projects/{project_id}")
async def delete_project(project_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_project = db.query(Project).filter(Project.id == project_id).first()
        if db_project is None:
            raise HTTPException(status_code=404, detail="项目不存在")
        
        db.delete(db_project)
        db.commit()
        return {"message": "项目删除成功"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

# API端点 - 文献管理
@app.post("/api/projects/{id}/documents")
async def upload_documents(
    id: int,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 验证项目所有权
        project = db.query(Project).filter(
            Project.id == id,
            Project.user_id == current_user.id
        ).first()
        
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        # 创建上传目录
        upload_dir = os.path.join("uploads", str(id))
        os.makedirs(upload_dir, exist_ok=True)
        
        uploaded_documents = []
        for file in files:
            # 生成文件名
            timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
            file_extension = os.path.splitext(file.filename)[1]
            file_name = f"{timestamp}{file_extension}"
            
            # 保存文件
            file_path = os.path.join(upload_dir, file_name)
            with open(file_path, "wb") as buffer:
                content = await file.read()
                buffer.write(content)
                file_size = len(content)
            
            # 创建文档记录
            document = Document(
                project_id=id,
                filename=file.filename,
                file_path=file_path,
                file_size=file_size
            )
            db.add(document)
            db.commit()
            db.refresh(document)
            
            # 处理PDF文件
            if file_extension.lower() == ".pdf":
                try:
                    # 使用DocumentProcessor处理PDF
                    document_processor.process_pdf(file_path, document.id, db)
                    print(f"成功处理PDF文档: {file.filename}")
                except Exception as e:
                    print(f"处理PDF文档失败 {file.filename}: {e}")
                    # 不中断上传流程，只记录错误
            
            uploaded_documents.append({
                "id": document.id,
                "filename": document.filename,
                "file_path": document.file_path,
                "file_size": document.file_size,
                "uploaded_at": document.uploaded_at
            })
        
        return {"message": "文件上传成功", "documents": uploaded_documents}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/projects/{id}/documents")
async def get_project_documents(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 验证项目所有权
        project = db.query(Project).filter(
            Project.id == id,
            Project.user_id == current_user.id
        ).first()
        
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        documents = db.query(Document).filter(Document.project_id == id).all()
        
        return [
            {
                "document_id": doc.id,
                "filename": doc.filename,
                "uploaded_at": doc.uploaded_at
            }
            for doc in documents
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]

@app.post("/api/documents/{id}/summarize")
async def summarize_document(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 获取文档并验证所有权
        document = db.query(Document).join(Project).filter(
            Document.id == id,
            Project.user_id == current_user.id
        ).first()
        
        if not document:
            raise HTTPException(status_code=404, detail="文档不存在或无权访问")
        
        # 获取文档块
        chunks = db.query(DocumentChunk).filter(DocumentChunk.document_id == id).all()
        
        if chunks:
            # 简单拼接前几个块作为摘要
            content_preview = " ".join([chunk.chunk_text[:500] for chunk in chunks[:3]])
            summary = f"这是文档 '{document.filename}' 的摘要。文档包含 {len(chunks)} 个内容块。\n\n预览: {content_preview}..."
        else:
            summary = f"文档 '{document.filename}' 尚未处理，暂无摘要内容。"
        
        return {
            "document_id": id,
            "filename": document.filename,
            "summary": summary
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/projects/{project_id}/query", response_model=QueryResponse)
async def query_documents(
    project_id: int,
    request: QueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """查询项目文档获取相关信息"""
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 验证项目存在且属于当前用户
        project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        # 使用DocumentProcessor查询相关文档
        relevant_chunks = document_processor.query_documents(
            request.question, 
            str(project_id), 
            db,
            top_k=5
        )
        
        # 生成答案
        context = " ".join([chunk.text for chunk in relevant_chunks])
        answer = f"基于查询 '{request.question}'，从文档中找到以下相关信息：\n\n{context[:1000]}...\n\n(注：这是简化版答案生成，实际应用中应使用LLM生成更连贯的回答)"
        
        # 格式化来源信息
        sources = [
            {
                "document_id": chunk.document_id,
                "source": chunk.source,
                "relevance_score": chunk.score,
                "text_preview": chunk.text[:200] + "..."
            }
            for chunk in relevant_chunks
        ]
        
        return QueryResponse(answer=answer, sources=sources)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询过程中出错: {str(e)}")

@app.get("/api/documents/{document_id}", response_model=Document)
async def get_document(document_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_document = db.query(Document).filter(Document.id == document_id).first()
        if db_document is None:
            raise HTTPException(status_code=404, detail="文档不存在")
        return db_document
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/documents/{document_id}")
async def delete_document(document_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        db_document = db.query(Document).filter(Document.id == document_id).first()
        if db_document is None:
            raise HTTPException(status_code=404, detail="文档不存在")
        
        db.delete(db_document)
        db.commit()
        return {"message": "文档删除成功"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

# API端点 - 项目内容相关
@app.post("/api/project-contents", response_model=ProjectContent)
async def create_project_content(content: ProjectContentCreate, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 检查是否已存在该类型的内容
        existing = db.query(ProjectContent).filter(
            ProjectContent.project_id == content.project_id,
            ProjectContent.section_type == content.section_type
        ).order_by(ProjectContent.version.desc()).first()
        
        version = existing.version + 1 if existing else 1
        
        db_content = ProjectContent(
            project_id=content.project_id,
            section_type=content.section_type,
            content=content.content,
            version=version
        )
        
        db.add(db_content)
        db.commit()
        db.refresh(db_content)
        return db_content
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/project-contents", response_model=list[ProjectContent])
async def get_project_contents(project_id: int, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 获取每个section_type的最新版本
        subquery = db.query(
            ProjectContent.section_type,
            func.max(ProjectContent.version).label('max_version')
        ).filter(
            ProjectContent.project_id == project_id
        ).group_by(ProjectContent.section_type).subquery()
        
        contents = db.query(ProjectContent).join(
            subquery,
            (ProjectContent.section_type == subquery.c.section_type) & 
            (ProjectContent.version == subquery.c.max_version)
        ).filter(ProjectContent.project_id == project_id).all()
        
        return contents
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Pydantic模型 - AI写作辅助
class BrainstormRequest(BaseModel):
    topic: str
    field: str

class BrainstormResponse(BaseModel):
    research_ideas: List[str]

class OutlineRequest(BaseModel):
    research_idea: str

class OutlineResponse(BaseModel):
    outline_structure: Dict[str, Any]

class RewriteRequest(BaseModel):
    text: str
    instruction: str

class RewriteResponse(BaseModel):
    rewritten_text: str

class CiteRequest(BaseModel):
    text_selection: str
    position: int

class CiteResponse(BaseModel):
    citation_text: str
    document_id: int

class PlagiarismCheckRequest(BaseModel):
    text: str
    
class PlagiarismCheckResponse(BaseModel):
    originality_score: int
    duplicate_sections: List[str]
    suggestions: List[str]

# API端点 - AI写作辅助
@app.post("/api/projects/{id}/brainstorm")
async def brainstorm(
    id: int,
    request: BrainstormRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 验证项目所有权
        project = db.query(Project).filter(
            Project.id == id,
            Project.user_id == current_user.id
        ).first()
        
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        # 这里应该有实际的头脑风暴逻辑，暂时返回模拟数据
        # 实际实现可能需要调用AI模型来生成研究想法
        research_ideas = [
            f"{request.topic}在{request.field}领域的创新应用",
            f"探索{request.topic}与{request.field}交叉研究的新方向",
            f"{request.field}中{request.topic}的关键挑战与解决方案",
            f"基于{request.topic}的{request.field}未来发展趋势分析",
            f"{request.topic}在{request.field}中的案例研究与最佳实践"
        ]
        
        return BrainstormResponse(research_ideas=research_ideas)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/projects/{id}/outline")
async def generate_outline(
    id: int,
    request: OutlineRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 使用WritingAssistant生成大纲
        # 从项目获取领域信息，如果无法获取则使用默认值
        project = db.query(Project).filter(Project.id == id).first()
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在")
        
        # 假设研究思想中包含了主题和领域信息
        # 简化实现，实际可能需要更复杂的解析或从数据库获取领域信息
        topic = request.research_idea
        field = "学术研究"  # 默认领域
        
        # 调用写作助手生成大纲
        outline = writing_assistant.generate_outline(topic, field)
        
        return outline
    except Exception as e:
        print(f"大纲生成失败: {e}")
        raise HTTPException(status_code=500, detail=f"大纲生成失败: {str(e)}")

@app.post("/api/projects/{id}/rewrite")
async def rewrite_text(
    id: int,
    request: RewriteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 使用WritingAssistant进行文本改写
        # 根据指令确定改写风格
        style = "formal"  # 默认正式风格
        if "简洁" in request.instruction:
            style = "concise"
        elif "详细" in request.instruction:
            style = "detailed"
        
        # 调用写作助手进行改写
        rewritten_text = writing_assistant.academic_rewrite(request.text, style)
        
        return {"rewritten_text": rewritten_text}
    except Exception as e:
        print(f"文本改写失败: {e}")
        raise HTTPException(status_code=500, detail=f"文本改写失败: {str(e)}")

@app.post("/api/projects/{id}/check-plagiarism")
async def check_plagiarism(
    id: int,
    request: PlagiarismCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 验证项目所有权
        project = db.query(Project).filter(
            Project.id == id,
            Project.user_id == current_user.id
        ).first()
        
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在或无权访问")
        
        # 使用WritingAssistant进行抄袭检查
        result = writing_assistant.check_plagiarism(request.text)
        
        # 构建响应
        response = PlagiarismCheckResponse(
            originality_score=result.get("原创性评分", 100),
            duplicate_sections=result.get("可能存在重复的部分", []),
            suggestions=result.get("修改建议", [])
        )
        
        return response
    except HTTPException:
        raise
    except Exception as e:
        print(f"抄袭检查失败: {e}")
        raise HTTPException(status_code=500, detail=f"抄袭检查失败: {str(e)}")

@app.post("/api/projects/{id}/cite")
async def generate_citation(
    id: int,
    request: CiteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 查找项目相关的文档
        documents = db.query(Document).filter(Document.project_id == id).all()
        if not documents:
            raise HTTPException(status_code=404, detail="项目中没有可用的文档用于生成引用")
        
        # 选择第一个文档作为引用源
        document = documents[0]
        document_info = {
            "title": document.filename,
            "author": "未知作者",
            "year": str(datetime.now().year),
            "source": "学术文献"
        }
        
        # 使用WritingAssistant生成引用
        citation_text = writing_assistant.generate_citation(request.text_selection, document_info)
        
        # 保存引用到数据库
        project_content = db.query(ProjectContent).filter(
            ProjectContent.project_id == id
        ).first()
        
        if project_content:
            citation = Citation(
                project_content_id=project_content.id,
                document_id=document.id,
                citation_text=citation_text,
                position=request.position
            )
            db.add(citation)
            db.commit()
            db.refresh(citation)
        
        return {"citation_text": citation_text, "document_id": document.id}
    except HTTPException:
        raise
    except Exception as e:
        print(f"引用生成失败: {e}")
        raise HTTPException(status_code=500, detail=f"引用生成失败: {str(e)}")

# Pydantic模型 - 引用
class CitationResponse(BaseModel):
    citation_text: str
    document_id: int

# API端点 - 引用相关的端点已在AI写作辅助部分实现

# 兼容前端的论文API端点（保持向后兼容性）
@app.get("/api/papers", response_model=list[Paper])
async def get_papers(db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        projects = db.query(Project).all()
        return [Paper.from_project(project) for project in projects]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/papers/{paper_id}", response_model=Paper)
async def get_paper(paper_id: str, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        project = db.query(Project).filter(Project.id == paper_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="论文不存在")
        return Paper.from_project(project)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/papers", response_model=Paper)
async def create_paper(paper: Paper, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        # 为了兼容，创建项目时默认使用user_id=1
        project = Project(
            user_id=1,
            title=paper.title,
            description=paper.content,
            status="active"
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        return Paper.from_project(project)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.put("/api/papers/{paper_id}", response_model=Paper)
async def update_paper(paper_id: str, paper: Paper, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        project = db.query(Project).filter(Project.id == paper_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="论文不存在")
        
        project.title = paper.title
        project.description = paper.content
        
        db.commit()
        db.refresh(project)
        return Paper.from_project(project)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/papers/{paper_id}")
async def delete_paper(paper_id: str, db: Session = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="数据库服务暂时不可用")
    try:
        project = db.query(Project).filter(Project.id == paper_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="论文不存在")
        
        db.delete(project)
        db.commit()
        return {"message": "论文删除成功"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
