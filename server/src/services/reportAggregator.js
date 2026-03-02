import { supabase, storageBucket } from '../db/supabase.js';
import { ISSUE_CATEGORIES, SCORE_KEYS } from '../utils/constants.js';

function round(value, decimals = 2) {
  const n = Number(value || 0);
  const p = 10 ** decimals;
  return Math.round(n * p) / p;
}

function mapRadar(scoresSum, total) {
  return [
    { subject: '意图理解', key: 'intentAccuracy' },
    { subject: '任务完成', key: 'taskCompletion' },
    { subject: '响应相关', key: 'responseRelevance' },
    { subject: '交互流畅', key: 'interactionFluency' },
    { subject: '信息准确', key: 'infoAccuracy' },
  ].map((item) => ({
    subject: item.subject,
    value: total > 0 ? round(scoresSum[item.key] / total, 2) : 0,
    fullMark: 10,
  }));
}

function buildIssueDistribution(results) {
  const counts = ISSUE_CATEGORIES.reduce((acc, item) => ({ ...acc, [item]: 0 }), {});

  for (const item of results) {
    const category = ISSUE_CATEGORIES.includes(item.issue_category) ? item.issue_category : '其他';
    counts[category] += 1;
  }

  return ISSUE_CATEGORIES.map((type) => {
    const count = counts[type];
    const percentage = results.length ? round((count / results.length) * 100, 1) : 0;
    return { type, count, percentage };
  }).filter((item) => item.count > 0);
}

function buildTrendSeries(historyReports, latestAvgScore, completionRate) {
  const history = historyReports
    .map((item) => {
      const date = new Date(item.created_at);
      return {
        date: `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
        score: item.report_json?.kpi?.avgOverallScore || 0,
        completionRate: item.report_json?.kpi?.taskCompletionRate || 0,
      };
    })
    .slice(-6);

  const now = new Date();
  history.push({
    date: `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    score: latestAvgScore,
    completionRate,
  });

  return history;
}

export async function buildAndStoreReportSnapshot({ projectId, jobId }) {
  const { data: results, error: resultsError } = await supabase
    .from('analysis_results')
    .select('id, screenshot_id, scores, overall_score, issue_category, issue_reason, advice, confidence, created_at')
    .eq('job_id', jobId)
    .order('overall_score', { ascending: true });

  if (resultsError) {
    throw new Error(`读取分析结果失败: ${resultsError.message}`);
  }

  const safeResults = results || [];
  const total = safeResults.length;

  const scoreSum = SCORE_KEYS.reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
  let overallSum = 0;
  let confidenceSum = 0;
  let taskCompletionGood = 0;

  for (const item of safeResults) {
    overallSum += Number(item.overall_score || 0);
    confidenceSum += Number(item.confidence || 0);

    if (Number(item.scores?.taskCompletion || 0) >= 7) {
      taskCompletionGood += 1;
    }

    for (const key of SCORE_KEYS) {
      scoreSum[key] += Number(item.scores?.[key] || 0);
    }
  }

  const avgOverallScore = total ? round(overallSum / total, 2) : 0;
  const taskCompletionRate = total ? round((taskCompletionGood / total) * 100, 1) : 0;
  const avgConfidence = total ? round(confidenceSum / total, 3) : 0;
  const issueSampleCount = safeResults.filter((item) => Number(item.overall_score) < 6).length;

  const lowScoreItems = safeResults.filter((item) => Number(item.overall_score) < 6).slice(0, 20);
  const screenshotIds = lowScoreItems.map((item) => item.screenshot_id);

  let screenshotMap = new Map();
  if (screenshotIds.length) {
    const { data: screenshots } = await supabase
      .from('screenshots')
      .select('id, file_name, storage_path')
      .in('id', screenshotIds);

    screenshotMap = new Map((screenshots || []).map((item) => {
      const publicUrl = supabase.storage.from(storageBucket).getPublicUrl(item.storage_path).data.publicUrl;
      return [item.id, { ...item, publicUrl }];
    }));
  }

  const lowScoreSamples = lowScoreItems.map((item) => {
    const screenshot = screenshotMap.get(item.screenshot_id);
    return {
      screenshotId: item.screenshot_id,
      fileName: screenshot?.file_name || 'unknown',
      score: Number(item.overall_score),
      issue: item.issue_reason,
      issueCategory: item.issue_category,
      thumbnailUrl: screenshot?.publicUrl || '',
    };
  });

  const issueDistribution = buildIssueDistribution(safeResults);
  const dimensionRadar = mapRadar(scoreSum, total);

  const { data: historyReports } = await supabase
    .from('report_snapshots')
    .select('created_at, report_json')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });

  const trendSeries = buildTrendSeries(historyReports || [], avgOverallScore, taskCompletionRate);

  const reportPayload = {
    projectId,
    jobId,
    generatedAt: new Date().toISOString(),
    kpi: {
      avgOverallScore,
      issueSampleCount,
      taskCompletionRate,
      averageConfidence: avgConfidence,
    },
    totals: {
      total,
      completed: total - issueSampleCount,
      lowScore: issueSampleCount,
    },
    trendSeries,
    dimensionRadar,
    issueDistribution,
    lowScoreSamples,
    details: safeResults.map((item) => ({
      screenshotId: item.screenshot_id,
      overallScore: Number(item.overall_score),
      issueCategory: item.issue_category,
      issueReason: item.issue_reason,
      improvementAdvice: item.advice,
      confidence: Number(item.confidence),
      scores: item.scores,
      analyzedAt: item.created_at,
    })),
  };

  const { data: inserted, error: insertError } = await supabase
    .from('report_snapshots')
    .insert({
      project_id: projectId,
      job_id: jobId,
      report_json: reportPayload,
    })
    .select('id, project_id, job_id, report_json, created_at')
    .single();

  if (insertError) {
    throw new Error(`保存报告失败: ${insertError.message}`);
  }

  await supabase
    .from('projects')
    .update({
      status: 'completed',
      completed_count: total,
      avg_score: avgOverallScore,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId);

  return inserted;
}
