import { Hono } from 'hono';
import { findFileById, deleteFileRecord, downloadFile, getExtension } from '../lib/supabase.js';
import { pageShell } from '../lib/page.js';
import { iconFileX, iconClock, iconArrowLeft } from '../lib/icons.js';

const file = new Hono();

const ACTIVE_CONTENT = /^(text\/html|application\/xhtml|image\/svg|text\/xml|application\/xml|text\/javascript|application\/javascript)/i;

function parseId(raw) {
  const dot = raw.indexOf('.');
  return dot === -1 ? raw : raw.slice(0, dot);
}

file.get('/:id', async (c) => {
  const id = parseId(c.req.param('id'));

  if (!id || !/^[a-zA-Z0-9]{6,20}$/.test(id)) {
    return c.text('Invalid file ID.', 400);
  }

  try {
    const record = await findFileById(id);
    if (!record) {
      return c.html(notFoundPage(), 404);
    }

    if (record.expires_at !== 0 && Date.now() > record.expires_at) {
      await deleteFileRecord(record.id, record.storage_path).catch((err) => {
        console.error('[File] Failed to delete expired file on access:', err.message);
      });
      return c.html(expiredPage(), 410);
    }
    let blob;
    try {
      blob = await downloadFile(record.storage_path);
    } catch (err) {
      console.error('File download error:', err);
      return c.text('Error retrieving file.', 500);
    }

    const arrayBuffer = await blob.arrayBuffer();
    const asciiFallbackName = record.filename.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');

    const contentType = record.content_type || 'application/octet-stream';
    const disposition = ACTIVE_CONTENT.test(contentType) ? 'attachment' : 'inline';

    return new Response(arrayBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(arrayBuffer.byteLength),
        'Content-Disposition':
          `${disposition}; filename="${asciiFallbackName}"; filename*=UTF-8''${encodeURIComponent(record.filename)}`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('File fetch error:', err);
    return c.text('Error retrieving file.', 500);
  }
});

file.get('/:id/info', async (c) => {
  const id = parseId(c.req.param('id'));

  if (!id || !/^[a-zA-Z0-9]{6,20}$/.test(id)) {
    return c.json({ error: 'Invalid file ID.' }, 400);
  }

  try {
    const record = await findFileById(id);
    if (!record) {
      return c.json({ error: 'File not found.' }, 404);
    }

    if (record.expires_at !== 0 && Date.now() > record.expires_at) {
      await deleteFileRecord(record.id, record.storage_path).catch((err) => {
        console.error('[File] Failed to delete expired file on access (info):', err.message);
      });
      return c.json({ error: 'File has expired.' }, 410);
    }

    return c.json({
      ok: true,
      id: record.id,
      filename: record.filename,
      size: record.size,
      expiresAt: record.expires_at,
      permanent: record.expires_at === 0,
      downloadUrl: `/f/${record.id}${getExtension(record.filename)}`,
    });
  } catch (err) {
    console.error('Info error:', err);
    return c.json({ error: 'Error retrieving file info.' }, 500);
  }
});

function notFoundPage() {
  return pageShell({
    title: 'File Not Found — ZeloraFiles',
    body: `
    <section class="box state-box state-404">
      <div class="state-icon">${iconFileX}</div>
      <h1 class="state-title">File not found</h1>
      <p class="state-text">This file does not exist, the link is incorrect, or it has already expired and been removed automatically.</p>
      <p class="state-actions"><a class="btn btn-primary" href="/">${iconArrowLeft}<span>Upload a new file</span></a></p>
    </section>`,
  });
}

function expiredPage() {
  return pageShell({
    title: 'File Expired — ZeloraFiles',
    body: `
    <section class="box state-box state-410">
      <div class="state-icon">${iconClock}</div>
      <h1 class="state-title">File expired</h1>
      <p class="state-text">This file passed its expiration time and was deleted automatically. Files cannot be recovered after expiry.</p>
      <p class="state-actions"><a class="btn btn-primary" href="/">${iconArrowLeft}<span>Upload a new file</span></a></p>
    </section>`,
  });
}

export default file;
