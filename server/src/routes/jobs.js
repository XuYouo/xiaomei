import express from 'express';
import { supabase } from '../db/supabase.js';
import { asyncHandler } from '../utils/http.js';

const router = express.Router();

router.get('/:jobId', asyncHandler(async (req, res) => {
  const { jobId } = req.params;

  const { data: job, error } = await supabase
    .from('analysis_jobs')
    .select('*')
    .eq('id', jobId)
    .maybeSingle();

  if (error) {
    throw new Error(`读取任务失败: ${error.message}`);
  }

  if (!job) {
    return res.status(404).json({ error: '任务不存在' });
  }

  const progress = job.total_count
    ? Number(((job.processed_count / job.total_count) * 100).toFixed(1))
    : 0;

  res.json({
    jobId: job.id,
    status: job.status,
    total: job.total_count,
    processed: job.processed_count,
    failed: job.failed_count,
    progress,
    startedAt: job.started_at,
    finishedAt: job.finished_at,
    lastError: job.last_error,
  });
}));

export default router;
