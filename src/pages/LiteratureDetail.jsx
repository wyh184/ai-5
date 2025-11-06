import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, BookOpen, Calendar, User, Download, ExternalLink, Link as LinkIcon, Star, StarOff } from 'lucide-react'
import toast from 'react-hot-toast'
import CNKIService from '../services/cnkiService'
import storageService from '../services/storageService'

export default function LiteratureDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [literature, setLiterature] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSaved, setIsSaved] = useState(false)
  const [fullText, setFullText] = useState(null)
  const [showFullText, setShowFullText] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [downloadFormat, setDownloadFormat] = useState('pdf')
  const [networkStatus, setNetworkStatus] = useState(null)
  const [accessGuide, setAccessGuide] = useState(null)

  useEffect(() => {
    // 检测网络环境
    const checkNetworkEnvironment = async () => {
      try {
        const env = await CNKIService.detectNetworkEnvironment()
        setNetworkStatus(env)
        const guide = CNKIService.getAccessGuide(env)
        setAccessGuide(guide)
      } catch (error) {
        console.warn('网络环境检测失败:', error)
      }
    }

    checkNetworkEnvironment()
  }, [])

  useEffect(() => {
    const fetchLiteratureDetail = async () => {
      try {
        setLoading(true)
        const response = await CNKIService.getLiteratureDetail(id)
        
        if (response.success) {
          setLiterature(response.data)
          // 检查是否已收藏
          setIsSaved(storageService.isPaperSaved(id))
        } else {
          setError(response.message)
          toast.error(response.message)
        }
      } catch (err) {
        setError('获取文献详情失败')
        toast.error('获取文献详情失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchLiteratureDetail()
    }
  }, [id])

  // 获取全文内容
  const fetchFullText = async () => {
    try {
      const response = await CNKIService.getFullText(id)
      if (response.success) {
        setFullText(response.data)
        setShowFullText(true)
      } else {
        toast.error(response.message)
      }
    } catch (error) {
      console.error('获取全文失败:', error)
      toast.error('获取全文失败')
    }
  }

  // 处理文献下载
  const handleDownload = async () => {
    if (!literature) return
    
    setDownloading(true)
    try {
      const response = await CNKIService.downloadLiterature(id, downloadFormat)
      
      if (response.success) {
        // 创建下载链接
        const link = document.createElement('a')
        link.href = response.data.url
        link.download = response.data.filename
        link.target = '_blank'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        
        // 如果是Blob URL，需要释放
        if (response.data.url.startsWith('blob:')) {
          URL.revokeObjectURL(response.data.url)
        }
        
        toast.success(`文献${downloadFormat.toUpperCase()}格式下载成功`)
      } else {
        toast.error(response.message)
      }
    } catch (error) {
      console.error('下载失败:', error)
      toast.error('下载失败，请稍后重试')
    } finally {
      setDownloading(false)
    }
  }

  const handleViewOnCNKI = () => {
    if (literature?.url) {
      window.open(literature.url, '_blank')
    } else {
      toast.error('无法打开链接')
    }
  }

  // 切换收藏状态
  const toggleSavePaper = () => {
    if (!literature) return
    
    if (isSaved) {
      storageService.removeSavedPaper(id)
      setIsSaved(false)
      toast.success('已从收藏中移除')
    } else {
      storageService.savePaper(literature)
      setIsSaved(true)
      toast.success('已添加到收藏')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-red-800 mb-2">获取文献详情失败</h3>
          <p className="text-red-700">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
          >
            返回上一页
          </button>
        </div>
      </div>
    )
  }

  if (!literature) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-yellow-800 mb-2">未找到文献</h3>
          <p className="text-yellow-700">未找到ID为 {id} 的文献信息</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors duration-200"
          >
            返回上一页
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-primary-600 hover:text-primary-800 font-medium"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          返回搜索结果
        </button>
      </div>

      <div className="card">
        <div className="p-6">
          {/* 网络环境状态提示 */}
          {accessGuide && (
            <div className={`mb-6 p-4 rounded-lg ${
              accessGuide.status === 'success' ? 'bg-green-50 border border-green-200' :
              accessGuide.status === 'warning' ? 'bg-yellow-50 border border-yellow-200' :
              'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{accessGuide.message}</p>
                  <p className="text-sm text-gray-600 mt-1">{accessGuide.instruction}</p>
                  {accessGuide.action && (
                    <a 
                      href={accessGuide.action.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-block mt-2 px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                    >
                      {accessGuide.action.title}
                    </a>
                  )}
                </div>
                {networkStatus === 'campus' || networkStatus === 'vpn' ? (
                  <div className="text-green-600">
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                ) : (
                  <div className="text-yellow-600">
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <div className="flex justify-between items-start mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{literature.title}</h1>
            <div className="flex space-x-2">
              <button
                onClick={toggleSavePaper}
                className={`p-2 ${
                  isSaved 
                    ? 'text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50' 
                    : 'text-gray-500 hover:text-primary-600 hover:bg-primary-50'
                } rounded-lg transition-colors duration-200`}
                title={isSaved ? '取消收藏' : '收藏文献'}
              >
                {isSaved ? <Star className="h-5 w-5" /> : <StarOff className="h-5 w-5" />}
              </button>
              <button
                onClick={handleViewOnCNKI}
                className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors duration-200"
                title="在知网查看"
              >
                <ExternalLink className="h-5 w-5" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors duration-200"
                title="下载文献"
              >
                <Download className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-6 pb-6 border-b border-gray-200">
            <div className="flex items-center">
              <User className="h-4 w-4 mr-1" />
              {literature.authors?.join(', ')}
            </div>
            <div className="flex items-center">
              <BookOpen className="h-4 w-4 mr-1" />
              {literature.journal}
            </div>
            <div className="flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              {literature.year}年
            </div>
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
              {literature.type === 'journal' ? '期刊论文' : 
               literature.type === 'preprint' ? '预印本' : 
               literature.type === 'conference' ? '会议论文' : 
               literature.type === 'thesis' ? '学位论文' : 
               literature.type === 'book' ? '图书' : '学术文献'}
            </span>
            <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
              数据源: {literature.source === 'CrossRef' ? 'CrossRef' : 
                     literature.source === 'arXiv' ? 'arXiv' : 
                     literature.source === '模拟数据' ? '模拟' : '学术'}
            </span>
            {literature.volume && (
              <span>第{literature.volume}卷</span>
            )}
            {literature.issue && (
              <span>第{literature.issue}期</span>
            )}
            {literature.pages && (
              <span>第{literature.pages}页</span>
            )}
          </div>

          {/* 全文预览和下载选项 */}
          <div className="mb-6">
            <div className="flex flex-wrap gap-4 items-center">
              <button
                onClick={fetchFullText}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200"
              >
                查看全文
              </button>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">下载格式:</span>
                <select
                  value={downloadFormat}
                  onChange={(e) => setDownloadFormat(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="pdf">PDF</option>
                  <option value="bibtex">BibTeX</option>
                  <option value="ris">RIS</option>
                </select>
                
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors duration-200"
                >
                  {downloading ? '下载中...' : '下载'}
                </button>
              </div>
            </div>
            
            {showFullText && fullText && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-2">全文信息</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div>格式: {fullText.format}</div>
                  <div>来源: {fullText.source}</div>
                  <div>开放获取: {fullText.isOpenAccess ? '是' : '否'}</div>
                  {fullText.url && (
                    <div>
                      <a 
                        href={fullText.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-800"
                      >
                        查看全文链接
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {literature.institution && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">作者单位</h3>
              <p className="text-gray-700">{literature.institution}</p>
            </div>
          )}

          {literature.keywords && literature.keywords.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">关键词</h3>
              <div className="flex flex-wrap gap-2">
                {literature.keywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-900 mb-2">摘要</h3>
            <p className="text-gray-700 leading-relaxed">{literature.abstract}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-200">
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-2">统计信息</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">被引次数</span>
                  <span className="font-medium">{literature.citations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">下载次数</span>
                  <span className="font-medium">{literature.downloads}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-2">标识信息</h3>
              <div className="space-y-2">
                {literature.doi && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">DOI</span>
                    <span className="font-mono text-sm">{literature.doi}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">知网链接</span>
                  <button
                    onClick={handleViewOnCNKI}
                    className="text-primary-600 hover:text-primary-800 text-sm flex items-center"
                  >
                    <LinkIcon className="h-4 w-4 mr-1" />
                    查看原文
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}