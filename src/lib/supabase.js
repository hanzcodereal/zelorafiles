import { createClient } from '@supabase/supabase-js';

let client = null;

function db() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set.');
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export const BUCKET = 'zelorafiles';
export const TABLE = 'files';

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_DURATIONS = [1, 2, 3, 24, 0];
const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.com', '.scr', '.msi'];

export function generateId(length = 10) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  for (const byte of arr) {
    id += chars[byte % chars.length];
  }
  return id;
}

export function validateUpload(file, hours) {
  if (!file || !(file instanceof File)) {
    return { ok: false, error: 'No file provided.' };
  }

  if (file.size === 0) {
    return { ok: false, error: 'File is empty.' };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { ok: false, error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024} MB.` };
  }

  const name = file.name;
  if (!name || name.length > 200) {
    return { ok: false, error: 'Invalid filename.' };
  }

  if (name.includes('/') || name.includes('\\') || name.includes('..')) {
    return { ok: false, error: 'Invalid filename characters.' };
  }

  const ext = name.includes('.') ? '.' + name.split('.').pop().toLowerCase() : '';
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return { ok: false, error: `File type "${ext}" is not allowed.` };
  }

  const parsedHours = parseInt(hours, 10);
  if (!ALLOWED_DURATIONS.includes(parsedHours)) {
    return { ok: false, error: 'Invalid expiry duration. Choose 1, 2, 3, 24 hours, or permanent.' };
  }

  return { ok: true };
}

export async function uploadFile(id, file, hours) {
  const permanent = hours === 0;
  const expiresAt = permanent ? 0 : Date.now() + hours * 60 * 60 * 1000;
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._\-]/g, '_');
  const storagePath = `${id}/${sanitizedName}`;

  const arrayBuffer = await file.arrayBuffer();

  const { error: uploadError } = await db().storage
    .from(BUCKET)
    .upload(storagePath, arrayBuffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { error: dbError } = await db().from(TABLE).insert({
    id,
    filename: file.name,
    storage_path: storagePath,
    content_type: file.type || 'application/octet-stream',
    size: file.size,
    expires_at: expiresAt,
  });

  if (dbError) {
    await db().storage.from(BUCKET).remove([storagePath]).catch(() => {});
    throw new Error(`Database insert failed: ${dbError.message}`);
  }

  return {
    expiresAt,
    permanent,
    id,
    filename: file.name,
    size: file.size,
  };
}

export async function findFileById(id) {
  const { data, error } = await db().from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) {
    throw new Error(`Database lookup failed: ${error.message}`);
  }
  return data;
}

export async function deleteFileRecord(id, storagePath) {
  const storageResult = await db().storage.from(BUCKET).remove([storagePath]);
  if (storageResult.error) {
    console.error(`[deleteFileRecord] Storage delete failed for "${storagePath}":`, storageResult.error.message);
  }

  const dbResult = await db().from(TABLE).delete().eq('id', id);
  if (dbResult.error) {
    console.error(`[deleteFileRecord] Database delete failed for id="${id}":`, dbResult.error.message);
  }

  if (storageResult.error || dbResult.error) {
    throw new Error(
      storageResult.error?.message || dbResult.error?.message || 'Delete failed for an unknown reason.'
    );
  }
}

export async function downloadFile(storagePath) {
  const { data, error } = await db().storage.from(BUCKET).download(storagePath);
  if (error) {
    throw new Error(`Storage download failed: ${error.message}`);
  }
  return data;
}

export function getExtension(filename) {
  if (!filename || !filename.includes('.')) return '';
  const ext = filename.slice(filename.lastIndexOf('.'));
  return /^\.[a-zA-Z0-9]{1,15}$/.test(ext) ? ext : '';
}

export async function listFiles(limit = 300) {
  const { data, error } = await db()
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Database list failed: ${error.message}`);
  }

  return data || [];
}

export async function cleanupExpired() {
  const now = Date.now();
  let deleted = 0;
  const pageSize = 200;

  for (;;) {
    const { data, error } = await db()
      .from(TABLE)
      .select('id, storage_path')
      .neq('expires_at', 0)
      .lt('expires_at', now)
      .limit(pageSize);

    if (error) {
      throw new Error(`Cleanup query failed: ${error.message}`);
    }

    if (!data || data.length === 0) break;

    const paths = data.map((row) => row.storage_path);
    const ids = data.map((row) => row.id);

    const { error: storageErr } = await db().storage.from(BUCKET).remove(paths);
    if (storageErr) {
      console.error('[cleanupExpired] Storage remove failed:', storageErr.message);
      break;
    }

    const { error: dbErr } = await db().from(TABLE).delete().in('id', ids);
    if (dbErr) {
      console.error('[cleanupExpired] Database delete failed:', dbErr.message);
      break;
    }

    deleted += data.length;
    if (data.length < pageSize) break;
  }

  return deleted;
}
