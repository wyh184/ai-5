import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, Location } from 'react-router-dom';
import {
  Home,
  FileText,
  FileCode,
  MessageSquare,
  Settings,
  Menu,
  X,
  Search,
  Star,
  BookOpen,
  GraduationCap,
  Brain,
  LucideIcon
} from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: number; // 可选的通知角标
}

const navigation: NavigationItem[] = [
  { name: '首页', href: '/', icon: Home },
  { name: '论文写作', href: '/writer', icon: BookOpen },
  { name: '模板库', href: '/templates', icon: FileCode },
  { name: '文献检索', href: '/literature', icon: Search, badge: 3 }, // 显示新文献角标
  { name: '我的收藏', href: '/saved-papers', icon: Star },
  { name: 'AI反馈', href: '/feedback', icon: MessageSquare },
  { name: '设置', href: '/settings', icon: Settings },
];

const Layout: React.FC = (): JSX.Element => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [activeItem, setActiveItem] = useState<string>('');
  const location: Location = useLocation();
  
  // 检测激活的导航项
  useEffect(() => {
    const path = location.pathname.split('/')[1] || '';
    const matchingItem = navigation.find(item => 
      path === '' ? item.href === '/' : item.href.includes(path)
    );
    if (matchingItem) {
      setActiveItem(matchingItem.href);
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 全局通知容器 */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'white',
            borderRadius: '0.375rem',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e2e8f0',
          },
        }}
      />

      {/* 移动端侧边栏遮罩 */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-20 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 侧边栏 - 优化样式 */}
      <div 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-all duration-300 ease-in-out lg:translate-x-0 shadow-lg ${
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
            aria-label="关闭侧边栏"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <nav className="mt-8 px-4">
          <ul className="space-y-2">
            {navigation.map((item: NavigationItem) => {
              const isActive = activeItem === item.href;
              const Icon = item.icon;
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
                    <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span className="font-medium">{item.name}</span>
                    {item.badge && (
                      <span className="ml-auto inline-flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-xs font-bold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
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
        {/* 顶部导航栏 - 优化样式 */}
        <div className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
          <div className="flex items-center justify-between h-20 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-3 rounded-lg text-gray-700 hover:text-blue-700 hover:bg-blue-50 transition-all duration-200"
                aria-label="打开侧边栏"
              >
                <Menu className="h-6 w-6" />
              </button>
              
              <div className="hidden lg:block">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                  {navigation.find(item => item.href === location.pathname)?.name || 'AI论文助手'}
                </h1>
                <p className="text-sm text-gray-500 mt-1">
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
            
            {/* 用户信息和设置 */}
              <div className="flex items-center space-x-5">
                {/* 搜索按钮 */}
                <button className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors btn-transition">
                  <Search className="h-5 w-5" />
                </button>
                
                {/* 通知按钮 */}
                <button className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors btn-transition relative">
                  <MessageSquare className="h-5 w-5" />
                  <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-red-500 border-2 border-white" />
                </button>
                
                {/* 用户头像 */}
                <div className="relative">
                  <button className="flex items-center justify-center h-10 w-10 rounded-full bg-blue-100 text-blue-600 font-medium overflow-hidden btn-transition">
                    <span className="truncate max-w-full">研</span>
                  </button>
                </div>
              </div>
          </div>
        </div>

          {/* 主内容 - 优化样式 */}
          <main className="p-4 sm:p-6 lg:p-8 animate-fade-in">
            <Outlet />
          </main>
      </div>
    </div>
  );
};

export default Layout;