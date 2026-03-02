import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, BarChart3, Download, FileJson, FolderOpen } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getLatestReport, getReportExportUrl } from '@/api/reports';
import { useProjects } from '@/hooks/useProjects';

const QualityReport = ({ activeProjectId, onBackToProjects }) => {
  const { data: projects = [] } = useProjects();

  const selectedProject = useMemo(() => {
    if (!projects.length) return null;
    if (!activeProjectId) return projects[0];
    return projects.find((item) => item.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  const reportQuery = useQuery({
    queryKey: ['latest-report', selectedProject?.id],
    queryFn: () => getLatestReport(selectedProject.id),
    enabled: Boolean(selectedProject?.id),
  });

  const report = reportQuery.data?.report_json;
  const reportId = reportQuery.data?.id;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">质量报告</h1>
          <p className="text-slate-600 mt-1">项目级评分、归因分布与低分样本洞察</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToProjects}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 inline-flex items-center gap-1"
          >
            <FolderOpen className="w-4 h-4" />
            返回项目
          </button>

          {selectedProject && reportId ? (
            <>
              <a
                href={getReportExportUrl(selectedProject.id, reportId, 'json')}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <FileJson className="w-4 h-4" />
                导出 JSON
              </a>
              <a
                href={getReportExportUrl(selectedProject.id, reportId, 'csv')}
                className="px-3 py-2 bg-amber-400 hover:bg-amber-500 rounded-lg text-sm font-semibold text-slate-900 inline-flex items-center gap-1"
              >
                <Download className="w-4 h-4" />
                导出 CSV
              </a>
            </>
          ) : null}
        </div>
      </div>

      {selectedProject ? (
        <div className="text-sm text-slate-600">当前项目: <span className="font-medium text-slate-900">{selectedProject.name}</span></div>
      ) : (
        <div className="text-sm text-slate-500">暂无项目，请先在项目管理页创建项目。</div>
      )}

      {reportQuery.isLoading ? <div className="text-slate-500">报告加载中...</div> : null}

      {reportQuery.error ? (
        <div className="px-3 py-2 bg-red-50 text-red-700 rounded-lg text-sm inline-flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {reportQuery.error.message}
        </div>
      ) : null}

      {!reportQuery.isLoading && !report ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-slate-500">
          当前项目暂无可用报告。请先上传截图并发起分析任务。
        </div>
      ) : null}

      {report ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-sm text-slate-600">平均综合评分</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{report.kpi?.avgOverallScore || 0}<span className="text-sm text-slate-500"> /10</span></div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-sm text-slate-600">低分样本数</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{report.kpi?.issueSampleCount || 0}<span className="text-sm text-slate-500"> 个</span></div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-sm text-slate-600">任务完成率</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{report.kpi?.taskCompletionRate || 0}<span className="text-sm text-slate-500"> %</span></div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-sm text-slate-600">平均置信度</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{report.kpi?.averageConfidence || 0}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">评分趋势</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.trendSeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">五维评分雷达</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={report.dimensionRadar || []}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" />
                    <PolarRadiusAxis angle={90} domain={[0, 10]} />
                    <Radar dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.35} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">问题归因分布</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.issueDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="type" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">低分样本</h3>
              <div className="space-y-3 max-h-64 overflow-auto pr-1">
                {(report.lowScoreSamples || []).slice(0, 10).map((item) => (
                  <div key={item.screenshotId} className="p-3 border border-slate-200 rounded-lg flex items-start gap-3">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt={item.fileName} className="w-14 h-14 rounded object-cover" />
                    ) : (
                      <div className="w-14 h-14 rounded bg-slate-100" />
                    )}
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-900">{item.fileName}</div>
                      <div className="text-xs text-slate-600 mt-1">评分 {item.score} / 10 · {item.issueCategory}</div>
                      <div className="text-xs text-slate-600 mt-1 line-clamp-2">{item.issue}</div>
                    </div>
                  </div>
                ))}

                {!(report.lowScoreSamples || []).length ? (
                  <div className="text-sm text-slate-500">暂无低分样本</div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-amber-600" />
              <h3 className="text-lg font-semibold text-slate-900">明细样本（前 5 条）</h3>
            </div>
            <div className="space-y-2 text-sm">
              {(report.details || []).slice(0, 5).map((item) => (
                <div key={item.screenshotId} className="p-3 border border-slate-200 rounded-lg">
                  <div className="font-medium text-slate-900">{item.screenshotId}</div>
                  <div className="text-slate-600 mt-1">{item.issueCategory} · {item.overallScore}/10 · {item.issueReason}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default QualityReport;
