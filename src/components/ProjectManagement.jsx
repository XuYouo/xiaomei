import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, FileArchive, Loader2, Plus, RotateCcw, Search, Upload } from 'lucide-react';
import { useCreateProject, useProjects, useStartJob, useUploadZip } from '@/hooks/useProjects';

const defaultWeights = {
  intentAccuracy: 0.2,
  taskCompletion: 0.2,
  responseRelevance: 0.2,
  interactionFluency: 0.2,
  infoAccuracy: 0.2,
};

const weightLabels = [
  { key: 'intentAccuracy', label: '意图理解' },
  { key: 'taskCompletion', label: '任务完成' },
  { key: 'responseRelevance', label: '响应相关' },
  { key: 'interactionFluency', label: '交互流畅' },
  { key: 'infoAccuracy', label: '信息准确' },
];

function statusMeta(status) {
  if (status === 'completed') return { label: '已完成', color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle2 };
  if (status === 'analyzing') return { label: '分析中', color: 'text-blue-600', bg: 'bg-blue-50', icon: Clock };
  if (status === 'failed') return { label: '失败', color: 'text-red-600', bg: 'bg-red-50', icon: AlertCircle };
  return { label: '待执行', color: 'text-amber-700', bg: 'bg-amber-50', icon: AlertCircle };
}

const ProjectManagement = ({ activeProjectId, onSelectProject, onOpenReport }) => {
  const { data: projects = [], isLoading, error } = useProjects();
  const createProjectMutation = useCreateProject();
  const uploadZipMutation = useUploadZip();
  const startJobMutation = useStartJob();

  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    weights: defaultWeights,
  });
  const [message, setMessage] = useState('');

  const filteredProjects = useMemo(() => {
    return projects.filter((item) => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [projects, searchTerm]);

  const handleWeightChange = (key, value) => {
    const numeric = Number(value);
    setForm((prev) => ({
      ...prev,
      weights: {
        ...prev.weights,
        [key]: numeric,
      },
    }));
  };

  const handleCreateProject = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      await createProjectMutation.mutateAsync(form);
      setShowCreateModal(false);
      setForm({ name: '', description: '', weights: defaultWeights });
      setMessage('项目创建成功');
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleUploadZip = async (projectId, file) => {
    if (!file) return;
    setMessage('');

    try {
      const summary = await uploadZipMutation.mutateAsync({ projectId, file });
      setMessage(`上传完成: 成功 ${summary.accepted}，重复 ${summary.duplicated}，跳过 ${summary.skipped}`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleStartJob = async (projectId, mode = 'full') => {
    setMessage('');
    try {
      await startJobMutation.mutateAsync({ projectId, mode });
      setMessage(mode === 'retry_failed' ? '已发起失败样本重试任务' : '已发起分析任务');
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">项目管理</h1>
          <p className="text-slate-600 mt-1">创建项目、上传 ZIP 截图并发起异步分析任务</p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          新建项目
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="搜索项目名称..."
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
        />
      </div>

      {message ? (
        <div className="text-sm px-3 py-2 rounded-lg bg-slate-100 text-slate-700">{message}</div>
      ) : null}

      {error ? <div className="text-red-600">加载失败: {error.message}</div> : null}

      {isLoading ? (
        <div className="text-slate-500">加载中...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredProjects.map((project) => {
            const meta = statusMeta(project.status);
            const Icon = meta.icon;
            const latestJob = project.latestJob;
            const canRetry = Number(latestJob?.failed_count || 0) > 0;
            const isSelected = activeProjectId === project.id;

            return (
              <div
                key={project.id}
                className={`bg-white border rounded-xl p-5 shadow-sm ${isSelected ? 'border-amber-400' : 'border-slate-200'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => onSelectProject(project.id)}
                  >
                    <h3 className="text-lg font-semibold text-slate-900">{project.name}</h3>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">{project.description || '暂无描述'}</p>
                  </button>

                  <div className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full ${meta.bg} ${meta.color}`}>
                    <Icon className="w-3 h-3" />
                    {meta.label}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <div>截图数量: <span className="font-medium text-slate-900">{project.screenshot_count || 0}</span></div>
                  <div>平均评分: <span className="font-medium text-slate-900">{project.avg_score || 0}/10</span></div>
                  {latestJob ? (
                    <>
                      <div>任务进度: <span className="font-medium text-slate-900">{latestJob.processed_count}/{latestJob.total_count}</span></div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-2 bg-amber-400" style={{ width: `${project.progress || 0}%` }} />
                      </div>
                    </>
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 text-sm">
                    <Upload className="w-4 h-4" />
                    上传 ZIP
                    <input
                      type="file"
                      accept=".zip"
                      className="hidden"
                      onChange={(e) => handleUploadZip(project.id, e.target.files?.[0])}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handleStartJob(project.id, 'full')}
                    className="px-3 py-2 rounded-lg text-sm bg-amber-400 hover:bg-amber-500 text-slate-900 font-medium"
                    disabled={startJobMutation.isPending}
                  >
                    {startJobMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : '开始分析'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartJob(project.id, 'retry_failed')}
                    className="px-3 py-2 rounded-lg text-sm border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
                    disabled={!canRetry || startJobMutation.isPending}
                  >
                    <RotateCcw className="w-4 h-4" />
                    重试失败
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(project.id);
                      onOpenReport();
                    }}
                    className="px-3 py-2 rounded-lg text-sm border border-slate-300 hover:bg-slate-50"
                  >
                    查看报告
                  </button>
                </div>

                {latestJob?.last_error ? (
                  <div className="mt-3 text-xs text-red-600 flex items-center gap-1">
                    <FileArchive className="w-3 h-3" />
                    最近错误: {latestJob.last_error}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal ? (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
          <form onSubmit={handleCreateProject} className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">新建评测项目</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">关闭</button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-700 mb-1">项目名称</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-1">项目描述</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-3">评分权重（自动归一化）</label>
                <div className="space-y-2">
                  {weightLabels.map((item) => (
                    <div key={item.key} className="grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-4 text-sm text-slate-700">{item.label}</div>
                      <input
                        className="col-span-6"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={form.weights[item.key]}
                        onChange={(e) => handleWeightChange(item.key, e.target.value)}
                      />
                      <div className="col-span-2 text-right text-sm text-slate-600">{form.weights[item.key].toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 border border-slate-300 rounded-lg">取消</button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold"
                disabled={createProjectMutation.isPending}
              >
                {createProjectMutation.isPending ? '创建中...' : '创建项目'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
};

export default ProjectManagement;
