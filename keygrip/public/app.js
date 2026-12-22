import { MOVES, LOOKS, FX, EASES, RATIOS, readPrompt, aiPrompt } from './moves.js';
import { SCENES, scene, guessDepth } from './scenes.js';
import { Engine, size } from './engine.js';
import { pickCodec, encode } from './webm.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let toastT; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); };

// ---- storage: pictures and clips in IndexedDB, the project in localStorage ----
const mem = { images: new Map(), clips: new Map() };
const dbp = new Promise(res => { try { const r = indexedDB.open('keygrip', 1); r.onupgradeneeded = () => { r.result.createObjectStore('images', { keyPath: 'id' }); r.result.createObjectStore('clips', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } });
async function db(store, op, arg) {
  const d = await dbp;
  if (d) try { return await new Promise((ok, no) => { const tx = d.transaction(store, op === 'getAll' ? 'readonly' : 'readwrite'), r = tx.objectStore(store)[op](...(arg === undefined ? [] : [arg])); tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error); }); } catch (e) { if (op === 'put') toast('Browser storage is full or blocked, so this lasts until you close the tab.'); }
  const m = mem[store]; if (op === 'put') m.set(arg.id, arg); if (op === 'delete') m.delete(arg); return [...m.values()];
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const blank = (o = {}) => ({ id: newId(), src: 'light', sub: SCENES[0].sub, moves: ['push'], power: .8, ease: 'smooth', look: 'print', fx: 'none', soft: .3, relief: .8, ratio: '16:9', dur: 5, bars: false, prompt: '', ...o });
const start = () => ({ on: 0, shots: [blank({ moves: ['push', 'craneup'] }), blank({ src: 'alley', sub: SCENES[1].sub, moves: ['vertigo'], look: 'night', fx: 'rain', dur: 4 }), blank({ src: 'dunes', sub: SCENES[2].sub, moves: ['orbitr'], look: 'faded', dur: 4 })] });
let P = start(), past = [], next = [], lastKey = '';
try { const s = JSON.parse(localStorage.keygrip); if (s?.shots?.length) P = { on: Math.min(s.on | 0, s.shots.length - 1), shots: s.shots.map(blank) }; } catch { }
const S = () => P.shots[P.on], save = () => { try { localStorage.keygrip = JSON.stringify(P); } catch { } };
// Repeated changes to one slider collapse into one undo step.
function edit(fn, key = '') { if (busy) return; if (!key || key !== lastKey) { past.push(JSON.stringify(P)); past.length > 80 && past.shift(); next = []; } lastKey = key; fn(P); save(); sync(); }
function travel(from, to) { if (busy || !from.length) return; to.push(JSON.stringify(P)); P = JSON.parse(from.pop()); lastKey = ''; save(); sync(); }

// ---- frames ----
const pics = new Map(), depths = new Map();
async function loadPic(rec) { const b = await createImageBitmap(rec.blob), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); pics.set(rec.id, { color: c, url: URL.createObjectURL(rec.blob) }); }
function frameOf(shot) {
  const own = pics.get(shot.src);
  if (own) { const key = shot.src + shot.sub; if (!depths.has(key)) { if (depths.size > 30) depths.clear(); depths.set(key, guessDepth(shot.sub, own.color.width / own.color.height)); } return withNear({ color: own.color, depth: depths.get(key) }, shot); }
  return withNear(scene(shot.src), shot);
}
const nearC = new Map();
function withNear(f, shot) { // read the subject's depth from the map under the marker
  const k = shot.src + shot.sub.slice(0, 2); if (!nearC.has(k)) { const [x, y] = shot.sub, d = f.depth; nearC.set(k, d.getContext('2d').getImageData(Math.min(d.width - 1, x * d.width | 0), Math.min(d.height - 1, y * d.height | 0), 1, 1).data[0] / 255); }
  return { ...f, near: nearC.get(k) };
}
async function addPic(file) {
  if (!file) return; if (busy) return toast('Wait for the render to finish first.');
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 2048 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const rec = { id: 'pic-' + newId(), blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .92)) };
    await db('images', 'put', rec); await loadPic(rec); edit(p => Object.assign(p.shots[p.on], { src: rec.id, sub: [.5, .5, .22] })); location.hash = 'studio'; pick(true); toast('Click the main subject so the camera knows what is near.');
  } catch { toast('That file could not be read as a picture. Try a JPEG or PNG.'); }
}

// ---- engines ----
let eng, tiles; try { eng = new Engine($('view')); tiles = new Engine(); } catch (e) { toast(e.message); }
function still(shot, p = .5, w = 320) { if (!tiles) return ''; const [a, b] = RATIOS[shot.ratio], c = tiles.draw(shot, frameOf(shot), p, w, Math.round(w * b / a)); return c.toDataURL('image/jpeg', .8); }

// ---- studio ----
let t = 0, playing = !calm, depthView = false, busy = null, picking = false;
const press = (el, v) => el.setAttribute('aria-pressed', v);
const chips = (id, list, get, set) => { $(id).innerHTML = list.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join(''); $(id).onclick = e => { const k = e.target.dataset.k; if (k) set(k); }; return () => $(id).querySelectorAll('button').forEach(b => press(b, b.dataset.k === get())); };
const setKey = k => v => edit(p => p.shots[p.on][k] = v);
const syncs = [chips('looks', LOOKS.map(l => [l.id, l.name]), () => S().look, setKey('look')), chips('ratios', Object.keys(RATIOS).map(r => [r, r]), () => S().ratio, v => edit(p => p.shots.forEach(s => s.ratio = v)))];
$('fx').innerHTML = FX.map(f => `<option value="${f.id}">${f.name}</option>`).join('');
$('ease').innerHTML = Object.entries(EASES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
$('moves').innerHTML = MOVES.map(m => `<button data-k="${m.id}" title="${m.note}">${m.name}</button>`).join('');
$('moves').onclick = e => { const k = e.target.dataset.k; if (!k) return; const m = S().moves; if (!m.includes(k) && m.length > 2) return toast('Three moves at most. Turn one off first.'); edit(p => { const s = p.shots[p.on]; s.moves = m.includes(k) ? m.filter(x => x !== k) : [...m, k]; }); t = 0; };
for (const k of ['fx', 'ease']) $(k).onchange = e => setKey(k)(e.target.value);
for (const k of ['power', 'soft', 'relief']) $(k).oninput = e => edit(p => p.shots[p.on][k] = +e.target.value, k + P.on);
$('subr').oninput = e => edit(p => { const s = p.shots[p.on]; s.sub = [s.sub[0], s.sub[1], +e.target.value]; }, 'subr' + P.on);
$('bars').onchange = e => setKey('bars')(e.target.checked);
$('prompt').oninput = e => edit(p => p.shots[p.on].prompt = e.target.value, 'prompt' + P.on);
$('dur').onchange = e => setKey('dur')(Math.min(15, Math.max(1, +e.target.value || 5)));
$('read').onclick = () => { const r = readPrompt(S().prompt), n = r.moves.length + !!r.look + !!r.fx; if (!n) return toast('No camera, look or weather words found. Try “crash zoom, noir, rain”.'); edit(p => { const s = p.shots[p.on]; if (r.moves.length) s.moves = r.moves; if (r.look) s.look = r.look; if (r.fx) s.fx = r.fx; }); t = 0; toast(`Set ${n} control${n > 1 ? 's' : ''} from your text.`); };
$('undo').onclick = () => travel(past, next); $('redo').onclick = () => travel(next, past);
$('up').onchange = $('upHero').onchange = e => { addPic(e.target.files[0]); e.target.value = ''; };
$('stage').ondragover = e => e.preventDefault(); $('stage').ondrop = e => { e.preventDefault(); addPic(e.dataTransfer.files[0]); };
const pick = v => { picking = v; press($('setSub'), v); $('stage').classList.toggle('pick', v); };
$('setSub').onclick = () => pick(!picking);
// While marking, the stage shows the unmoved frame, so a click maps straight back to the picture.
function mapping() { const s = S(), f = frameOf(s).color, [a, b] = RATIOS[s.ratio], fa = a / b, ia = f.width / f.height, k = Math.min(1, ia / fa) / 1.08, cl = (x, m) => Math.max(-m, Math.min(m, x)); return { fa, ia, k, cx: cl((s.sub[0] - .5) * ia, Math.max(0, ia / 2 - fa * k / 2)), cy: cl(.5 - s.sub[1], Math.max(0, .5 - k / 2)) }; }
$('view').onclick = e => { if (!picking) return; const r = $('view').getBoundingClientRect(), m = mapping(), u = (e.clientX - r.left) / r.width - .5, v = .5 - (e.clientY - r.top) / r.height, c = x => Math.round(Math.min(.98, Math.max(.02, x)) * 1000) / 1000;
  edit(p => { const s = p.shots[p.on]; s.sub = [c((u * m.fa * m.k + m.cx) / m.ia + .5), c(.5 - (v * m.k + m.cy)), s.sub[2]]; }); pick(false); t = 0; toast('Subject marked.'); };
$('depthB').onclick = () => { depthView = !depthView; press($('depthB'), depthView); };
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; };
$('scrub').oninput = e => { if (busy) return; t = +e.target.value; playing = false; $('play').textContent = 'Play'; };
$('strip').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; const i = +b.dataset.i, a = b.dataset.a;
  if (a === 'go') { P.on = i; t = 0; save(); sync(); } if (a === 'add') edit(p => { p.shots.push({ ...structuredClone(S()), id: newId() }); p.on = p.shots.length - 1; });
  if (a === 'left') edit(p => { [p.shots[i - 1], p.shots[i]] = [p.shots[i], p.shots[i - 1]]; p.on = i - 1; }); if (a === 'copy') edit(p => { p.shots.splice(i + 1, 0, { ...structuredClone(p.shots[i]), id: newId() }); p.on = i + 1; });
  if (a === 'del') { edit(p => { p.shots.splice(i, 1); p.on = Math.min(p.on - (i < p.on), p.shots.length - 1); }); toast('Shot removed. Undo brings it back.'); } };
$('frames').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { edit(p => Object.assign(p.shots[p.on], { src: k, sub: SCENES.find(s => s.id === k)?.sub || [.5, .5, .22] })); if (pics.has(k)) pick(true); } };

const thumbs = {}, stills = new Map();
const names = s => s.moves.map(k => MOVES.find(m => m.id === k)?.name).filter(Boolean).join(' + ') || 'Locked off';
let stripT;
function sync() {
  const s = S(); syncs.forEach(f => f());
  for (const k of ['power', 'soft', 'relief', 'fx', 'ease', 'dur']) $(k).value = s[k];
  for (const k of ['power', 'soft', 'relief']) $(k + 'O').textContent = Math.round(s[k] * 100) + '%';
  if ($('prompt').value !== s.prompt) $('prompt').value = s.prompt; $('bars').checked = s.bars; $('subr').value = s.sub[2]; $('subrO').textContent = Math.round(s.sub[2] * 100) + '%';
  document.querySelectorAll('.own').forEach(e => e.hidden = !pics.has(s.src));
  $('moves').querySelectorAll('button').forEach(b => press(b, s.moves.includes(b.dataset.k))); $('mcount').textContent = `${s.moves.length} of 3`;
  $('undo').disabled = !past.length; $('redo').disabled = !next.length; $('play').textContent = playing ? 'Pause' : 'Play';
  $('total').textContent = `${P.shots.length} shot${P.shots.length > 1 ? 's' : ''}, ${P.shots.reduce((a, x) => a + x.dur, 0)} seconds`;
  clearTimeout(stripT); stripT = setTimeout(strip, 120);
}
function framesUI() { const all = [...SCENES.map(x => [x.id, x.name, thumbs[x.id] ||= (() => { const c = document.createElement('canvas'); c.width = 240; c.height = 150; c.getContext('2d').drawImage(scene(x.id).color, 0, 0, 240, 150); return c.toDataURL('image/jpeg', .8); })()]), ...[...pics].map(([k, v]) => [k, 'Your picture', v.url])];
  $('frames').innerHTML = all.map(([k, n, u]) => `<button data-k="${k}" aria-label="${n}" title="${n}" aria-pressed="${S().src === k}" style="background-image:url(${u})"></button>`).join('') + '<label for="up">Upload</label>'; }
function strip() { framesUI();
  $('strip').innerHTML = P.shots.map((s, i) => { const k = JSON.stringify({ ...s, id: 0, prompt: 0 }); if (stills.size > 120) stills.clear(); if (!stills.has(k)) stills.set(k, still(s));
    return `<div class="shot ${i === P.on ? 'on' : ''}"><button data-a="go" data-i="${i}" aria-label="Edit shot ${i + 1}" style="background-image:url(${stills.get(k)})"></button><p title="${names(s)}">${s.dur}s ${names(s)}</p><div><button data-a="left" data-i="${i}" ${i ? '' : 'disabled'}>Earlier</button><button data-a="copy" data-i="${i}">Copy</button><button data-a="del" data-i="${i}" ${P.shots.length > 1 ? '' : 'disabled'}>Remove</button></div></div>`; }).join('') + '<button class="btn add" data-a="add">Add shot</button>'; }

// ---- render ----
const mime = () => ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => self.MediaRecorder?.isTypeSupported(m));
const showJob = (txt, p) => { $('job').hidden = false; $('jobT').textContent = txt; p === undefined ? $('jobP').removeAttribute('value') : $('jobP').value = p; };
const lock = v => { busy = v; for (const id of ['rshot', 'rfilm', 'ai']) $(id).disabled = !!v; document.querySelector('aside').inert = !!v; $('job').hidden = !v; };
async function render(shots, title) {
  const type = mime(); if (busy || !eng) return; if (!type && !self.VideoEncoder) return toast('This browser cannot record video. Try a current Chrome, Edge, Firefox or Safari.');
  const job = { stop: false }; lock(job); shots = structuredClone(shots); let rec, cv, onHide;
  try {
    cv = document.createElement('canvas'); const e = new Engine(cv), [w, h] = size(shots[0].ratio, +$('res').value), total = shots.reduce((a, s) => a + s.dur, 0), parts = [];
    e.draw(shots[0], frameOf(shots[0]), 0, w, h); shots.forEach(s => e.draw(s, frameOf(s), 0, w, h)); e.draw(shots[0], frameOf(shots[0]), 0, w, h); e.gl.readPixels(0, 0, 1, 1, e.gl.RGBA, e.gl.UNSIGNED_BYTE, new Uint8Array(4)); let drawn = 0;
    $('view').hidden = true; $('stage').prepend(cv);
    const at = sec => { let q = Math.min(sec, total - .001), i = 0; while (q >= shots[i].dur) q -= shots[i++].dur; e.draw(shots[i], frameOf(shots[i]), q / shots[i].dur, w, h); };
    const fps = 30, codec = await pickCodec(w, h, fps), info = `${w} × ${h}`;
    if (codec) { // frame by frame: exact on any machine, only slower on a weak one
      const n = Math.round(total * fps), t0 = performance.now();
      const blob = await encode(cv, n, fps, codec, i => at(i / fps), i => { const left = i > 5 ? `, about ${Math.ceil((performance.now() - t0) / i * (n - i) / 1000)} seconds left` : ''; showJob(`Rendering frame ${i + 1} of ${n}${left}`, i / n); return !job.stop; });
      blob ? await keep(blob, title, shots, info) : toast('Render cancelled.');
    } else {
    rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: w * h * 30 * .16 }); rec.ondataavailable = x => x.data.size && parts.push(x.data);
    const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = x => no(x.error || new Error('Recording failed')); }); rec.start(500);
    // Recording runs in real time. The clock and recorder both hold while the tab is hidden.
    await new Promise((ok, no) => { let el = 0, last = performance.now(); done.catch(no);
      onHide = () => { if (document.hidden) rec.state === 'recording' && rec.pause(); else { last = performance.now(); rec.state === 'paused' && rec.resume(); } }; document.addEventListener('visibilitychange', onHide);
      const step = () => { if (job.stop) return ok(); if (document.hidden) return requestAnimationFrame(step); const now = performance.now(); el += (now - last) / 1000; last = now;
      drawn++; try { at(el); } catch (x) { return no(x); }
      showJob(`Recording ${Math.min(el, total).toFixed(1)} of ${total} seconds. Keep this tab visible.`, el / total); el >= total + .08 ? ok() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
    rec.stop(); await done;
    if (job.stop) toast('Render cancelled.'); else { const blob = new Blob(parts, { type: type.split(';')[0] }), rate = drawn / total; if (blob.size < 2000) throw new Error('the browser recorded no frames. Try 480p.'); await keep(blob, title, shots, info); if (rate < 15) toast(`Saved, but this device only managed ${Math.max(1, Math.round(rate))} frames a second. Try a lower quality.`); }
    }
    e.gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (x) { if (rec && rec.state !== 'inactive') rec.stop(); toast('Render failed: ' + x.message); }
  document.removeEventListener('visibilitychange', onHide); cv?.remove(); $('view').hidden = false; lock(null);
}
async function keep(blob, name, shots, info) { await db('clips', 'put', { id: newId(), name, blob, shots, info, at: Date.now() }); await library(); toast('Saved to your library.'); location.hash = 'library'; }
$('rshot').onclick = () => render([S()], names(S())); $('rfilm').onclick = () => render(P.shots, `Sequence of ${P.shots.length} shots`);
$('cancel').onclick = () => { if (busy) { busy.stop = true; busy.abort?.abort(); } };

// ---- AI model, through server.mjs ----
let ai = null;
const api = async (u, o) => { const r = await fetch(u, o), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Server answered ${r.status}`); return j; };
api('api/status').then(s => { ai = s; $('ai').hidden = !s.connected; $('aiHint').textContent = s.connected ? 'AI generation sends this start frame and text to fal.ai and uses your fal credits.' : 'Camera, look and weather words set the controls below. To generate with an AI model, restart the server with FAL_KEY set.'; }).catch(() => $('aiHint').textContent = 'Camera, look and weather words set the controls below. AI generation needs the Keygrip server and a model key.');
$('ai').onclick = async () => {
  if (busy || !ai?.connected) return; const abort = new AbortController(), job = { stop: false, abort }, s = structuredClone(S()); lock(job); showJob('Sending the shot to the model…');
  try {
    const image = tiles.draw({ ...s, moves: [], fx: 'none', look: 'clean', soft: 0, bars: false }, frameOf(s), 0, ...size(s.ratio, 720)).toDataURL('image/jpeg', .92), t0 = Date.now();
    const { id } = await api('api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: aiPrompt(s) || 'Subtle natural motion', image, duration: s.dur > 7 ? 10 : 5 }), signal: abort.signal });
    for (; ;) { await new Promise(r => setTimeout(r, 3000)); if (job.stop) throw new DOMException('', 'AbortError'); const j = await api('api/jobs/' + id, { signal: abort.signal }); if (j.status === 'failed') throw new Error(j.error); if (j.status === 'done') break; showJob(`${j.status === 'queued' ? 'Waiting in the queue' : 'Model is generating'}, ${Math.round((Date.now() - t0) / 1000)} seconds so far.`); }
    showJob('Downloading the clip…'); const r = await fetch(`api/jobs/${id}/video`, { signal: abort.signal }); if (!r.ok) throw new Error('The finished clip could not be downloaded.');
    await keep(await r.blob(), 'AI: ' + (s.prompt.slice(0, 60) || names(s)), [s], 'AI model');
  } catch (x) { toast(x.name === 'AbortError' ? 'Stopped waiting. The model may still finish and charge for the job.' : 'AI generation failed: ' + x.message); }
  lock(null);
};

// ---- library ----
let clips = [], urls = []; const dl = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function library() { clips = (await db('clips', 'getAll')).sort((a, b) => b.at - a.at); urls.forEach(u => URL.revokeObjectURL(u)); urls = clips.map(c => URL.createObjectURL(c.blob)); $('count').textContent = clips.length || '';
  $('clips').innerHTML = clips.map((c, i) => `<article><video controls loop playsinline preload="metadata" src="${urls[i]}"></video><b>${esc(c.name)}</b><span class="hint">${esc(c.info)}, ${(c.blob.size / 1e6).toFixed(1)} MB, ${new Date(c.at).toLocaleString()}</span><div class="row" style="margin-top:8px"><button class="btn" data-a="save" data-i="${i}">Download</button><button class="btn" data-a="use" data-i="${i}">Edit again</button><button class="btn" data-a="del" data-i="${i}">Delete</button></div></article>`).join('') || '<div class="empty"><h3 style="margin:0">Nothing rendered yet</h3><p>Render a shot in the studio and it appears here, ready to play and download.</p><a class="btn hot" href="#studio">Open the studio</a></div>'; }
$('clips').onclick = async e => { const { a, i } = e.target.dataset, c = clips[i]; if (!c) return;
  if (a === 'save') { const filename = `keygrip-${c.id}.${c.blob.type.includes('mp4') ? 'mp4' : 'webm'}`; if (dl) { const d = await dl; if (!d) return toast('Downloads are not available in this view.'); try { await d.save({ filename, data: c.blob }); } catch { toast('The download did not go through.'); } } else Object.assign(document.createElement('a'), { href: urls[i], download: filename }).click(); }
  if (a === 'use') { edit(p => { p.shots = c.shots.map(s => blank({ ...structuredClone(s), id: newId() })); p.on = 0; }); location.hash = 'studio'; }
  if (a === 'del') { if (e.target.dataset.sure) { await db('clips', 'delete', c.id); library(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Delete for good?'; } } };

// ---- explore ----
const kinds = ['All', ...new Set(MOVES.map(m => m.kind))]; let kind = 'All'; const seen = new Set();
const io = new IntersectionObserver(l => l.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target)));
const demo = m => { const i = MOVES.indexOf(m), sc = SCENES[(i * 5 + 1) % SCENES.length]; return m.demo ||= blank({ src: sc.id, sub: sc.sub, moves: [m.id], power: 1, look: ['print', 'clean', 'candy'][i % 3], dur: 4, soft: m.id === 'rack' ? .8 : .1 }); };
function gallery() { io.disconnect(); seen.clear(); $('gallery').innerHTML = MOVES.filter(m => kind === 'All' || m.kind === kind).map(m => `<button data-k="${m.id}"><canvas width="400" height="250"></canvas><b>${m.name}</b><span>${m.note}</span></button>`).join(''); $('gallery').querySelectorAll('canvas').forEach(c => { c.m = MOVES.find(m => m.id === c.parentNode.dataset.k); c.fresh = 1; io.observe(c); }); syncK(); }
const syncK = chips('kinds', kinds.map(k => [k, k]), () => kind, k => { kind = k; gallery(); });
$('gallery').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k || busy) return; const d = demo(MOVES.find(m => m.id === k)); edit(p => Object.assign(p.shots[p.on], { src: d.src, sub: d.sub, moves: [k], power: 1, look: d.look, soft: d.soft })); t = 0; location.hash = 'studio'; };

// ---- views and frame loop ----
let page = 'explore';
function route() { const h = location.hash.slice(1); page = ['explore', 'studio', 'library'].includes(h) ? h : 'explore'; for (const v of ['explore', 'studio', 'library']) $('v-' + v).hidden = v !== page; document.querySelectorAll('nav a').forEach(a => a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (page !== 'library') $('clips').querySelectorAll('video').forEach(v => v.pause()); scrollTo(0, 0); }
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (page !== 'studio' || e.target.closest?.('textarea,input[type=number],select')) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); } });
function stageSize(s) { const [a, b] = RATIOS[s.ratio], W = $('stage').clientWidth, H = $('stage').clientHeight, k = Math.min(W / a, H / b) * Math.min(1.5, devicePixelRatio); return [Math.max(2, a * k | 0), Math.max(2, b * k | 0)]; }
let last = 0, tileLast = 0, tileAt = 0, broken = false;
const pair = p => { const x = p % 1.25; return Math.min(1, x); }; // hold the last frame a beat before looping
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (busy || !eng || document.hidden || broken) return;
  try {
    if (page === 'studio') { const s = S(); if (playing && !picking) t = (t + dt / s.dur) % 1; const [w, h] = stageSize(s), still0 = { ...s, moves: [], soft: 0 }; eng.draw(picking ? still0 : s, frameOf(s), picking ? 0 : t, w, h, depthView); const k = Math.min(1.5, devicePixelRatio); $('view').style.width = w / k + 'px'; $('view').style.height = h / k + 'px';
      if (picking) { const m = mapping(), r = $('view'); $('pin').style.left = r.offsetLeft + r.offsetWidth * (.5 + ((s.sub[0] - .5) * m.ia - m.cx) / (m.fa * m.k)) + 'px'; $('pin').style.top = r.offsetTop + r.offsetHeight * (.5 - (.5 - s.sub[1] - m.cy) / m.k) + 'px'; }
      if (document.activeElement !== $('scrub') || playing) $('scrub').value = t; $('clock').textContent = `${(t * s.dur).toFixed(1)} / ${s.dur}s`; }
    else if (page === 'explore' && now - tileLast > 40) { tileLast = now; const c = $('heroCanvas'), r = c.getBoundingClientRect();
      if (r.bottom > 0 && (!calm || !c.done)) { c.done = 1; const w = Math.min(1280, r.width | 0) || 2, h = w * r.height / r.width | 0 || 2; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const ang = calm ? .5 : .5 - .5 * Math.cos(now / 5200), e = tiles.draw(hero, frameOf(hero), ang, Math.max(w, h * 16 / 9 | 0), Math.max(h, w * 9 / 16 | 0)); c.getContext('2d').drawImage(e, (w - e.width) * .72, (h - e.height) / 2); }
      const p = pair(now / 4000), t0 = performance.now(), list = [...seen]; for (let n = 0; n < list.length && performance.now() - t0 < 24; n++) { const el = list[tileAt++ % list.length]; if (calm && !el.fresh) continue; el.fresh = 0; const e = tiles.draw({ ...demo(el.m), ratio: '16:9' }, frameOf(demo(el.m)), calm ? .5 : p, 444, 250); el.getContext('2d').drawImage(e, -22, 0); } }
  } catch (x) { broken = true; toast('The camera engine stopped: ' + x.message); }
}
const hero = blank({ moves: ['trackr'], power: .9, ease: 'linear', soft: .1, dur: 16 });
(async () => { for (const r of await db('images', 'getAll') || []) try { await loadPic(r); } catch { } for (const s of P.shots) if (!pics.has(s.src) && !SCENES.some(x => x.id === s.src)) Object.assign(s, { src: 'light', sub: SCENES[0].sub }); gallery(); route(); sync(); library(); requestAnimationFrame(loop); })();
