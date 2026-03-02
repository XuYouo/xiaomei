import dotenv from 'dotenv';
import { supabase, storageBucket } from '../db/supabase.js';
import { analyzeScreenshotWithVision } from '../services/visionProvider.js';
import { buildAndStoreReportSnapshot } from '../services/reportAggregator.js';
import { getProviderConfig } from '../services/providerConfig.js';
import { DEFAULT_WEIGHTS, SCORE_KEYS } from '../utils/constants.js';
import { redactPayload } from '../services/redaction.js';
import { scheduleRetentionCleanup } from '../services/cleanup.js';

dotenv.config({ path: 'server/.env' });

const POLL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS || 3000);
const RETRY_BACKOFF_MS = [2000, 6000, 18000];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function weightedOverallScore(scores, weights) {
  const normalizedWeights = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  return Number(
    SCORE_KEYS
      .reduce((acc, key) => acc + Number(scores[key] || 0) * Number(normalizedWeights[key] || 0), 0)
      .toFixed(2),
  );
}

class AdaptiveConcurrency {
  constructor(maxConcurrency) {
    this.max = Math.max(1, Number(maxConcurrency || 5));
    this.current = this.max;
    this.successStreak = 0;
  }

  recordThrottle() {
    this.current = Math.max(1, this.current - 1);
    this.successStreak = 0;
  }

  recordSuccess() {
    this.successStreak += 1;
    if (this.successStreak >= 20 && this.current < this.max) {
      this.current += 1;
      this.successStreak = 0;
    }
  }
}

function isThrottleError(error) {
  const status = error?.response?.status;
  return status === 429 || (status >= 500 && status < 600);
}

async function claimNextJob() {
  const { data: candidates, error } = await supabase
    .from('analysis_jobs')
    .select('*')
    .in('status', ['pending', 'running'])
    .order('created_at', { ascending: true })
    .limit(5);

  if (error) {
    throw new Error(`读取队列失败: ${error.message}`);
  }

  const job = (candidates || [])[0];
  if (!job) return null;

  if (job.status === 'pending') {
    const { data: claimed, error: claimError } = await supabase
      .from('analysis_jobs')
      .update({
        status: 'running',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.id)
      .eq('status', 'pending')
      .select('*')
      .maybeSingle();

    if (claimError) {
      throw new Error(`抢占任务失败: ${claimError.message}`);
    }

    if (!claimed) return null;
    return claimed;
  }

  return job;
}

async function markJobFailed(jobId, projectId, message) {
  await supabase
    .from('analysis_jobs')
    .update({
      status: 'failed',
      last_error: message,
      finished_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);

  await supabase
    .from('projects')
    .update({ status: 'failed', updated_at: new Date().toISOString() })
    .eq('id', projectId);
}

async function persistJobProgress(jobId, processedCount, failedCount) {
  await supabase
    .from('analysis_jobs')
    .update({
      processed_count: processedCount,
      failed_count: failedCount,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

async function fetchProjectAndScreenshots(projectId) {
  const [{ data: project, error: projectError }, { data: screenshots, error: screenshotsError }] = await Promise.all([
    supabase.from('projects').select('id, weights').eq('id', projectId).maybeSingle(),
    supabase
      .from('screenshots')
      .select('id, file_name, mime_type, storage_path, status')
      .eq('project_id', projectId)
      .eq('status', 'uploaded')
      .order('created_at', { ascending: true }),
  ]);

  if (projectError || !project) {
    throw new Error(projectError?.message || '项目不存在');
  }

  if (screenshotsError) {
    throw new Error(`读取截图失败: ${screenshotsError.message}`);
  }

  return { project, screenshots: screenshots || [] };
}

async function downloadScreenshotBuffer(storagePath) {
  const { data, error } = await supabase.storage.from(storageBucket).download(storagePath);
  if (error) {
    throw new Error(`下载截图失败: ${error.message}`);
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function handleOneScreenshot({ screenshot, providerConfig, weights, controller }) {
  await supabase
    .from('screenshots')
    .update({ status: 'analyzing', updated_at: new Date().toISOString() })
    .eq('id', screenshot.id);

  let lastError = null;

  for (let attempt = 0; attempt < RETRY_BACKOFF_MS.length; attempt += 1) {
    try {
      const imageBuffer = await downloadScreenshotBuffer(screenshot.storage_path);

      const { output, rawModelJson } = await analyzeScreenshotWithVision({
        providerConfig,
        imageBuffer,
        mimeType: screenshot.mime_type,
      });

      const processedOutput = providerConfig.redactionEnabled ? redactPayload(output) : output;
      const overallScore = weightedOverallScore(processedOutput.scores, weights);

      const { error: upsertError } = await supabase
        .from('analysis_results')
        .upsert({
          job_id: providerConfig.currentJobId,
          project_id: providerConfig.currentProjectId,
          screenshot_id: screenshot.id,
          scores: processedOutput.scores,
          overall_score: overallScore,
          issue_category: processedOutput.issueCategory,
          issue_reason: processedOutput.issueReason,
          advice: processedOutput.improvementAdvice,
          confidence: processedOutput.confidence,
          raw_model_json: rawModelJson,
        }, {
          onConflict: 'job_id,screenshot_id',
        });

      if (upsertError) {
        throw new Error(`写入分析结果失败: ${upsertError.message}`);
      }

      await supabase
        .from('screenshots')
        .update({
          status: 'completed',
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', screenshot.id);

      controller.recordSuccess();
      return { failed: false };
    } catch (error) {
      lastError = error;
      if (isThrottleError(error)) {
        controller.recordThrottle();
      }

      const isLastAttempt = attempt === RETRY_BACKOFF_MS.length - 1;
      if (!isLastAttempt) {
        await sleep(RETRY_BACKOFF_MS[attempt]);
      }
    }
  }

  await supabase
    .from('screenshots')
    .update({
      status: 'failed',
      last_error: String(lastError?.message || 'unknown error').slice(0, 1000),
      updated_at: new Date().toISOString(),
    })
    .eq('id', screenshot.id);

  return { failed: true };
}

async function processJob(job) {
  const providerConfig = await getProviderConfig('openai');
  if (!providerConfig.apiKey) {
    throw new Error('OpenAI API Key 未配置，无法执行任务');
  }

  const { project, screenshots } = await fetchProjectAndScreenshots(job.project_id);

  if (!screenshots.length) {
    await supabase
      .from('analysis_jobs')
      .update({
        status: 'completed',
        finished_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.id);

    await supabase
      .from('projects')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', job.project_id);

    return;
  }

  const controller = new AdaptiveConcurrency(providerConfig.concurrency || job.concurrency || 5);
  let processedCount = Number(job.processed_count || 0);
  let failedCount = Number(job.failed_count || 0);

  const queue = [...screenshots];

  while (queue.length) {
    const batchSize = Math.max(1, controller.current);
    const batch = queue.splice(0, batchSize);

    const results = await Promise.all(
      batch.map((screenshot) => handleOneScreenshot({
        screenshot,
        providerConfig: {
          ...providerConfig,
          currentJobId: job.id,
          currentProjectId: job.project_id,
        },
        weights: project.weights,
        controller,
      })),
    );

    processedCount += results.length;
    failedCount += results.filter((item) => item.failed).length;
    await persistJobProgress(job.id, processedCount, failedCount);
  }

  await supabase
    .from('analysis_jobs')
    .update({
      status: 'completed',
      processed_count: processedCount,
      failed_count: failedCount,
      finished_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.id);

  await buildAndStoreReportSnapshot({
    projectId: job.project_id,
    jobId: job.id,
  });
}

let active = false;

async function workerTick() {
  if (active) return;
  active = true;

  try {
    try {
      const job = await claimNextJob();
      if (!job) return;

      console.log(`[worker] processing job=${job.id} project=${job.project_id}`);
      try {
        await processJob(job);
        console.log(`[worker] completed job=${job.id}`);
      } catch (error) {
        console.error(`[worker] failed job=${job.id}`, error.message);
        await markJobFailed(job.id, job.project_id, error.message);
      }
    } catch (error) {
      console.error('[worker] tick error', error.message);
    }
  } finally {
    active = false;
  }
}

scheduleRetentionCleanup();
setInterval(workerTick, POLL_MS);
workerTick();

console.log(`[worker] started, polling every ${POLL_MS}ms`);
