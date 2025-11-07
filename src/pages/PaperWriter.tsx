import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Trash2, FileText, BookOpen, RefreshCw, PlusCircle, Download, Sparkles, History, Menu, X, Info } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import SmartEditor from '../components/SmartEditor';
import { usePaperStore } from '../store/paperStore';
import { toast } from 'sonner';

interface PaperData {
  title: string;
  content: string;
}

const PaperWriter: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const id = params.id as string | undefined;
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [charCount, setCharCount] = useState<number>(0);
  
  // 从store获取方法
  const {
    papers,
    loadAllPapers,
    currentPaper,
    setCurrentPaper
  } = usePaperStore();

  // 加载论文
  useEffect(() => {
    loadAllPapers();
  }, [loadAllPapers]);

  // 当papers加载完成且id存在时，找到对应论文
  useEffect(() => {
    if (id && papers.length > 0) {
      const paper = papers.find(p => p.id === id);
      if (paper) {
        setTitle(paper.title);
        setContent(paper.content);
        setCurrentPaper(paper);
      } else {
        // 论文不存在，导航到首页
        navigate('/');
      }
    }
  }, [id, papers, setCurrentPaper, navigate]);

  // 自动保存
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      if (title.trim() && content && (id || currentPaper)) {
        handleSave('auto');
      }
    }, 60000); // 每分钟自动保存

    return () => clearInterval(autoSaveInterval);
  }, [title, content, id, currentPaper]);

  // 字数统计
  useEffect(() => {
    if (content) {
      setCharCount(content.trim().length);
    } else {
      setCharCount(0);
    }
  }, [content]);

  // 保存论文
  const handleSave = async (type: 'manual' | 'auto' = 'manual') => {
    if (!title.trim()) {
      if (type === 'manual') {
        toast.warning('请输入论文标题', {
          icon: <Info className="h-4 w-4" />,
          duration: 2000
        });
      }
      return;
    }

    setIsSaving(true);
    try {
      // 使用模拟数据保存逻辑
      const paperData: PaperData = { title, content };
      console.log('保存论文:', paperData);
      
      // 模拟网络请求延迟
      await new Promise(resolve => setTimeout(resolve, type === 'manual' ? 800 : 500));
      
      // 模拟保存成功
      const saveTime = new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      setLastSaved(saveTime);
      
      // 仅在手动保存时显示提示
      if (type === 'manual') {
        toast.success('论文已成功保存', {
          icon: <Save className="h-4 w-4" />,
          duration: 2000
        });
      }
      
      // 如果是新建论文，生成一个临时ID并导航
      if (!id) {
        const tempId = Date.now().toString();
        navigate(`/writer/${tempId}`);
      }
    } catch (error) {
      console.error('保存论文失败:', error);
      if (type === 'manual') {
        toast.error('保存失败，请重试', {
          icon: <Trash2 className="h-4 w-4" />,
          duration: 3000
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  // 新建论文
  const handleNewPaper = () => {
    if (title.trim() || content) {
      const shouldCreateNew = window.confirm('当前内容未保存，确定要新建论文吗？');
      if (!shouldCreateNew) return;
    }
    navigate('/writer');
  };

  // 删除论文
  const handleDelete = async () => {
    if (!id) return;
    
    if (window.confirm('确定要删除这篇论文吗？此操作不可撤销。')) {
      try {
        console.log('删除论文:', id);
        toast.success('论文已删除', {
          icon: <Trash2 className="h-4 w-4" />,
          duration: 2000
        });
        setTimeout(() => {
          navigate('/');
        }, 500);
      } catch (error) {
        console.error('删除论文失败:', error);
        toast.error('删除失败，请重试', {
          icon: <Trash2 className="h-4 w-4" />,
          duration: 3000
        });
      }
    }
  };

  // 导出论文
  const handleExport = () => {
    toast.info('论文导出功能开发中', {
      icon: <Download className="h-4 w-4" />,
      duration: 2000
    });
  };

  // AI辅助功能
  const handleAIAssist = () => {
    toast.info('AI辅助功能开发中', {
      icon: <Sparkles className="h-4 w-4" />,
      duration: 2000
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-6 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in transition-all duration-500">
      {/* 顶部操作栏 - 固定定位 */}
      <Card className="p-5 sticky top-0 z-10 shadow-md border border-gray-100 bg-white/95 backdrop-blur-md rounded-xl hover:shadow-lg transition-all duration-300">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
                {id ? '编辑论文' : '新建论文'}
              </h1>
              {lastSaved && (
                <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800 flex items-center gap-1">
                  <Save className="h-3 w-3" />
                  已保存 {lastSaved}
                </span>
              )}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="请输入论文标题"
              className="w-full px-4 py-3 text-xl font-medium border-b border-gray-200 focus:border-blue-500 focus:outline-none transition-all bg-transparent placeholder:text-gray-400"
              aria-label="论文标题"
            />
          </div>
          
          {/* 桌面端操作按钮 */}
          <div className="hidden md:flex flex-wrap gap-2">
            <Button 
              variant="secondary"
              onClick={handleNewPaper}
              className="flex items-center gap-2 bg-white hover:bg-gray-100 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg"
            >
              <PlusCircle className="w-4 h-4" />
              新建
            </Button>
            
            <Button
              variant="secondary"
              onClick={handleAIAssist}
              className="flex items-center gap-2 bg-white hover:bg-gray-100 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg"
            >
              <Sparkles className="w-4 h-4" />
              AI辅助
            </Button>
            
            <Button
              variant="secondary"
              onClick={handleExport}
              className="flex items-center gap-2 bg-white hover:bg-gray-100 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg"
            >
              <Download className="w-4 h-4" />
              导出
            </Button>
            
            <Button
              onClick={handleSave}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md hover:shadow-lg transition-all duration-300 rounded-lg"
              disabled={isSaving}
            >
              <Save className="w-4 h-4" />
              保存
              {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
            </Button>
            
            {id && (
              <Button
              onClick={handleDelete}
              className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-md hover:shadow-lg transition-all duration-300 rounded-lg"
            >
                <Trash2 className="w-4 h-4" />
                删除
              </Button>
            )}
          </div>
          
          {/* 移动端菜单按钮 */}
          <button 
            className="md:hidden p-2 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? "关闭菜单" : "打开菜单"}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        
        {/* 移动端操作菜单 */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-3 flex flex-wrap gap-2 animate-fade-in">
            <Button 
              variant="secondary"
              className="flex-1 justify-center bg-white hover:bg-gray-100 border border-gray-200 rounded-lg"
              onClick={handleNewPaper}
            >
              <PlusCircle className="w-4 h-4 mr-2" />
              新建
            </Button>
            
            <Button
              variant="secondary"
              className="flex-1 justify-center bg-white hover:bg-gray-100 border border-gray-200 rounded-lg"
              onClick={handleAIAssist}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              AI辅助
            </Button>
            
            <Button
              variant="secondary"
              className="flex-1 justify-center bg-white hover:bg-gray-100 border border-gray-200 rounded-lg"
              onClick={handleExport}
            >
              <Download className="w-4 h-4 mr-2" />
              导出
            </Button>
            
            <Button
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg"
              onClick={handleSave}
              disabled={isSaving}
            >
              <Save className="w-4 h-4 mr-2" />
              保存
              {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
            </Button>
            
            {id && (
              <Button
              className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg"
              onClick={handleDelete}
            >
                <Trash2 className="w-4 h-4 mr-2" />
                删除
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* 论文编辑器 - 使用智能编辑器 */}
      <Card className="rounded-xl overflow-hidden shadow-xl border border-gray-100 bg-white card-hover transition-all duration-300 hover:shadow-2xl">
        <SmartEditor
          projectId={id || 'new-paper'}
          initialContent={content}
          onContentChange={(newContent) => setContent(newContent)}
        />
      </Card>
      
      {/* 底部状态栏和功能提示 */}
      <Card className="p-4 rounded-xl border border-gray-100 bg-white/80 backdrop-blur-sm shadow-md hover:shadow-lg transition-all duration-300">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex items-center text-sm text-gray-600 gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>提示: 编辑器会自动保存您的内容，您也可以随时手动保存。</span>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">字数统计: {charCount}</span>
            
            <Button
              variant="sm"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white btn-transition"
            >
              <Save className="w-4 h-4 mr-1" />
              {isSaving ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PaperWriter;