import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { PaperData } from '../types';
import { paperApi } from '../services/apiService';

interface PaperStore {
  papers: PaperData[];
  currentPaper: PaperData | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  createPaper: (title: string) => Promise<PaperData>;
  loadPaper: (id: string) => Promise<void>;
  updatePaper: (id: string, updates: Partial<PaperData>) => Promise<void>;
  deletePaper: (id: string) => Promise<void>;
  loadAllPapers: () => Promise<void>;
  setCurrentPaper: (paper: PaperData | null) => void;
  clearError: () => void;
}

// 辅助函数：转换API响应到PaperData格式
function convertApiToPaperData(apiData: any): PaperData {
  return {
    id: apiData.id || '',
    title: apiData.title || '未命名论文',
    content: apiData.content || '',
    sections: apiData.sections || [
      { 
        id: `${apiData.id}-1`, 
        type: 'abstract', 
        content: apiData.content || '' 
      }
    ],
    createdAt: apiData.created_at || new Date().toISOString(),
    updatedAt: apiData.updated_at || new Date().toISOString()
  };
}

export const usePaperStore = create<PaperStore>()(
  devtools((set, get) => ({
    papers: [],
    currentPaper: null,
    isLoading: false,
    error: null,

    createPaper: async (title) => {
      set({ isLoading: true, error: null });
      try {
        const paperData = { title, content: '' };
        const newPaper = await paperApi.createPaper(paperData);
        const formattedPaper = convertApiToPaperData(newPaper);
        
        set(state => ({
          papers: [...state.papers, formattedPaper],
          currentPaper: formattedPaper,
          isLoading: false,
        }));
        
        return formattedPaper;
      } catch (error: any) {
        set({ 
          error: error.message || '创建论文失败',
          isLoading: false 
        });
        throw error;
      }
    },

    loadPaper: async (id: string) => {
      set({ isLoading: true, error: null });
      try {
        const paper = await paperApi.getPaper(id);
        const formattedPaper = convertApiToPaperData(paper);
        
        set({ currentPaper: formattedPaper, isLoading: false });
      } catch (error: any) {
        set({ 
          error: error.message || '加载论文失败',
          isLoading: false 
        });
        throw error;
      }
    },

    updatePaper: async (id: string, updates: Partial<PaperData>) => {
      set({ isLoading: true, error: null });
      try {
        await paperApi.updatePaper(id, updates);
        
        set(state => ({
          papers: state.papers.map(paper => 
            paper.id === id 
              ? { ...paper, ...updates, updatedAt: new Date().toISOString() }
              : paper
          ),
          currentPaper: state.currentPaper?.id === id
            ? { ...state.currentPaper, ...updates, updatedAt: new Date().toISOString() }
            : state.currentPaper,
          isLoading: false,
        }));
      } catch (error: any) {
        set({ 
          error: error.message || '更新论文失败',
          isLoading: false 
        });
        throw error;
      }
    },

    deletePaper: async (id: string) => {
      set({ isLoading: true, error: null });
      try {
        await paperApi.deletePaper(id);
        
        set(state => ({
          papers: state.papers.filter(paper => paper.id !== id),
          currentPaper: state.currentPaper?.id === id ? null : state.currentPaper,
          isLoading: false,
        }));
      } catch (error: any) {
        set({ 
          error: error.message || '删除论文失败',
          isLoading: false 
        });
        throw error;
      }
    },

    loadAllPapers: async () => {
      set({ isLoading: true, error: null });
      try {
        const papers = await paperApi.getAllPapers();
        const formattedPapers = papers.map(convertApiToPaperData);
        
        set({ papers: formattedPapers, isLoading: false });
      } catch (error: any) {
        set({ 
          error: error.message || '加载论文列表失败',
          isLoading: false 
        });
        throw error;
      }
    },

    setCurrentPaper: (paper) => {
      set({ currentPaper: paper });
    },

    clearError: () => {
      set({ error: null });
    }
  }))
);

