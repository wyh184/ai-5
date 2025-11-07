import React, { useState, useEffect, useRef } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Link } from '@tiptap/extension-link';
import { Image } from '@tiptap/extension-image';
import { Highlight } from '@tiptap/extension-highlight';
import { Typography } from '@tiptap/extension-typography';
import { toast } from 'sonner';
import { Send, Edit3, Zap, Trash2, BookOpen, MessageCircle, RefreshCw, FileText, User, Plus, Minus, ExternalLink, FilePlus, List, ListOrdered, Code, Table as TableIcon, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { createLowlight } from 'lowlight';
import javascript from 'highlight.js/lib/languages/javascript';
import python from 'highlight.js/lib/languages/python';
import typescript from 'highlight.js/lib/languages/typescript';
import css from 'highlight.js/lib/languages/css';
import html from 'highlight.js/lib/languages/xml';

// 创建lowlight实例并注册语言
const lowlight = createLowlight();
lowlight.register('javascript', javascript);
lowlight.register('python', python);
lowlight.register('typescript', typescript);
lowlight.register('css', css);
lowlight.register('html', html);

interface SmartEditorProps {
  projectId: string;
  initialContent?: string;
  onContentChange?: (content: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

interface ReferenceSuggestion {
  id: string;
  title: string;
  authors: string;
  year: number;
  abstract: string;
}

const SmartEditor: React.FC<SmartEditorProps> = ({ projectId, initialContent = '', onContentChange }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [referenceSuggestions, setReferenceSuggestions] = useState<ReferenceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'references'>('chat');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // 初始化Tiptap编辑器
  const editor = useEditor({
    extensions: [
      StarterKit,
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Table,
      TableRow,
      TableCell,
      TableHeader,
      Link.configure({
        openOnClick: true,
      }),
      Image,
      Highlight,
      Typography,
    ],
    content: initialContent || '<p>开始编写您的论文...</p>',
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base focus:outline-none max-w-none p-2',
      },
    },
    onUpdate: ({ editor }) => {
      if (onContentChange) {
        onContentChange(editor.getHTML());
      }
    },
  });

  // 滚动到聊天底部
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // 模拟获取引用建议
  useEffect(() => {
    // 这里应该调用API获取真实的引用建议
    const mockReferences: ReferenceSuggestion[] = [
      {
        id: '1',
        title: '深度学习在自然语言处理中的应用研究',
        authors: '张三, 李四',
        year: 2023,
        abstract: '本文研究了深度学习技术在自然语言处理领域的最新应用进展，包括预训练语言模型、序列到序列模型等。',
      },
      {
        id: '2',
        title: '大型语言模型的伦理问题探讨',
        authors: '王五, 赵六',
        year: 2022,
        abstract: '随着大型语言模型的广泛应用，其带来的伦理挑战日益凸显，本文从多个维度分析了相关问题。',
      },
      {
        id: '3',
        title: '人工智能辅助写作工具的评估与改进',
        authors: '陈七, 刘八',
        year: 2021,
        abstract: '本研究通过对比实验评估了现有AI写作工具的性能，并提出了基于用户反馈的改进建议。',
      },
    ];
    setReferenceSuggestions(mockReferences);
  }, [projectId]);

  // 侧边栏标签页状态（已在组件顶部定义）

  // AI处理文本
  const processWithAI = async (action: 'polish' | 'expand' | 'simplify') => {
    if (!editor) return;
    
    setIsLoading(true);
    const selectionText = editor.state.selection.content().textContent || '请选择要处理的文本';
    
    let prompt = '';
    switch (action) {
      case 'polish':
        prompt = `请润色以下文本，保持学术风格，提升表达清晰度和专业性：\n\n${selectionText}`;
        break;
      case 'expand':
        prompt = `请扩写以下文本，添加更多细节和深度分析，保持学术风格：\n\n${selectionText}`;
        break;
      case 'simplify':
        prompt = `请简化以下文本，使表达更加清晰易懂，同时保留核心信息：\n\n${selectionText}`;
        break;
    }

    try {
      // 模拟AI响应
      await new Promise(resolve => setTimeout(resolve, 1500));
      const aiResponse = `这是来自AI的${action === 'polish' ? '润色' : action === 'expand' ? '扩写' : '简化'}结果。实际应用中，这里会展示真实的AI处理结果。`;
      
      // 添加聊天消息
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'ai',
        content: aiResponse,
        timestamp: new Date(),
      };
      setChatMessages(prev => [...prev, newMessage]);
      
      // 替换编辑器中的内容
      if (editor.state.selection.from !== editor.state.selection.to) {
        editor.commands.deleteSelection();
        editor.commands.insertContent(aiResponse);
      } else {
        editor.commands.insertContent(`\n${aiResponse}\n`);
      }
      
      toast.success(`文本已${action === 'polish' ? '润色' : action === 'expand' ? '扩写' : '简化'}成功`, {
        icon: <Zap className="h-4 w-4" />,
        duration: 2000
      });
    } catch (error) {
      toast.error('AI处理失败，请重试', {
        icon: <Trash2 className="h-4 w-4" />,
        duration: 3000
      });
      console.error('AI处理错误:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 发送聊天消息
  const sendChatMessage = async () => {
    if (!newMessage.trim()) return;
    
    // 添加用户消息
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: newMessage,
      timestamp: new Date(),
    };
    setChatMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsLoading(true);

    try {
      // 模拟AI响应
      await new Promise(resolve => setTimeout(resolve, 1000));
      const aiResponse = `这是AI对您问题的回复。在实际应用中，这里会展示真实的AI回答内容。\n\n您的问题：${newMessage}`;
      
      // 添加AI消息
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: aiResponse,
        timestamp: new Date(),
      };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      toast.error('发送消息失败，请重试', {
        icon: <Trash2 className="h-4 w-4" />,
        duration: 3000
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 插入引用
  const insertReference = (reference: ReferenceSuggestion) => {
    if (!editor) return;
    
    const referenceText = `${reference.authors} (${reference.year}) ${reference.title}`;
    editor.commands.insertContent(`[${referenceText}][${reference.id}]`);
    toast.success('引用已插入', {
      icon: <BookOpen className="h-4 w-4" />,
      duration: 1500
    });
  };

  // 清除聊天历史
  const clearChat = () => {
    if (window.confirm('确定要清除所有聊天历史吗？')) {
      setChatMessages([]);
      toast.success('聊天历史已清除', {
        icon: <Trash2 className="h-4 w-4" />,
        duration: 1500
      });
    }
  };

  return (
    <div className="w-full h-[80vh] flex flex-col md:flex-row bg-white rounded-xl overflow-hidden border border-gray-100 shadow-lg transition-all duration-300">
      {/* 主编辑区域 */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${isSidebarOpen && 'md:mr-80'}`}>
        {/* 编辑器工具栏 - 美化样式 */}
        <div className="border-b border-gray-100 p-3 bg-white flex flex-wrap gap-2 items-center shadow-md bg-gradient-to-r from-white to-gray-50">
          {/* 文本格式 */}
          <div className="flex items-center gap-0 border rounded-md overflow-hidden">
            <button 
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!editor}
              title="粗体"
              aria-label="粗体"
            >
              <strong className="font-semibold">B</strong>
            </button>
            <button 
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="斜体"
              aria-label="斜体"
            >
              <em>I</em>
            </button>
            <button 
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="下划线"
              aria-label="下划线"
            >
              <u>U</u>
            </button>
          </div>
          
          <div className="h-6 border-l border-gray-300 mx-1"></div>
          
          {/* 标题样式 */}
          <div className="flex items-center gap-0 border rounded-md overflow-hidden">
            <button 
              onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium"
              disabled={!editor}
              title="标题1"
              aria-label="标题1"
            >
              H1
            </button>
            <button 
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium border-l border-gray-200"
              disabled={!editor}
              title="标题2"
              aria-label="标题2"
            >
              H2
            </button>
            <button 
              onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium border-l border-gray-200"
              disabled={!editor}
              title="标题3"
              aria-label="标题3"
            >
              H3
            </button>
          </div>
          
          <div className="h-6 border-l border-gray-300 mx-1"></div>
          
          {/* 列表 */}
          <div className="flex items-center gap-0 border rounded-md overflow-hidden">
            <button 
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!editor}
              title="项目符号列表"
              aria-label="项目符号列表"
            >
              <List size={16} />
            </button>
            <button 
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="编号列表"
              aria-label="编号列表"
            >
              <ListOrdered size={16} />
            </button>
          </div>
          
          <div className="h-6 border-l border-gray-300 mx-1"></div>
          
          {/* 插入元素 */}
          <div className="flex items-center gap-0 border rounded-md overflow-hidden">
            <button 
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!editor}
              title="分割线"
              aria-label="分割线"
            >
              --- 
            </button>
            <button 
              onClick={() => editor?.chain().focus().setCodeBlock().run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="代码块"
              aria-label="代码块"
            >
              <Code size={16} />
            </button>
            <button 
              onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="插入表格"
              aria-label="插入表格"
            >
              <TableIcon size={16} />
            </button>
            <button 
              onClick={() => editor?.chain().focus().setImage({ src: 'https://via.placeholder.com/150' }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="插入图片"
              aria-label="插入图片"
            >
              <ImageIcon size={16} />
            </button>
            <button 
              onClick={() => editor?.chain().focus().setLink({ href: 'https://' }).run()}
              className="p-2 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-l border-gray-200"
              disabled={!editor}
              title="插入链接"
              aria-label="插入链接"
            >
              <LinkIcon size={16} />
            </button>
          </div>
          
          <div className="flex-grow"></div>
          
          {/* AI助手侧边栏开关 */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-full hover:bg-blue-50 transition-all duration-200 text-gray-600 hover:text-blue-600 hover:shadow-md"
            title={isSidebarOpen ? '关闭AI助手' : '打开AI助手'}
            aria-label={isSidebarOpen ? '关闭AI助手' : '打开AI助手'}
          >
            {isSidebarOpen ? <Minus size={18} /> : <Plus size={18} />}
          </button>
        </div>
        
        {/* 编辑器内容 - 增强视觉效果 */}
        <div className="flex-1 p-6 overflow-auto bg-gradient-to-br from-gray-50 to-blue-50">
          <div className="w-full max-w-4xl mx-auto bg-white rounded-xl shadow-md p-8 min-h-[60vh] border border-gray-100 hover:shadow-lg transition-all duration-300">
            {editor && <EditorContent editor={editor} />}
          </div>
        </div>
      </div>

      {/* AI助手侧边栏 */}
      <div 
        className={`fixed right-0 top-0 bottom-0 w-80 bg-white border-l border-gray-100 flex flex-col transition-all duration-300 ease-in-out transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0 md:w-0'} z-10 md:relative md:translate-x-0 animate-fade-in shadow-xl`}
      >
        {/* 侧边栏标题栏 */}
        <div className="border-b border-gray-100 p-4 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
          <h3 className="font-semibold text-lg flex items-center gap-2 bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
            <Zap size={18} className="text-blue-600" />
            AI助手
          </h3>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-full hover:bg-blue-100 transition-all duration-200 text-gray-600 hover:text-blue-600 md:hidden"
            title="关闭"
            aria-label="关闭侧边栏"
          >
            ✕
          </button>
        </div>

        {/* 标签页切换 */}
        <div className="flex border-b border-gray-200 bg-white">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-3 px-4 text-center transition-all duration-200 ${activeTab === 'chat' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600 font-medium' : 'hover:bg-blue-50 text-gray-600 hover:text-blue-700'}`}
          >
            <MessageCircle size={16} className="inline-block mr-1 mb-0.5" />
            对话
          </button>
          <button 
            onClick={() => setActiveTab('references')}
            className={`flex-1 py-3 px-4 text-center transition-all duration-200 ${activeTab === 'references' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600 font-medium' : 'hover:bg-blue-50 text-gray-600 hover:text-blue-700'}`}
          >
            <BookOpen size={16} className="inline-block mr-1 mb-0.5" />
            引用
          </button>
        </div>

        {/* 聊天标签页内容 */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col">
            {/* 预设Prompt按钮 */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <h4 className="text-sm font-medium text-gray-700 mb-3">快速操作</h4>
              <div className="grid grid-cols-1 gap-2">
                <button 
                  onClick={() => processWithAI('polish')}
                  className="flex items-center gap-2 justify-between p-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed card-hover btn-transition hover:shadow-md"
                  disabled={isLoading || !editor}
                  title="润色选中的文本"
                >
                  <span className="flex items-center gap-2">
                    <Edit3 size={16} />
                    润色文本
                  </span>
                  {isLoading && <RefreshCw size={16} className="animate-spin" />}
                </button>
                <button 
                  onClick={() => processWithAI('expand')}
                  className="flex items-center gap-2 justify-between p-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed card-hover btn-transition hover:shadow-md"
                  disabled={isLoading || !editor}
                  title="扩写选中的文本"
                >
                  <span className="flex items-center gap-2">
                    <FileText size={16} />
                    扩写内容
                  </span>
                  {isLoading && <RefreshCw size={16} className="animate-spin" />}
                </button>
                <button 
                  onClick={() => processWithAI('simplify')}
                  className="flex items-center gap-2 justify-between p-3 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed card-hover btn-transition hover:shadow-md"
                  disabled={isLoading || !editor}
                  title="简化选中的文本"
                >
                  <span className="flex items-center gap-2">
                    <MessageCircle size={16} />
                    简化表达
                  </span>
                  {isLoading && <RefreshCw size={16} className="animate-spin" />}
                </button>
              </div>
            </div>

            {/* AI聊天界面 */}
            <div className="flex-1 flex flex-col">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-white">
                <h4 className="text-sm font-medium text-gray-700">AI对话</h4>
                <button 
                  onClick={clearChat}
                className="text-sm text-gray-500 hover:text-red-600 transition-all duration-200 px-2 py-1 rounded hover:bg-red-50"
                  title="清除聊天历史"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-gray-500 py-10">
                    <MessageCircle size={48} className="mx-auto mb-3 opacity-30 text-blue-500" />
                    <p className="font-medium text-gray-700">有任何论文相关问题？</p>
                    <p className="text-sm mt-1 text-gray-500">向AI助手提问或使用上方工具</p>
                    <div className="mt-6 space-y-2">
                      <button 
                        onClick={() => {
                          setNewMessage('请帮我分析这篇论文的研究方法');
                          sendChatMessage();
                        }}
                        className="w-full text-left px-4 py-2 rounded-md border border-gray-200 hover:bg-blue-50 transition-colors text-sm"
                      >
                        请帮我分析这篇论文的研究方法
                      </button>
                      <button 
                        onClick={() => {
                          setNewMessage('如何改进这个实验设计？');
                          sendChatMessage();
                        }}
                        className="w-full text-left px-4 py-2 rounded-md border border-gray-200 hover:bg-blue-50 transition-colors text-sm"
                      >
                        如何改进这个实验设计？
                      </button>
                    </div>
                  </div>
                ) : (
                  chatMessages.map((message) => (
                    <div key={message.id} className={`p-3 rounded-lg shadow-sm ${message.role === 'user' ? 'bg-blue-50 text-blue-800' : 'bg-white text-gray-800 border border-gray-100'}`}>
                      <div className="flex items-start gap-2">
                        <div className={`p-1.5 rounded-full ${message.role === 'user' ? 'bg-blue-200 text-blue-700' : 'bg-gray-200 text-gray-700'}`}>
                          {message.role === 'user' ? <User size={16} /> : <Zap size={16} />}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <div className="text-xs text-gray-500 mt-1">
                            {message.timestamp.toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {isLoading && (
                  <div className="p-3 rounded-lg bg-gray-50 border border-gray-100 shadow-sm">
                    <div className="flex items-start gap-2">
                      <div className="p-1.5 rounded-full bg-blue-200 text-blue-700">
                        <RefreshCw size={16} className="animate-spin" />
                      </div>
                      <div className="text-sm text-gray-600">AI正在思考...</div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="p-4 border-t border-gray-200 bg-white">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                    placeholder="向AI提问..."
                    className="flex-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
                    disabled={isLoading}
                  />
                  <button 
                    onClick={sendChatMessage}
                    className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm btn-transition"
                    disabled={isLoading || !newMessage.trim()}
                    title="发送"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 引用标签页内容 */}
        {activeTab === 'references' && (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-200 bg-white">
              <h4 className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <BookOpen size={16} className="text-blue-600" />
                引用建议
              </h4>
            </div>
            <div className="flex-1 overflow-y-auto bg-gray-50">
              {referenceSuggestions.length === 0 ? (
                <div className="text-center text-gray-500 py-10">
                  <BookOpen size={48} className="mx-auto mb-3 opacity-30 text-blue-500" />
                  <p className="font-medium text-gray-700">暂无引用建议</p>
                  <p className="text-sm mt-1 text-gray-500">继续编辑论文，系统将为您推荐相关引用</p>
                </div>
              ) : (
                <div className="p-4 space-y-3">
                  {referenceSuggestions.map((reference) => (
                    <div 
                      key={reference.id} 
                      className="border border-gray-200 rounded-lg p-3 bg-white hover:shadow-md transition-all duration-200 cursor-pointer card-hover hover:border-blue-200 hover:bg-blue-50"
                      onClick={() => insertReference(reference)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-800 line-clamp-1">{reference.title}</h4>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                          引用
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{reference.authors} ({reference.year})</p>
                      <p className="text-xs text-gray-500 line-clamp-2">{reference.abstract}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-3 bg-gray-50 border-t border-gray-200">
              <button className="w-full text-sm text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-center btn-transition">
                <ExternalLink size={14} className="mr-1" />
                浏览更多引用
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 移动端侧边栏开关 */}
      {!isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="fixed bottom-4 right-4 p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 z-20 md:hidden hover:scale-110"
        >
          <Zap size={20} />
        </button>
      )}
    </div>
  );
};

export default SmartEditor;