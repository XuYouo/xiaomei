import express from 'express';
import { supabase } from '../db/supabase.js';
import { asyncHandler } from '../utils/http.js';

const router = express.Router();

function toCsvRow(values) {
  return values
    .map((value) => {
      const text = String(value ?? '');
      if (text.includes(',') || text.includes('"') || text.includes('\n')) {
        return `"${text.replaceAll('"', '""')}"`;
      }
      return text;
    })
    .join(',');
}

router.get('/:projectId/reports/latest', asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const { data, error } = await supabase
    .from('report_snapshots')
    .select('id, project_id, job_id, report_json, created_at')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`读取最新报告失败: ${error.message}`);
  }

  if (!data) {
    return res.status(404).json({ error: '暂无报告' });
  }

  res.json(data);
}));

router.get('/:projectId/reports/:reportId/export.json', asyncHandler(async (req, res) => {
  const { projectId, reportId } = req.params;

  const { data, error } = await supabase
    .from('report_snapshots')
    .select('id, project_id, job_id, report_json, created_at')
    .eq('id', reportId)
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) {
    throw new Error(`读取报告失败: ${error.message}`);
  }

  if (!data) {
    return res.status(404).json({ error: '报告不存在' });
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="report-${projectId}-${reportId}.json"`);
  res.send(JSON.stringify(data.report_json, null, 2));
}));

router.get('/:projectId/reports/:reportId/export.csv', asyncHandler(async (req, res) => {
  const { projectId, reportId } = req.params;

  const { data, error } = await supabase
    .from('report_snapshots')
    .select('id, project_id, report_json')
    .eq('id', reportId)
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) {
    throw new Error(`读取报告失败: ${error.message}`);
  }

  if (!data) {
    return res.status(404).json({ error: '报告不存在' });
  }

  const details = data.report_json?.details || [];
  const header = [
    'screenshotId',
    'overallScore',
    'issueCategory',
    'issueReason',
    'improvementAdvice',
    'confidence',
    'intentAccuracy',
    'taskCompletion',
    'responseRelevance',
    'interactionFluency',
    'infoAccuracy',
    'analyzedAt',
  ];

  const rows = details.map((item) => toCsvRow([
    item.screenshotId,
    item.overallScore,
    item.issueCategory,
    item.issueReason,
    item.improvementAdvice,
    item.confidence,
    item.scores?.intentAccuracy,
    item.scores?.taskCompletion,
    item.scores?.responseRelevance,
    item.scores?.interactionFluency,
    item.scores?.infoAccuracy,
    item.analyzedAt,
  ]));

  const csv = [toCsvRow(header), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="report-${projectId}-${reportId}.csv"`);
  res.send(csv);
}));

export default router;
