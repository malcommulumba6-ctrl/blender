// Frame-exact video: encodes with WebCodecs and writes a minimal WebM file (one video track, cues for seeking).
const num = n => { const b = []; do { b.unshift(n % 256); n = Math.floor(n / 256); } while (n); return b; };
const len = n => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n) | (1n << 56n)); return b; };
const el = (id, ...kids) => { const body = kids.flat().map(k => typeof k === 'number' ? new Uint8Array(num(k)) : typeof k === 'string' ? new TextEncoder().encode(k) : k), n = body.reduce((a, k) => a + k.byteLength, 0), out = new Uint8Array(num(id).length + 8 + n); let o = 0; for (const p of [num(id), len(n), ...body]) { out.set(p, o); o += p.length; } return out; };
const f64 = x => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, x); return b; };

// frames: [{ data: Uint8Array, ms, key }] in order; every cluster must start on a key frame.
export function webm(frames, { width, height, codec, ms }) {
  const head = el(0x1A45DFA3, el(0x4286, 1), el(0x42F7, 1), el(0x42F2, 4), el(0x42F3, 8), el(0x4282, 'webm'), el(0x4287, 4), el(0x4285, 2));
  const info = el(0x1549A966, el(0x2AD7B1, 1000000), el(0x4489, f64(ms)), el(0x4D80, 'keygrip'), el(0x5741, 'keygrip'));
  const tracks = el(0x1654AE6B, el(0xAE, el(0xD7, 1), el(0x73C5, 1), el(0x9C, 0), el(0x83, 1), el(0x86, codec), el(0xE0, el(0xB0, width), el(0xBA, height))));
  const clusters = [], cues = []; let pos = info.length + tracks.length;
  for (let i = 0; i < frames.length;) {
    const t = frames[i].ms, blocks = [];
    do { const f = frames[i++], b = new Uint8Array(4 + f.data.length); b[0] = 0x81; new DataView(b.buffer).setInt16(1, f.ms - t); b[3] = f.key ? 0x80 : 0; b.set(f.data, 4); blocks.push(el(0xA3, b)); } while (i < frames.length && !frames[i].key);
    const c = el(0x1F43B675, el(0xE7, t), blocks); cues.push(el(0xBB, el(0xB3, t), el(0xB7, el(0xF7, 1), el(0xF1, pos)))); clusters.push(c); pos += c.length;
  }
  return new Blob([head, el(0x18538067, info, tracks, clusters, el(0x1C53BB6B, cues))], { type: 'video/webm' });
}

export async function pickCodec(width, height, fps) {
  if (!self.VideoEncoder) return null;
  for (const [codec, id] of [['vp09.00.40.08', 'V_VP9'], ['vp8', 'V_VP8']]) {
    const config = { codec, width, height, framerate: fps, bitrate: Math.round(width * height * fps * .15), latencyMode: 'quality' };
    try { if ((await VideoEncoder.isConfigSupported(config)).supported) return { config, id }; } catch { }
  }
  return null;
}
// draw(i) paints frame i on the canvas. onFrame returns false to stop, which makes the result null.
export async function encode(canvas, count, fps, { config, id }, draw, onFrame) {
  const out = []; let err;
  const enc = new VideoEncoder({ error: e => err = e, output: c => { const data = new Uint8Array(c.byteLength); c.copyTo(data); out.push({ data, ms: Math.round(c.timestamp / 1000), key: c.type === 'key' }); } });
  enc.configure(config);
  try {
    for (let i = 0; i < count; i++) {
      if (err) throw err; if (onFrame(i) === false) return null;
      draw(i); const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      do await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); while (enc.encodeQueueSize > 4 && !err);
    }
    await enc.flush(); if (err) throw err;
    return webm(out, { width: config.width, height: config.height, codec: id, ms: count * 1000 / fps });
  } finally { if (enc.state !== 'closed') enc.close(); }
}
