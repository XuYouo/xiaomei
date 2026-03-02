import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { getDashboardMetrics } from '@/api/projects';

const cards = [
  { key: 'avgScore', title: '跨项目平均分', unit: '/10', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'issueRate', title: '样本失败率', unit: '%', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
  { key: 'jobSuccessRate', title: '任务成功率', unit: '%', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-50' },
  { key: 'totalProjects', title: '项目总数', unit: '个', icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50' },
];

const Dashboard = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: getDashboardMetrics,
    refetchInterval: 8000,
  });

  if (error) {
    return <div className="text-red-600">仪表盘加载失败: {error.message}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">仪表盘</h1>
        <p className="text-slate-600 mt-1">跨项目质量总览与任务健康状态</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((item) => {
          const Icon = item.icon;
          const value = isLoading ? '-' : data?.[item.key] ?? '-';
          return (
            <div key={item.key} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2 rounded-lg ${item.bg}`}>
                  <Icon className={`w-5 h-5 ${item.color}`} />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {value}
                <span className="ml-1 text-sm font-normal text-slate-500">{item.unit}</span>
              </div>
              <div className="text-sm text-slate-600 mt-1">{item.title}</div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-2">MVP 说明</h3>
        <p className="text-slate-600 leading-7">
          当前版本已支持项目创建、ZIP 批量上传、异步任务执行、问题归因统计与 JSON/CSV 导出。建议将 API 与 Worker 保持常驻以获得稳定进度更新。
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
