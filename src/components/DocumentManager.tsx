import React, { useState, useRef, DragEvent } from 'react';
import { Search, FileText, Calendar, Database, Trash2, MessageSquare, BookOpen, Upload } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Tooltip } from './ui/tooltip';
import { Alert, AlertDescription } from './ui/alert';
import { DocumentManagerProps, DocumentItem } from '../types';

const DocumentManager: React.FC<DocumentManagerProps> = ({ projectId, onDocumentSelect }) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([
    // 模拟数据
    {
      id: 'doc-1',
      name: '人工智能在医疗领域的应用研究.pdf',
      uploadDate: '2024-01-15',
      size: 2.5 * 1024 * 1024, // 2.5MB
    },
    {
      id: 'doc-2',
      name: '深度学习模型优化策略综述.pdf',
      uploadDate: '2024-01-12',
      size: 1.8 * 1024 * 1024, // 1.8MB
    },
    {
      id: 'doc-3',
      name: '自然语言处理最新进展.pdf',
      uploadDate: '2024-01-10',
      size: 3.2 * 1024 * 1024, // 3.2MB
    },
  ]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 处理拖拽进入
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  // 处理拖拽离开
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  // 处理拖拽放下
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFiles(files);
    }
  };

  // 处理文件选择
  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  // 处理文件输入变化
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
      e.target.value = ''; // 重置文件输入
    }
  };

  // 处理文件上传
  const handleFiles = (files: FileList) => {
    setUploadError('');
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // 检查文件类型
      if (!file.type.includes('pdf')) {
        setUploadError('请上传PDF格式的文件');
        continue;
      }

      // 创建新文档项
      const newDoc: DocumentItem = {
        id: `doc-${Date.now()}-${i}`,
        name: file.name,
        uploadDate: new Date().toISOString().split('T')[0],
        size: file.size,
      };

      // 添加到文档列表
      setDocuments(prev => [newDoc, ...prev]);

      // 这里应该有实际的文件上传逻辑，通过API发送到后端
      // 例如: uploadFileToServer(file, projectId);
    }
  };

  // 处理文档删除
  const handleDeleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId));
  };

  // 处理文档摘要
  const handleGetSummary = (docId: string) => {
    // 这里应该调用API获取文档摘要
    console.log('获取文档摘要:', docId);
    // 实际实现可能会打开一个模态框显示摘要
  };

  // 处理文档问答
  const handleQAAction = (docId: string) => {
    // 这里应该跳转到问答页面或打开问答模态框
    console.log('打开文档问答:', docId);
  };

  // 过滤文档
  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      {/* 搜索栏 */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
        <Input
          type="text"
          placeholder="搜索文献..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2 w-full rounded-lg border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* 上传区域 */}
      <div
        className={`mb-6 border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-200 cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleFileSelect}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          className="hidden"
          onChange={handleFileInputChange}
        />
        <Upload className="mx-auto mb-4 text-blue-500" size={36} />
        <h3 className="text-lg font-medium mb-2">拖拽或点击上传PDF文献</h3>
        <p className="text-gray-500 text-sm">支持单个或多个PDF文件上传</p>
      </div>

      {/* 错误提示 */}
      {uploadError && (
        <Alert className="mb-4 bg-red-50 border-red-200 text-red-800">
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}

      {/* 文献列表 */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {filteredDocuments.length > 0 ? (
          filteredDocuments.map((doc) => (
            <Card key={doc.id} className="overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="text-blue-500" size={18} />
                    <h4 
                      className="font-medium text-sm sm:text-base text-gray-800 cursor-pointer hover:text-blue-600"
                      onClick={() => onDocumentSelect(doc.id)}
                    >
                      {doc.name}
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar size={14} />
                      <span>{doc.uploadDate}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Database size={14} />
                      <span>{formatFileSize(doc.size)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Tooltip>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0 rounded-full text-gray-600 hover:text-blue-600"
                      onClick={() => handleGetSummary(doc.id)}
                    >
                      <BookOpen size={16} />
                    </Button>
                  </Tooltip>
                  <Tooltip>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0 rounded-full text-gray-600 hover:text-blue-600"
                      onClick={() => handleQAAction(doc.id)}
                    >
                      <MessageSquare size={16} />
                    </Button>
                  </Tooltip>
                  <Tooltip>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0 rounded-full text-gray-600 hover:text-red-600"
                      onClick={() => handleDeleteDocument(doc.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </Tooltip>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <div className="text-center py-12 text-gray-500">
            {searchTerm ? '没有找到匹配的文献' : '暂无文献，请上传PDF文件'}
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentManager;