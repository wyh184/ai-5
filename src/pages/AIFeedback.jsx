import { useState } from 'react'
import { Upload, FileText, BarChart3, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AIFeedback() {
  const [uploadedFile, setUploadedFile] = useState(null)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleFileUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      if (file.type === 'text/plain' || file.type === 'application/pdf' || file.name.endsWith('.md')) {
        setUploadedFile(file)
        toast.success(`已上传文件：${file.name}`)
      } else {
        toast.error('请上传文本文件（.txt, .md）或PDF文件')
      }
    }
  }

  const handleAnalyze = async () => {
    if (!uploadedFile) {
      toast.error('请先上传论文文件')
      return
    }

    setIsAnalyzing(true)
    try {
      // 模拟AI分析过程
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      // 模拟分析结果
      const mockResult = {
        overallScore: 85,
        scores: {
          structure: 90,
          clarity: 80,
          originality: 75,
          academicLevel: 88
        },
        feedback: [
          {
            type: 'positive',
            message: '论文结构清晰，逻辑性强，各章节之间过渡自然。'
          },
          {
            type: 'improvement',
            message: '建议在引言部分增加更多相关研究的引用，以增强论文的学术背景。'
          },
          {
            type: 'improvement',
            message: '方法部分的描述可以更加详细，特别是实验设计的 rationale。'
          },
          {
            type: 'positive',
            message: '结果呈现方式很好，图表清晰，数据分析充分。'
          }
        ],
        suggestions: [
          '考虑在讨论部分对比更多相关研究',
          '建议增加研究的局限性分析',
          '可以在结论部分提出更具体的未来研究方向',
          '检查参考文献格式是否符合期刊要求'
        ],
        statistics: {
          wordCount: 8500,
          citationCount: 45,
          figureCount: 8,
          tableCount: 3
        }
      }
      
      setAnalysisResult(mockResult)
      toast.success('AI分析完成！')
    } catch (error) {
      toast.error('分析失败，请重试')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 80) return 'text-yellow-600'
    if (score >= 70) return 'text-orange-600'
    return 'text-red-600'
  }

  const getScoreBgColor = (score) => {
    if (score >= 90) return 'bg-green-100'
    if (score >= 80) return 'bg-yellow-100'
    if (score >= 70) return 'bg-orange-100'
    return 'bg-red-100'
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">AI论文反馈</h1>
        <p className="text-gray-600">
          上传您的论文，获得AI智能分析和改进建议
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 上传区域 */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">上传论文</h2>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors duration-200">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">拖拽文件到此处或点击上传</p>
            <p className="text-sm text-gray-500 mb-4">支持 .txt, .md, .pdf 格式</p>
            <label className="btn-primary cursor-pointer">
              选择文件
              <input
                type="file"
                className="hidden"
                onChange={handleFileUpload}
                accept=".txt,.md,.pdf"
              />
            </label>
          </div>

          {uploadedFile && (
            <div className="mt-4 p-4 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <FileText className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-900">{uploadedFile.name}</p>
                  <p className="text-sm text-green-700">
                    大小: {(uploadedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!uploadedFile || isAnalyzing}
            className="w-full mt-6 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>AI分析中...</span>
              </div>
            ) : (
              '开始AI分析'
            )}
          </button>
        </div>

        {/* 分析结果 */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">分析结果</h2>
          
          {analysisResult ? (
            <div className="space-y-6">
              {/* 总体评分 */}
              <div className={`p-6 rounded-lg ${getScoreBgColor(analysisResult.overallScore)}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">总体评分</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      基于结构、清晰度、原创性等综合评估
                    </p>
                  </div>
                  <div className={`text-3xl font-bold ${getScoreColor(analysisResult.overallScore)}`}>
                    {analysisResult.overallScore}
                    <span className="text-lg">/100</span>
                  </div>
                </div>
              </div>

              {/* 详细评分 */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">详细评分</h3>
                <div className="space-y-3">
                  {Object.entries(analysisResult.scores).map(([key, score]) => (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-gray-700 capitalize">
                        {key === 'structure' ? '结构' : 
                         key === 'clarity' ? '清晰度' :
                         key === 'originality' ? '原创性' : '学术水平'}
                      </span>
                      <div className="flex items-center space-x-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              score >= 90 ? 'bg-green-500' :
                              score >= 80 ? 'bg-yellow-500' :
                              score >= 70 ? 'bg-orange-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                        <span className={`text-sm font-medium ${getScoreColor(score)}`}>
                          {score}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI反馈 */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">AI反馈</h3>
                <div className="space-y-2">
                  {analysisResult.feedback.map((item, index) => (
                    <div key={index} className="flex items-start space-x-2 p-3 bg-gray-50 rounded-lg">
                      {item.type === 'positive' ? (
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-yellow-500 mt-0.5" />
                      )}
                      <p className="text-gray-700 text-sm">{item.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 改进建议 */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">改进建议</h3>
                <ul className="space-y-2">
                  {analysisResult.suggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <span className="text-primary-600 font-bold">•</span>
                      <span className="text-gray-700 text-sm">{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 统计信息 */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">统计信息</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-primary-600">{analysisResult.statistics.wordCount}</p>
                    <p className="text-sm text-gray-600">总字数</p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-primary-600">{analysisResult.statistics.citationCount}</p>
                    <p className="text-sm text-gray-600">引用数</p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-primary-600">{analysisResult.statistics.figureCount}</p>
                    <p className="text-sm text-gray-600">图表数</p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-primary-600">{analysisResult.statistics.tableCount}</p>
                    <p className="text-sm text-gray-600">表格数</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">等待分析</h3>
              <p className="text-gray-600">上传论文后点击分析按钮获得AI反馈</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}