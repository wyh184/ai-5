import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Filter, ChevronDown, ChevronUp, Clock, CheckCircle2, Archive, MoreHorizontal } from 'lucide-react';
import { ProjectDashboardProps } from '../types';

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ user, projects }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);

  // 格式化日期
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  // 获取状态显示信息
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'active':
        return { 
          text: '进行中', 
          className: 'bg-blue-100 text-blue-800',
          icon: <Clock className="h-3 w-3 mr-1" />
        };
      case 'completed':
        return { 
          text: '已完成', 
          className: 'bg-green-100 text-green-800',
          icon: <CheckCircle2 className="h-3 w-3 mr-1" />
        };
      case 'archived':
        return { 
          text: '已归档', 
          className: 'bg-gray-100 text-gray-800',
          icon: <Archive className="h-3 w-3 mr-1" />
        };
      default:
        return { 
          text: '未知', 
          className: 'bg-gray-100 text-gray-800',
          icon: null
        };
    }
  };

  // 过滤项目
  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          project.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = statusFilter === 'all' || project.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  // 切换下拉菜单
  const toggleDropdown = (projectId: number) => {
    setOpenDropdown(openDropdown === projectId ? null : projectId);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 页面标题和操作栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">我的项目</h1>
          <p className="text-gray-500 mt-1">管理和跟踪您的研究项目</p>
        </div>
        
        <Link to="/writer" className="block">
          <button
            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2 text-white px-4 py-2 rounded-lg btn-transition"
          >
            <PlusCircle className="w-4 h-4" />
            新建项目
          </button>
        </Link>
      </div>

      {/* 搜索和筛选 */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="搜索项目标题或描述..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
        
        <div className="relative">
          <button
            className="gap-2 border border-gray-300 px-4 py-2 rounded-lg flex items-center hover:bg-gray-50 transition-colors"
            onClick={() => setFilterOpen(!filterOpen)}
            aria-expanded={filterOpen}
            aria-haspopup="true"
          >
            <Filter className="w-4 h-4" />
            {statusFilter === 'all' ? '全部状态' : getStatusInfo(statusFilter).text}
            {filterOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {filterOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10 py-1 animate-fade-in">
              <button
                className={`w-full text-left px-4 py-2 text-sm rounded-md ${statusFilter === 'all' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}
                onClick={() => {
                  setStatusFilter('all');
                  setFilterOpen(false);
                }}
              >
                全部状态
              </button>
              <button
                className={`w-full text-left px-4 py-2 text-sm rounded-md ${statusFilter === 'active' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}
                onClick={() => {
                  setStatusFilter('active');
                  setFilterOpen(false);
                }}
              >
                进行中
              </button>
              <button
                className={`w-full text-left px-4 py-2 text-sm rounded-md ${statusFilter === 'completed' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}
                onClick={() => {
                  setStatusFilter('completed');
                  setFilterOpen(false);
                }}
              >
                已完成
              </button>
              <button
                className={`w-full text-left px-4 py-2 text-sm rounded-md ${statusFilter === 'archived' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}
                onClick={() => {
                  setStatusFilter('archived');
                  setFilterOpen(false);
                }}
              >
                已归档
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 项目网格 */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const statusInfo = getStatusInfo(project.status);
            const isDropdownOpen = openDropdown === project.id;
            
            return (
              <div
                key={project.id}
                className="overflow-hidden border-t-4 border-t-blue-500 rounded-xl bg-white shadow-sm hover:shadow-md card-hover transition-all duration-300"
              >
                <div className="p-6">
                  {/* 项目标题和状态 */}
                  <div className="flex justify-between items-start mb-4">
                    <Link 
                      to={`/project/${project.id}`} 
                      className="font-bold text-xl text-gray-800 line-clamp-2 hover:text-blue-600 transition-colors"
                    >
                      {project.title}
                    </Link>
                    
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${statusInfo.className} flex items-center`}>
                        {statusInfo.icon}
                        {statusInfo.text}
                      </span>
                      
                      <div className="relative">
                        <button
                          className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onClick={() => toggleDropdown(project.id)}
                          aria-label="项目操作"
                          aria-expanded={isDropdownOpen}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        
                        {isDropdownOpen && (
                          <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-20 animate-fade-in">
                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-t-md">
                              编辑项目
                            </button>
                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                              {project.status === 'active' ? '归档项目' : '激活项目'}
                            </button>
                            <button className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-md">
                              删除项目
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* 项目描述 */}
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {project.description || '暂无项目描述'}
                  </p>
                  
                  {/* 底部信息 */}
                  <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                    <div className="text-sm text-gray-500">
                      创建于: {formatDate(project.created_at)}
                    </div>
                    <Link 
                      to={`/project/${project.id}`} 
                      className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
                    >
                      查看详情 →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-gray-50 border border-dashed border-gray-300 rounded-xl animate-fade-in">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-700">
              {searchTerm || statusFilter !== 'all' ? '没有找到匹配的项目' : '还没有创建任何项目'}
            </h3>
            <p className="text-gray-500 max-w-md">
              {searchTerm || statusFilter !== 'all'
                ? '尝试调整搜索条件或筛选条件来查看更多项目'
                : '点击下方按钮开始创建您的第一个研究项目'}
            </p>
            <Link to="/writer" className="block">
              <button
                className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 btn-transition"
              >
                <PlusCircle className="w-4 h-4" />
                新建项目
              </button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};


export default ProjectDashboard;