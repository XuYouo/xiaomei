import React from 'react';
import { 
  TrendingUp, 
  Target, 
  MessageCircle, 
  Award,
  Download,
  FileText,
  BarChart3
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar
} from 'recharts';

const QualityReport = () => {
  // 模拟数据
  const kpiData = [
    {
      title: '平均综合评分',
      value: '8.5',
      unit: '/10',
      change: '+0.3',
      trend: 'up',
      icon: Award,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    {
      title: '问题样本数',
      value: '23',
      unit: '个',
      change: '-5',
      trend: 'down',
      icon: Target,
      color: 'text-red-600',
      bgColor: 'bg-red-50'
    },
    {
      title: '任务完成率',
      value: '92.3',
      unit: '%',
      change: '+2.1%',
      trend: 'up',
      icon: TrendingUp,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: '人均对话轮次',
      value: '4.2',
      unit: '轮',
      change: '+0.8',
      trend: 'up',
      icon: MessageCircle,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50'
    }
  ];

  const trendData = [
    { date: '02-26', score: 7.8, completed: 85 },
    { date: '02-27', score: 8.1, completed: 92 },
    { date: '02-28', score: 8.3, completed: 88 },
    { date: '03-01', score: 8.5, completed: 95 },
    { date: '03-02', score: 8.2, completed: 90 }
  ];

  const radarData = [
    { subject: '意图理解', A: 8.5, fullMark: 10 },
    { subject: '任务完成', A: 9.2, fullMark: 10 },
    { subject: '响应相关', A: 7.8, fullMark: 10 },
    { subject: '交互流畅', A: 8.9, fullMark: 10 },
    { subject: '信息准确', A: 8.1, fullMark: 10 }
  ];

  const issueData = [
    { type: '理解错误', count: 12, percentage: 35 },
    { type: '知识错误', count: 8, percentage: 24 },
    { type: '逻辑错误', count: 6, percentage: 18 },
    { type: '响应延迟', count: 5, percentage: 15 },
    { type: '其他', count: 3, percentage: 8 }
  ];

  const lowScoreSamples = [
    { id: 1, score: 4.2, issue: '未理解用户修改意图', thumbnail: 'https://photo.bj.ide.test.sankuai.com/?keyword=chat,screenshot&width=60&height=60' },
    { id: 2, score: 5.1, issue: '商家信息错误', thumbnail: 'https://photo.bj.ide.test.sankuai.com/?keyword=restaurant,chat&width=60&height=60' },
    { id: 3, score: 5.8, issue: '响应不相关', thumbnail: 'https://photo.bj.ide.test.sankuai.com/?keyword=customer,service&width=60&height=60' }
  ];

  return (
    <div className="space-y-6">
      {/* 页面标题和操作 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">质量报告</h1>
          <p className="text-slate-600 mt-1">AI对话质量分析结果与趋势洞察</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button className="flex items-center space-x-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            <FileText className="w-4 h-4" />
            <span>导出PDF</span>
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            <BarChart3 className="w-4 h-4" />
            <span>导出Excel</span>
          </button>
          <button className="flex items-center space-x-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold px-4 py-2 rounded-lg transition-colors">
            <Download className="w-4 h-4" />
            <span>下载报告</span>
          </button>
        </div>
      </div>

      {/* KPI卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <div key={index} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
                <div className={`text-sm font-medium ${
                  kpi.trend === 'up' ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {kpi.change}
                </div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {kpi.value}
                  <span className="text-sm font-normal text-slate-500 ml-1">{kpi.unit}</span>
                </div>
                <div className="text-sm text-slate-600 mt-1">{kpi.title}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 趋势图 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">质量评分趋势</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 雷达图 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">五维评分分析</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <PolarRadiusAxis 
                  angle={90} 
                  domain={[0, 10]} 
                  tick={{ fontSize: 10 }}
                />
                <Radar
                  name="评分"
                  dataKey="A"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 问题分析和低分样本 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 问题类型分布 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">问题类型分布</h3>
          <div className="space-y-4">
            {issueData.map((issue, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    index === 0 ? 'bg-red-500' :
                    index === 1 ? 'bg-orange-500' :
                    index === 2 ? 'bg-yellow-500' :
                    index === 3 ? 'bg-blue-500' : 'bg-slate-500'
                  }`}></div>
                  <span className="text-sm font-medium text-slate-700">{issue.type}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-20 bg-slate-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        index === 0 ? 'bg-red-500' :
                        index === 1 ? 'bg-orange-500' :
                        index === 2 ? 'bg-yellow-500' :
                        index === 3 ? 'bg-blue-500' : 'bg-slate-500'
                      }`}
                      style={{ width: `${issue.percentage}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-slate-600 w-12 text-right">{issue.count}个</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 低分样本 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">低分样本</h3>
          <div className="space-y-4">
            {lowScoreSamples.map((sample) => (
              <div key={sample.id} className="flex items-center space-x-4 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                <img 
                  src={sample.thumbnail} 
                  alt={`低分样本 ${sample.id}`}
                  className="w-12 h-12 rounded-lg object-cover mx-auto"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-900">评分: {sample.score}/10</span>
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">需改进</span>
                  </div>
                  <p className="text-sm text-slate-600">{sample.issue}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QualityReport;
