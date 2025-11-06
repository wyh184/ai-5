import { Link } from 'react-router-dom'
import { FileText, ArrowRight, Sparkles, Users, Award, Brain, Target, Zap, PenTool } from 'lucide-react'

const HomePage = () => {
  const features = [
    {
      title: '智能选题',
      description: 'AI分析学术趋势，为您推荐前沿研究方向',
      icon: Target,
      color: 'from-blue-500 to-blue-600'
    },
    {
      title: '结构优化',
      description: '自动优化论文结构，确保逻辑清晰严谨',
      icon: Zap,
      color: 'from-green-500 to-green-600'
    },
    {
      title: '语言润色',
      description: 'AI智能润色，提升论文语言表达质量',
      icon: PenTool,
      color: 'from-purple-500 to-purple-600'
    },
    {
      title: '引用管理',
      description: '自动生成标准引用格式，管理参考文献',
      icon: FileText,
      color: 'from-orange-500 to-orange-600'
    }
  ]

  const steps = [
    {
      number: '01',
      title: '选择模板',
      description: '从丰富的学术模板中选择适合您研究领域的模板',
      icon: FileText
    },
    {
      number: '02',
      title: '智能写作',
      description: '使用AI辅助写作功能，高效完成论文各章节内容',
      icon: Brain
    },
    {
      number: '03',
      title: '质量分析',
      description: '获得AI对论文的深度分析和专业改进建议',
      icon: Award
    }
  ]

  return (
    <div className="space-y-20 lg:space-y-32">
      {/* 英雄区域 */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-blue-50 opacity-60"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-100/20 via-transparent to-transparent"></div>
        
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8 py-20 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="mb-8 inline-flex items-center space-x-2 bg-blue-100 rounded-full px-4 py-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">AI驱动的学术写作平台</span>
            </div>
            
            <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-8 leading-tight">
              智能论文写作
              <span className="text-gradient block mt-2">学术助手</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              基于先进的AI技术，为您的学术写作提供全方位支持。从选题到成稿，
              让每一篇论文都达到学术标准，提升写作效率与质量。
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                to="/writer"
                className="inline-flex items-center space-x-2 bg-blue-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl group"
              >
                <span>开始写作</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              
              <Link
                to="/templates"
                className="inline-flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg border-2 border-blue-200 hover:bg-blue-50 transition-all duration-200 group"
              >
                <FileText className="w-5 h-5" />
                <span>查看模板</span>
              </Link>
            </div>
          </div>
          
          {/* 装饰性元素 */}
          <div className="absolute top-20 right-20 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
          <div className="absolute bottom-20 left-20 w-72 h-72 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{animationDelay: '1s'}}></div>
        </div>
      </section>

      {/* 功能特性 */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            强大的学术写作功能
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            集成多项AI技术，为您的学术写作提供全方位支持，让每一篇论文都更加出色
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-2 group">
              <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:shadow-xl transition-shadow`}>
                <feature.icon className="w-8 h-8 text-white" />
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                {feature.title}
              </h3>
              
              <p className="text-gray-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 使用步骤 */}
      <section className="bg-gradient-to-r from-blue-50 to-blue-100/50 py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              简单三步，完成论文
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              从选题到成稿，AI论文助手让学术写作变得简单高效
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {steps.map((step, index) => (
              <div key={index} className="text-center group">
                <div className="relative mb-8">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300">
                    <step.icon className="w-10 h-10 text-white" />
                  </div>
                  
                  <div className="absolute -top-2 -right-2 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-lg font-bold text-blue-600">{step.number}</span>
                  </div>
                  
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-12 -right-16 w-32 h-0.5 bg-gradient-to-r from-blue-300 to-transparent"></div>
                  )}
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  {step.title}
                </h3>
                
                <p className="text-gray-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-16">
            <Link
              to="/writer"
              className="inline-flex items-center space-x-2 bg-blue-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl group"
            >
              <span>立即开始写作</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* 信任与数据 */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-12 lg:p-16 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 text-center">
            <div className="group">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold mb-2">10,000+</div>
              <div className="text-blue-100">学者信赖</div>
            </div>
            
            <div className="group">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold mb-2">50,000+</div>
              <div className="text-blue-100">论文完成</div>
            </div>
            
            <div className="group">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                <Award className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold mb-2">95%</div>
              <div className="text-blue-100">满意度</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA区域 */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 py-20 lg:py-32">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
            开始您的学术写作之旅
          </h2>
          
          <p className="text-xl text-blue-100 mb-12 leading-relaxed">
            加入数万名学者的行列，体验AI辅助学术写作的强大功能。
            让您的每一篇论文都更加出色。
          </p>
          
          <Link
            to="/writer"
            className="inline-flex items-center space-x-3 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-all duration-200 shadow-2xl hover:shadow-3xl group"
          >
            <span>免费开始写作</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default HomePage