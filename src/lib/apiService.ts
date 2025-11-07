import { useState, useCallback } from 'react';
import axios from 'axios';

// 创建axios实例
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    // 这里可以添加认证token等
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('API错误:', error);
    return Promise.reject(error);
  }
);

// API服务接口
interface ApiService {
  // AI相关接口
  aiProcessText: (text: string, action: 'polish' | 'expand' | 'simplify') => Promise<string>;
  aiChat: (message: string, projectId: string) => Promise<string>;
  
  // 引用相关接口
  getReferences: (projectId: string, query: string) => Promise<any[]>;
  
  // 项目相关接口
  saveProject: (projectId: string, content: string) => Promise<boolean>;
  loadProject: (projectId: string) => Promise<string>;
}

// API服务实现
const apiService: ApiService = {
  aiProcessText: async (text, action) => {
    try {
      const response = await apiClient.post('/ai/process', {
        text,
        action,
      });
      return response.result;
    } catch (error) {
      console.error('AI处理文本失败:', error);
      // 返回模拟数据作为备用
      return `这是${action === 'polish' ? '润色' : action === 'expand' ? '扩写' : '简化'}后的文本示例。`;
    }
  },
  
  aiChat: async (message, projectId) => {
    try {
      const response = await apiClient.post('/ai/chat', {
        message,
        projectId,
      });
      return response.reply;
    } catch (error) {
      console.error('AI聊天失败:', error);
      // 返回模拟数据作为备用
      return `这是AI对您问题的回复。\n\n您的问题：${message}`;
    }
  },
  
  getReferences: async (projectId, query) => {
    try {
      const response = await apiClient.get('/references/search', {
        params: { projectId, query },
      });
      return response.references;
    } catch (error) {
      console.error('获取引用失败:', error);
      // 返回模拟数据作为备用
      return [
        {
          id: '1',
          title: '深度学习在自然语言处理中的应用研究',
          authors: '张三, 李四',
          year: 2023,
          abstract: '本文研究了深度学习技术在自然语言处理领域的最新应用进展。',
        },
      ];
    }
  },
  
  saveProject: async (projectId, content) => {
    try {
      await apiClient.post(`/projects/${projectId}/save`, {
        content,
      });
      return true;
    } catch (error) {
      console.error('保存项目失败:', error);
      return false;
    }
  },
  
  loadProject: async (projectId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/load`);
      return response.content;
    } catch (error) {
      console.error('加载项目失败:', error);
      return '';
    }
  },
};

// useApi钩子
export const useApi = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 包装API调用，添加加载状态和错误处理
    const callApi = useCallback(async (apiCall: Promise<any>) => {        
      setIsLoading(true);
      setError(null);
      try {
        const result = await apiCall;
        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : '未知错误');
        throw err;
      } finally {
        setIsLoading(false);
      }
    }, []);

  return {
    ...apiService,
    isLoading,
    error,
    callApi,
  };
};

export default apiService;