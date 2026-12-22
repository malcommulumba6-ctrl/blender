// Keygrip server: serves the app and, when FAL_KEY is set, passes image-to-video jobs to fal.ai. No dependencies.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const LIMIT = 12e6;

export function createApp({ key = process.env.FAL_KEY, model = process.env.FAL_MODEL || 'fal-ai/kling-video/v2.1/standard/image-to-video', queue = process.env.FAL_QUEUE_URL || 'https://queue.fal.run' } = {}) {
  const jobs = new Map();
  const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const fail = (code, msg) => Object.assign(new Error(msg), { code });
  const fal = async (url, opt = {}) => {
    // The key only ever goes to the queue host, whatever URL a response contains.
    if (new URL(url).origin !== new URL(queue).origin) throw fail(502, 'The model service returned an unexpected address.');
    const r = await fetch(url, { ...opt, headers: { authorization: `Key ${key}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(60000) }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(502, `fal.ai answered ${r.status}: ${typeof j.detail === 'string' ? j.detail : 'request refused'}`);
    return j;
  };
  const readBody = async req => { let n = 0; const parts = []; for await (const c of req) { if ((n += c.length) > LIMIT) throw fail(413, 'The picture is too large.'); parts.push(c); } try { return JSON.parse(Buffer.concat(parts)); } catch { throw fail(400, 'Expected JSON.'); } };

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
      if (p === '/api/status') return send(res, 200, { connected: !!key, model });
      if (p === '/api/generate' && req.method === 'POST') {
        // A JSON content type and matching origin keep other websites from spending credits.
        if (!/^application\/json/.test(req.headers['content-type'] || '')) throw fail(415, 'Expected JSON.');
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw fail(403, 'Cross-site requests are not allowed.');
        if (!key) throw fail(503, 'No FAL_KEY is set on the server.');
        const { prompt, image, duration } = await readBody(req) || {};
        if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2500) throw fail(400, 'A prompt of up to 2,500 characters is needed.');
        if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) throw fail(400, 'A start frame is needed.');
        const j = await fal(`${queue}/${model}`, { method: 'POST', body: JSON.stringify({ prompt, image_url: image, duration: duration === 10 ? '10' : '5' }) });
        const id = randomUUID(); jobs.set(id, { status: j.status_url, response: j.response_url }); if (jobs.size > 200) jobs.delete(jobs.keys().next().value);
        return send(res, 202, { id });
      }
      const m = p.match(/^\/api\/jobs\/([\w-]+)(\/video)?$/);
      if (m) {
        const job = jobs.get(m[1]); if (!job) throw fail(404, 'That job is unknown. The server may have restarted.');
        if (m[2]) { if (!job.video) throw fail(409, 'The clip is not ready.'); const v = await fetch(job.video, { signal: AbortSignal.timeout(120000) }); if (!v.ok) throw fail(502, 'The clip could not be fetched.'); res.writeHead(200, { 'content-type': 'video/mp4' }); return res.end(Buffer.from(await v.arrayBuffer())); }
        if (!job.video) {
          const s = await fal(job.status);
          if (s.status !== 'COMPLETED') return send(res, 200, { status: s.status === 'IN_QUEUE' ? 'queued' : 'running' });
          if (s.error) return send(res, 200, { status: 'failed', error: String(s.error) });
          job.video = (await fal(job.response)).video?.url; if (!job.video) return send(res, 200, { status: 'failed', error: 'The model returned no video.' });
        }
        return send(res, 200, { status: 'done' });
      }
      if (p.startsWith('/api/')) throw fail(404, 'Not found.');
      const file = path.join(root, p === '/' ? 'index.html' : p); if (!file.startsWith(root + path.sep)) throw fail(404, 'Not found.');
      const data = await readFile(file).catch(() => { throw fail(404, 'Not found.'); });
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(data);
    } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e.message); if (!res.headersSent) send(res, typeof e.code === 'number' ? e.code : 500, { error: typeof e.code === 'number' ? e.message : 'Something went wrong on the server.' }); else res.end(); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +process.env.PORT || 4173, host = process.env.HOST || '127.0.0.1';
  createApp().listen(port, host, () => console.log(`Keygrip: http://${host}:${port}  AI model: ${process.env.FAL_KEY ? 'connected' : 'off (set FAL_KEY)'}`));
}
