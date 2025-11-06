import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Download, Eye, Search, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PaperTemplates() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const templates = [
    {
      id: 1,
      title: '计算机科学论文模板',
      category: 'computer-science',
      description: '适用于人工智能、机器学习、软件工程等领域的研究论文',
      sections: ['摘要', '引言', '相关工作', '方法', '实验', '结果', '结论'],
      difficulty: '中级',
      downloads: 1250
    },
    {
      id: 2,
      title: '医学研究论文模板',
      category: 'medicine',
      description: '临床医学、基础医学研究的标准论文格式模板',
      sections: ['摘要', '引言', '材料与方法', '结果', '讨论', '结论'],
      difficulty: '高级',
      downloads: 890
    },
    {
      id: 3,
      title: '经济学论文模板',
      category: 'economics',
      description: '经济学、金融学、管理学等社会科学研究论文模板',
      sections: ['摘要', '引言', '文献综述', '理论框架', '实证分析', '结论'],
      difficulty: '中级',
      downloads: 756
    },
    {
      id: 4,
      title: '教育学研究模板',
      category: 'education',
      description: '教育研究、教学实验、学习分析等相关论文模板',
      sections: ['摘要', '引言', '研究方法', '数据分析', '讨论', '教育启示'],
      difficulty: '初级',
      downloads: 634
    },
    {
      id: 5,
      title: '工程技术论文模板',
      category: 'engineering',
      description: '工程技术、应用科学领域的研究论文写作模板',
      sections: ['摘要', '引言', '技术方案', '实验验证', '结果分析', '应用前景'],
      difficulty: '中级',
      downloads: 923
    },
    {
      id: 6,
      title: '社会科学研究模板',
      category: 'social-science',
      description: '社会学、心理学、人类学等定性研究论文模板',
      sections: ['摘要', '引言', '理论背景', '研究方法', '发现', '讨论'],
      difficulty: '高级',
      downloads: 445
    }
  ]

  const categories = [
    { id: 'all', name: '全部分类' },
    { id: 'computer-science', name: '计算机科学' },
    { id: 'medicine', name: '医学' },
    { id: 'economics', name: '经济学' },
    { id: 'education', name: '教育学' },
    { id: 'engineering', name: '工程技术' },
    { id: 'social-science', name: '社会科学' }
  ]

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleUseTemplate = (template) => {
    toast.success(`已选择模板：${template.title}`)
    // 这里可以添加跳转到写作页面的逻辑，并传递模板数据
  }

  const handlePreview = (template) => {
    toast.success(`预览功能开发中：${template.title}`)
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case '初级': return 'bg-green-100 text-green-800'
      case '中级': return 'bg-yellow-100 text-yellow-800'
      case '高级': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">论文模板库</h1>
        <p className="text-gray-600">
          选择适合您研究领域的专业模板，快速开始论文写作
        </p>
      </div>

      {/* 搜索和筛选 */}
      <div className="mb-8 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索模板..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10 w-full"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field pl-10 w-full sm:w-48"
          >
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 模板列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((template) => (
          <div key={template.id} className="card hover:shadow-md transition-shadow duration-200">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {template.title}
                  </h3>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(template.difficulty)}`}>
                    {template.difficulty}
                  </span>
                </div>
              </div>
            </div>
            
            <p className="text-gray-600 text-sm mb-4">
              {template.description}
            </p>
            
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-900 mb-2">包含章节：</h4>
              <div className="flex flex-wrap gap-2">
                {template.sections.map((section, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-md"
                  >
                    {section}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <div className="flex items-center space-x-1">
                  <Download className="h-4 w-4" />
                  <span>{template.downloads}</span>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => handlePreview(template)}
                  className="btn-secondary text-sm px-3 py-1 flex items-center space-x-1"
                >
                  <Eye className="h-3 w-3" />
                  <span>预览</span>
                </button>
                <Link
                  to="/writer"
                  onClick={() => handleUseTemplate(template)}
                  className="btn-primary text-sm px-3 py-1 flex items-center space-x-1"
                >
                  <FileText className="h-3 w-3" />
                  <span>使用</span>
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">未找到相关模板</h3>
          <p className="text-gray-600">请尝试调整搜索条件或浏览其他分类</p>
        </div>
      )}
    </div>
  )
}