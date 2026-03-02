import React from 'react';
import { 
  LayoutDashboard, 
  FolderOpen, 
  Settings, 
  FileText, 
  Target,
  Search,
  Bell,
  User
} from 'lucide-react';

const Layout = ({ children, currentPage, onNavigate }) => {
  const navigationItems = [
    { id: 'dashboard', label: '仪表盘', icon: LayoutDashboard },
    { id: 'projects', label: '项目管理', icon: FolderOpen },
    { id: 'api-config', label: 'API配置', icon: Settings },
    { id: 'reports', label: '历史报告', icon: FileText },
    { id: 'calibration', label: '标注校准', icon: Target },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* 侧边导航 */}
      <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-sm border-r border-slate-200">
        <div className="p-6">
          <h1 className="text-xl font-bold text-slate-900">AI对话质量分析平台</h1>
        </div>
        
        <nav className="mt-6">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center px-6 py-3 text-left transition-colors duration-200 ${
                  isActive 
                    ? 'bg-amber-50 text-amber-700 border-r-2 border-amber-400' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 主内容区域 */}
      <div className="ml-64">
        {/* 顶部栏 */}
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="搜索项目或报告..."
                  className="pl-10 pr-4 py-2 w-80 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-slate-400 hover:text-slate-600 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
              </button>
              
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-slate-900" />
                </div>
                <span className="text-sm font-medium text-slate-700">质量评测团队</span>
              </div>
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
