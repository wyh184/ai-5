import { useState } from 'react'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { 
  Home, 
  FileText, 
  FileCode, 
  MessageSquare, 
  Settings, 
  Menu, 
  X,
  Brain,
  GraduationCap,
  Search,
  Star
} from 'lucide-react'

const navigation = [
  { name: '首页', href: '/', icon: Home },
  { name: '论文写作', href: '/writer', icon: FileText },
  { name: '模板库', href: '/templates', icon: FileCode },
  { name: '文献检索', href: '/literature', icon: Search },
  { name: '我的收藏', href: '/saved-papers', icon: Star },
  { name: 'AI反馈', href: '/feedback', icon: MessageSquare },
  { name: '设置', href: '/settings', icon: Settings },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* 移动端侧边栏遮罩 */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-20 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 bg-white/95 backdrop-blur-lg border-r border-blue-100 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex items-center justify-between h-20 px-6 border-b border-blue-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold text-secondary-800">AI论文助手</span>
              <p className="text-xs text-secondary-500">学术写作智能辅助</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-lg text-secondary-400 hover:text-secondary-600 hover:bg-blue-50 transition-all duration-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <nav className="mt-8 px-4">
          <ul className="space-y-2">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href
              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      isActive 
                        ? 'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border border-blue-200 shadow-sm' 
                        : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* 侧边栏底部信息 */}
        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-blue-100">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Brain className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">AI智能辅助</span>
            </div>
            <p className="text-xs text-blue-600 leading-relaxed">
              基于先进的AI技术，为您的学术写作提供专业建议
            </p>
          </div>
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="lg:pl-72">
        {/* 顶部导航栏 */}
        <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg border-b border-blue-100">
          <div className="flex items-center justify-between h-20 px-8">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-3 rounded-lg text-secondary-400 hover:text-secondary-600 hover:bg-blue-50 transition-all duration-200"
              >
                <Menu className="h-6 w-6" />
              </button>
              
              <div className="hidden lg:block">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                  {navigation.find(item => item.href === location.pathname)?.name || 'AI论文助手'}
                </h1>
                <p className="text-sm text-secondary-500 mt-1">
                  {location.pathname === '/' && '智能学术写作平台'}
                  {location.pathname === '/writer' && '专业的论文写作编辑器'}
                  {location.pathname === '/templates' && '丰富的学术模板资源'}
                  {location.pathname === '/literature' && '学术文献检索与查阅'}
                  {location.pathname === '/saved-papers' && '个人文献收藏管理'}
                  {location.pathname === '/feedback' && 'AI智能质量分析'}
                  {location.pathname === '/settings' && '个性化设置中心'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-2 bg-blue-50 rounded-full px-4 py-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-blue-700 font-medium">AI系统在线</span>
              </div>
              
              <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center border-2 border-white shadow-lg">
                <GraduationCap className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* 页面内容 */}
        <main className="p-8 lg:p-12">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}