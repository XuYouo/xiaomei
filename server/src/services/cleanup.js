import cron from 'node-cron';
import { supabase, storageBucket } from '../db/supabase.js';

function getCutoffDate(retentionDays) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - retentionDays);
  return cutoff.toISOString();
}

async function resolveRetentionDays() {
  const fallback = Number(process.env.DEFAULT_RETENTION_DAYS || 30);

  const { data, error } = await supabase
    .from('provider_configs')
    .select('retention_days')
    .eq('provider', 'openai')
    .maybeSingle();

  if (error || !data?.retention_days) {
    return fallback;
  }

  return Number(data.retention_days);
}

export async function runRetentionCleanup() {
  const retentionDays = await resolveRetentionDays();
  const cutoff = getCutoffDate(retentionDays);

  const { data: oldScreenshots, error: oldError } = await supabase
    .from('screenshots')
    .select('id, storage_path')
    .lt('created_at', cutoff)
    .limit(500);

  if (oldError) {
    throw new Error(`读取过期截图失败: ${oldError.message}`);
  }

  const storagePaths = (oldScreenshots || []).map((item) => item.storage_path).filter(Boolean);
  if (storagePaths.length) {
    await supabase.storage.from(storageBucket).remove(storagePaths);
  }

  const oldIds = (oldScreenshots || []).map((item) => item.id);
  if (oldIds.length) {
    await supabase.from('screenshots').delete().in('id', oldIds);
  }

  await supabase.from('report_snapshots').delete().lt('created_at', cutoff);
  await supabase.from('analysis_jobs').delete().lt('created_at', cutoff);

  return {
    retentionDays,
    deletedScreenshots: oldIds.length,
  };
}

export function scheduleRetentionCleanup() {
  const cronExpression = process.env.CLEANUP_CRON || '0 3 * * *';

  cron.schedule(cronExpression, async () => {
    try {
      const result = await runRetentionCleanup();
      console.log('[cleanup] done', result);
    } catch (error) {
      console.error('[cleanup] failed', error.message);
    }
  });

  console.log(`[cleanup] scheduled with cron: ${cronExpression}`);
}
