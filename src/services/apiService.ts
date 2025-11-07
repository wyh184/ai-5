import { PaperData, Project, ProjectContent, Document, User } from '../types';

// API基础URL
const API_BASE_URL = 'http://localhost:8000/api';

// 通用请求函数
async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };
  
  const mergedOptions = {
    ...defaultOptions,
    ...options,
  };
  
  try {
    const response = await fetch(url, mergedOptions);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `请求失败: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API请求错误 (${endpoint}):`, error);
    throw error;
  }
}

// 论文相关API
export const paperApi = {
  getAllPapers: () => fetchApi<PaperData[]>('/papers'),
  
  getPaper: (id: string) => fetchApi<PaperData>(`/papers/${id}`),
  
  createPaper: (paper: Omit<PaperData, 'id' | 'createdAt' | 'updatedAt'>) => 
    fetchApi<PaperData>('/papers', {
      method: 'POST',
      body: JSON.stringify({
        ...paper,
        id: Date.now().toString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    }),
  
  updatePaper: (id: string, paper: Partial<PaperData>) => 
    fetchApi<PaperData>(`/papers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...paper,
        id,
        updated_at: new Date().toISOString(),
      }),
    }),
  
  deletePaper: (id: string) => 
    fetchApi<{ message: string }>(`/papers/${id}`, {
      method: 'DELETE',
    }),
};

// 项目相关API
export const projectApi = {
  getAllProjects: (userId?: number) => 
    fetchApi<Project[]>('/projects' + (userId ? `?user_id=${userId}` : '')),
  
  getProject: (id: number) => fetchApi<Project>(`/projects/${id}`),
  
  createProject: (project: Omit<Project, 'id' | 'created_at'>) => 
    fetchApi<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    }),
  
  updateProject: (id: number, project: Partial<Omit<Project, 'id' | 'user_id' | 'created_at'>>) => 
    fetchApi<Project>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(project),
    }),
  
  deleteProject: (id: number) => 
    fetchApi<{ message: string }>(`/projects/${id}`, {
      method: 'DELETE',
    }),
};

// 项目内容相关API
export const projectContentApi = {
  getProjectContents: (projectId: number) => 
    fetchApi<ProjectContent[]>(`/project-contents?project_id=${projectId}`),
  
  createProjectContent: (content: Omit<ProjectContent, 'id' | 'version' | 'created_at'>) => 
    fetchApi<ProjectContent>('/project-contents', {
      method: 'POST',
      body: JSON.stringify(content),
    }),
};

// 文档相关API
export const documentApi = {
  getDocuments: (projectId?: number) => 
    fetchApi<Document[]>('/documents' + (projectId ? `?project_id=${projectId}` : '')),
  
  uploadDocument: async (projectId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId.toString());
    
    return fetchApi<Document>('/documents/upload', {
      method: 'POST',
      headers: {}, // 不设置Content-Type，让浏览器自动处理
      body: formData,
    });
  },
};

// 用户相关API
export const userApi = {
  createUser: (user: { email: string; username: string }) => 
    fetchApi<User>('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
  
  getUser: (id: number) => fetchApi<User>(`/users/${id}`),
};

// 健康检查
export const healthApi = {
  checkHealth: () => fetchApi<{ status: string; message: string }>('/health'),
};

export default {
  paper: paperApi,
  project: projectApi,
  projectContent: projectContentApi,
  document: documentApi,
  user: userApi,
  health: healthApi,
};
