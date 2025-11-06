import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Calendar, User, Star, Trash2, Search, ExternalLink, Download, Upload, RefreshCw, AlertCircle } from 'lucide-react'
import storageService from '../services/storageService'
import toast from 'react-hot-toast'

export default function SavedPapers() {
  const navigate = useNavigate()
  const [savedPapers, setSavedPapers] = useState([])
  const [filteredPapers, setFilteredPapers] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  // 加载收藏的文献
  useEffect(() => {
    loadSavedPapers()
  }, [])

  // 加载收藏文献函数
  const loadSavedPapers = () => {
    try {
      setLoading(true)
      const papers = storageService.getSavedPapers()
      setSavedPapers(papers)
      setFilteredPapers(papers)
    } catch (error) {
      console.error('加载收藏文献失败:', error)
      toast.error('加载收藏文献失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  // 导出收藏文献
  const exportSavedPapers = () => {
    try {
      const exportData = storageService.exportData()
      const jsonString = JSON.stringify(exportData, null, 2)
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai_paper_saved_${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('收藏文献导出成功')
    } catch (error) {
      console.error('导出收藏文献失败:', error)
      toast.error('导出收藏文献失败，请稍后重试')
    }
  }

  // 导入收藏文献
  const importSavedPapers = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.json')) {
      toast.error('请上传JSON格式的文件')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target.result)
        const success = storageService.importData(importData)
        if (success) {
          loadSavedPapers()
          toast.success('收藏文献导入成功')
        } else {
          toast.error('导入数据格式无效')
        }
      } catch (error) {
        console.error('导入收藏文献失败:', error)
        toast.error('导入失败，请检查文件格式是否正确')
      }
    }
    reader.onerror = () => {
      toast.error('文件读取失败')
    }
    reader.readAsText(file)
    event.target.value = ''
  }

  // 刷新数据
  const refreshData = () => {
    setSyncing(true)
    setTimeout(() => {
      loadSavedPapers()
      toast.success('数据已刷新')
      setSyncing(false)
    }, 500)
  }

  // 过滤文献
  useEffect(() => {
    let filtered = savedPapers

    // 搜索过滤
    if (searchQuery.trim()) {
      filtered = filtered.filter(paper => 
        paper.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        paper.authors?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        paper.abstract?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // 类型过滤
    if (selectedType !== 'all') {
      filtered = filtered.filter(paper => paper.type === selectedType)
    }

    setFilteredPapers(filtered)
  }, [searchQuery, selectedType, savedPapers])

  // 移除收藏
  const removeSavedPaper = (paperId, paperTitle) => {
    if (window.confirm(`确定要移除"${paperTitle}"的收藏吗？`)) {
      try {
        const success = storageService.removeSavedPaper(paperId)
        if (success) {
          const updatedPapers = savedPapers.filter(p => p.id !== paperId)
          setSavedPapers(updatedPapers)
          toast.success('文献已从收藏中移除')
        } else {
          toast.error('移除收藏失败，请稍后重试')
        }
      } catch (error) {
        console.error('移除收藏失败:', error)
        toast.error('移除收藏失败，请稍后重试')
      }
    }
  }

  // 查看文献详情
  const viewPaperDetail = (paperId) => {
    navigate(`/literature/${paperId}`)
  }

  // 清空所有收藏
  const clearAllSavedPapers = () => {
    if (savedPapers.length === 0) return
    
    if (window.confirm(`确定要清空所有收藏吗？这将移除 ${savedPapers.length} 篇文献。此操作不可撤销！`)) {
      try {
        // 直接使用clearAllData方法会清空所有数据，我们只清空savedPapers
        // 遍历移除每篇文献，确保storageService中的数据同步
        savedPapers.forEach(paper => {
          storageService.removeSavedPaper(paper.id)
        })
        setSavedPapers([])
        setFilteredPapers([])
        toast.success('所有收藏已清空')
      } catch (error) {
        console.error('清空收藏失败:', error)
        toast.error('清空收藏失败，请稍后重试')
        // 重新加载数据，确保UI与存储同步
        loadSavedPapers()
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题和统计 */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
            <h1 className="text-3xl font-bold text-gray-900">
              我的收藏
            </h1>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm text-gray-500">
                共 {savedPapers.length} 篇文献
              </span>
              
              {/* 导出按钮 */}
              <button
                onClick={exportSavedPapers}
                className="flex items-center gap-2 px-3 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                title="导出收藏文献"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">导出</span>
              </button>
              
              {/* 导入按钮 */}
              <label
                htmlFor="import-file"
                className="flex items-center gap-2 px-3 py-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors cursor-pointer"
                title="导入收藏文献"
              >
                <Upload className="h-4 w-4" />
                <span className="hidden sm:inline">导入</span>
              </label>
              <input
                id="import-file"
                type="file"
                accept=".json"
                onChange={importSavedPapers}
                className="hidden"
              />
              
              {/* 刷新按钮 */}
              <button
                onClick={refreshData}
                className={`flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors ${syncing ? 'opacity-70' : ''}`}
                disabled={syncing}
                title="刷新数据"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">刷新</span>
              </button>
              
              {/* 清空按钮 */}
              {savedPapers.length > 0 && (
                <button
                  onClick={clearAllSavedPapers}
                  className="flex items-center gap-2 px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">清空收藏</span>
                </button>
              )}
            </div>
          </div>
          
          {savedPapers.length === 0 ? (
            <div className="text-center py-12">
              <Star className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">暂无收藏文献</h3>
              <p className="text-gray-500 mb-2">开始搜索并收藏您感兴趣的文献</p>
              <p className="text-gray-400 text-sm mb-6">或者导入之前导出的收藏文件</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => navigate('/literature-search')}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  开始搜索
                </button>
                <label
                  htmlFor="import-empty-state"
                  className="flex items-center gap-2 justify-center px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  导入收藏
                </label>
                <input
                  id="import-empty-state"
                  type="file"
                  accept=".json"
                  onChange={importSavedPapers}
                  className="hidden"
                />
              </div>
            </div>
          ) : (
            <>
              {/* 搜索和过滤 */}
              <div className="bg-white rounded-lg shadow-md p-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="搜索收藏文献..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="all">全部类型</option>
                    <option value="journal">期刊论文</option>
                    <option value="preprint">预印本</option>
                    <option value="conference">会议论文</option>
                    <option value="thesis">学位论文</option>
                    <option value="book">图书</option>
                  </select>
                </div>
              </div>

              {/* 搜索结果统计 */}
              <div className="mb-4 text-sm text-gray-500">
                显示 {filteredPapers.length} 篇文献
                {searchQuery && `（搜索："${searchQuery}"）`}
                {selectedType !== 'all' && `（类型：${{
                  journal: '期刊论文',
                  preprint: '预印本',
                  conference: '会议论文',
                  thesis: '学位论文',
                  book: '图书'
                }[selectedType] || selectedType}）`}
              </div>

              {/* 文献列表 */}
              <div className="space-y-4">
                {filteredPapers.map((paper) => (
                  <div key={paper.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <h3 
                        className="text-lg font-semibold text-gray-900 cursor-pointer hover:text-primary-600"
                        onClick={() => viewPaperDetail(paper.id)}
                      >
                        {paper.title}
                      </h3>
                      <div className="flex gap-2">
                        <button
                          onClick={() => viewPaperDetail(paper.id)}
                          className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg"
                          title="查看详情"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => removeSavedPaper(paper.id, paper.title)}
                          className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="移除收藏"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center">
                          <User className="h-3 w-3 mr-1" />
                          {paper.authors || '未知作者'}
                        </div>
                        <div className="flex items-center">
                          <BookOpen className="h-3 w-3 mr-1" />
                          {paper.journal || '未知期刊'}
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-3 w-3 mr-1" />
                          {paper.year || '未知年份'}
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                          {paper.type === 'journal' ? '期刊论文' : 
                           paper.type === 'preprint' ? '预印本' : 
                           paper.type === 'conference' ? '会议论文' : 
                           paper.type === 'thesis' ? '学位论文' : 
                           paper.type === 'book' ? '图书' : '学术文献'}
                        </span>
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                          数据源: {paper.source === 'CrossRef' ? 'CrossRef' : 
                                 paper.source === 'arXiv' ? 'arXiv' : 
                                 paper.source === '模拟数据' ? '模拟' : '学术'}
                        </span>
                      </div>
                      
                      {paper.abstract && (
                        <p className="text-gray-700 mt-2 line-clamp-2">
                          {paper.abstract}
                        </p>
                      )}
                      
                      <div className="text-xs text-gray-400 mt-2">
                        收藏于：{new Date(paper.savedAt).toLocaleString('zh-CN')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}