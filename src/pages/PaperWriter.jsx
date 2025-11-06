import { useState, useRef, useEffect } from 'react'
import { Send, RefreshCw, Save, Download, Sparkles, FileText, Brain, ChevronRight, AlertCircle, Quote, CheckCircle, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import { AIService } from '../services/aiService'

export default function PaperWriter() {
  const [title, setTitle] = useState('')
  const [abstract, setAbstract] = useState('')
  const [keywords, setKeywords] = useState('')
  const [introduction, setIntroduction] = useState('')
  const [methodology, setMethodology] = useState('')
  const [results, setResults] = useState('')
  const [conclusion, setConclusion] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeSection, setActiveSection] = useState('title')
  const [paperType, setPaperType] = useState('general')
  const [showAdvancedMode, setShowAdvancedMode] = useState(false)
  const [grammarSuggestions, setGrammarSuggestions] = useState([])
  const [writingTips, setWritingTips] = useState([])
  const [isLoadingTips, setIsLoadingTips] = useState(false)
  const [referenceSuggestions, setReferenceSuggestions] = useState([])
  const [isLoadingReferences, setIsLoadingReferences] = useState(false)
  
  // 论文类型定义
  const paperTypes = [
    { label: '一般学术论文', value: 'general' },
    { label: '研究报告', value: 'research_report' },
    { label: '文献综述', value: 'literature_review' },
    { label: '实验报告', value: 'experimental_report' },
    { label: '毕业论文', value: 'thesis' },
    { label: '期刊文章', value: 'journal_article' },
    { label: '会议论文', value: 'conference_paper' },
    { label: '案例研究', value: 'case_study' },
    { label: '技术报告', value: 'technical_report' },
    { label: '项目申请书', value: 'proposal' }
  ]
  
  const textareaRef = useRef(null)

  const sections = [
    { id: 'title', name: '标题', value: title, setter: setTitle, placeholder: '请输入论文标题...' },
    { id: 'abstract', name: '摘要', value: abstract, setter: setAbstract, placeholder: '请输入摘要内容...' },
    { id: 'keywords', name: '关键词', value: keywords, setter: setKeywords, placeholder: '请输入关键词，用逗号分隔...' },
    { id: 'introduction', name: '引言', value: introduction, setter: setIntroduction, placeholder: '请输入引言内容...' },
    { id: 'methodology', name: '方法', value: methodology, setter: setMethodology, placeholder: '请输入研究方法...' },
    { id: 'results', name: '结果', value: results, setter: setResults, placeholder: '请输入研究结果...' },
    { id: 'conclusion', name: '结论', value: conclusion, setter: setConclusion, placeholder: '请输入结论...' },
  ]

  const currentSection = sections.find(section => section.id === activeSection)

  const handleAISuggest = async () => {
    if (!currentSection?.value.trim()) {
      toast.error('请先输入一些内容作为提示')
      return
    }

    setIsGenerating(true)
    try {
      // 使用AIService生成内容建议
      const context = {
        paperType,
        title,
        abstract,
        keywords,
        introduction,
        methodology,
        results,
        conclusion
      }
      
      const result = await AIService.generateContent(
        currentSection.id,
        currentSection.value,
        context
      )

      if (currentSection && result) {
        // 处理不同格式的返回结果
        const content = result.content || result
        currentSection.setter(content)
        toast.success(`AI建议已生成${result.isMockData ? '（模拟数据）' : ''}！`)
        
        // 生成后自动检查语法
        checkGrammar(content)
      }
    } catch (error) {
      console.error('AI建议生成失败:', error)
      toast.error('生成建议失败，请重试')
    } finally {
      setIsGenerating(false)
    }
  }
  
  const handleAutoComplete = async () => {
    if (!title && activeSection !== 'title') {
      toast.error('请先输入论文标题')
      return
    }

    setIsGenerating(true)
    try {
      // 自动完成逻辑：基于已有的论文信息，扩展当前章节
      const context = {
        paperType,
        title,
        abstract,
        keywords,
        introduction,
        methodology,
        results,
        conclusion
      }
      
      const result = await AIService.expandContent(
        currentSection.value || '',
        currentSection.id,
        null
      )

      if (currentSection && result) {
        const content = result.content || result
        currentSection.setter(content)
        toast.success(`章节已自动完成${result.isMockData ? '（模拟数据）' : ''}！`)
        
        // 生成后自动检查语法
        checkGrammar(content)
      }
    } catch (error) {
      console.error('自动完成失败:', error)
      toast.error('自动完成失败，请重试')
    } finally {
      setIsGenerating(false)
    }
  }
  
  const checkGrammar = async (text) => {
    try {
      const results = await AIService.checkGrammar(text)
      setGrammarSuggestions(results.suggestions || [])
    } catch (error) {
      console.error('语法检查失败:', error)
    }
  }
  
  const loadWritingTips = async (section, content) => {
    setIsLoadingTips(true)
    try {
      const tips = await AIService.getWritingTips(section, content)
      setWritingTips(tips || [])
    } catch (error) {
      console.error('加载写作提示失败:', error)
      setWritingTips([])
    } finally {
      setIsLoadingTips(false)
    }
  }
  
  const getReferenceSuggestions = async () => {
    if (!title) {
      toast.error('请先输入论文标题')
      return
    }
    
    setIsLoadingReferences(true)
    try {
      const context = {
        title,
        abstract,
        keywords
      }
      
      const suggestions = await AIService.getCitationSuggestions(
        title,
        keywords.split(',').map(k => k.trim()),
        abstract
      )
      
      setReferenceSuggestions(suggestions || [])
      
      if (suggestions && suggestions.length > 0) {
        toast.success(`已获取${suggestions.length}条引用建议！`)
      } else {
        toast.info('暂无引用建议')
      }
    } catch (error) {
      console.error('获取引用建议失败:', error)
      toast.error('获取引用建议失败，请重试')
    } finally {
      setIsLoadingReferences(false)
    }
  }
  
  const handleCreateFromTemplate = (type) => {
    setPaperType(type)
    
    // 可以在这里添加基于论文类型的模板初始化逻辑
    toast.info(`已选择${paperTypes.find(t => t.value === type)?.label}`)
  }
  
  // 监听章节切换，加载相应的写作提示
  useEffect(() => {
    if (currentSection) {
      loadWritingTips(currentSection.id, currentSection.value)
    }
  }, [activeSection])

  const handleSave = () => {
    const paperData = {
      title,
      abstract,
      keywords,
      introduction,
      methodology,
      results,
      conclusion,
      savedAt: new Date().toISOString()
    }
    
    localStorage.setItem('currentPaper', JSON.stringify(paperData))
    toast.success('论文已保存到本地！')
  }

  const handleExport = () => {
    const content = `# ${title}

## 摘要
${abstract}

**关键词：** ${keywords}

## 引言
${introduction}

## 方法
${methodology}

## 结果
${results}

## 结论
${conclusion}

---
*生成时间：${new Date().toLocaleString()}*
`

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title || '论文'}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    toast.success('论文已导出！')
  }

  // 计算字数统计
  const getWordCount = (text) => {
    if (typeof text !== 'string') return 0
    return text.trim().length
  }
  const getTotalWordCount = () => {
    return sections.reduce((total, section) => total + getWordCount(section.value), 0)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* 页面标题和统计信息 */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
                  AI 论文写作助手
                </h1>
                <p className="text-gray-600 text-lg">智能化学术写作辅助工具 • 让论文写作更高效</p>
              </div>
            </div>
            
            {/* 字数统计卡片 */}
            <div className="mt-6 lg:mt-0 bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 min-w-[220px]">
              <div className="text-center">
                <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-1">
                  {getTotalWordCount()}
                </div>
                <div className="text-sm text-gray-500 font-medium">总字数统计</div>
                <div className="mt-2 h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
              </div>
            </div>
          </div>

          {/* 操作按钮组 */}
          <div className="flex flex-wrap gap-4 mb-8">
            <button
              onClick={handleSave}
              className="group bg-white/90 backdrop-blur-sm hover:bg-white text-gray-700 hover:text-blue-600 px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200 hover:border-blue-300 flex items-center space-x-2 font-medium"
            >
              <Save className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span>保存草稿</span>
            </button>
            <button
              onClick={handleExport}
              className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-2 font-medium"
            >
              <Download className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span>导出论文</span>
            </button>
            <div className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/20">
              <Sparkles className="h-4 w-4 text-yellow-500 animate-pulse" />
              <span className="text-sm text-gray-600">AI 智能驱动</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 左侧边栏 */}
        <div className="lg:col-span-3">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 sticky top-6 space-y-8">
            {/* 论文类型选择 */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mr-3"></div>
                论文类型
              </h3>
              <div className="space-y-2">
                {paperTypes.slice(0, 4).map((type) => (
                  <button
                    key={type.value}
                    onClick={() => handleCreateFromTemplate(type.value)}
                    className={`w-full text-left p-3 rounded-lg transition-all duration-200 ${paperType === type.value 
                      ? 'bg-blue-100 text-blue-700 border border-blue-300' 
                      : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'}
                    `}
                  >
                    {type.label}
                  </button>
                ))}
                <button 
                  onClick={() => setShowAdvancedMode(!showAdvancedMode)}
                  className="w-full flex items-center justify-between p-3 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg border border-gray-200"
                >
                  <span>{showAdvancedMode ? '收起更多' : '更多类型'}</span>
                  <ChevronRight className={`w-4 h-4 transition-transform duration-200 ${showAdvancedMode ? 'rotate-90' : ''}`} />
                </button>
                
                {showAdvancedMode && (
                  <div className="space-y-2 mt-2">
                    {paperTypes.slice(4).map((type) => (
                      <button
                        key={type.value}
                        onClick={() => handleCreateFromTemplate(type.value)}
                        className={`w-full text-left p-3 rounded-lg transition-all duration-200 ${paperType === type.value 
                          ? 'bg-blue-100 text-blue-700 border border-blue-300' 
                          : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'}
                        `}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            {/* 章节导航与完成状态 */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mr-3"></div>
                论文结构导航
              </h3>
              <div className="mb-3">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-gray-600">完成进度</span>
                  <span className="font-medium text-blue-600">
                    {sections.filter(s => s.value.trim()).length}/{sections.length}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(sections.filter(s => s.value.trim()).length / sections.length) * 100}%` }}
                  ></div>
                </div>
              </div>
              <nav className="space-y-3">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full text-left p-4 rounded-xl transition-all duration-300 transform hover:scale-[1.02] ${
                      activeSection === section.id
                        ? 'bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 border-2 border-blue-200 shadow-lg'
                        : 'bg-gray-50/50 hover:bg-white text-gray-700 hover:text-gray-900 border border-gray-200 hover:border-blue-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">{section.name}</span>
                      {section.value.trim() && (
                        <div className="w-6 h-6 bg-gradient-to-r from-green-400 to-green-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {getWordCount(section.value)} 字
                    </div>
                  </button>
                ))}
              </nav>
            </div>
            
            {/* 引用建议 */}
            <div className="space-y-4">
              <button
                onClick={getReferenceSuggestions}
                disabled={isLoadingReferences || !title}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <BookOpen className="w-5 h-5" />
                <span>{isLoadingReferences ? '获取中...' : '获取引用建议'}</span>
              </button>
              
              {referenceSuggestions && referenceSuggestions.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-500 mb-3">推荐引用 ({referenceSuggestions.length})</h4>
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                    {referenceSuggestions.slice(0, 3).map((ref, index) => (
                      <div key={index} className="p-3 bg-amber-50 rounded-lg border border-amber-100 text-sm">
                        <p className="font-medium text-gray-800 line-clamp-1">{ref.title || `推荐引用 ${index + 1}`}</p>
                        <p className="text-gray-600 mt-1">
                          {ref.author || '作者不详'} ({ref.year || '年份不详'})
                        </p>
                      </div>
                    ))}
                    {referenceSuggestions.length > 3 && (
                      <button 
                        className="text-amber-600 text-sm hover:text-amber-800 w-full text-center py-1"
                        onClick={() => console.log('Show all references')}
                      >
                        查看全部 {referenceSuggestions.length} 条
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 主要内容区域 */}
        <div className="lg:col-span-9 space-y-8">
          {/* 当前编辑章节 */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {currentSection?.name || '请选择要编辑的章节'}
              </h2>
              <p className="text-gray-500 mb-6">{currentSection?.placeholder}</p>
              
              {currentSection && (
                <div className="space-y-6">
                  {activeSection === 'title' && (
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={currentSection.placeholder}
                      className="w-full px-6 py-4 text-lg font-medium bg-white/90 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-300 focus:border-blue-500 transition-all duration-300 shadow-sm hover:shadow-md"
                    />
                  )}
                  
                  {activeSection === 'keywords' && (
                    <input
                      type="text"
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder={currentSection.placeholder}
                      className="w-full px-6 py-4 bg-white/90 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-300 focus:border-blue-500 transition-all duration-300 shadow-sm hover:shadow-md"
                    />
                  )}
                  
                  {activeSection !== 'title' && activeSection !== 'keywords' && (
                    <textarea
                      ref={textareaRef}
                      value={currentSection.value}
                      onChange={(e) => {
                        currentSection.setter(e.target.value)
                        // 当用户输入时清除语法建议，需要重新检查
                        setGrammarSuggestions([])
                      }}
                      placeholder={currentSection.placeholder}
                      className="w-full min-h-[300px] px-6 py-4 bg-white/90 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-300 focus:border-blue-500 resize-none transition-all duration-300 shadow-sm hover:shadow-md"
                    />
                  )}
                  
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="text-sm text-gray-500">
                      {getWordCount(currentSection.value)} 字
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => console.log('Reset section')}
                        className="group bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 flex items-center space-x-2 font-medium border border-gray-300"
                      >
                        <RefreshCw className="h-4 w-4 group-hover:scale-110 transition-transform" />
                        <span>重置章节</span>
                      </button>
                      <button
                    onClick={handleAutoComplete}
                    disabled={isGenerating || (activeSection !== 'title' && !title)}
                    className="group bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-5 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="h-5 w-5 group-hover:scale-110 transition-transform" />
                    <span>{isGenerating ? 'AI生成中...' : '自动完成'}</span>
                  </button>
                      <button
                        onClick={handleAISuggest}
                        disabled={isGenerating}
                        className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isGenerating ? (
                          <RefreshCw className="h-5 w-5 animate-spin" />
                        ) : (
                          <Brain className="h-5 w-5 group-hover:scale-110 transition-transform" />
                        )}
                        <span>{isGenerating ? 'AI生成中...' : 'AI智能建议'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* 语法建议 */}
          {grammarSuggestions && grammarSuggestions.length > 0 && (
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <AlertCircle className="w-5 h-5 mr-3 text-amber-500" />
                语法与风格建议
              </h3>
              <div className="space-y-4">
                {grammarSuggestions.map((suggestion, index) => (
                  <div key={index} className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <div className="flex items-start">
                      <Quote className="w-5 h-5 text-amber-500 mr-3 mt-1 flex-shrink-0" />
                      <div>
                        <p className="text-amber-900 font-medium">{suggestion.issue || '优化建议'}</p>
                        <p className="text-amber-800 mt-1 text-sm">{suggestion.suggestion || suggestion.message || suggestion}</p>
                      </div>
                    </div>
                  </div>
                ))}
                <button 
                  onClick={() => setGrammarSuggestions([])}
                  className="w-full text-center text-amber-600 hover:text-amber-800 text-sm py-2"
                >
                  关闭建议
                </button>
              </div>
            </div>
          )}
          
          {/* AI写作提示 */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full mr-3"></div>
              写作提示
            </h3>
            {isLoadingTips ? (
              <div className="py-6 text-center text-gray-500">
                <RefreshCw className="w-5 h-5 mx-auto animate-spin mb-2" />
                <p>正在加载写作提示...</p>
              </div>
            ) : writingTips && writingTips.length > 0 ? (
              <div className="space-y-4">
                {writingTips.map((tip, index) => (
                  <div key={index} className="p-4 bg-green-50 rounded-lg border border-green-100">
                    <div className="flex items-start">
                      <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-1 flex-shrink-0" />
                      <p className="text-gray-800">{tip.text || tip}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                  <span className="text-white text-lg">💡</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-blue-900 mb-2 text-lg">AI 写作建议</h4>
                  <p className="text-blue-800 leading-relaxed">
                    {activeSection === 'title' && '标题应简洁明了，准确反映论文核心内容，建议控制在20字以内。'}
                    {activeSection === 'abstract' && '摘要应包含研究目的、方法、结果和结论，建议200-300字。'}
                    {activeSection === 'keywords' && '关键词应选取能反映论文主题的专业术语，建议3-5个。'}
                    {activeSection === 'introduction' && '引言应阐述研究背景、意义和目的，为读者提供研究脉络。'}
                    {activeSection === 'methodology' && '方法部分应详细描述研究设计、数据来源和分析方法。'}
                    {activeSection === 'results' && '结果应客观呈现实验数据，避免主观解释。'}
                    {activeSection === 'conclusion' && '结论应总结主要发现，指出研究意义和未来方向。'}
                  </p>
                  <div className="mt-4 flex items-center space-x-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-blue-700 text-sm font-medium">AI 实时分析中...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}