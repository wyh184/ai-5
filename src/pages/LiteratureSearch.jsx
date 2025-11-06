import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BookOpen, Calendar, User, Download, ExternalLink, History, Trash2, LogIn, LogOut, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import CNKIService from '../services/cnkiService'
import storageService from '../services/storageService'

export default function LiteratureSearch() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedYear, setSelectedYear] = useState('all')
  const [selectedType, setSelectedType] = useState('all')
  const [searchHistory, setSearchHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userInfo, setUserInfo] = useState(null)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showUserDropdown, setShowUserDropdown] = useState(false)

  // 加载搜索历史和检查登录状态
  useEffect(() => {
    const history = storageService.getSearchHistory(10)
    setSearchHistory(history)
    
    // 检查用户登录状态
    checkLoginStatus()
  }, [])
  
  // 检查登录状态
  const checkLoginStatus = () => {
    const loggedIn = CNKIService.isLoggedIn()
    setIsLoggedIn(loggedIn)
    if (loggedIn) {
      const user = CNKIService.getUserInfo()
      setUserInfo(user)
    }
  }
  
  // 处理登录
  const handleLogin = async (values) => {
    try {
      const result = await CNKIService.login(values.username, values.password)
      if (result.success) {
        setIsLoggedIn(true)
        setUserInfo(result.userInfo)
        setShowLoginModal(false)
        toast.success('登录成功！')
      } else {
        toast.error(result.message)
      }
    } catch (error) {
      console.error('登录出错:', error)
      toast.error('登录失败，请稍后重试')
    }
  }
  
  // 处理登出
  const handleLogout = () => {
    CNKIService.logout()
    setIsLoggedIn(false)
    setUserInfo(null)
    setShowUserDropdown(false)
    toast.success('已成功登出')
  }
  
  // 登录表单验证
  const validateLoginForm = (values) => {
    const errors = {}
    if (!values.username) {
      errors.username = '请输入用户名'
    }
    if (!values.password) {
      errors.password = '请输入密码'
    }
    return errors
  }

  // 年份选项
  const currentYear = new Date().getFullYear()
  const years = ['all', ...Array.from({length: 10}, (_, i) => currentYear - i)]
  
  // 文献类型选项
  const types = [
    { id: 'all', name: '全部类型' },
    { id: 'journal', name: '期刊论文' },
    { id: 'conference', name: '会议论文' },
    { id: 'thesis', name: '学位论文' },
    { id: 'book', name: '图书' }
  ]

  // 搜索功能
  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) {
      toast.error('请输入搜索关键词')
      return
    }

    setIsLoading(true)
    
    try {
      const filters = {
        year: selectedYear === 'all' ? undefined : selectedYear,
        type: selectedType === 'all' ? undefined : selectedType,
        // 传递登录状态信息
        loggedIn: isLoggedIn
      }

      const response = await CNKIService.searchLiterature(searchQuery, filters)
      
      if (response.success) {
        setSearchResults(response.data)
        
        // 保存搜索历史
        storageService.addSearchHistory(searchQuery, filters, response.data.length)
        
        // 更新搜索历史显示
        const history = storageService.getSearchHistory(10)
        setSearchHistory(history)
        
        toast.success(`找到 ${response.data.length} 条相关文献`)
      } else {
        toast.error(response.message)
        setSearchResults([])
      }
    } catch (error) {
      console.error('搜索出错:', error)
      toast.error('搜索失败，请稍后重试')
      setSearchResults([])
    } finally {
      setIsLoading(false)
    }
  }

  // 从历史记录搜索
  const searchFromHistory = (historyItem) => {
    setSearchQuery(historyItem.query)
    setSelectedYear(historyItem.filters.year || 'all')
    setSelectedType(historyItem.filters.type || 'all')
    setShowHistory(false)
    
    // 延迟执行搜索，确保状态更新完成
    setTimeout(() => {
      handleSearch()
    }, 100)
  }

  // 清除搜索历史
  const clearSearchHistory = () => {
    if (window.confirm('确定要清除所有搜索历史吗？')) {
      storageService.clearSearchHistory()
      setSearchHistory([])
      toast.success('搜索历史已清除')
    }
  }

  // 点击外部关闭搜索历史
  useEffect(() => {
    const handleClickOutside = (event) => {
      const searchContainer = document.querySelector('.search-container')
      if (searchContainer && !searchContainer.contains(event.target)) {
        setShowHistory(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // 跳转到详情页面
  const viewDetail = (id) => {
    navigate(`/literature/${id}`)
  }

  // 跳转到知网查看详情
  const viewOnCNKI = (url) => {
    if (url) {
      window.open(url, '_blank')
    } else {
      toast.error('无法打开链接')
    }
  }

  // 下载文献
  const downloadLiterature = async (id) => {
    toast.success('开始下载文献...')
    try {
      // 使用登录后的认证信息调用知网下载服务
      const result = await CNKIService.downloadLiterature(id, 'pdf')
      if (result.success) {
        toast.success('文献下载成功！')
      } else {
        toast.error(result.message || '文献下载失败')
      }
    } catch (error) {
      console.error('下载出错:', error)
      toast.error('下载失败，请稍后重试')
    }
  }

  // 登录模态框组件
  const LoginModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">知网账号登录</h3>
          <button
            onClick={() => setShowLoginModal(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6">
          <Formik
            initialValues={{ username: '', password: '' }}
            validate={validateLoginForm}
            onSubmit={handleLogin}
          >
            {({ isSubmitting }) => (
              <Form>
                <div className="mb-4">
                  <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                    用户名
                  </label>
                  <Field
                    type="text"
                    id="username"
                    name="username"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    placeholder="请输入中央财经大学学号/工号"
                  />
                  <ErrorMessage name="username" component="div" className="text-red-500 text-xs mt-1" />
                </div>
                
                <div className="mb-6">
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                    密码
                  </label>
                  <Field
                    type="password"
                    id="password"
                    name="password"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    placeholder="请输入密码"
                  />
                  <ErrorMessage name="password" component="div" className="text-red-500 text-xs mt-1" />
                </div>
                
                <div className="mb-4 text-sm text-gray-500">
                  <p>登录后可直接通过知网官网进行文献检索与下载</p>
                  <p className="mt-1">未注册？请联系 <a href="https://lib.cufe.edu.cn" className="text-primary-600 hover:text-primary-800">中央财经大学图书馆</a></p>
                </div>
                
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2 px-4 bg-primary-600 text-white font-medium rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      登录中...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <LogIn className="h-4 w-4 mr-2" />
                      登录
                    </div>
                  )}
                </button>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  )
  
  return (
    <div className="max-w-7xl mx-auto">
      {/* 顶部导航栏 */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">文献检索</h1>
            <p className="text-gray-600">从知网数据库检索学术文献，支持关键词、作者、机构等多种检索方式</p>
          </div>
          
          {/* 用户登录/状态区域 */}
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-full text-sm font-medium transition-colors"
                >
                  <User className="h-4 w-4 text-gray-600" />
                  <span>{userInfo?.name || userInfo?.username}</span>
                  <ChevronDown className={`h-4 w-4 text-gray-600 transition-transform ${showUserDropdown ? 'transform rotate-180' : ''}`} />
                </button>
                
                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 py-1">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-700">{userInfo?.institution || '未知机构'}</p>
                      <p className="text-xs text-gray-500">{userInfo?.username}</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                    >
                      <LogOut className="h-4 w-4 mr-2 text-gray-500" />
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full text-sm font-medium transition-colors"
              >
                <LogIn className="h-4 w-4" />
                <span>登录知网</span>
              </button>
            )}
          </div>
        </div>
        
        {/* 登录状态提示 */}
        {isLoggedIn ? (
          <div className="bg-green-50 border border-green-200 rounded-md px-4 py-2 flex items-center text-green-800 text-sm">
            <svg className="h-5 w-5 text-green-500 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            已登录：{userInfo?.name || userInfo?.username} - 您可以直接通过知网官网下载文献
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md px-4 py-2 flex items-center text-yellow-800 text-sm">
            <svg className="h-5 w-5 text-yellow-500 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            未登录：部分文献可能无法下载，请登录中央财经大学账号以获取完整访问权限
          </div>
        )}
      </div>

      {/* 搜索表单 */}
      <div className="card mb-8">
        <form onSubmit={handleSearch} className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-grow search-container">
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
                搜索关键词
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setShowHistory(true)}
                  placeholder="输入文献标题、作者、关键词等..."
                  className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                {searchHistory.length > 0 && (
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <History className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* 搜索历史下拉菜单 */}
              {showHistory && searchHistory.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-10 mt-1">
                  <div className="p-2 border-b border-gray-200 flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">搜索历史</span>
                    <button
                      onClick={clearSearchHistory}
                      className="text-gray-400 hover:text-red-500"
                      title="清除历史"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {searchHistory.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => searchFromHistory(item)}
                        className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-900">{item.query}</span>
                          <span className="text-xs text-gray-500">{item.date}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {item.resultsCount} 条结果
                          {item.filters.year && ` • ${item.filters.year}年`}
                          {item.filters.type && ` • ${types.find(t => t.id === item.filters.type)?.name || item.filters.type}`}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full md:w-auto px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-colors duration-200 flex items-center"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    搜索中...
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5 mr-2" />
                    搜索文献
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="year" className="block text-sm font-medium text-gray-700 mb-2">
                发表年份
              </label>
              <select
                id="year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              >
                {years.map(year => (
                  <option key={year} value={year}>
                    {year === 'all' ? '全部年份' : `${year}年`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
                文献类型
              </label>
              <select
                id="type"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              >
                {types.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </div>

      {/* 搜索结果 */}
      {searchResults.length > 0 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              搜索结果 <span className="text-gray-500 text-base">({searchResults.length} 条)</span>
            </h2>
            <div className="text-sm text-gray-500">
              数据来源：<span className="text-primary-600 font-medium">
                {searchResults.length > 0 && searchResults[0].source === 'CrossRef' ? 'CrossRef学术数据库' : 
                 searchResults.length > 0 && searchResults[0].source === 'arXiv' ? 'arXiv预印本库' : 
                 searchResults.length > 0 && searchResults[0].source === '模拟数据' ? '模拟数据（备用）' : 
                 '多源学术数据库'}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {searchResults.map((result) => (
              <div key={result.id} className="card hover:shadow-lg transition-shadow duration-200">
                <div className="p-6">
                  <div className="flex justify-between items-start">
                    <h3 
                      className="text-lg font-semibold text-gray-900 mb-2 cursor-pointer hover:text-primary-600 transition-colors duration-200"
                      onClick={() => viewDetail(result.id)}
                    >
                      {result.title}
                    </h3>
                    <div className="flex space-x-2">
              <button
                onClick={() => viewOnCNKI(result.url)}
                className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors duration-200"
                title="在知网查看"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  if (!isLoggedIn) {
                    setShowLoginModal(true)
                    toast.error('请先登录以下载文献')
                  } else {
                    downloadLiterature(result.id)
                  }
                }}
                className={`p-2 ${isLoggedIn ? 'text-gray-500 hover:text-primary-600 hover:bg-primary-50' : 'text-gray-300 cursor-not-allowed'}`} 
                title={isLoggedIn ? '下载文献' : '请先登录以下载文献'}
                disabled={!isLoggedIn}
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      {result.authors?.join(', ')}
                    </div>
                    <div className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-1" />
                      {result.journal}
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {result.year}年
                    </div>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                      {result.type === 'journal' ? '期刊论文' : 
                       result.type === 'preprint' ? '预印本' : 
                       result.type === 'conference' ? '会议论文' : 
                       result.type === 'thesis' ? '学位论文' : 
                       result.type === 'book' ? '图书' : '学术文献'}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                      {result.source === 'CrossRef' ? 'CrossRef' : 
                       result.source === 'arXiv' ? 'arXiv' : 
                       result.source === '模拟数据' ? '模拟' : '学术'}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-4 line-clamp-2">
                    {result.abstract}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex space-x-4 text-sm text-gray-500">
                      <span>被引: {result.citations}</span>
                      <span>下载: {result.downloads}</span>
                    </div>
                    <button
                      onClick={() => viewDetail(result.id)}
                      className="text-primary-600 hover:text-primary-800 font-medium text-sm flex items-center"
                    >
                      查看详情
                      <ExternalLink className="h-4 w-4 ml-1" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* 登录模态框 */}
      {showLoginModal && <LoginModal />}

      {/* 空状态 */}
      {!isLoading && searchResults.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">暂无搜索结果</h3>
          <p className="mt-1 text-sm text-gray-500">
            请输入关键词开始搜索文献，或调整搜索条件。
          </p>
        </div>
      )}

      {/* 加载状态 */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      )}
    </div>
  )
}