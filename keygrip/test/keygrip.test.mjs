import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MOVES, camera, readPrompt } from '../public/moves.js';
import { createApp } from '../server.mjs';
const up = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const img = 'data:image/jpeg;base64,AAAA';

test('every move gives a finite camera that stays in front of the subject', () => {
  for (const m of MOVES) for (const power of [.1, 1.5]) for (let p = 0; p <= 1; p += .05) {
    const c = camera({ moves: [m.id, 'push', 'vertigo'], power, ease: 'smooth', dur: 5 }, p, 1.4);
    for (const k in c) assert.ok(Number.isFinite(c[k]), `${m.id}.${k}`);
    assert.ok(c.z < 1.4 && c.f > 0, m.id);
  }
});
test('prompt words set controls', () => {
  assert.deepEqual(readPrompt('Crash zoom, noir, heavy rain'), { moves: ['crash'], look: 'silver', fx: 'rain' });
  assert.deepEqual(readPrompt('track left, handheld').moves.sort(), ['hand', 'trackl']);
  assert.deepEqual(readPrompt('a train passes a brainy cat'), { moves: [], look: undefined, fx: undefined });
});
test('generation goes through the queue and hides the key', async t => {
  let polls = 0, sent, base;
  const fal = http.createServer(async (q, r) => {
    if (q.url === '/v.mp4') { assert.equal(q.headers.authorization, undefined); return r.end('MP4'); }
    assert.equal(q.headers.authorization, 'Key k');
    if (q.method === 'POST') { let b = ''; for await (const c of q) b += c; sent = JSON.parse(b); return r.end(JSON.stringify({ status_url: base + '/s', response_url: base + '/r' })); }
    r.end(JSON.stringify(q.url === '/s' ? { status: ++polls < 2 ? 'IN_QUEUE' : 'COMPLETED' } : { video: { url: base + '/v.mp4' } }));
  });
  base = await up(fal); const app = createApp({ key: 'k', model: 'm', queue: base }), u = await up(app); t.after(() => { fal.close(); app.close(); });
  const post = (b, h = {}) => fetch(u + '/api/generate', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
  assert.equal((await post({ prompt: 'x' })).status, 400);
  assert.equal((await post({ prompt: 'x', image: img }, { origin: 'https://evil.example' })).status, 403);
  const { id } = await (await post({ prompt: 'x', image: img, duration: 10 })).json(), get = async () => (await fetch(`${u}/api/jobs/${id}`)).json();
  assert.deepEqual(sent, { prompt: 'x', image_url: img, duration: '10' });
  assert.equal((await get()).status, 'queued'); assert.equal((await get()).status, 'done');
  assert.equal(await (await fetch(`${u}/api/jobs/${id}/video`)).text(), 'MP4');
});
test('without a key the app is served and generation is refused; files outside public are not served', async t => {
  const app = createApp({ key: '' }), u = await up(app); t.after(() => app.close());
  assert.match(await (await fetch(u)).text(), /Keygrip/);
  assert.equal((await fetch(u + '/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 503);
  assert.equal((await fetch(u + '/..%2fserver.mjs')).status, 404);
});
