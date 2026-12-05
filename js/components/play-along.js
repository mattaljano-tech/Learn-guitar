const SKINS = [
  { id: 'auto', name: 'Följ telefonen', sub: 'Ceder på dagen, Valnöt när telefonen är i mörkt läge', bg: '#ede3d3', fg: '#3b2a1e', sw: ['#f6efe4', '#1c1511', '#b5652e'] },
  { id: 'ceder', name: 'Ceder', sub: 'Ljust papper, cedertopp och mörkt trä', bg: '#f6efe4', fg: '#3b2a1e', sw: ['#f6efe4', '#b5652e', '#3b2a1e'] },
  { id: 'valnot', name: 'Valnöt', sub: 'Mörkt trä, mässing och ben', bg: '#1c1511', fg: '#f1e6d2', sw: ['#1c1511', '#d4a24c', '#f1e6d2'] },
  { id: 'sol', name: 'Sol', sub: 'Mörkt rödbrunt, guld och rosa som en solnedgång', bg: '#0d0605', fg: '#fff1ea', sw: ['#ffb84d', '#ff6a3d', '#ff3d80'] },
];
const SKIN_IDS = ['ceder', 'valnot', 'sol'];
const SKIN_MIG = { salvia: 'ceder', riddim: 'valnot', svartvit: 'valnot', neon: 'valnot' };

/* ---------------------------------------------------------------- klocka och spela-med */
// Spela med en egen inspelning: klockan följer ljudfilens slag i stället för kompbandet
let AUDIO_SYNC = null;
const AUDIO_BUF = {};
// Tidsförlängning (WSOLA): gör inspelningen långsammare utan att tonhöjden ändras.
// Varje bit av ljudet läggs om med överlapp, och placeringen finjusteras så att vågformerna hakar i varandra.
function wsolaCore(inp, rate) {
  const N = 2048, Hs = 512, tol = 384, Ha = Hs * rate, chs = inp.length, len = inp[0].length;
  const mono = chs > 1 ? Float32Array.from(inp[0], (v, i) => (v + inp[1][i]) * 0.5) : inp[0];
  const outLen = Math.ceil(len / rate) + N, out = inp.map(() => new Float32Array(outLen)), wsum = new Float32Array(outLen);
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  let prev = 0, outPos = 0;
  for (let k = 0; ; k++, outPos += Hs) {
    const nominal = Math.round(k * Ha); if (nominal + N + tol >= len) break;
    let best = nominal;
    if (k > 0) {
      const tgt = prev + Hs; let bc = -Infinity;
      for (let d = -tol; d <= tol; d += 6) {
        const p0 = nominal + d; if (p0 < 0) continue; let cc = 0;
        for (let i = 0; i < 1024; i += 4) cc += mono[p0 + i] * mono[tgt + i];
        if (cc > bc) { bc = cc; best = p0; }
      }
    }
    for (let ch = 0; ch < chs; ch++) { const o = out[ch], src = inp[ch]; for (let i = 0; i < N; i++) o[outPos + i] += src[best + i] * win[i]; }
    for (let i = 0; i < N; i++) wsum[outPos + i] += win[i];
    prev = best;
  }
  const n = outPos + N;
  return out.map((o) => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = wsum[i] > 1e-3 ? o[i] / wsum[i] : 0; return r; });
}
// Körs i en bakgrundstråd så att appen inte fryser medan den räknar (faller tillbaka på huvudtråden om det inte går)
function stretchBuffer(buf, rate, ctx) {
  const inp = []; for (let i = 0; i < buf.numberOfChannels; i++) inp.push(Float32Array.from(buf.getChannelData(i)));
  const make = (arrs) => { const r = ctx.createBuffer(arrs.length, arrs[0].length, buf.sampleRate); arrs.forEach((a, i) => r.copyToChannel(a, i)); return r; };
  return new Promise((ok) => {
    let w;
    try {
      const url = URL.createObjectURL(new Blob(['const wsolaCore = ' + wsolaCore.toString() + ';\nonmessage = (e) => { const o = wsolaCore(e.data.inp, e.data.rate); postMessage(o, o.map((x) => x.buffer)); };'], { type: 'text/javascript' }));
      w = new Worker(url); URL.revokeObjectURL(url);
      w.onmessage = (e) => { w.terminate(); ok(make(e.data)); };
      w.onerror = () => { w.terminate(); ok(make(wsolaCore(inp, rate))); };
      w.postMessage({ inp, rate }, inp.map((x) => x.buffer));
    } catch (e) { ok(make(wsolaCore(inp, rate))); }
  });
}
function audioBars(a) {
  const segs = a.chords.map(([st, ch], i) => ({ st, ch, n: (i + 1 < a.chords.length ? a.chords[i + 1][0] : a.beats.length) - st }));
  const bars = [], starts = [];
  for (let i = 0; i < segs.length; ) {
    const g = segs[i], h = segs[i + 1];
    if (g.n < 4 && h && h.n < 4) { bars.push(mkBar([g.ch, h.ch], 'Din inspelning')); starts.push(g.st); i += 2; continue; }
    let left = g.n, st = g.st;
    while (left > 0) { const n = left <= 5 ? left : 4; bars.push(mkBar(g.ch, 'Din inspelning')); starts.push(st); st += n; left -= n; }
    i++;
  }
  const d = a.beats.slice(1).map((b, i) => b - a.beats[i]).sort((x, y) => x - y);
  return { bars, starts, ibi: d[d.length >> 1] || 0.75 };
}
function audioClock() {
  const A = AUDIO_SYNC, c = engine.ctx; if (!A || !c) return null;
  const t = c.currentTime - engine.lat() - A.base, B = A.beats, S = A.starts, first = B[S[A.from]];
  if (t < first) { const k = (t - first) / A.ibi; if (k < -4) return null; const p = (k + 4) * 2; return { bar: -1, step: Math.min(7, Math.floor(p)), frac: p - Math.floor(p) }; }
  let lo = 0, hi = B.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m] <= t) lo = m; else hi = m - 1; }
  const nx = lo + 1 < B.length ? B[lo + 1] : B[lo] + A.ibi, bf = lo + Math.min(0.999, (t - B[lo]) / (nx - B[lo]));
  let b = A.from; while (b + 1 < S.length && S[b + 1] <= bf) b++;
  const s0 = S[b], s1 = b + 1 < S.length ? S[b + 1] : s0 + 4, p = Math.max(0, Math.min(7.999, ((bf - s0) / (s1 - s0)) * 8));
  return { bar: b - A.from, step: Math.floor(p), frac: p - Math.floor(p) };
}
function clockNow() {
  if (AUDIO_SYNC) return audioClock();
  if (!engine.ctx || !engine.log.length) return null;
  const now = engine.ctx.currentTime - engine.lat();
  let cur = null; for (const e of engine.log) if (e.t <= now) cur = e;
  if (!cur) return null;
  const fr = Math.max(0, Math.min(0.999, (now - cur.t) / cur.sd)), spb = engine.spb || 8;
  if (spb === 8) return { step: cur.step, bar: cur.bar, frac: fr };
  const x = (cur.step + fr) * 8 / spb; return { step: Math.floor(x), bar: cur.bar, frac: x - Math.floor(x) };
}
// En takt kan ha två ackord (två slag var): { chord, chord2 }. Segmenten räknas i halvtakter.
// Fyra ackord i en takt (ett slag var) ligger i q: ['C', 'Cmaj7', 'E', 'E7']. step räknas i åttondelar (0–7).
const chordAt = (b, step) => (b.q ? b.q[Math.min(3, Math.max(0, step) >> 1)] : b.chord2 && step >= 4 ? b.chord2 : b.chord);
const barChords = (b) => (b.q ? b.q.filter((c, i) => i === 0 || c !== b.q[i - 1]) : b.chord2 ? [b.chord, b.chord2] : [b.chord]);
// hur starkt bandet och gitarren spelar i olika delar av låten
const partEnergy = (part) => (!part ? 1 : /refr|chorus|ref\b/i.test(part) ? 1.1 : /intro|outro|slut|avslut/i.test(part) ? 0.85 : /vers|verse/i.test(part) ? 0.9 : 1);
const mkBar = (c, part) => (Array.isArray(c) ? (c.length === 4 ? { chord: c[0], chord2: c[2], q: [...c], part } : { chord: c[0], chord2: c[1], part }) : { chord: c, part });
function compressBars(bars) {
  const out = [];
  bars.forEach((b, i) => [b.chord, b.chord2 || b.chord].forEach((ch, h) => {
    const l = out[out.length - 1];
    if (l && l.chord === ch && l.part === b.part) l.len++; else out.push({ chord: ch, part: b.part, start: i * 2 + h, len: 1 });
  }));
  return out;
}
// Ackordrutan med bollen: korten (nu, nästa, därnäst) står still medan ackordet spelas, och bollen studsar på varje slag
// ovanför det nuvarande. På sista slaget gör den ett större hopp, och korten glider så att den landar på nästa ackord
// precis när det ska slås. Bara korten runt det nuvarande ritas, så att en lång låt (Spela hela) inte ritar om
// hundra ackordrutor på varje slag; det gjorde bollen hackig och fick ljudet att knastra. Bollen och ljudet följer klockan linjärt, så rytmen påverkas inte.
const SP = 31; // avståndet mellan korten, i procent av rutans bredd
const glide = (p) => p * p * (3 - 2 * p);
const PA_HOP = 10, PA_JUMP = 46; // studs på varje slag / hoppet till nästa ackord, i px
const paReduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function PlayAlong({ bars, startBar, playing, easy, meter = 4 }) {
  const segs = useMemo(() => compressBars(bars), [bars]);
  const ring = useMemo(() => [...segs, ...segs.slice(0, 3)], [segs]);
  const segAt = (b) => Math.max(0, segs.findIndex((s) => b >= s.start && b < s.start + s.len));
  const bl = 2 / meter; // ett slag mätt i halvtakter
  const [si, setSi] = useState(() => segAt(startBar * 2));
  const [beat, setBeat] = useState(-1);
  const [count, setCount] = useState(null);
  const track = useRef(null), ball = useRef(null), state = useRef({ si: -1, beat: -2, count: null });
  const draw = (u, hop) => {
    const tr = track.current; if (!tr) return;
    tr.style.transform = `translateX(${(-u * SP).toFixed(3)}%)`;
    const cards = tr.children;
    for (let i = 0; i < cards.length; i++) {
      const j = +cards[i].dataset.j, d = j - u; if (Math.abs(d) > 4) continue;
      const a = Math.abs(d), near = Math.min(1, a), far = Math.max(0, Math.min(1, a - 1));
      cards[i].style.transform = `translateX(-50%) scale(${(1 - 0.16 * near - 0.1 * far).toFixed(3)})`;
      cards[i].style.opacity = (d < 0 ? Math.max(0, 1 - a * 1.6) : 1 - 0.12 * near - 0.33 * far).toFixed(3);
    }
    if (ball.current) ball.current.style.transform = `translateY(${(-hop).toFixed(1)}px)`;
  };
  // var i ackordet: studs på varje slag, ett större hopp och glidning på sista slaget
  const place = (k, pos, len) => {
    const rm = paReduced(), last = Math.max(0, len - bl), nb = Math.max(1, Math.round(len / bl));
    const bi = Math.min(nb - 1, Math.floor(pos / bl + 1e-6));
    if (rm) { draw(k, 0); return bi; }
    // korten står still tills bollen vänder i hoppet, sedan glider nästa ackord in under den
    if (pos >= last) { const f = Math.min(1, (pos - last) / (len - last || 1)); draw(k + glide(Math.max(0, (f - 0.4) / 0.6)), PA_JUMP * 4 * f * (1 - f)); }
    else { const f = pos / bl - Math.floor(pos / bl); draw(k, PA_HOP * 4 * f * (1 - f)); }
    return bi;
  };
  useEffect(() => {
    if (playing) return;
    const k = segAt(startBar * 2); setSi(k); setBeat(-1); setCount(null); state.current = { si: k, beat: -1, count: null };
    draw(k, 0);
  }, [playing, startBar, segs]);
  useEffect(() => {
    if (!playing) return;
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const c = clockNow(); if (!c) return;
      const pBar = (c.step + c.frac) / 8, S = state.current;
      if (c.bar < 0) { // inräkning: bollen studsar på slagen och hoppar in på första ackordet
        const n = meter - Math.min(meter - 1, Math.floor(pBar * meter));
        if (S.count !== n) { S.count = n; setCount(n); }
        const k = segAt(startBar * 2); if (S.si !== k) { S.si = k; setSi(k); }
        if (S.beat !== -1) { S.beat = -1; setBeat(-1); }
        place(k - 1, pBar * 2, 2);
        return;
      }
      if (S.count !== null) { S.count = null; setCount(null); }
      const len = bars.length, abs = ((startBar + c.bar) % len + pBar) * 2, k = segAt(Math.floor(abs)), seg = segs[k];
      if (S.si !== k) { S.si = k; setSi(k); vib(18); }
      const b = place(k, Math.min(seg.len, abs - seg.start), seg.len);
      if (S.beat !== b) { S.beat = b; setBeat(b); }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [playing, startBar, segs, bars, meter]);
  const seg = segs[si] || segs[0];
  const nb = Math.max(1, Math.round(seg.len / bl)), left = beat >= 0 ? nb - beat : count != null ? count : null;
  const hear = (k) => engine.playChord(voicing(k, easy).frets);
  const dots = []; for (let i = 0; i < nb; i++) dots.push(html`<i key=${i} className=${(i < beat ? 'on' : i === beat ? 'on now' : '') + (i && i % meter === 0 ? ' gap' : '')}></i>`);
  return html`<section className=${'pa' + (playing && left === 1 ? ' soon' : '')} aria-label="Spela med">
    <div className="pa-msg"><span className="pa-part">${seg.part}</span><span>${!playing ? 'Tryck på Spela för att starta' : count != null ? html`Börjar om <b>${count}</b>` : html`Slå när bollen <b>landar</b>`}</span></div>
    <div className="pa-track" ref=${track}>
      ${ring.map((g, j) => (j < si - 2 || j > si + 5 ? null : html`<div key=${j} data-j=${j} className=${'pa-card' + (j === si ? ' cur' : j === si + 1 ? ' nx' : '')} style=${{ left: 22 + j * SP + '%' }}>
        <span className="pill">${CHORD_DB[g.chord].name}</span>
        <${Diagram} k=${g.chord} easy=${easy} onClick=${() => hear(g.chord)} />
        ${j === si + 1 && playing && left != null && count == null ? html`<small className="pa-in">${'om ' + left + ' slag'}</small>` : null}
      </div>`))}
    </div>
    <div className="pa-ball" ref=${ball} aria-hidden="true"></div>
    <div className="pa-dots" aria-hidden="true">${dots}</div>
  </section>`;
}
