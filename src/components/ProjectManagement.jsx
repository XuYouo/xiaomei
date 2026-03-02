import React, { useState } from 'react';
import { 
  Plus, 
  Image, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Search,
  Filter,
  MoreVertical
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const ProjectManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // 模拟项目数据
  const projects = [
    {
      id: 1,
      name: '小美外卖对话质量评测',
      screenshotCount: 156,
      status: 'completed',
      createdAt: '2026-03-01',
      avgScore: 8.5,
      scoreData: [
        { name: '优秀', value: 45, color: '#10B981' },
        { name: '良好', value: 35, color: '#3B82F6' },
        { name: '需改进', value: 20, color: '#F59E0B' }
      ]
    },
    {
      id: 2,
      name: '美团酒店预订对话分析',
      screenshotCount: 89,
      status: 'analyzing',
      createdAt: '2026-03-02',
      avgScore: 7.2,
      scoreData: [
        { name: '优秀', value: 30, color: '#10B981' },
        { name: '良好', value: 40, color: '#3B82F6' },
        { name: '需改进', value: 30, color: '#F59E0B' }
      ]
    },
    {
      id: 3,
      name: '美团买菜客服对话评测',
      screenshotCount: 234,
      status: 'pending',
      createdAt: '2026-02-28',
      avgScore: 0,
      scoreData: []
    }
  ];

  const getStatusInfo = (status) => {
    switch (status) {
      case 'completed':
        return { 
          label: '已完成', 
          icon: CheckCircle, 
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-50'
        };
      case 'analyzing':
        return { 
          label: '分析中', 
          icon: Clock, 
          color: 'text-blue-600',
          bgColor: 'bg-blue-50'
        };
      case 'pending':
        return { 
          label: '待上传', 
          icon: AlertCircle, 
          color: 'text-amber-600',
          bgColor: 'bg-amber-50'
        };
      default:
        return { 
          label: '未知', 
          icon: AlertCircle, 
          color: 'text-slate-600',
          bgColor: 'bg-slate-50'
        };
    }
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* 页面标题和操作 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">项目管理</h1>
          <p className="text-slate-600 mt-1">创建和管理AI对话质量评测项目</p>
        </div>
        
        <button className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors">
          <Plus className="w-4 h-4" />
          <span>新建项目</span>
        </button>
      </div>

      {/* 搜索和筛选 */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="搜索项目名称..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
          />
        </div>
        
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
        >
          <option value="all">全部状态</option>
          <option value="pending">待上传</option>
          <option value="analyzing">分析中</option>
          <option value="completed">已完成</option>
        </select>
      </div>

      {/* 项目卡片网格 */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const statusInfo = getStatusInfo(project.status);
            const StatusIcon = statusInfo.icon;
            
            return (
              <div
                key={project.id}
                className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 p-6 cursor-pointer border border-slate-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">
                      {project.name}
                    </h3>
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {statusInfo.label}
                    </div>
                  </div>
                  
                  <button className="text-slate-400 hover:text-slate-600 transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-slate-600">
                    <Image className="w-4 h-4 mr-2" />
                    <span>{project.screenshotCount} 张截图</span>
                  </div>
                  
                  <div className="flex items-center text-sm text-slate-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>创建于 {project.createdAt}</span>
                  </div>

                  {project.status === 'completed' && (
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-slate-600">
                        平均评分: <span className="font-semibold text-slate-900">{project.avgScore}/10</span>
                      </div>
                      <div className="w-16 h-16">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={project.scoreData}
                              cx="50%"
                              cy="50%"
                              innerRadius={20}
                              outerRadius={30}
                              dataKey="value"
                            >
                              {project.scoreData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 空状态 */
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <Image className="w-12 h-12 text-slate-400" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 mb-2">暂无项目</h3>
          <p className="text-slate-600 mb-6">开始创建您的第一个AI对话质量评测项目</p>
          <button className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold px-6 py-3 rounded-lg transition-colors">
            上传截图开始分析
          </button>
        </div>
      )}
    </div>
  );
};

export default ProjectManagement;
