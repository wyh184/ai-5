// 用户和项目管理相关类型
export interface User {
  id: number;
  email: string;
  username: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  user_id: number;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'archived';
  created_at: string;
}

// 文献管理相关类型
export interface Document {
  id: number;
  project_id: number;
  filename: string;
  file_path: string;
  file_size: number;
  uploaded_at: string;
}

export interface DocumentChunk {
  id: number;
  document_id: number;
  chunk_index: number;
  chunk_text: string;
  embedding_vector: number[];
}

// 写作内容相关类型
export interface ProjectContent {
  id: number;
  project_id: number;
  section_type: string; // 如 'abstract', 'introduction', 'methodology', 'results', 'discussion', 'conclusion'
  content: string;
  version: number;
  created_at: string;
}

export interface Citation {
  id: number;
  project_content_id: number;
  document_id: number;
  citation_text: string;
  position: number;
}

// 扩展类型
export interface ProjectWithRelations extends Project {
  contents?: ProjectContent[];
  documents?: Document[];
}

export interface DocumentWithChunks extends Document {
  chunks?: DocumentChunk[];
}

// 组件属性类型
export interface ProjectDashboardProps {
  user: User;
  projects: Project[];
}

export interface DocumentManagerProps {
  projectId: string;
  onDocumentSelect: (docId: string) => void;
}

export interface DocumentItem {
  id: string;
  name: string;
  uploadDate: string;
  size: number;
  previewUrl?: string;
}
