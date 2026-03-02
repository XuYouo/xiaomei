import express from 'express';
import multer from 'multer';
import { supabase } from '../db/supabase.js';
import { ingestZipToProject } from '../services/zipIngestion.js';
import { asyncHandler, badRequest } from '../utils/http.js';
import { createJobSchema, projectCreateSchema } from '../utils/schemas.js';
import { DEFAULT_WEIGHTS, SCORE_KEYS } from '../utils/constants.js';
import { getProviderConfig } from '../services/providerConfig.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1024 * 1024 * 300,
  },
});

function normalizeWeights(weights = DEFAULT_WEIGHTS) {
  const sum = SCORE_KEYS.reduce((acc, key) => acc + Number(weights[key] || 0), 0);
  if (sum <= 0) return DEFAULT_WEIGHTS;

  const normalized = {};
  for (const key of SCORE_KEYS) {
    normalized[key] = Number((Number(weights[key] || 0) / sum).toFixed(4));
  }
  return normalized;
}

async function getLatestJobsByProject(projectIds) {
  if (!projectIds.length) return new Map();

  const { data: jobs, error } = await supabase
    .from('analysis_jobs')
    .select('id, project_id, status, total_count, processed_count, failed_count, created_at, updated_at, started_at, finished_at')
    .in('project_id', projectIds)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`读取项目任务失败: ${error.message}`);
  }

  const map = new Map();
  for (const item of jobs || []) {
    if (!map.has(item.project_id)) {
      map.set(item.project_id, item);
    }
  }
  return map;
}

router.get('/metrics', asyncHandler(async (_req, res) => {
  const { data: projects, error: projectError } = await supabase
    .from('projects')
    .select('id, avg_score, status');

  if (projectError) {
    throw new Error(projectError.message);
  }

  const { data: jobs, error: jobError } = await supabase
    .from('analysis_jobs')
    .select('status, failed_count, total_count, processed_count');

  if (jobError) {
    throw new Error(jobError.message);
  }

  const projectList = projects || [];
  const jobList = jobs || [];

  const avgScore = projectList.length
    ? Number((projectList.reduce((acc, item) => acc + Number(item.avg_score || 0), 0) / projectList.length).toFixed(2))
    : 0;

  const totalJobs = jobList.length;
  const successJobs = jobList.filter((item) => item.status === 'completed').length;
  const jobSuccessRate = totalJobs ? Number(((successJobs / totalJobs) * 100).toFixed(1)) : 0;

  const totalProcessed = jobList.reduce((acc, item) => acc + Number(item.processed_count || 0), 0);
  const totalFailed = jobList.reduce((acc, item) => acc + Number(item.failed_count || 0), 0);
  const issueRate = totalProcessed ? Number(((totalFailed / totalProcessed) * 100).toFixed(1)) : 0;

  res.json({
    avgScore,
    issueRate,
    jobSuccessRate,
    totalProjects: projectList.length,
  });
}));

router.post('/', asyncHandler(async (req, res) => {
  const parsed = projectCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return badRequest(res, '项目参数不合法', parsed.error.flatten());
  }

  const normalizedWeights = normalizeWeights(parsed.data.weights);

  const { data, error } = await supabase
    .from('projects')
    .insert({
      name: parsed.data.name,
      description: parsed.data.description,
      weights: normalizedWeights,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`创建项目失败: ${error.message}`);
  }

  res.status(201).json(data);
}));

router.get('/', asyncHandler(async (_req, res) => {
  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`读取项目失败: ${error.message}`);
  }

  const projectList = projects || [];
  const latestJobsMap = await getLatestJobsByProject(projectList.map((item) => item.id));

  const merged = projectList.map((project) => {
    const latestJob = latestJobsMap.get(project.id) || null;
    return {
      ...project,
      latestJob,
      progress: latestJob?.total_count
        ? Number(((latestJob.processed_count / latestJob.total_count) * 100).toFixed(1))
        : 0,
    };
  });

  res.json(merged);
}));

router.post('/:projectId/uploads/zip', upload.single('file'), asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!req.file) {
    return badRequest(res, '请上传 zip 文件');
  }

  if (!req.file.originalname.toLowerCase().endsWith('.zip')) {
    return badRequest(res, '仅支持 ZIP 文件');
  }

  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id')
    .eq('id', projectId)
    .maybeSingle();

  if (projectError || !project) {
    return res.status(404).json({ error: '项目不存在' });
  }

  const summary = await ingestZipToProject({
    projectId,
    zipBuffer: req.file.buffer,
  });

  res.json(summary);
}));

async function ensureNoRunningJob(projectId) {
  const { data, error } = await supabase
    .from('analysis_jobs')
    .select('id, status')
    .eq('project_id', projectId)
    .in('status', ['pending', 'running'])
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`检查任务状态失败: ${error.message}`);
  }

  if (data) {
    throw new Error('当前项目已有执行中的任务，请稍后再试');
  }
}

async function prepareScreenshotsForJob(projectId, mode) {
  if (mode === 'retry_failed') {
    const { data: failedRows, error } = await supabase
      .from('screenshots')
      .select('id')
      .eq('project_id', projectId)
      .eq('status', 'failed');

    if (error) {
      throw new Error(`读取失败样本失败: ${error.message}`);
    }

    const screenshotIds = (failedRows || []).map((item) => item.id);
    if (!screenshotIds.length) {
      return 0;
    }

    const { error: updateError } = await supabase
      .from('screenshots')
      .update({ status: 'uploaded', updated_at: new Date().toISOString(), last_error: null })
      .in('id', screenshotIds);

    if (updateError) {
      throw new Error(`重置失败样本状态失败: ${updateError.message}`);
    }

    return screenshotIds.length;
  }

  const { data: rows, error } = await supabase
    .from('screenshots')
    .select('id')
    .eq('project_id', projectId);

  if (error) {
    throw new Error(`读取截图失败: ${error.message}`);
  }

  const screenshotIds = (rows || []).map((item) => item.id);
  if (!screenshotIds.length) {
    return 0;
  }

  const { error: updateError } = await supabase
    .from('screenshots')
    .update({ status: 'uploaded', updated_at: new Date().toISOString(), last_error: null })
    .in('id', screenshotIds);

  if (updateError) {
    throw new Error(`重置截图状态失败: ${updateError.message}`);
  }

  return screenshotIds.length;
}

router.post('/:projectId/jobs', asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const parsed = createJobSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return badRequest(res, '任务参数不合法', parsed.error.flatten());
  }

  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id')
    .eq('id', projectId)
    .maybeSingle();

  if (projectError || !project) {
    return res.status(404).json({ error: '项目不存在' });
  }

  await ensureNoRunningJob(projectId);

  const totalCount = await prepareScreenshotsForJob(projectId, parsed.data.mode);
  if (!totalCount) {
    return badRequest(res, parsed.data.mode === 'retry_failed' ? '没有可重试的失败样本' : '请先上传截图');
  }

  const providerConfig = await getProviderConfig('openai');

  const { data: job, error: jobError } = await supabase
    .from('analysis_jobs')
    .insert({
      project_id: projectId,
      status: 'pending',
      mode: parsed.data.mode,
      total_count: totalCount,
      processed_count: 0,
      failed_count: 0,
      concurrency: providerConfig.concurrency || 5,
    })
    .select('*')
    .single();

  if (jobError) {
    throw new Error(`创建任务失败: ${jobError.message}`);
  }

  const { error: projectUpdateError } = await supabase
    .from('projects')
    .update({
      status: 'analyzing',
      latest_job_id: job.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId);

  if (projectUpdateError) {
    throw new Error(`更新项目状态失败: ${projectUpdateError.message}`);
  }

  res.status(201).json(job);
}));

export default router;
