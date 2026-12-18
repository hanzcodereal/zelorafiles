import { Hono } from 'hono';
import uploadRoute from './routes/upload.js';
import fileRoute from './routes/file.js';
import cronRoute from './routes/cron.js';
import adminRoute from './routes/admin.js';
import pagesRoute, { notFoundPage } from './routes/pages.js';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const app = new Hono();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
};

function servePublic(filename, cache = 'public, max-age=3600') {
  return async (c) => {
    try {
      const filePath = join(process.cwd(), 'public', filename);
      const content = await readFile(filePath);
      const ext = extname(filename);
      const mime = MIME[ext] || 'application/octet-stream';
      return new Response(content, {
        headers: { 'Content-Type': mime, 'Cache-Control': cache },
      });
    } catch {
      return c.notFound();
    }
  };
}

app.get('/style.css', servePublic('style.css'));
app.get('/app.js', servePublic('app.js'));
app.get('/logo.svg', servePublic('logo.svg', 'public, max-age=300'));
app.get('/developer.jpg', servePublic('developer.jpg'));
app.get('/apple-touch-icon.png', servePublic('apple-touch-icon.png', 'public, max-age=300'));
app.get('/favicon.ico', servePublic('favicon.png', 'public, max-age=300'));
app.get('/favicon.png', servePublic('favicon.png', 'public, max-age=300'));
app.get('/fonts/ios-semibold.ttf', servePublic('fonts/ios-semibold.ttf', 'public, max-age=31536000, immutable'));

app.route('/upload', uploadRoute);
app.route('/f', fileRoute);
app.route('/cron', cronRoute);
app.route('/admin', adminRoute);
app.route('/developer', pagesRoute);

app.get('/', async (c) => {
  try {
    const filePath = join(process.cwd(), 'public', 'index.html');
    const content = await readFile(filePath, 'utf-8');
    return c.html(content);
  } catch (err) {
    console.error('Failed to serve index.html:', err);
    return c.text('Service unavailable.', 503);
  }
});

app.notFound((c) => {
  const accept = c.req.header('accept') || '';
  const wantsHtml = c.req.method === 'GET' && accept.includes('text/html');
  if (wantsHtml) return c.html(notFoundPage(), 404);
  return c.json({ error: 'Not found.' }, 404);
});

app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({ error: 'Internal server error.' }, 500);
});

export default app;
