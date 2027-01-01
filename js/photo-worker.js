// Photo workout (photo-workout.html). Runs the two open models on the phone itself. The photo is never sent.
import * as ort from '../assets/photo-ai/ort.wasm.bundle.min.mjs';
// The large files are not in the app's own code. They sit on the branch claude/photo-ai-files and are fetched only after a tap on
// the download button: from the CDN that also serves the exercise videos, or straight from GitHub if that one does not answer.
// Every part is gzip data, pinned to one commit and checked by hash.
const REV = 'a96575d39e9bc7b91155b37c03907bd6b9a2bf00';
const HOSTS = [
  `https://cdn.jsdelivr.net/gh/Swissystem7/TrainerHub@${REV}/`,
  `https://raw.githubusercontent.com/Swissystem7/TrainerHub/${REV}/`
];
const FILES = {
  wasm: [['ort-runtime.bin', 3792479, '88c54205b36d2539db355fda334085465e837b71b777a2049c7973a69a17be1c']],
  enc: [['sam-encoder.bin', 6902054, 'fb7cf47912086321121a2d36d4526a2e9d02296815bbc878d97569b2b4b8cfa2']],
  dec: [['sam-decoder.bin', 4850608, 'ba4fdcfd32394bc42529717e83addd50673ff6817b4bb198323066fcb4ac3952']],
  clip: [
    ['clip-image-1.bin', 15000000, '9cd9da0982c4e1020dcaad9dbc04515850522bda769d23d5edeb5991be7b17f2'],
    ['clip-image-2.bin', 7241433, '29c59d3acf94aa92c11b944a7c36096b91bc8a04787c322c2faf8b5e63eb19bb']
  ]
};
const S = {};
let emb = null,
  voc = null,
  base = '';
async function get(host, [name, size, hash], onPart) {
  const out = new Uint8Array(size);
  let n = 0;
  try {
    // The address never changes its content, so the copy kept below is used before the network.
    const kept = await self.caches?.match(host + name).catch(() => null);
    const r = kept || (await fetch(host + name));
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    const rd = r.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      if (n + value.length > size) throw new Error(`${name} is too long`);
      out.set(value, n);
      n += value.length;
      onPart(value.length);
    }
    const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', out)), (v) =>
      v.toString(16).padStart(2, '0')
    ).join('');
    if (n !== size || sum !== hash) throw new Error(`${name} is not the expected file`);
    // sw.js keeps nothing over 1 MB. This download was asked for, so it is kept here and happens once.
    if (!kept) {
      const cache = await self.caches?.open(`photo-ai-${REV}`).catch(() => null);
      await cache?.put(host + name, new Response(out)).catch(() => {});
    }
    return out;
  } catch (err) {
    onPart(-n);
    throw err;
  }
}
const part = (file, onPart) => get(HOSTS[0], file, onPart).catch(() => get(HOSTS[1], file, onPart));
async function bytes(key, onPart) {
  const parts = await Promise.all(FILES[key].map((f) => part(f, onPart)));
  const raw = new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(raw).arrayBuffer());
}
async function load() {
  let got = 0;
  const total =
    Object.values(FILES)
      .flat()
      .reduce((a, f) => a + f[1], 0) / 1e6;
  const onPart = (n) => {
    got += n / 1e6;
    postMessage({ type: 'progress', got, total });
  };
  const v = await fetch(`${base}assets/photo-ai/names.bin`);
  if (!v.ok) throw new Error(`names.bin ${v.status}`);
  voc = new Float32Array(await v.arrayBuffer());
  const [w, e, d, c] = await Promise.all(['wasm', 'enc', 'dec', 'clip'].map((k) => bytes(k, onPart)));
  // Models of an earlier REV are of no use any more, and sw.js does not touch them.
  for (const name of (await self.caches?.keys().catch(() => null)) || [])
    if (name.startsWith('photo-ai-') && name !== `photo-ai-${REV}`) await self.caches.delete(name).catch(() => {});
  ort.env.wasm.wasmBinary = w;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  postMessage({ type: 'progress', got: total, total, phase: 'init' });
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  S.enc = await ort.InferenceSession.create(e, opt);
  S.dec = await ort.InferenceSession.create(d, opt);
  S.clip = await ort.InferenceSession.create(c, opt);
}
const T = (d, s) => new ort.Tensor('float32', d, s);
self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'load') {
      base = m.base;
      await load();
      postMessage({ type: 'ready' });
    }
    if (m.type === 'photo') {
      const t = performance.now();
      emb = (await S.enc.run({ x: T(m.x, [1, 3, 1024, 1024]) })).emb;
      postMessage({ type: 'photo', id: m.id, ms: performance.now() - t });
    }
    if (m.type === 'tap') {
      const t = performance.now();
      const r = await S.dec.run({
        emb,
        pts: T(new Float32Array([m.px, m.py, 0, 0]), [1, 2, 2]),
        lab: T(new Float32Array([1, -1]), [1, 2])
      });
      const masks = new Float32Array(r.masks.data),
        iou = Array.from(r.iou.data);
      postMessage({ type: 'tap', id: m.id, masks, iou, ms: performance.now() - t }, [masks.buffer]);
    }
    if (m.type === 'name') {
      const t = performance.now(),
        n = m.x.length / (3 * 224 * 224),
        N = voc.length / 512,
        sim = new Float32Array(N);
      const e = (await S.clip.run({ image: T(m.x, [n, 3, 224, 224]) })).emb.data;
      for (let k = 0; k < n; k++)
        for (let i = 0; i < N; i++) {
          let d = 0;
          for (let j = 0; j < 512; j++) d += e[k * 512 + j] * voc[i * 512 + j];
          sim[i] += (d * 100) / n;
        }
      for (const i of m.skip) sim[i] = -1e9;
      let mx = -1e9,
        s = 0;
      for (const v of sim) mx = Math.max(mx, v);
      const p = Array.from(sim, (v) => {
        const q = Math.exp(v - mx);
        s += q;
        return q;
      });
      const top = p
        .map((v, i) => [i, v / s])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6);
      postMessage({ type: 'name', id: m.id, top, ms: performance.now() - t });
    }
  } catch (err) {
    postMessage({ type: 'error', id: m.id, at: m.type, message: String(err?.message || err) });
  }
};
