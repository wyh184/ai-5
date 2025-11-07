import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, BookOpen, GraduationCap, FilePlus, Search, Award } from 'lucide-react';
import { Button } from '../components/ui/button';
import ProjectDashboard from '../components/ProjectDashboard';
import { Project, User } from '../types';

const HomePage: React.FC = () => {
  // Mock用户数据
  const [user] = useState<User>({
    id: 1,
    email: 'user@example.com',
    username: '学术研究者',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  });

  // Mock项目数据
  const [projects] = useState<Project[]>([
    {
      id: 1,
      user_id: 1,
      title: '人工智能在医学诊断中的应用研究',
      description: '探索深度学习算法在医学影像分析中的应用，重点关注肿瘤检测的准确性和效率提升。',
      status: 'active',
      created_at: '2024-11-10T10:00:00Z'
    },
    {
      id: 2,
      user_id: 1,
      title: '可持续发展目标的量化评估方法',
      description: '建立一套综合评估体系，用于衡量各国可持续发展目标的实现进度，为政策制定提供数据支持。',
      status: 'active',
      created_at: '2024-10-25T14:30:00Z'
    },
    {
      id: 3,
      user_id: 1,
      title: '新能源汽车电池技术发展趋势',
      description: '分析近五年来电动汽车电池技术的发展历程，预测未来技术路线和市场前景。',
      status: 'completed',
      created_at: '2024-09-15T09:20:00Z'
    },
    {
      id: 4,
      user_id: 1,
      title: '城市交通拥堵问题解决方案研究',
      description: '基于大数据分析，提出智能交通系统的优化方案，缓解城市交通压力。',
      status: 'archived',
      created_at: '2024-08-05T16:45:00Z'
    },
    {
      id: 5,
      user_id: 1,
      title: '教育科技对学习效果的影响评估',
      description: '通过对照实验，评估不同教育科技工具对学生学习动机和成绩的影响。',
      status: 'active',
      created_at: '2024-11-01T11:10:00Z'
    }
  ]);

  // 快捷功能数据
  const quickActions = [
    {
      id: 1,
      title: '新建论文',
      description: '开始一篇新的学术论文',
      icon: <FilePlus className="h-6 w-6" />,
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
      borderColor: 'border-blue-200',
      href: '/writer'
    },
    {
      id: 2,
      title: '搜索文献',
      description: '查找相关研究资料',
      icon: <Search className="h-6 w-6" />,
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      borderColor: 'border-purple-200',
      href: '/literature'
    },
    {
      id: 3,
      title: '上传文献',
      description: '导入已有研究资料',
      icon: <Upload className="h-6 w-6" />,
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      borderColor: 'border-green-200',
      href: '/literature'
    },
    {
      id: 4,
      title: '使用模板',
      description: '从模板开始写作',
      icon: <GraduationCap className="h-6 w-6" />,
      bgColor: 'bg-amber-50',
      textColor: 'text-amber-700',
      borderColor: 'border-amber-200',
      href: '/templates'
    }
  ];

  return (
    <div className="space-y-8">
      {/* 欢迎信息 */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">欢迎回来，{user.username}</h1>
              <p className="text-blue-100 text-lg mb-4">继续您的学术研究之旅</p>
              <Link to="/writer">
                <Button className="bg-white text-blue-700 hover:bg-blue-50 px-6 py-2 rounded-lg btn-transition">
                  <BookOpen className="mr-2 h-5 w-5" />
                  开始写作
                </Button>
              </Link>
            </div>
            
            {/* 统计卡片 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full md:w-auto">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <div className="text-3xl font-bold">{projects.filter(p => p.status === 'active').length}</div>
                <div className="text-blue-100 text-sm mt-1">进行中项目</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <div className="text-3xl font-bold">{projects.filter(p => p.status === 'completed').length}</div>
                <div className="text-blue-100 text-sm mt-1">已完成项目</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 快捷功能 */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">快捷功能</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <Link to={action.href} key={action.id} className="block">
              <div 
                className={`${action.bgColor} ${action.borderColor} rounded-xl p-5 border card-hover border-l-4 transition-all duration-300 hover:shadow-md`}
              >
                <div className={`${action.textColor} mb-3`}>
                  {action.icon}
                </div>
                <h3 className={`font-bold text-lg mb-1 ${action.textColor}`}>{action.title}</h3>
                <p className="text-gray-600 text-sm">{action.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 项目列表 */}
      <section>
        <ProjectDashboard user={user} projects={projects} />
      </section>
    </div>
  );
};

export default HomePage;