import crypto from 'crypto';
import path from 'path';
import JSZip from 'jszip';
import { supabase, storageBucket } from '../db/supabase.js';
import { IMAGE_EXTENSIONS, MAX_UPLOAD_IMAGES } from '../utils/constants.js';

const MIME_BY_EXTENSION = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function isImageFile(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  return IMAGE_EXTENSIONS.includes(ext);
}

function sanitizeName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function ingestZipToProject({ projectId, zipBuffer }) {
  const zip = await JSZip.loadAsync(zipBuffer);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir && isImageFile(entry.name));

  if (entries.length === 0) {
    throw new Error('ZIP 中没有可识别的图片文件（支持 png/jpg/jpeg/webp）');
  }

  if (entries.length > MAX_UPLOAD_IMAGES) {
    throw new Error(`单次最多支持 ${MAX_UPLOAD_IMAGES} 张图片，当前 ${entries.length} 张`);
  }

  const { data: existingRows, error: existingError } = await supabase
    .from('screenshots')
    .select('sha256')
    .eq('project_id', projectId);

  if (existingError) {
    throw new Error(`读取已有截图失败: ${existingError.message}`);
  }

  const existingShaSet = new Set((existingRows || []).map((row) => row.sha256));
  const summary = {
    accepted: 0,
    duplicated: 0,
    skipped: 0,
    total: entries.length,
    records: [],
  };

  for (const entry of entries) {
    const fileName = sanitizeName(path.basename(entry.name));
    const ext = path.extname(fileName).toLowerCase();

    if (!IMAGE_EXTENSIONS.includes(ext)) {
      summary.skipped += 1;
      continue;
    }

    const fileBuffer = await entry.async('nodebuffer');
    const sha = sha256Buffer(fileBuffer);

    if (existingShaSet.has(sha)) {
      summary.duplicated += 1;
      continue;
    }

    const now = Date.now();
    const storagePath = `${projectId}/${now}_${Math.random().toString(36).slice(2)}_${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(storageBucket)
      .upload(storagePath, fileBuffer, {
        contentType: MIME_BY_EXTENSION[ext] || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      summary.skipped += 1;
      continue;
    }

    const { data: inserted, error: insertError } = await supabase
      .from('screenshots')
      .insert({
        project_id: projectId,
        file_name: fileName,
        mime_type: MIME_BY_EXTENSION[ext] || 'application/octet-stream',
        file_size: fileBuffer.length,
        sha256: sha,
        storage_path: storagePath,
        status: 'uploaded',
      })
      .select('id, file_name, status')
      .single();

    if (insertError) {
      await supabase.storage.from(storageBucket).remove([storagePath]);
      if (insertError.code === '23505') {
        summary.duplicated += 1;
      } else {
        summary.skipped += 1;
      }
      continue;
    }

    existingShaSet.add(sha);
    summary.accepted += 1;
    summary.records.push(inserted);
  }

  if (summary.accepted > 0) {
    const { count, error: countError } = await supabase
      .from('screenshots')
      .select('*', { count: 'exact', head: true })
      .eq('project_id', projectId);

    if (!countError) {
      await supabase
        .from('projects')
        .update({ screenshot_count: count || 0, updated_at: new Date().toISOString() })
        .eq('id', projectId);
    }
  }

  return summary;
}
