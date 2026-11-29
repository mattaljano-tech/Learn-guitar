const FREE_CHORDS = ['C', 'D', 'Dm', 'E', 'Em', 'F', 'G', 'Gm', 'A', 'Am', 'Bm', 'Bb', 'C#m', 'F#m', 'C7', 'D7', 'E7', 'G7', 'A7', 'B7', 'Am7', 'Em7', 'Dm7'];
// Fas 3: Jamma känner också igen sus- och maj7-ackord. De får en liten nackdel, så att ett vanligt ackord vinner när det är oklart.
const RICH_CHORDS = ['Asus2', 'Asus4', 'Dsus2', 'Dsus4', 'Esus4', 'Csus2', 'Gsus4', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Dmaj7', 'Amaj7', 'Emaj7', 'Bm7', 'F#m7'];
const KEY_CHORDS = { G: ['G', 'C', 'D', 'Em', 'Am', 'Bm'], C: ['C', 'F', 'G', 'Am', 'Dm', 'Em'], D: ['D', 'G', 'A', 'Bm', 'Em', 'F#m'], A: ['A', 'D', 'E', 'F#m', 'Bm', 'C#m'], E: ['E', 'A', 'B', 'C#m', 'F#m', 'G#m'], F: ['F', 'Bb', 'C', 'Dm', 'Gm', 'Am'] };
function guessChord(ch, easy) {
  const norm = Math.sqrt(ch.reduce((s, x) => s + x * x, 0)) || 1;
  let best = null, score = 0, second = 0;
  FREE_CHORDS.concat(RICH_CHORDS.filter((k) => CHORD_DB[k])).forEach((k) => {
    const ps = chordPcs(k, easy); let v = 0;
    ch.forEach((x, pc) => { if (ps.has(pc)) v += x; });
    const s = v / (norm * Math.sqrt(ps.size)) - (RICH_CHORDS.includes(k) ? 0.025 : 0);
    if (s > score) { second = score; score = s; best = k; } else if (s > second) second = s;
  });
  return score > 0.62 && score > second + 0.01 ? best : null;
}
const FREE_PROGS = [['Poppens klassiker', [0, 2, 3, 1]], ['Melankolisk pop', [3, 1, 0, 2]], ['50-talsballad', [0, 3, 1, 2]], ['Ljust och lyftande', [0, 1, 3, 2]], ['Rock och blues', [0, 1, 2]], ['Mjukt avslut', [4, 2, 0]]];
function summarizeFree(segs, onsets) {
  const merged = [];
  segs.filter((s) => s.ms >= 300).forEach((s) => {
    const l = merged[merged.length - 1];
    if (l && l.k === s.k) l.ms += s.ms; else merged.push({ ...s });
  });
  const time = {}; merged.forEach((s) => { time[s.k] = (time[s.k] || 0) + s.ms; });
  const chords = Object.entries(time).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const moves = {};
  merged.forEach((s, i) => { if (i) { const m = merged[i - 1].k + ' → ' + s.k; moves[m] = (moves[m] || 0) + 1; } });
  const topMoves = Object.entries(moves).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const total = Object.values(time).reduce((a, b) => a + b, 0) || 1;
  const base = (k) => k.replace(/7$/, '');
  const keyScores = Object.entries(KEY_CHORDS).map(([key, list]) => {
    let v = 0; Object.entries(time).forEach(([k, ms]) => { if (list.includes(base(k))) v += ms; });
    return { key, share: v / total, home: time[key] || 0 };
  }).sort((a, b) => b.share - a.share || b.home - a.home);
  const key = chords.length ? keyScores[0] : null;
  const fresh = key ? KEY_CHORDS[key.key].filter((k) => !time[k] && CHORD_DB[k]).slice(0, 2) : [];
  const list = key ? KEY_CHORDS[key.key] : [];
  const nextUp = FREE_PROGS.map(([feel, steps]) => {
    const seq = steps.map((i) => list[i]);
    if (!list.length || seq.some((k) => !CHORD_DB[k])) return null;
    const known = seq.filter((k) => time[k]).length, adds = seq.some((k) => fresh.includes(k)) ? 1 : 0;
    return { feel, seq, rank: known + adds * 1.5 };
  }).filter(Boolean).sort((a, b) => b.rank - a.rank).slice(0, 3);
  const gaps = onsets.slice(1).map((t, i) => t - onsets[i]).filter((g) => g > 120 && g < 2500);
  let bpm = 0, steady = 0;
  if (gaps.length >= 6) {
    const mid = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
    bpm = 60000 / mid; while (bpm < 60) bpm *= 2; while (bpm > 170) bpm /= 2;
    const fits = gaps.filter((g) => [0.5, 1, 1.5, 2].some((x) => Math.abs(g - mid * x) <= mid * x * 0.15));
    steady = Math.round((fits.length / gaps.length) * 100);
  }
  return { chords, changes: Math.max(0, merged.length - 1), topMoves, key, fresh, nextUp, bpm: Math.round(bpm), steady, strums: onsets.length, trail: merged.slice(-24).map((s) => s.k) };
}
function FreePlay({ easy, vol, onFinish }) {
  const [phase, setPhase] = useState('idle');
  const [now, setNow] = useState(null);
  const [trail, setTrail] = useState([]);
  const [sum, setSum] = useState(null);
  const [micErr, setMicErr] = useState(false);
  const micR = useRef(null), rafR = useRef(0), lvl = useRef(null), stateR = useRef(null);
  const stopMic = () => { cancelAnimationFrame(rafR.current); if (micR.current) micR.current.stop(); micR.current = null; };
  useEffect(() => stopMic, []);
  const closeSeg = (S) => { if (S.cur) S.segs.push({ k: S.cur, ms: Math.max(0, S.sound - S.since) }); };
  const start = async () => {
    setMicErr(false); setSum(null); setNow(null); setTrail([]);
    const m = new Mic();
    try { await m.start({ aec: false }); } catch (e) { setMicErr(true); return; }
    micR.current = m; setPhase('run');
    const cal = micCal(), S = { cur: null, since: 0, sound: 0, cand: null, n: 0, chk: 0, env: 0.01, lastOn: -1e9, onsets: [], segs: [] };
    stateR.current = S;
    const loop = (t) => {
      rafR.current = requestAnimationFrame(loop); m.read(); const r = m.rms();
      if (lvl.current) lvl.current.style.width = Math.min(100, r * 600) + '%';
      if (r > cal.onset && r > S.env * 2 && t - S.lastOn > 120) { S.lastOn = t; S.onsets.push(t); }
      S.env = S.env * 0.9 + r * 0.1;
      if (t - S.chk < 70) return; S.chk = t;
      if (r < cal.gate * 2) { S.cand = null; return; }
      S.sound = t;
      const { ch, tot } = m.chroma(); if (tot <= 0) return;
      const g = guessChord(ch, easy);
      if (!g) { S.cand = null; return; }
      S.n = g === S.cand ? S.n + 1 : 1; S.cand = g;
      if (S.n >= 3 && g !== S.cur) {
        closeSeg(S); S.cur = g; S.since = t; setNow(g);
        setTrail((l) => [...l, g].slice(-8));
      }
    };
    rafR.current = requestAnimationFrame(loop);
  };
  const finish = () => {
    const S = stateR.current; closeSeg(S); stopMic();
    const out = summarizeFree(S.segs, S.onsets);
    setSum(out); setPhase('done');
    if (out.chords.length) onFinish(out);
  };
  const playSeq = (seq) => { const t0 = engine.now() + 0.05; seq.forEach((k, i) => engine.strum(voicing(k, easy).frets, t0 + i * 1.1, 'D', { vel: 0.8, stagger: 0.016 })); };
  const feel = (s) => (s >= 80 ? 'Stadigt, rytmen sitter.' : s >= 60 ? 'Ganska jämnt, med lite gung.' : 'Tempot vandrar. Prova att räkna 1, 2, 3, 4 i huvudet.');
  return html`<section className="card" style=${{ display: 'grid', gap: 18 }}>
    ${micErr ? MIC_BLOCKED : null}
    <div className="chal">
      ${phase === 'idle' ? html`<p className="lead">Spela vad du känner för, i vilken rytm du vill. Appen känner igen ackorden, hör tempot och berättar sedan vad du faktiskt spelade.</p>
        <button className="play" onClick=${start}>${I.play}Börja spela</button>` : null}
      ${phase === 'run' ? html`<div className="count">${now ? CHORD_DB[now].name : '…'}</div>
        <div className="chal-mic"><div className="gh-lvl cc-lvl" style=${{ width: '100%' }}><i ref=${lvl}></i></div>
          <small className="muted" style=${{ minHeight: 20 }}>${trail.length ? trail.map((k) => CHORD_DB[k].name).join(' · ') : 'Appen lyssnar. Spela på.'}</small></div>
        <button className="chip warn" onClick=${finish}>Klar, visa feedback</button>` : null}
      ${phase === 'done' && sum ? html`<div style=${{ display: 'grid', gap: 10, width: '100%', textAlign: 'left' }}>
        <div className="free-cover"><${VinylDeck} vol=${vol} /><span className="ls-kicker">Fritt spel</span><h2 className="home-h1">Det här spelade du</h2></div>
        ${!sum.chords.length ? html`<p className="lead">Appen kände inte igen några ackord den här gången. Spela lite längre på varje ackord, eller kalibrera mikrofonen under Stämning.</p>` : html`
          <div className="coach"><span className="big">${sum.chords.length}</span><div><b>ackord</b><br />${sum.chords.slice(0, 8).map((k) => CHORD_DB[k].name).join(', ')}. ${sum.changes} byten.</div></div>
          ${sum.bpm ? html`<div className="coach"><span className="big">${sum.bpm}</span><div><b>slag per minut</b><br />${feel(sum.steady)} Jämnhet ${sum.steady} %.</div></div>` : html`<p className="muted">Spela lite fler slag så kan appen mäta tempot.</p>`}
          ${sum.key ? html`<p className="lead">${sum.key.share >= 0.7 ? 'Det du spelade hör hemma i tonarten ' + sum.key.key + '.' : 'Du rörde dig över flera tonarter, närmast ' + sum.key.key + '.'}${sum.topMoves.length ? ' Din vanligaste rörelse var ' + sum.topMoves[0][0] + ' (' + sum.topMoves[0][1] + ' ggr).' : ''}</p>` : null}
          ${sum.fresh.length ? html`<div style=${{ display: 'grid', gap: 8 }}><p className="lead">Prova att lägga till <strong>${sum.fresh.map((k) => CHORD_DB[k].name).join(' eller ')}</strong> nästa gång. ${sum.fresh.length > 1 ? 'De passar' : 'Det passar'} med det du spelade. Tryck på greppet för att höra det.</p>
            <div className="diagrams" style=${{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>${sum.fresh.map((k) => html`<${Diagram} key=${k} k=${k} easy=${easy} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`)}</div></div>` : null}
          ${sum.nextUp.length ? html`<div style=${{ display: 'grid', gap: 10 }}><p className="lead">Följder att prova i ${sum.key.key}:</p>
            ${sum.nextUp.map((p) => html`<div key=${p.feel} style=${{ display: 'grid', gap: 6 }}>
              <div className="row between" style=${{ alignItems: 'center' }}><b>${p.feel}</b><button className="chip" onClick=${() => playSeq(p.seq)}>Lyssna</button></div>
              <div className="diagrams" style=${{ gridTemplateColumns: `repeat(${p.seq.length}, minmax(0, 1fr))` }}>${p.seq.map((k, i) => html`<${Diagram} key=${k + i} k=${k} easy=${easy} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`)}</div></div>`)}</div>` : null}`}
        <button className="play" style=${{ justifySelf: 'center' }} onClick=${start}>${I.play}Spela igen</button></div>` : null}
    </div>
  </section>`;
}


/* ---------------------------------------------------------------- jamma */
// Jamma: spela fritt. Appen spelar in dig och räknar ut ackorden, tempot, taktarten och slagmönstret.
// Tempo: hitta slagavståndet som bäst förklarar anslagen (autokorrelation), finjustera mot ett rutnät av åttondelar.
function jamTempo(onsets) {
  if (onsets.length < 8) return null;
  const t0 = onsets[0].t, R = 100, n = Math.ceil((onsets[onsets.length - 1].t - t0) * R) + 12, E = new Float32Array(n);
  const K = [0.25, 0.6, 1, 0.6, 0.25];
  onsets.forEach(({ t, s }) => { const i = Math.round((t - t0) * R); K.forEach((w, j) => { const q = i + j - 2; if (q >= 0 && q < n) E[q] += w * s; }); });
  const acf = (L) => { if (L >= n) return 0; let v = 0; for (let i = 0; i + L < n; i++) v += E[i] * E[i + L]; return v / (n - L); };
  let bestP = 0, bestS = -1;
  for (let P = 33; P <= 100; P++) { // 60–180 slag per minut
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(6000 / P / 95) / 0.8, 2));
    const s = (acf(P) + 0.5 * acf(2 * P) + 0.35 * acf(Math.round(P / 2))) * prior;
    if (s > bestS) { bestS = s; bestP = P; }
  }
  if (!bestP) return null;
  const fit = (bpm, ph) => { const g = 30 / bpm; let v = 0; for (const o of onsets) { const d = ((o.t - ph) / g - Math.round((o.t - ph) / g)) * g; v += o.s * Math.exp(-(d * d) / 0.0018); } return v; };
  let B = { bpm: 6000 / bestP, ph: t0, v: -1 };
  for (let b = 6000 / bestP - 4; b <= 6000 / bestP + 4; b += 0.25) { const g = 30 / b; for (let ph = 0; ph < g; ph += 0.01) { const v = fit(b, t0 + ph); if (v > B.v) B = { bpm: b, ph: t0 + ph, v }; } }
  // spelar du sextondelar? Många anslag mitt emellan åttondelarna.
  let mid = 0, all = 0;
  onsets.forEach((o) => { const q = (o.t - B.ph) / (30 / B.bpm), e = Math.abs(q - Math.round(q)); all += o.s; if (e > 0.35) mid += o.s; });
  let sixteen = mid / (all || 1) > 0.2;
  if (sixteen) { // finjustera fasen mot sextondelar
    const g = 15 / B.bpm; let bv = -1, bp = B.ph;
    for (let ph = 0; ph < g; ph += 0.005) { let v = 0; for (const o of onsets) { const d = ((o.t - B.ph - ph) / g - Math.round((o.t - B.ph - ph) / g)) * g; v += o.s * Math.exp(-(d * d) / 0.0008); } if (v > bv) { bv = v; bp = B.ph + ph; } }
    B.ph = bp;
    if (B.bpm < 85) { B.bpm *= 2; sixteen = false; } // långsamma sextondelar är oftast åttondelar i dubbelt tempo
  }
  const sub = sixteen ? 4 : 2;
  // vilken ruta är taktslaget? Nedslagen på slaget brukar vara starkast.
  let gs = 60 / B.bpm / sub, best = -1, j0 = 0;
  for (let j = 0; j < sub; j++) {
    let v = 0; onsets.forEach((o) => { const q = (o.t - B.ph) / gs - j, r = Math.round(q); if (Math.abs(q - r) < 0.3) { const m = ((r % sub) + sub) % sub; if (m === 0) v += o.s; else if (m === sub / 2) v += 0.3 * o.s; } });
    if (v > best) { best = v; j0 = j; }
  }
  let ph = B.ph + j0 * gs, T = 60 / B.bpm;
  // minsta kvadrat: räkna fram exakt slaglängd och fas ur anslagen som ligger på rutnätet
  { let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    onsets.forEach((o) => { const q = (o.t - ph) / gs, r = Math.round(q); if (Math.abs(q - r) < 0.25) { n++; sx += r; sy += o.t; sxx += r * r; sxy += r * o.t; } });
    const den = n * sxx - sx * sx;
    if (n >= 6 && den > 0) { const k = (n * sxy - sx * sy) / den, c = (sy - k * sx) / n; if (Math.abs(k * sub / T - 1) < 0.05) { T = k * sub; ph = c; } } }
  return { bpm: 60 / T, T, ph, sixteen };
}

// Upp- eller nedslag. Ett nedslag träffar basen först och diskanten sist, ett uppslag tvärtom och oftast bara de högsta strängarna.
function bqF(x, type, f, sr) {
  const w = (2 * Math.PI * f) / sr, c = Math.cos(w), al = Math.sin(w) / 1.4142;
  const b0 = type === 'lp' ? (1 - c) / 2 : (1 + c) / 2, b1 = type === 'lp' ? 1 - c : -(1 + c), a0 = 1 + al, a1 = -2 * c, a2 = 1 - al, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = (b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  return y;
}
// x: ljudet runt anslaget, a0–a1: var i x (sampel) anslaget kan ligga. Ger tre mått där högre betyder mer nedslag, eller null.
function strumFeat(x, sr, a0 = 0, a1 = x.length, hz = null) {
  const hop = Math.max(1, Math.round(sr * 0.002)), nf = Math.floor(x.length / hop), E = new Float32Array(nf);
  for (let f = 0; f < nf; f++) { let e = 0; for (let i = f * hop; i < (f + 1) * hop; i++) e += x[i] * x[i]; E[f] = e; }
  let best = 0, fa = -1; const f0 = Math.max(3, Math.floor(a0 / hop)), f1 = Math.min(nf - 3, Math.ceil(a1 / hop));
  for (let f = f0; f < f1; f++) { const r = E[f] + E[f + 1] + E[f + 2] - E[f - 1] - E[f - 2] - E[f - 3]; if (r > best) { best = r; fa = f; } }
  if (fa < 0) return null;
  // anslaget börjar före den största ökningen: gå bakåt tills ljudet är nere på nivån före slaget
  const lvl0 = Math.min(...Array.from(E.subarray(Math.max(0, fa - 18), fa)));
  let fb = fa; while (fb > Math.max(1, fa - 15) && E[fb - 1] > lvl0 * 1.6 + 1e-12) fb--;
  const pre = Math.round(sr * 0.004), win = Math.round(sr * 0.07), s0 = fb * hop - pre, s1 = s0 + win;
  if (s0 - Math.round(sr * 0.012) < 0 || s1 > x.length) return null;
  const lo = bqF(bqF(x, 'hp', 70, sr), 'lp', 220, sr), hi = bqF(bqF(x, 'hp', 1800, sr), 'hp', 1800, sr);
  // det som redan klingade före anslaget räknas bort
  const base = (b) => { let e = 0; const n = Math.round(sr * 0.01); for (let i = s0 - n; i < s0; i++) e += b[i] * b[i]; return e / n; };
  const bl = base(lo), bh = base(hi);
  const cum = (b, bs) => { const c = new Float32Array(win); let s = 0; for (let i = 0; i < win; i++) { s += Math.max(0, b[s0 + i] * b[s0 + i] - bs * 1.5); c[i] = s; } return c; };
  const cl = cum(lo, bl), ch = cum(hi, bh), EL = cl[win - 1], EH = ch[win - 1];
  if (EL <= 0 || EH <= 0) return null;
  const tq = (c, tot, q) => { for (let i = 0; i < win; i++) if (c[i] >= tot * q) return i; return win; };
  const ms = 1000 / sr;
  const fT = Math.max(-25, Math.min(25, ((tq(ch, EH, 0.2) - tq(cl, EL, 0.2)) + (tq(ch, EH, 0.5) - tq(cl, EL, 0.5))) * 0.5 * ms));
  const fB = 10 * Math.log10(EL / EH);
  const q4 = Math.floor(win * 0.75 / 4); let sl = 0;
  const fr = []; for (let k = 0; k < 4; k++) { const a = k * q4, b = (k + 1) * q4 - 1, l = cl[b] - (a ? cl[a - 1] : 0), h = ch[b] - (a ? ch[a - 1] : 0); fr.push(h / (l + h + 1e-12)); }
  sl = fr[2] + fr[3] - fr[0] - fr[1];
  // vilka strängar som fick ny fart: smalt filter på varje strängs grundton, energin 30–70 ms efter anslaget mot den före.
  // Ett nedslag sätter fart på bassträngarna, ett uppslag oftast bara på de ljusa. Ger strängindex (0 = bas) där ökningen ligger.
  let fS = 0;
  if (hz) {
    let sw = 0, si = 0; const rows = [];
    const a0 = s0 + Math.round(sr * 0.03), a1 = Math.min(x.length, s0 + Math.round(sr * 0.07)), b0 = s0 - Math.round(sr * 0.012);
    hz.forEach((f0, i) => {
      if (!f0 || a1 - a0 < sr * 0.02 || b0 < Math.round(sr * 0.026)) return;
      const r = Math.exp((-Math.PI * 30) / sr), cw = 2 * r * Math.cos((2 * Math.PI * f0) / sr), r2 = r * r;
      let y1 = 0, y2 = 0, eb = 0, ea = 0;
      for (let n = b0 - Math.round(sr * 0.025); n < a1; n++) { const y = (1 - r) * x[n] + cw * y1 - r2 * y2; y2 = y1; y1 = y; if (n >= b0 && n < s0) eb += y * y; else if (n >= a0) ea += y * y; }
      eb /= Math.max(1, s0 - b0); ea /= a1 - a0;
      rows.push([i, ea, eb]);
    });
    const mx = Math.max(1e-10, ...rows.map((r) => r[1]));
    // lutning: hur mycket mer de ljusa strängarna fick än basen (uppslag: positiv)
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const [i, ea, eb] of rows) { const g = Math.max(-3, Math.min(8, Math.log((ea + 1e-10) / Math.max(eb, mx * 0.002)))); n++; sx += i; sy += g; sxx += i * i; sxy += i * g; }
    const den = n * sxx - sx * sx; if (n >= 3 && den > 0) { sw = 1; si = (n * sxy - sx * sy) / den; }
    fS = sw ? si : 0;
  }
  return [-fS, fT, fB];
}
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
// modell: per mått mitten mellan ner och upp, spridning och hur väl måttet skiljer dem åt
function strumFit(downs, ups) {
  if (downs.length < 3 || ups.length < 3) return null;
  const m = [];
  for (let j = 0; j < 3; j++) {
    const d = downs.map((f) => f[j]), u = ups.map((f) => f[j]), md = median(d), mu = median(u);
    // spridningen: robust (MAD), men aldrig mindre än en tredjedel av avståndet, så att ett mått som nästan alltid ger samma värde inte får för stor vikt
    const all = [...d, ...u], span = median(all.map((v) => Math.abs(v - median(all)))) + 1e-9;
    const mad = Math.max(median([...d.map((v) => Math.abs(v - md)), ...u.map((v) => Math.abs(v - mu))]) * 1.4826, Math.abs(md - mu) / 3, span * 0.5, 1e-6);
    m.push({ mid: (md + mu) / 2, sp: mad, dp: Math.max(-2.5, Math.min(2.5, (md - mu) / mad)) });
  }
  return { m, sep: m.reduce((s, x) => s + x.dp * x.dp, 0) };
}
// sannolikhet för nedslag: ljudets bevis plus var i takten slaget kom (ner på slagen, upp mellan dem)
function strumP(f, model, prior, pw) {
  let z = 0;
  if (f && model) model.m.forEach((q, j) => { z += q.dp * Math.max(-4, Math.min(4, (f[j] - q.mid) / q.sp)); });
  z = z * 0.7 + prior * pw;
  return 1 / (1 + Math.exp(-z));
}
const STRUM_KEY = 'ngx-strum-cal';
const strumCal = () => { try { const v = JSON.parse(localStorage.getItem(STRUM_KEY)); return v && v.m ? v : null; } catch (e) { return null; } };
// Sätter o.d ('D' eller 'U') och o.p på varje anslag. grid = { T, ph, sixteen } från jamTempo.
function strumClassify(onsets, grid) {
  const sub = grid ? (grid.sixteen ? 4 : 2) : 0;
  for (const o of onsets) {
    o.pr = 0;
    if (sub) { const gs = grid.T / sub, q = (o.t - grid.ph) / gs, r = Math.round(q); if (Math.abs(q - r) < 0.3) o.pr = ((r % 2) + 2) % 2 === 0 ? 1 : -1; }
  }
  const cal = strumCal(), has = onsets.filter((o) => o.f);
  let model = cal, pw = 0.6, src = 'cal';
  if (!model) {
    // ingen egen kalibrering: lär av jammet självt. De flesta slag på slagen är nedslag och de flesta mellan dem uppslag.
    model = strumFit(has.filter((o) => o.pr > 0).map((o) => o.f), has.filter((o) => o.pr < 0).map((o) => o.f));
    pw = 1.3; src = 'self';
    // mått som knappt skiljer slagen åt räknas inte
    if (model) model.m.forEach((q, j) => { if (Math.abs(q.dp) < 0.35) q.dp = 0; });
  }
  for (const o of onsets) { o.p = strumP(o.f, model, o.pr, pw); o.d = o.p >= 0.5 ? 'D' : 'U'; }
  const sep = model ? model.m.reduce((s, q) => s + q.dp * q.dp, 0) : 0;
  return { src, sep, q: !has.length ? 0 : sep > 3 ? 3 : sep > 1.2 ? 2 : sep > 0.3 ? 1 : 0 };
}
// Läser anslagets ljud ur mikrofonens buffert en stund efter att anslaget hördes (bufferten räcker ca 170 ms bakåt).
const chordHz = (k, easy) => { if (!k || !CHORD_DB[k]) return null; return voicing(k, easy).frets.map((f, i) => (f < 0 ? 0 : 440 * Math.pow(2, (OPEN_MIDI[i] + f - 69) / 12))); };
function strumGrab(m, age, hz) {
  const x = m.time, sr = engine.ctx.sampleRate, c = x.length - Math.round(age * sr);
  return strumFeat(x, sr, c - Math.round(0.06 * sr), c + Math.round(0.02 * sr), hz);
}
// gå igenom anslag som väntar på sitt ljud; ge dem riktning direkt om det går
function strumTick(st, m, t, easy) {
  for (let i = st.onsets.length - 1; i >= 0 && i >= st.onsets.length - 4; i--) {
    const o = st.onsets[i]; if (!o.pend) continue; const age = t - o.t;
    if (age < 0.085) continue; o.pend = false; if (age > 0.11) continue;
    o.f = strumGrab(m, age, chordHz(st.cur || st.cand, easy));
    const g = st.grid; let pr = 0;
    if (g && g.T) { const gs = g.T / (g.sixteen ? 4 : 2), q = (o.t - g.ph) / gs, r = Math.round(q); if (Math.abs(q - r) < 0.3) pr = ((r % 2) + 2) % 2 === 0 ? 1 : -1; }
    o.p = strumP(o.f, st.sm, pr, st.smCal ? 0.6 : 1.3); o.d = o.p >= 0.5 ? 'D' : 'U'; o.live = true;
  }
}
// rått mikrofonljud (för testljudet i kalibreringen)
function micCapture(src) {
  const code = "class C extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0;this.t=0}process(i){const c=i[0]&&i[0][0];if(c){if(this.n===0)this.t=currentTime;this.b.set(c,this.n);this.n+=c.length;if(this.n>=4096){this.port.postMessage({t:this.t,d:this.b.slice(0)});this.n=0}}return true}}registerProcessor('ng-cap',C)";
  const c = engine.ctx, chunks = [], o = { chunks, node: null, z: null };
  (async () => {
    try {
      if (!engine.capOk) { await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); engine.capOk = true; }
      const node = new AudioWorkletNode(c, 'ng-cap'), z = c.createGain(); z.gain.value = 0; src.connect(node); node.connect(z); z.connect(c.destination);
      node.port.onmessage = (e) => { if (chunks.length < 600) chunks.push(e.data); }; o.node = node; o.z = z;
    } catch (e) {}
  })();
  o.stop = () => { try { o.node && o.node.disconnect(); o.z && o.z.disconnect(); src.disconnect(o.node); } catch (e) {} };
  return o;
}
function wavBlob(chunks, sr) {
  const n = chunks.reduce((a, k) => a + k.d.length, 0), b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 44; for (const k of chunks) for (let i = 0; i < k.d.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, k.d[i])) * 32767, true);
  return new Blob([b], { type: 'audio/wav' });
}
// Märkning (som originalet / förenklat) och en knapp för att säga till när något i en låt låter fel
const REP_KEY = 'ng-reports', REP_WHAT = [['chords', 'Ackorden'], ['changes', 'När ackorden byts'], ['strum', 'Kompet'], ['tempo', 'Tempot'], ['other', 'Annat']];
const repLoad = () => { try { return JSON.parse(localStorage.getItem(REP_KEY) || '[]'); } catch (e) { return []; } };
const repSave = (l) => { try { localStorage.setItem(REP_KEY, JSON.stringify(l)); } catch (e) {} };
const repText = (l) => l.map((x) => '• ' + x.title + ' (' + x.artist + ', id ' + x.id + '): ' + x.what.map((w) => (REP_WHAT.find((a) => a[0] === w) || [w, w])[1].toLowerCase()).join(', ') + (x.note ? ' – ' + x.note : '')).join('\n');
function SongCheck({ song, capoN, capoOn, toggleCapo }) {
  const [open, setOpen] = useState(false), [what, setWhat] = useState([]), [note, setNote] = useState(''), [sent, setSent] = useState(false);
  useEffect(() => { setOpen(false); setWhat([]); setNote(''); setSent(false); }, [song.id]);
  const has = repLoad().some((x) => x.id === song.id);
  const tog = (w) => setWhat(what.includes(w) ? what.filter((x) => x !== w) : [...what, w]);
  const save = () => { const l = repLoad().filter((x) => x.id !== song.id); l.push({ id: song.id, title: song.title, artist: song.artist, what, note: note.trim(), at: Date.now() }); repSave(l); setSent(true); setOpen(false); };
  const lab = song.strumSrc === 'orig' ? ['orig', 'Komp som originalet', 'Kompet är kontrollerat mot originalet eller en lektion'] : song.strumSrc === 'simple' ? ['simple', 'Vanligt komp', 'Ackorden stämmer. Kompet är det som brukar läras ut, eftersom originalet spelas på piano, plockas eller inte går att hitta nedskrivet'] : song.strumSrc === 'unk' ? ['unk', 'Ej kontrollerad', 'Ackorden och kompet har inte gått att kontrollera mot en säker källa än'] : null;
  return html`<div className="song-check">
    ${capoN ? html`<button className=${'sc-capo' + (capoOn ? ' on' : '')} onClick=${toggleCapo} title=${capoOn ? 'Appen spelar i originaltonarten. Sätt capo på band ' + capoN + '.' : 'Tryck för att spela i originaltonarten med capo på band ' + capoN}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="6" rx="3" fill="currentColor"/><path d="M12 9V4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg>
      ${capoOn ? 'Capo på band ' + capoN : 'Capo ' + capoN + ' för originaltonen: av'}</button>` : null}
    ${lab ? html`<span className=${'sc-lab ' + lab[0]} title=${lab[2]}>${lab[1]}</span>` : null}
    <button className=${'sc-btn' + (has || sent ? ' done' : '')} onClick=${() => setOpen(!open)}>${has || sent ? '✓ Rapporterad' : 'Stämmer inte?'}</button>
    ${open ? html`<div className="sc-pop"><b>Vad låter fel i ${song.title}?</b>
      <div className="sc-what">${REP_WHAT.map(([k, l]) => html`<button key=${k} className=${'chip' + (what.includes(k) ? ' on' : '')} onClick=${() => tog(k)}>${l}</button>`)}</div>
      <textarea rows="2" placeholder="Hur borde det vara? (valfritt)" value=${note} onInput=${(e) => setNote(e.target.value)}></textarea>
      <div className="row" style=${{ gap: 8 }}><button className="btn primary" disabled=${!what.length && !note.trim()} onClick=${save}>Spara</button><button className="btn" onClick=${() => setOpen(false)}>Avbryt</button></div>
      <small className="muted">Alla rapporter samlas under Inställningar. Skicka listan till Claude när det passar.</small></div>` : null}
  </div>`;
}
function ReportSettings() {
  const [l, setL] = useState(repLoad()), [msg, setMsg] = useState('');
  if (!l.length) return null;
  const txt = 'Låtar som inte stämmer i NylonGitarr:\n' + repText(l);
  const share = async () => { try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (e) {} try { await navigator.clipboard.writeText(txt); setMsg('Kopierat! Klistra in i chatten med Claude.'); } catch (e) { setMsg('Det gick inte att kopiera.'); } };
  return html`<div className="set-sec"><b>Låtar som inte stämmer (${l.length})</b>
    <ul className="rep-list">${l.map((x) => html`<li key=${x.id}><b>${x.title}</b> <small>${x.what.map((w) => (REP_WHAT.find((a) => a[0] === w) || [w, w])[1]).join(', ')}${x.note ? ' – ' + x.note : ''}</small>
      <button className="rec-x" aria-label="Ta bort" onClick=${() => { const n = l.filter((y) => y.id !== x.id); repSave(n); setL(n); }}>×</button></li>`)}</ul>
    <div className="row" style=${{ gap: 8, flexWrap: 'wrap' }}><button className="btn primary" onClick=${share}>Skicka till Claude</button>
      <button className="btn" onClick=${() => { repSave([]); setL([]); }}>Rensa listan</button></div>
    ${msg ? html`<small className="muted">${msg}</small>` : null}</div>`;
}
// Lär appen dina slag: klick i lugnt tempo, ner på klicken och upp mellan dem. Appen sparar hur dina nedslag och uppslag låter.
const SC_BPM = 66, SC_COUNT = 4, SC_BARS = 8;
function StrumCal({ easy, onClose }) {
  const [ph, setPh] = useState('intro'), [live, setLive] = useState({ i: -1, d: 0, u: 0 }), [res, setRes] = useState(null), [err, setErr] = useState(false);
  const R = useRef(null);
  const stop = () => { const r = R.current; if (!r) return; R.current = null; cancelAnimationFrame(r.raf); try { r.cap.stop(); } catch (e) {} r.m.stop(); window.__ngMicOn = false; return r; };
  useEffect(() => () => { stop(); }, []);
  const go = async () => {
    const m = new Mic();
    try { await m.start({ aec: false }); } catch (e) { setErr(true); return; }
    window.__ngMicOn = true;
    const cal = micCal(), c = engine.ctx, B = 60 / SC_BPM, t0 = c.currentTime + 0.4, lat = engine.lat();
    for (let k = 0; k < SC_COUNT + SC_BARS * 4 + 1; k++) engine.click(t0 + k * B, k % 4 === 0 || k === SC_COUNT + SC_BARS * 4);
    const r = { m, raf: 0, on: [], env: 0.01, prev: 0, lastOn: -1, cur: null, chk: 0, cap: micCapture(m.src), t0, B, lat, chords: [] };
    R.current = r; setPh('run');
    const endT = t0 + (SC_COUNT + SC_BARS * 4) * B + 0.3;
    const loop = () => {
      if (!R.current) return; r.raf = requestAnimationFrame(loop);
      const now = c.currentTime; m.read(); const v = m.rms();
      if (v > cal.onset * 0.7 && v > r.env * 1.8 && v > r.prev * 1.15 && now - r.lastOn > 0.09) { r.lastOn = now; r.on.push({ t: now - 0.03, at: performance.now(), pend: true }); }
      r.env = r.env * 0.9 + v * 0.1; r.prev = v;
      const pn = performance.now();
      for (const o of r.on) if (o.pend && pn - o.at >= 85) { o.pend = false; if (pn - o.at <= 110) o.f = strumGrab(m, (pn - o.at) / 1000, chordHz(r.cur, easy)); }
      if (pn - r.chk > 120 && v > cal.gate * 2) { r.chk = pn; const { ch, tot } = m.chroma(); if (tot > 0) { const k = guessChord(ch, easy); if (k && k !== r.cur) { r.cur = k; r.chords.push([now, k]); } } }
      // vilket slag som gäller nu (åttondelar efter inräkningen)
      const q = (now - lat - t0) / (B / 2) - SC_COUNT * 2, i = Math.floor(q + 0.5);
      const lab = (o) => { const qq = (o.t - lat - t0) / (B / 2) - SC_COUNT * 2, ii = Math.round(qq); return qq > -0.4 && ii < SC_BARS * 8 && Math.abs(qq - ii) < 0.32 ? (ii % 2 === 0 ? 'D' : 'U') : null; };
      if (i !== r.li) { r.li = i; let d = 0, u = 0; for (const o of r.on) { const l = lab(o); if (l === 'D') d++; else if (l === 'U') u++; } setLive({ i, d, u }); }
      if (now > endT && !r.on.some((o) => o.pend)) {
        const rr = stop(), D = [], U = [];
        // gå igenom inspelningen: leta upp anslaget runt varje åttondel där ett slag skulle komma
        const ch = rr.cap.chunks, sr = c.sampleRate;
        if (ch.length) {
          const tA = ch[0].t, n = ch.reduce((a2, k) => a2 + k.d.length, 0), x = new Float32Array(n); let o2 = 0; for (const k of ch) { x.set(k.d, o2); o2 += k.d.length; }
          for (let j = 0; j < SC_BARS * 8; j++) {
            const ct = t0 + lat + (SC_COUNT * 2 + j) * (B / 2) + 0.02, i0 = Math.round((ct - 0.17 - tA) * sr), i1 = Math.round((ct + 0.17 - tA) * sr);
            if (i0 < sr * 0.08 || i1 + sr * 0.1 > n) continue;
            const seg = x.subarray(i0 - Math.round(sr * 0.08), i1 + Math.round(sr * 0.1)), off = Math.round(sr * 0.08);
            // fanns det ett slag alls? energin efter ska klart överstiga den före
            let eb = 0, ea = 0; const w = Math.round(sr * 0.04); for (let k = 0; k < w; k++) { eb += seg[k] ** 2; } let mxe = 0; for (let k = off; k < seg.length - w; k += w >> 2) { let e = 0; for (let q = 0; q < w; q += 4) e += seg[k + q] ** 2; mxe = Math.max(mxe, e * 4); } ea = mxe;
            if (ea < eb * 1.5 + 1e-7) continue;
            const hz = chordHz((rr.chords.filter((q) => q[0] <= ct).pop() || [0, rr.cur])[1], easy);
            const f = strumFeat(seg, sr, off, seg.length - Math.round(sr * 0.1), hz); if (f) (j % 2 === 0 ? D : U).push(f);
          }
        }
        if (D.length + U.length < 8) for (const o of rr.on) { const l = lab(o); if (!o.f || !l) continue; (l === 'D' ? D : U).push(o.f); }
        const model = strumFit(D, U);
        // hur ofta modellen hade rätt på slag den inte tränats på (ett i taget utelämnat)
        let ok = 0, n = 0; const all = [...D.map((f) => [f, 'D']), ...U.map((f) => [f, 'U'])];
        all.forEach(([f, l], j) => { const rest = all.filter((_, k) => k !== j), mm = strumFit(rest.filter((x) => x[1] === 'D').map((x) => x[0]), rest.filter((x) => x[1] === 'U').map((x) => x[0])); if (!mm) return; n++; if ((strumP(f, mm, 0, 0) >= 0.5 ? 'D' : 'U') === l) ok++; });
        const acc = n ? ok / n : 0;
        if (model && acc >= 0.6) { model.acc = acc; model.at = Date.now(); model.n = all.length; try { localStorage.setItem(STRUM_KEY, JSON.stringify(model)); } catch (e) {} }
        setRes({ acc, n, ok, d: D.length, u: U.length, saved: !!(model && acc >= 0.6), wav: rr.cap.chunks.length ? () => wavBlob(rr.cap.chunks, sr) : null });
        setPh('done');
      }
    };
    r.raf = requestAnimationFrame(loop);
  };
  const saveWav = () => { if (!res || !res.wav) return; const b = res.wav(), nm = 'kalibrering-' + SC_BPM + 'bpm-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.wav';
    if (NATIVE) { saveFile(b, nm, 'Testljud').catch(() => {}); return; } const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nm; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const cur = live.i, inBar = cur >= 0 && cur < SC_BARS * 8, dir = cur < 0 ? null : cur % 2 === 0 ? 'D' : 'U';
  return html`<div className="scal">
    <span className="ls-kicker">Lär appen dina slag</span>
    ${ph === 'intro' ? html`<p className="lead">Appen klickar i lugnt tempo. Slå <b>ner</b> på varje klick och <b>upp</b> mitt emellan, i ${SC_BARS} takter. Håll vilket ackord du vill och byt gärna. Det tar en halv minut.</p>
      <small className="muted">Lägg telefonen nära gitarren, gärna i samma läge som när du jammar.</small>
      ${err ? MIC_BLOCKED : null}
      <div className="row"><button className="btn primary" onClick=${go}>Börja</button><button className="btn" onClick=${onClose}>Avbryt</button></div>` : null}
    ${ph === 'run' ? html`<div className=${'scal-now' + (dir === 'U' ? ' up' : '')}>
        ${cur < 0 ? html`<b>${Math.max(1, Math.ceil(-cur / 2))}</b><span>Lyssna på klicken …</span>`
        : inBar ? html`<b>${dir === 'D' ? I.down : I.up}</b><span>${tr(dir === 'D' ? 'Ner' : 'Upp') + ' · ' + tr('Takt ' + (Math.floor(cur / 8) + 1) + ' av ' + SC_BARS)}</span>` : html`<b>✓</b><span>Klart, räknar …</span>`}
      </div>
      <small className="muted">Hört: ${live.d} nedslag och ${live.u} uppslag</small>
      <div className="row"><button className="btn" onClick=${() => { stop(); setPh('intro'); }}>Avbryt</button></div>` : null}
    ${ph === 'done' && res ? html`<div style=${{ display: 'grid', gap: 10 }}>
      ${res.n < 8 ? html`<p className="lead">Appen hörde för få slag. Spela lite starkare eller lägg telefonen närmare, och prova igen.</p>`
      : html`<p className="lead">Appen gissade rätt på <b>${res.ok}</b> av <b>${res.n}</b> slag den inte fått facit på.</p>
        <p className="muted" style=${{ margin: 0 }}>${res.acc >= 0.85 ? 'Appen skiljer dina nedslag och uppslag åt säkert.' : res.acc >= 0.65 ? 'Ganska säkert. I jammet tar appen också hjälp av var i takten slaget kom.' : res.acc >= 0.6 ? 'Osäkert. Pilarna i jammet följer mest takten, men ljudet hjälper till lite.' : 'Appen hörde ingen tydlig skillnad, så den här mätningen sparades inte. Lägg telefonen närmare ljudhålet och prova igen.'}</p>`}
      <div className="row" style=${{ flexWrap: 'wrap' }}><button className="btn primary" onClick=${onClose}>Klar</button><button className="btn" onClick=${() => { setRes(null); setPh('intro'); }}>Gör om</button>
        ${res.wav ? html`<button className="btn" onClick=${saveWav}>Spara testljudet (wav)</button>` : null}</div>
      ${res.wav ? html`<small className="muted">Testljudet är bra att ha om igenkänningen behöver finslipas för just din gitarr.</small>` : null}
    </div>` : null}
  </div>`;
}
function analyzeJam(onsets, segs) {
  const out = { bpm: 0, steady: 0, meter: 4, pattern: null, sixteen: false, bars: [], loop: [], chords: [], feel: 'acoustic', name: '', strum: null, barPats: [] };
  // ackord sorterade efter hur länge de klingade
  const time = {}; segs.forEach((s) => { time[s.k] = (time[s.k] || 0) + (s.t1 - s.t0); });
  out.chords = Object.entries(time).filter(([, v]) => v >= 0.4).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const tp = jamTempo(onsets); if (!tp) return out;
  const { T, ph } = tp; out.bpm = Math.round(tp.bpm);
  out.sixteen = tp.sixteen; let dev = 0;
  const gq = out.sixteen ? T / 4 : T / 2;
  onsets.forEach((o) => { const q = (o.t - ph) / gq; dev += Math.abs(q - Math.round(q)) * gq; });
  out.steady = Math.max(0, Math.min(100, Math.round(100 - (dev / onsets.length) * 1000 * 1.6)));
  // taktslag
  const k0 = Math.floor((onsets[0].t - ph) / T), k1 = Math.ceil((onsets[onsets.length - 1].t - ph) / T), tb = (k) => ph + k * T;
  const chordAtT = (t) => { for (const s of segs) if (t >= s.t0 && t < s.t1) return s.k; return null; };
  const S = {}; onsets.forEach((o) => { const k = Math.round((o.t - ph) / T); if (Math.abs((o.t - ph) / T - k) < 0.2) S[k] = (S[k] || 0) + o.s; });
  const changes = []; segs.forEach((s, i) => { if (i && segs[i - 1].k !== s.k) { const k = Math.round((s.t0 - ph) / T); if (Math.abs((s.t0 - ph) / T - k) < 0.4) changes.push(k); } });
  const meanS = Object.values(S).reduce((x, y) => x + y, 0) / Math.max(1, k1 - k0 + 1);
  const best = (M) => {
    let top = { sc: -1e9, o: 0 };
    for (let o = 0; o < M; o++) {
      const ch = changes.length >= 3 ? (changes.filter((k) => (((k - o) % M) + M) % M === 0).length / changes.length) * M : 1;
      let acc = 0, c = 0; for (let k = k0; k <= k1; k++) if ((((k - o) % M) + M) % M === 0) { acc += S[k] || 0; c++; }
      const sc = ch + (meanS ? acc / c / meanS - 1 : 0) * 0.5;
      if (sc > top.sc) top = { sc, o };
    }
    return top;
  };
  const b4 = best(4), b3 = best(3);
  out.meter = b3.sc > b4.sc + 0.35 ? 3 : 4;
  const M = out.meter, o = out.meter === 3 ? b3.o : b4.o;
  if (M === 3) out.sixteen = false;
  // slagmönster: hur ofta varje ruta i takten har ett anslag
  const sub = out.sixteen ? 4 : 2, L = M * sub, gs = T / sub, cnt = new Array(L).fill(0), seen = new Set();
  const down0 = ph + o * T;
  // upp eller ner: ljudet i varje anslag plus var i takten det kom
  const sq = strumClassify(onsets, { T, ph: down0, sixteen: sub === 4 }), vote = new Array(L).fill(0), bp = {};
  let nD = 0, nU = 0, odd = 0;
  onsets.forEach((x) => {
    const q = (x.t - down0) / gs, sl = Math.round(q); if (Math.abs(q - sl) >= 0.35 || seen.has(sl)) return;
    seen.add(sl); const i = ((sl % L) + L) % L, d = x.d || (i % 2 === 0 ? 'D' : 'U'); cnt[i]++; vote[i] += x.p != null ? (x.p - 0.5) * 2 : i % 2 === 0 ? 1 : -1;
    if (d === 'D') nD++; else nU++;
    if (x.f && ((i % 2 === 0 && x.p < 0.3) || (i % 2 === 1 && x.p > 0.7))) odd++;
    const b = Math.floor(sl / L); (bp[b] || (bp[b] = new Array(L).fill('-')))[i] = d;
  });
  const nBars = Math.max(1, (onsets[onsets.length - 1].t - onsets[0].t) / (M * T));
  out.pattern = cnt.map((c, i) => (c / nBars >= 0.4 ? (vote[i] >= 0 ? 'D' : 'U') : '-'));
  out.strum = { down: nD, up: nU, odd, q: sq.q, src: sq.src, heard: onsets.some((x) => x.f) };
  out.barPats = Object.keys(bp).map(Number).sort((x, y) => x - y).slice(0, 32).map((b) => bp[b]);
  if (!out.pattern.some((x) => x !== '-')) out.pattern = cnt.map((c, i) => (i % sub === 0 ? 'D' : '-'));
  const P = out.pattern.join('');
  const NAMES = [[P_FOLK, 'Folk-kompet'], [P_BALLAD, 'Ballad-kompet'], [P_SKANK, 'Reggae-skank'], [P_SKANK_UP, 'Reggae-skank med uppslag'], [['D', '-', 'D', '-', 'D', '-', 'D', '-'], 'Ett nedslag på varje slag'], [['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'], 'Raka åttondelar, ner och upp'], [['D', '-', '-', '-', 'D', '-', '-', '-'], 'Halvnoter, ett slag på 1 och 3'], [['D', '-', 'D', 'U', 'D', '-', 'D', 'U'], 'Pop-komp'], [['D', '-', 'D', 'U', '-', 'U', 'D', '-'], 'Folk-kompet utan sista uppslaget']];
  const hit = NAMES.find(([p]) => p.join('') === P);
  out.name = hit ? hit[1] : M === 3 ? 'Valstakt' : out.sixteen ? 'Eget komp i sextondelar' : 'Eget komp';
  out.feel = P === P_SKANK.join('') || P === P_SKANK_UP.join('') ? 'reggae' : 'acoustic';
  // ackord per takt: ett ackord, eller två om de delar på takten
  const most = (ks) => { const c = {}; ks.filter(Boolean).forEach((k, i) => { c[k] = (c[k] || 0) + (i === 0 ? 1.5 : 1); }); const e = Object.entries(c).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : null; };
  const bars = []; const first = Math.floor((onsets[0].t - down0) / (M * T)), last = Math.floor((onsets[onsets.length - 1].t - down0) / (M * T));
  for (let b = first; b <= last && bars.length < 64; b++) {
    const ks = []; for (let j = 0; j < M; j++) ks.push(chordAtT(tb(o + b * M + j) + T * 0.3));
    if (M === 4) { const h1 = most(ks.slice(0, 2)), h2 = most(ks.slice(2)); bars.push(h1 && h2 && h1 !== h2 ? [h1, h2] : h1 || h2); }
    else bars.push(most(ks));
  }
  while (bars.length && !bars[0]) bars.shift();
  while (bars.length && !bars[bars.length - 1]) bars.pop();
  for (let i = 1; i < bars.length; i++) if (!bars[i]) bars[i] = bars[i - 1];
  out.bars = bars;
  // hitta rundan som upprepas
  const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  let loop = bars.slice(0, 32);
  for (let p = 1; p <= Math.min(16, Math.floor(bars.length / 2)); p++) {
    let ok = 0; for (let i = 0; i + p < bars.length; i++) if (eq(bars[i], bars[i + p])) ok++;
    if (ok >= 0.8 * (bars.length - p)) { loop = bars.slice(0, p); break; }
  }
  while (loop.length && loop.length < 4 && 4 % loop.length === 0) loop = [...loop, ...loop];
  out.loop = loop;
  return out;
}

// Neonringen i Jamma: strålar som växer med ljudet, tryckvågor vid varje slag, gnistor vid hårda slag
// och en komet som går ett varv per takt. Tre teman: neon, sol och svartvitt som skimrar i neon när du slår an.
const RING_SKINS = {
  neon: { name: 'Neon', pairs: [[[255, 61, 242], [51, 214, 255]], [[51, 214, 255], [138, 92, 255]], [[138, 92, 255], [255, 61, 242]], [[46, 230, 184], [138, 92, 255]]], bg: ['#160f2e', '#05040b'] },
  sol: { name: 'Sol', pairs: [[[255, 184, 77], [255, 61, 128]], [[255, 96, 64], [255, 210, 92]], [[255, 61, 160], [255, 140, 60]], [[255, 220, 110], [255, 80, 90]]], bg: ['#2a120f', '#070304'] },
  svartvit: { name: 'Svartvit', bw: true, pairs: [[[255, 61, 242], [51, 214, 255]], [[51, 214, 255], [138, 92, 255]], [[138, 92, 255], [255, 61, 242]], [[46, 230, 184], [138, 92, 255]]], bg: ['#1a1a1d', '#000000'] },
};
const PC_OF = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function drawRing(cv, st, t, skin, easy) {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const R = st.ring || (st.ring = { ray: new Array(140).fill(0), waves: [], sparks: [], seen: 0, lvl: 0, flash: 0, pulse: 0, nodes: [0, 0, 0, 0], cA: null, cB: null, name: '', prev: '', chg: -9 });
  const SK = RING_SKINS[skin] || RING_SKINS.neon, N = R.ray.length;
  const cx = W / 2, cy = H / 2, R0 = Math.min(W, H) * 0.27;
  // ackordets färger
  const k = st.cur, nm = k ? CHORD_DB[k].name : '', root = nm ? PC_OF[(/^[A-G](#|b)?/.exec(nm) || ['C'])[0]] : 0;
  const pair = SK.pairs[root % SK.pairs.length];
  if (!R.cA) { R.cA = pair[0].slice(); R.cB = pair[1].slice(); }
  for (let i = 0; i < 3; i++) { R.cA[i] += (pair[0][i] - R.cA[i]) * 0.05; R.cB[i] += (pair[1][i] - R.cB[i]) * 0.05; }
  if (nm !== R.name) { R.prev = R.name; R.name = nm; R.chg = t; }
  // nya anslag
  for (; R.seen < st.onsets.length; R.seen++) {
    const o = st.onsets[R.seen], h = o.h || 0.6; R.waves.push({ t0: o.t, s: h }); R.flash = Math.max(R.flash, h);
    if (h > 0.7) for (let q = 0; q < Math.round(8 + h * 12); q++) R.sparks.push({ a: Math.random() * 6.283, r: R0, v: 60 + Math.random() * 120, life: 1, f: Math.random() });
  }
  R.waves = R.waves.filter((w) => t - w.t0 < 1); R.sparks = R.sparks.filter((s) => s.life > 0).slice(-160);
  let lt = 0; for (let i = st.onsets.length - 1; i >= 0 && t - st.onsets[i].t < 1.6; i--) { const d = t - st.onsets[i].t; lt = Math.max(lt, (st.onsets[i].h || 0.6) * (d < 0.03 ? d / 0.03 : Math.exp(-(d - 0.03) * 2.2))); }
  R.lvl += (lt - R.lvl) * 0.22; R.flash *= SK.bw ? 0.87 : 0.93; const lvl = R.lvl;
  // svartvitt: vitt och grått som skimrar över i neon när du slår an
  const mixc = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const fl = SK.bw ? Math.pow(Math.min(1, R.flash * 1.1), 1.4) : 1;
  const A = SK.bw ? mixc([245, 245, 250], R.cA, fl) : R.cA, B = SK.bw ? mixc([120, 120, 130], R.cB, fl) : R.cB;
  const col = (f, al) => 'rgba(' + Math.round(A[0] + (B[0] - A[0]) * f) + ',' + Math.round(A[1] + (B[1] - A[1]) * f) + ',' + Math.round(A[2] + (B[2] - A[2]) * f) + ',' + al + ')';
  const bgg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75); bgg.addColorStop(0, SK.bg[0]); bgg.addColorStop(1, SK.bg[1]); x.fillStyle = bgg; x.fillRect(0, 0, W, H);
  // takthållaren: tempot appen har hört
  const g = st.grid; let beat = -1, fr = 0, oa = null;
  if (g) { const bp = (t - g.ph) / g.T; beat = ((Math.floor(bp) % 4) + 4) % 4; fr = bp - Math.floor(bp); oa = -Math.PI / 2 + ((((bp / 4) % 1) + 1) % 1) * 6.283; }
  R.pulse += ((g && fr < 0.06 ? (beat === 0 ? 1 : 0.5) : 0) - R.pulse) * (g && fr < 0.06 ? 0.55 : 0.07);
  const Rr = R0 + R.pulse * 6 + lvl * 4;
  const hg = x.createRadialGradient(cx, cy, Rr * 0.6, cx, cy, Rr * 2.1); hg.addColorStop(0, col(0.5, 0)); hg.addColorStop(0.45, col(0.5, (SK.bw ? 0.06 : 0.14) + lvl * 0.22)); hg.addColorStop(1, col(0.5, 0)); x.fillStyle = hg; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighter';
  for (const w of R.waves) { const age = t - w.t0; if (age < 0) continue; x.strokeStyle = col(age, (1 - age) * 0.5 * w.s); x.lineWidth = 1 + w.s * 3 * (1 - age); x.beginPath(); x.arc(cx, cy, Rr + age * 150, 0, 7); x.stroke(); }
  const pcs = k ? chordPcs(k, easy) : new Set(), rot = t * 0.1; x.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const pc = Math.floor((i / N) * 24) % 12, tone = !k || pcs.has(pc) ? 1 : 0.38, tg = lvl * tone * (0.65 + 0.35 * Math.sin(t * 4.3 + i * 0.77)) + 0.07 + 0.05 * Math.sin(t * 1.5 + i * 0.37);
    R.ray[i] += (tg - R.ray[i]) * (tg > R.ray[i] ? 0.38 : 0.08);
    const a = rot + (i / N) * 6.283, v = R.ray[i], f = (Math.sin(a * 2 - t * 0.6) + 1) / 2, len = 5 + v * R0 * 1.05, ca = Math.cos(a), sa = Math.sin(a);
    x.strokeStyle = col(f, 0.12 + v * 0.18); x.lineWidth = 6; x.beginPath(); x.moveTo(cx + ca * (Rr + 6), cy + sa * (Rr + 6)); x.lineTo(cx + ca * (Rr + 6 + len), cy + sa * (Rr + 6 + len)); x.stroke();
    x.strokeStyle = col(f, 0.45 + v * 0.55); x.lineWidth = 2; x.stroke();
    const il = v * R0 * 0.28; x.strokeStyle = col(1 - f, 0.25 + v * 0.4); x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + ca * (Rr - 7), cy + sa * (Rr - 7)); x.lineTo(cx + ca * (Rr - 7 - il), cy + sa * (Rr - 7 - il)); x.stroke();
  }
  const rg = x.createLinearGradient(cx - Rr, cy - Rr, cx + Rr, cy + Rr); rg.addColorStop(0, col(0, 1)); rg.addColorStop(1, col(1, 1));
  x.strokeStyle = rg; x.globalAlpha = 0.22; x.lineWidth = 16; x.beginPath(); x.arc(cx, cy, Rr, 0, 7); x.stroke();
  x.globalAlpha = 1; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, Rr, 0, 7); x.stroke();
  if (oa != null) for (let tr = 0; tr < 18; tr++) { const aa = oa - tr * 0.045; x.fillStyle = 'rgba(255,255,255,' + 0.9 * (1 - tr / 18) + ')'; x.beginPath(); x.arc(cx + Math.cos(aa) * Rr, cy + Math.sin(aa) * Rr, 4.2 * (1 - tr / 22), 0, 7); x.fill(); }
  for (let q = 0; q < 4; q++) {
    const want = q === beat ? 1 : 0; R.nodes[q] += (want - R.nodes[q]) * (want ? 0.5 : 0.06);
    const na = -Math.PI / 2 + (q * Math.PI) / 2, gl = R.nodes[q], px = cx + Math.cos(na) * Rr, py = cy + Math.sin(na) * Rr;
    x.fillStyle = q === 0 ? col(0, 0.35 + gl * 0.65) : 'rgba(235,240,255,' + ((g ? 0.3 : 0.12) + gl * 0.7) + ')'; x.beginPath(); x.arc(px, py, 5 + gl * 4, 0, 7); x.fill();
    if (gl > 0.05) { x.fillStyle = col(q / 3, gl * 0.25); x.beginPath(); x.arc(px, py, 14 + gl * 10, 0, 7); x.fill(); }
  }
  for (const s of R.sparks) { s.r += s.v / 60; s.v *= 0.965; s.life -= 0.018; x.fillStyle = col(s.f, Math.max(0, s.life)); x.beginPath(); x.arc(cx + Math.cos(s.a) * s.r, cy + Math.sin(s.a) * s.r, 1.8, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  // ackordet i mitten
  const op = Math.min(1, (t - R.chg) / 0.25), fs = Math.round(Math.min(68, R0 * 0.62));
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${fs}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const tg = x.createLinearGradient(cx - 50, 0, cx + 50, 0); tg.addColorStop(0, col(0, 1)); tg.addColorStop(1, col(1, 1));
  if (op < 1 && R.prev) { x.globalAlpha = 1 - op; x.fillStyle = tg; x.fillText(R.prev, cx, cy - 6 - op * 10); }
  x.globalAlpha = op; x.fillStyle = tg; x.shadowColor = col(0.5, 0.8); x.shadowBlur = 18; x.fillText(R.name || '…', cx, cy - 6 + (1 - op) * 10); x.shadowBlur = 0; x.globalAlpha = 1;
  // pilen för senaste slaget: ner eller upp, som appen hörde det
  for (let i = st.onsets.length - 1; i >= 0 && i >= st.onsets.length - 3; i--) {
    const o = st.onsets[i]; if (!o.d) continue; const age = t - o.t; if (age > 0.7) break;
    const al = Math.max(0, 1 - age / 0.7), sz = Math.round(Math.min(34, R0 * 0.3)), sh = (o.d === 'D' ? 1 : -1) * (1 - al) * 8;
    x.globalAlpha = al * (0.45 + Math.abs(o.p - 0.5)); rgArrow(x, cx, cy - fs * 0.78 - sz * 0.45 + sh, sz, o.d, o.d === 'D' ? col(0, 1) : col(1, 1), 4); x.globalAlpha = 1; break;
  }
  x.fillStyle = 'rgba(225,222,240,0.85)'; x.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  x.fillText(g ? 'slag ' + (beat + 1) + '  ·  ' + Math.round(60 / g.T) + ' BPM  ·  ' + (g.sixteen ? '16-delar' : '8-delar') : 'lyssnar in tempot …', cx, cy + fs * 0.55 + 6);
}

const INTRO_GLOW = { neon: ['#ff3df2', '#33d6ff'], sol: ['#ffb84d', '#ff3d80'], svartvit: ['#ffffff', '#b9b9c4'] };
// Delar i jammet: hitta var du byter tempo eller går mellan åttondelar och sextondelar.
// Små fönster (8 s, var 2:a sekund) får var sitt tempo; liknande fönster i rad blir en del.
function analyzeSections(onsets, segs) {
  if (onsets.length < 24) return [];
  const first = onsets[0].t, last = onsets[onsets.length - 1].t;
  if (last - first < 24) return [];
  const win = [];
  for (let a = first; a + 8 <= last + 0.01; a += 2) {
    const on = onsets.filter((o) => o.t >= a && o.t < a + 8), tp = on.length >= 10 ? jamTempo(on) : null;
    win.push({ a, c: a + 4, tp });
  }
  // grupper: samma sorts slag och tempo inom 7 %
  const groups = [];
  const gid = win.map((w) => {
    if (!w.tp) return -1;
    let g = groups.findIndex((x) => x.six === w.tp.sixteen && Math.abs(w.tp.bpm / x.bpm - 1) < 0.07);
    if (g < 0) { groups.push({ six: w.tp.sixteen, bpm: w.tp.bpm, n: 1 }); g = groups.length - 1; }
    else { const x = groups[g]; x.bpm = (x.bpm * x.n + w.tp.bpm) / (x.n + 1); x.n++; }
    return g;
  });
  // jämna ut enstaka avvikande fönster
  const sm = gid.map((g, i) => (i > 0 && i < gid.length - 1 && gid[i - 1] === gid[i + 1] && g !== gid[i - 1] ? gid[i - 1] : g));
  let runs = [];
  sm.forEach((g, i) => { const r = runs[runs.length - 1]; if (r && r.g === g) r.to = i; else runs.push({ g, from: i, to: i }); });
  // korta delar (under 3 fönster) och tysta fönster slås ihop med grannen
  for (let pass = 0; pass < 3; pass++) {
    runs = runs.filter((r, i) => {
      if (r.g >= 0 && r.to - r.from >= 2) return true;
      const prev = runs[i - 1], next = runs[i + 1], into = prev && prev.g >= 0 ? prev : next;
      if (!into || into === r) return true;
      into.from = Math.min(into.from, r.from); into.to = Math.max(into.to, r.to); r.dead = true; return false;
    }).filter((r) => !r.dead);
    const m = []; runs.forEach((r) => { const l = m[m.length - 1]; if (l && l.g === r.g) l.to = r.to; else m.push({ ...r }); }); runs = m;
  }
  if (runs.length < 2) return [];
  // finjustera varje gräns: där slagen till vänster passar vänster dels tempo och slagen till höger högerdelens
  const fitTo = (tp, o) => { const g = tp.T / (tp.sixteen ? 4 : 2), q = (o.t - tp.ph) / g, d = (q - Math.round(q)) * g; return Math.exp(-(d * d) / 0.0012); };
  const tps = runs.map((r) => jamTempo(onsets.filter((o) => o.t >= win[r.from].a && o.t < win[r.to].a + 8)));
  const cuts = [];
  for (let i = 1; i < runs.length; i++) {
    const mid = (win[runs[i - 1].to].c + win[runs[i].from].c) / 2, L = tps[i - 1], R = tps[i];
    let best = mid, bv = -1e9;
    if (L && R) for (let x = mid - 4; x <= mid + 4; x += 0.05) {
      let v = 0; for (const o of onsets) { if (o.t < x - 6 || o.t > x + 6) continue; v += o.t < x ? fitTo(L, o) - fitTo(R, o) : fitTo(R, o) - fitTo(L, o); }
      if (v > bv) { bv = v; best = x; }
    }
    const nx = onsets.find((o) => o.t >= best - 0.02); cuts.push(nx ? nx.t - 0.05 : best);
  }
  return runs.map((r, i) => {
    const a = i === 0 ? first - 0.05 : cuts[i - 1], b = i === runs.length - 1 ? last + 0.5 : cuts[i];
    const on = onsets.filter((o) => o.t >= a && o.t < b), sg = segs.filter((s) => s.t1 > a && s.t0 < b).map((s) => ({ ...s, t0: Math.max(a, s.t0), t1: Math.min(b, s.t1) }));
    return { from: Math.max(0, a), to: b, ...analyzeJam(on, sg) };
  });
}

function Jam({ easy, onSave, onDone }) {
  const [calOpen, setCalOpen] = useState(false), [calInfo, setCalInfo] = useState(() => strumCal());
  const [vidOn, setVidOn] = useState(() => { try { return localStorage.getItem('ng-jam-video') === '1'; } catch (e) { return false; } }), [camLive, setCamLive] = useState(false), selfR = useRef(null);
  useEffect(() => { const st = S.current; if (selfR.current && st && st.cam && selfR.current.srcObject !== st.cam) { selfR.current.srcObject = st.cam; selfR.current.play().catch(() => {}); } });
  const [phase, setPhase] = useState('idle');
  const [now, setNow] = useState(null);
  const [trail, setTrail] = useState([]);
  const [live, setLive] = useState({ bpm: 0, secs: 0 });
  const [res, setRes] = useState(null);
  const [micErr, setMicErr] = useState(false);
  const [recs, setRecs] = useState([]);
  const [name, setName] = useState('');
  const S = useRef(null), cvR = useRef(null), dot = useRef(null), streakR = useRef(null), cheerR = useRef(null);
  const [skin, setSkinS] = useState(() => { const app = document.documentElement.getAttribute('data-skin'); try { return localStorage.getItem('ng-jam-skin') || (RING_SKINS[app] ? app : 'neon'); } catch (e) { return RING_SKINS[app] ? app : 'neon'; } });
  const skinR = useRef(skin);
  const setSkin = (v) => { setSkinS(v); skinR.current = v; try { localStorage.setItem('ng-jam-skin', v); } catch (e) {} };
  const [intro, setIntro] = useState(0);
  const [comp, setCompS] = useState(() => { try { return localStorage.getItem('ng-jam-comp') || ''; } catch (e) { return ''; } });
  const setComp = (v) => { setCompS(v); try { localStorage.setItem('ng-jam-comp', v); } catch (e) {} };
  const [compGtr, setCompGtr] = useState(false);
  const [paused, setPaused] = useState(false);
  const dockR = useRef(null);
  // vrid skärmen i appen (Android): liggande/stående även om telefonens autorotering är avstängd. Släpps när jammet är klart.
  const [rot, setRotS] = useState(() => { try { return localStorage.getItem('ng-jam-rot') || 'user'; } catch (e) { return 'user'; } });
  const setRot = (m) => { setRotS(m); try { localStorage.setItem('ng-jam-rot', m); } catch (e) {} };
  useEffect(() => { if (!NATIVE) return; const P = window.Capacitor.Plugins; if (!P.NgNative || !P.NgNative.setOrientation) return;
    P.NgNative.setOrientation({ mode: phase === 'run' ? rot : 'user' }).catch(() => {});
    return () => { P.NgNative.setOrientation({ mode: 'user' }).catch(() => {}); }; }, [phase, rot]);
  const rotBtn = NATIVE ? html`<button className="jam-rot" onClick=${() => setRot(rot === 'landscape' ? 'portrait' : rot === 'portrait' ? 'user' : 'landscape')} aria-label="Vrid skärmen">${rot === 'landscape' ? '⟳ Liggande' : rot === 'portrait' ? '⟳ Stående' : '⟳ Auto'}</button>` : null;
  // scenläge: hela sidan byter till ringens tema medan du jammar, och tonar tillbaka när du är klar
  React.useLayoutEffect(() => {
    const el = document.documentElement;
    if (phase !== 'run') return;
    el.classList.add('jam-stage'); el.setAttribute('data-jam', skin);
    const meta = document.querySelector('meta[name="theme-color"]'), old = meta && meta.getAttribute('content');
    if (meta) meta.setAttribute('content', (RING_SKINS[skin] || RING_SKINS.neon).bg[1]);
    return () => { el.classList.remove('jam-stage'); el.removeAttribute('data-jam'); if (meta && old) meta.setAttribute('content', old); };
  }, [phase, skin]);
  // introt landar som en liten mikrofon ovanför ringen: mät var den ska hamna
  // introt ligger inuti mikrofonens plats i raden: det startar mitt på skärmen och krymper tillbaka till sin egen plats
  const introR = useRef(null);
  React.useLayoutEffect(() => {
    const I = introR.current, D = dockR.current; if (!intro || !I || !D) return;
    const r = D.getBoundingClientRect(), S = Math.min(window.innerWidth * 0.64, 260);
    I.style.setProperty('--sx', window.innerWidth / 2 - (r.left + r.width / 2) + 'px');
    I.style.setProperty('--sy', window.innerHeight * 0.36 - (r.top + r.height / 2) + 'px');
    I.style.setProperty('--ds', String(r.width / S));
  }, [intro]);
  useEffect(() => { if (phase !== 'run' && intro) setIntro(0); }, [phase]);
  // filmen/inspelningen som försvinner när du spelar in nästa, om den inte är sparad i telefonen än
  const atRisk = useMemo(() => { const v = vidOn ? recVictims(recs.filter((x) => x.kind === 'video'), JAM_MAX_VID, 1) : [];
    const a = recVictims(recs, JAM_MAX_ALL, 1); return [...new Map([...v, ...a].filter((x) => !x.saved).map((x) => [x.id, x])).values()]; }, [recs, vidOn]);
  const [savingRisk, setSavingRisk] = useState(false);
  const riskBox = atRisk.length ? html`<div className="jam-risk" role="alert">
      <b>⚠ ${atRisk.length === 1 ? (atRisk[0].kind === 'video' ? 'En film' : 'En inspelning') + ' försvinner' : atRisk.length + ' inspelningar försvinner'} när du jammar nästa gång</b>
      <span>${atRisk.map((x) => (x.kind === 'video' ? 'Filmen ' : 'Ljudet ') + 'från ' + recWhen(x) + ' (' + fmtDur(x.dur) + ')').join(', ')} är inte sparad i telefonen. Appen får bara plats med de ${JAM_MAX_VID} senaste filmerna och ${JAM_MAX_ALL} inspelningarna.</span>
      <button className="btn primary" disabled=${savingRisk} onClick=${async () => { setSavingRisk(true); try { for (const x of atRisk) await saveRec(x); } catch (e) {} setSavingRisk(false); loadRecs(); }}>${savingRisk ? 'Sparar …' : atRisk.length === 1 ? 'Spara den i telefonen' : 'Spara dem i telefonen'}</button>
    </div>` : null;
  const loadRecs = () => RecDB.list('jam').then((l) => setRecs((l || []).sort((a, b) => b.at - a.at))).catch(() => setRecs([]));
  useEffect(() => { const h = () => loadRecs(); window.addEventListener('ng-jams-imported', h); return () => window.removeEventListener('ng-jams-imported', h); }, []);
  const halt = () => {
    const st = S.current; if (!st) return; S.current = null;
    cancelAnimationFrame(st.raf); clearInterval(st.iv);
    try { if (st.mr && st.mr.state !== 'inactive') st.mr.stop(); } catch (e) {}
    if (st.comp) st.comp.stop(); try { if (st.dest) engine.master.disconnect(st.dest); } catch (e) {} try { if (st.studio) st.studio.forEach((n) => n.disconnect()); st.studio = null; } catch (e) {}
    clearInterval(st.fiv); loopClear(st); window.__ngMicOn = false; if (st.cap) { try { st.cap.node.disconnect(); st.cap.z.disconnect(); } catch (e) {} st.cap = null; }
    st.mic.stop(); if (st.cam) { st.cam.getTracks().forEach((t) => t.stop()); } setCamLive(false);
    try { st.wake && st.wake.release(); } catch (e) {}
    return st;
  };
  useEffect(() => { loadRecs(); return () => { halt(); }; }, []);

  const cheer = (txt) => { const el = cheerR.current; if (!el) return; el.textContent = txt; if (el.animate) el.animate([{ opacity: 0, transform: 'translate(-50%, 6px)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: 'translate(-50%, 0)' }], { duration: 2400, fill: 'forwards' }); };
  // starta, byt eller stäng av kompet; takthållaren följer kompets tempo
  const startComp = (st, id, gtr) => {
    if (st.comp) { st.comp.stop(); st.comp = null; }
    st.follow = null;
    if (id && id.startsWith('follow:')) { st.follow = { style: id.slice(7), T: 0, ph: 0, lastT: 0 }; st.gridFixed = false; st.grid = null; return; }
    const bt = getBeat(id);
    if (bt) { st.comp = playBeatLoop(bt, { gtr }); st.grid = { T: 60 / bt.bpm, ph: st.comp.t0 - st.ctx0, sixteen: false }; st.gridFixed = true; }
    else { st.gridFixed = false; st.grid = null; }
  };
  // ---------- Fas 3: kompband som följer dig och loopstation
  // Kompbandet som följer dig: väntar tills appen hört ditt tempo, spelar sedan bas och trummor i det tempot och på ackordet du spelar
  const followTick = (st) => {
    const f = st.follow; if (!f || !f.T || st.paused || !engine.ctx) return;
    const c = engine.ctx, sd = f.T / 2, phA = st.ctx0 + f.ph, hor = c.currentTime + 0.15;
    let n = Math.ceil((Math.max(c.currentTime, f.lastT + sd * 0.5) - phA) / sd);
    for (; phA + n * sd < hor; n++) {
      const t = phA + n * sd; if (t <= f.lastT + sd * 0.5) continue;
      const ch = st.cur || f.last; f.lastT = t; if (!ch) continue; f.last = ch;
      engine.band(f.style, ((n % 8) + 8) % 8, t, sd, CHORD_DB[ch].root, ch, Math.floor(n / 8));
      if (n % 2 === 0) beatVib(t, n % 8 === 0);
    }
  };
  const followTempo = (st, tp, t) => {
    const f = st.follow; if (!f || !tp) return;
    const T2 = tp.T || 60 / tp.bpm;
    if (!f.T) { f.T = T2; f.ph = tp.ph; f.lastT = 0; cheer(tr('Bandet hänger på') + ' · ' + Math.round(60 / T2) + ' BPM'); return; }
    if (Math.abs(T2 / f.T - 1) > 0.09) return;
    const sd = f.T / 2, pos = (t - f.ph) / sd, T = f.T * 0.85 + T2 * 0.15;
    let ph = t - pos * (T / 2); const g = T / 2, d = (((tp.ph - ph) / g) % 1 + 1.5) % 1 - 0.5;
    f.T = T; f.ph = ph + d * g * 0.3;
  };
  // Loopstation: spelar in 2, 4 eller 8 takter i tempot och loopar dem. Fler lager går att lägga ovanpå.
  const [loopUI, setLoopUI] = useState({ s: 'idle', bars: 4, layers: 0 });
  const gridNow = (st) => (st.follow && st.follow.T ? { T: st.follow.T, ph: st.follow.ph } : st.grid && st.grid.T ? { T: st.grid.T, ph: st.grid.ph } : null);
  const capStart = async (st) => {
    if (st.cap) return true;
    try {
      const code = "class C extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0;this.t=0}process(i){const c=i[0]&&i[0][0];if(c){if(this.n===0)this.t=currentTime;this.b.set(c,this.n);this.n+=c.length;if(this.n>=4096){this.port.postMessage({t:this.t,d:this.b.slice(0)});this.n=0}}return true}}registerProcessor('ng-cap',C)";
      if (!engine.capOk) { await engine.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); engine.capOk = true; }
      const node = new AudioWorkletNode(engine.ctx, 'ng-cap'), z = engine.ctx.createGain(); z.gain.value = 0;
      st.mic.src.connect(node); node.connect(z); z.connect(engine.ctx.destination);
      st.cap = { node, z, chunks: [] };
      node.port.onmessage = (e) => { const ch = st.cap && st.cap.chunks; if (!ch) return; ch.push(e.data); const lim = engine.ctx.currentTime - 70; while (ch.length && ch[0].t < lim) ch.shift(); };
      return true;
    } catch (e) { return false; }
  };
  const capCut = (st, a, b) => {
    const c = engine.ctx, sr = c.sampleRate, len = Math.max(1, Math.round((b - a) * sr)), out = new Float32Array(len);
    for (const k of st.cap.chunks) { const i0 = Math.round((k.t - a) * sr); for (let j = 0; j < k.d.length; j++) { const i = i0 + j; if (i >= 0 && i < len) out[i] = k.d[j]; } }
    const fade = Math.min(256, len >> 3); for (let i = 0; i < fade; i++) { out[i] *= i / fade; out[len - 1 - i] *= i / fade; }
    const buf = c.createBuffer(1, len, sr); buf.copyToChannel(out, 0); return buf;
  };
  const loopRec = async (bars) => {
    const st = S.current; if (!st) return; const G = gridNow(st);
    if (!G) { cheer(tr('Välj ett komp eller spela några takter först')); return; }
    if (!(await capStart(st))) { cheer(tr('Loopen fungerar inte i den här webbläsaren')); return; }
    const c = engine.ctx, now = c.currentTime, T = G.T, phA = st.ctx0 + G.ph, L = st.loop;
    let a, len;
    if (L && L.srcs.length) { len = L.len; a = L.t0 + Math.ceil((now + 0.05 - L.t0) / len) * len; }
    else { len = bars * 4 * T; a = phA + Math.ceil((now + 0.25 - phA) / (4 * T)) * 4 * T; }
    const b = a + len, lag = engine.lat() + 0.015;
    st.loopJob = { a, b }; setLoopUI((u) => ({ ...u, s: 'wait', bars, at: a, len }));
    setTimeout(() => { if (S.current === st && st.loopJob) setLoopUI((u) => ({ ...u, s: 'rec' })); }, Math.max(0, (a - c.currentTime) * 1000));
    setTimeout(() => {
      if (S.current !== st || !st.loopJob) return; st.loopJob = null;
      const buf = capCut(st, a + lag, b + lag), g = c.createGain(), src = c.createBufferSource();
      g.gain.value = 0.9; src.buffer = buf; src.loop = true; src.connect(g); g.connect(engine.master);
      const at = b + Math.max(0, Math.ceil((c.currentTime + 0.05 - b) / len)) * len;
      src.start(at);
      if (!st.loop) st.loop = { t0: a, len, srcs: [] };
      st.loop.srcs.push({ src, g }); setLoopUI((u) => ({ ...u, s: 'play', layers: st.loop.srcs.length }));
    }, Math.max(0, (b - c.currentTime + lag + 0.12) * 1000));
  };
  const loopUndo = () => { const st = S.current, L = st && st.loop; if (!L || !L.srcs.length) return; const x = L.srcs.pop(); try { x.src.stop(); x.g.disconnect(); } catch (e) {} if (!L.srcs.length) st.loop = null; setLoopUI((u) => ({ ...u, s: L.srcs.length ? 'play' : 'idle', layers: L.srcs.length })); };
  const loopClear = (st = S.current) => { if (!st) return; st.loopJob = null; const L = st.loop; if (L) L.srcs.forEach((x) => { try { x.src.stop(); x.g.disconnect(); } catch (e) {} }); st.loop = null; setLoopUI((u) => ({ ...u, s: 'idle', layers: 0 })); };
  const changeComp = (id, gtr = compGtr) => { setComp(id); setCompGtr(gtr); const st = S.current; if (st) startComp(st, id, gtr); };
  // paus: inspelning och lyssnande står still, kompet fortsätter så att du kan provlyssna och byta
  const togglePause = () => {
    const st = S.current; if (!st) return;
    if (!st.paused) {
      st.paused = true; st.pauseAt = performance.now();
      (st.pauses || (st.pauses = [])).push([(st.pauseAt - st.T0) / 1000, 1e9]);
      try { st.mr && st.mr.state === 'recording' && st.mr.pause(); } catch (e) {}
      const t = (st.pauseAt - st.T0) / 1000;
      if (st.cur) { st.segs.push({ k: st.cur, t0: st.curT, t1: Math.max(st.last, st.curT + 0.3) }); st.cur = null; }
      st.cand = null; st.n = 0; st.streak = 0; if (streakR.current) streakR.current.textContent = '0 slag i takt';
      setPaused(true);
    } else {
      st.pausedMs += performance.now() - st.pauseAt; st.paused = false;
      if (st.pauses && st.pauses.length) st.pauses[st.pauses.length - 1][1] = (performance.now() - st.T0) / 1000;
      try { st.mr && st.mr.state === 'paused' && st.mr.resume(); } catch (e) {}
      setPaused(false);
    }
  };
  // Jamma-widgeten: börja lyssna direkt när appen öppnas från den
  useEffect(() => {
    const go = () => { if (window.__ngAutoJam) { window.__ngAutoJam = false; startRef.current && startRef.current(); } };
    window.addEventListener('ng-jam-now', go); const t = setTimeout(go, 500); return () => { clearTimeout(t); window.removeEventListener('ng-jam-now', go); };
  }, []);
  const startRef = useRef(null);
  const start = async () => {
    setMicErr(false); setRes(null); setNow(null); setTrail([]); setLive({ bpm: 0, secs: 0 });
    const m = new Mic();
    try { await m.start({ aec: false }); } catch (e) { setMicErr(true); return; }
    const cal = micCal(), T0 = performance.now(), ctx0 = engine.ctx.currentTime;
    window.__ngMicOn = true;
    const st = { mic: m, onsets: [], segs: [], cur: null, curT: 0, cand: null, candT: 0, n: 0, chk: 0, env: 0.01, prev: 0, lastOn: -1, last: 0, meta: { bpm: 0 }, T0, grid: null, streak: 0, best: 0, paused: false, pausedMs: 0, pauseAt: 0 };
    S.current = st;
    try { if (navigator.wakeLock) st.wake = await navigator.wakeLock.request('screen'); } catch (e) {}
    // spela in samtidigt som appen lyssnar
    try {
      const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';
      st.ctx0 = ctx0;
      st.dest = engine.ctx.createMediaStreamDestination(); engine.master.connect(st.dest);
      if (ngSet('ng-studio', true)) st.studio = studioChain(engine.ctx, m.src, st.dest); else m.src.connect(st.dest);
      startComp(st, comp, compGtr);
      // filma dig själv: framkameran plus samma ljud som i ljudinspelningen
      if (vidOn) {
        try { st.cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, frameRate: { ideal: 30, max: 30 } }, audio: false }); setCamLive(true);
          // så vidvinkligt som kameran klarar: lägsta zoom om den går att styra
          try { const tk = st.cam.getVideoTracks()[0], cp = tk.getCapabilities ? tk.getCapabilities() : {}; if (cp.zoom && cp.zoom.min != null) await tk.applyConstraints({ advanced: [{ zoom: cp.zoom.min }] }); } catch (e) {} }
        catch (e) { st.cam = null; setTimeout(() => cheer(tr('Kameran gick inte att starta, så det blir bara ljud')), 1500); }
      }
      const vmime = st.cam ? ['video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((x) => MediaRecorder.isTypeSupported(x)) || '' : '';
      const recStream = st.cam ? new MediaStream([...st.cam.getVideoTracks(), ...st.dest.stream.getAudioTracks()]) : st.dest.stream;
      const ropt = st.cam ? { videoBitsPerSecond: 1600000, audioBitsPerSecond: 160000, ...(vmime ? { mimeType: vmime } : {}) } : { audioBitsPerSecond: 160000, ...(mime ? { mimeType: mime } : {}) };
      const mr = new MediaRecorder(recStream, ropt), chunks = [], at = Date.now(), meta = st.meta, isVid = !!st.cam;
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        const dur = (Date.now() - at) / 1000; if (dur < 2 || !chunks.length) return;
        try {
          // tidslinje för videon: ackord och slag i videons egen tid (pauser borträknade)
          const vt = (t) => { let x = t - st.recT0; for (const [a, b] of st.pauses || []) if (t > a) x -= Math.min(t, b) - a; return Math.round(Math.max(0, x) * 1000) / 1000; };
          const ev = { on: st.onsets.map((o) => [vt(o.t), o.d || '']), segs: st.segs.map((g) => [vt(g.t0), vt(g.t1), g.k]) };
          await RecDB.put({ id: String(at), song: 'jam', title: isVid ? 'Jam-video' : 'Jam', kind: isVid ? 'video' : 'audio', ev, at, dur, bpm: meta.bpm, pattern: meta.pattern, loop: meta.loop, style: meta.style, chords: meta.chords, parts: meta.parts, blob: new Blob(chunks, { type: mr.mimeType || (isVid ? 'video/webm' : 'audio/webm') }) });
          if (isVid) { const vids = ((await RecDB.list('jam')) || []).filter((x) => x.kind === 'video'); for (const old of recVictims(vids, JAM_MAX_VID)) await RecDB.del(old.id); }
          const all = (await RecDB.list('jam')) || []; for (const old of recVictims(all, JAM_MAX_ALL)) await RecDB.del(old.id);
          try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
        } catch (e) {}
        loadRecs();
      };
      mr.start(1000); st.mr = mr; st.recT0 = (performance.now() - T0) / 1000;
    } catch (e) {}
    const loop = (tt) => {
      st.raf = requestAnimationFrame(loop);
      const t = (tt - T0) / 1000;
      if (st.paused) { if (cvR.current) drawRing(cvR.current, st, t, skinR.current, easy); return; }
      m.read(); const r = m.rms();
      // anslag: ljudet stiger snabbt över rummets nivå
      if (r > cal.onset * 0.7 && r > st.env * 1.8 && r > st.prev * 1.15 && t - st.lastOn > 0.09) {
        st.lastOn = t; st.onsets.push({ t, s: r, h: Math.max(0.3, Math.min(1, r / Math.max(0.02, cal.strum || 0.08))), pend: true });
        if (dot.current && dot.current.animate) dot.current.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
        // slag i takt: nära takthållarens rutnät av åttondelar (eller sextondelar)
        if (st.grid) {
          const gq = st.grid.T / (st.grid.sixteen ? 4 : 2), q = (t - st.grid.ph) / gq, off = Math.abs(q - Math.round(q)) * gq;
          st.streak = off < 0.045 ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
          if (streakR.current) streakR.current.textContent = st.streak + ' slag i takt';
          const C = { 16: 'Som en klocka!', 32: 'Rytmen sitter!', 64: 'Grym takt!', 128: 'Maskin!' }[st.streak];
          if (C) cheer(C);
        }
      }
      strumTick(st, m, t, easy);
      st.env = st.env * 0.9 + r * 0.1; st.prev = r;
      if (cvR.current) drawRing(cvR.current, st, t, skinR.current, easy);
      if (tt - st.chk < 70) return; st.chk = tt;
      if (r < cal.gate * 2) {
        st.cand = null; st.n = 0;
        if (st.cur && t - st.last > 1.2) { st.segs.push({ k: st.cur, t0: st.curT, t1: st.last }); st.cur = null; }
        return;
      }
      st.last = t;
      const { ch, tot } = m.chroma(); if (tot <= 0) return;
      const k = guessChord(ch, easy);
      if (!k) { st.cand = null; st.n = 0; return; }
      if (k === st.cand) st.n++; else { st.cand = k; st.n = 1; st.candT = t; }
      if (st.n >= 3 && k !== st.cur) {
        const at = Math.max(0, st.candT - 0.08);
        if (st.cur) st.segs.push({ k: st.cur, t0: st.curT, t1: at });
        st.cur = k; st.curT = at; setNow(k); setTrail((l) => [...l, k].slice(-10));
      }
    };
    st.raf = requestAnimationFrame(loop);
    st.fiv = setInterval(() => followTick(st), 25);
    st.iv = setInterval(() => {
      const t = (performance.now() - T0) / 1000, rec = st.onsets.filter((o) => o.t > t - 12), tp = jamTempo(rec);
      if (!st.gridFixed) { if (tp) st.grid = tp; else if (!rec.length) st.grid = null; }
      // riktningsmodellen: din kalibrering, annars det appen lärt sig av jammet hittills
      if (!st.smCal) { const c = strumCal(); if (c) { st.sm = c; st.smCal = true; } else if (st.grid) { const tmp = st.onsets.filter((o) => o.f && o.t > t - 40).map((o) => ({ t: o.t, f: o.f })); if (tmp.length >= 12) { const sub = st.grid.sixteen ? 4 : 2, gs = st.grid.T / sub; const D = [], U = []; tmp.forEach((o) => { const q = (o.t - st.grid.ph) / gs, r = Math.round(q); if (Math.abs(q - r) < 0.3) (((r % 2) + 2) % 2 === 0 ? D : U).push(o.f); }); const mdl = strumFit(D, U); if (mdl) { mdl.m.forEach((q) => { if (Math.abs(q.dp) < 0.35) q.dp = 0; }); st.sm = mdl; } } } }
      if (st.follow && tp && rec.length >= 10 && !st.paused) followTempo(st, tp, t);
      if (st.follow && st.follow.T) st.grid = { T: st.follow.T, ph: st.follow.ph, sixteen: !!(tp && tp.sixteen) };
      // märk när du byter mellan åttondelar och sextondelar, eller byter tempo, och det håller i sig
      if (tp && rec.length >= 12) {
        const L = st.feelNow, six = tp.sixteen, b = tp.bpm;
        if (!L) st.feelNow = { six, bpm: b };
        else if (six !== L.six || Math.abs(b / L.bpm - 1) > 0.1) {
          st.pend = st.pend && st.pend.six === six && Math.abs(b / st.pend.bpm - 1) < 0.07 ? { ...st.pend, n: st.pend.n + 1 } : { six, bpm: b, n: 1 };
          if (st.pend.n >= 3) { cheer(six !== L.six ? (six ? 'Nu: sextondelar' : 'Nu: åttondelar') : 'Nytt tempo: ' + Math.round(b) + ' BPM'); st.feelNow = { six, bpm: b }; st.pend = null; }
        } else { st.pend = null; L.bpm = L.bpm * 0.8 + b * 0.2; }
      }
      setLive({ bpm: st.gridFixed ? Math.round(60 / st.grid.T) : st.follow && st.follow.T ? Math.round(60 / st.follow.T) : tp ? Math.round(tp.bpm) : 0, secs: t - (st.pausedMs + (st.paused ? performance.now() - st.pauseAt : 0)) / 1000 });
    }, 1000);
    setPaused(false); setPhase('run'); window.scrollTo({ top: 0, behavior: 'instant' });
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) setIntro(Date.now());
  };

  startRef.current = start;
  const finish = () => {
    const st = S.current; if (!st) return;
    const t = (performance.now() - st.T0) / 1000;
    if (st.cur) st.segs.push({ k: st.cur, t0: st.curT, t1: Math.max(st.last, st.curT + 0.3) });
    const r = analyzeJam(st.onsets, st.segs), parts = analyzeSections(st.onsets, st.segs);
    st.meta.bpm = r.bpm; st.meta.pattern = r.pattern; st.meta.loop = r.loop; st.meta.style = r.name; st.meta.chords = r.chords; st.meta.parts = (parts || []).map((p) => ({ from: p.from, to: p.to, bpm: p.bpm, name: p.name, pattern: p.pattern, loop: p.loop }));
    halt();
    const d = new Date();
    setName('Jam ' + d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }));
    setRes({ ...r, dur: t, hits: st.onsets.length, best: st.best, parts }); setPhase('done');
    if (t >= 20 && (r.chords.length || r.bpm)) onDone(r, t);
  };

  const flipStrum = (i) => { setRes((r) => { if (!r) return r; const p = r.pattern.slice(); p[i] = p[i] === 'D' ? 'U' : p[i] === 'U' ? '-' : 'D'; return { ...r, pattern: p, edited: true }; }); };
  const save = () => {
    const r = res; if (!r || !r.loop.length || (r.meter !== 4 && r.meter !== 3)) return;
    const L = r.pattern.length;
    onSave({ id: 'custom-' + Date.now(), custom: true, title: name.trim() || 'Min jam', artist: 'Egen jam', level: 'Egen',
      bpm: Math.max(40, Math.min(200, r.bpm || 80)), feel: r.feel, pattern: r.pattern, accents: r.feel === 'reggae' ? [] : r.meter === 3 ? [0] : [0, L / 2], ...(r.meter === 3 ? { meter: 3 } : {}),
      tip: 'Det här är rundan du jammade. Kompet är det slagmönster appen hörde: ' + r.name.toLowerCase() + '.', form: [{ part: 'Runda', bars: r.loop }] });
  };
  const playLoop = () => {
    const r = res; if (!r || !r.loop.length) return;
    engine.init(); const T = 60 / (r.bpm || 80), t0 = engine.now() + 0.05, M = r.meter, sub = r.pattern.length / M;
    r.loop.slice(0, 8).forEach((b, bi) => r.pattern.forEach((dir, i) => {
      if (dir === '-') return; const half = Array.isArray(b) && i >= r.pattern.length / 2 ? 1 : 0, k = Array.isArray(b) ? b[half] : b;
      engine.strum(voicing(k, easy).frets, t0 + (bi * M + i / sub) * T, dir, { vel: i === 0 ? 0.85 : 0.6, stagger: 0.012 });
    }));
  };
  const SkinPick = html`<div className="seg jam-skins" role="group" aria-label="Färg på ringen">${Object.entries(RING_SKINS).map(([id, k]) => html`<button key=${id} type="button" aria-pressed=${skin === id} onClick=${() => setSkin(id)}>${k.name}</button>`)}</div>`;
  const steadyTxt = (s) => (s >= 80 ? 'Stadigt, rytmen sitter.' : s >= 60 ? 'Ganska jämnt, med lite gung.' : 'Tempot vandrar lite. Räkna 1, 2, 3, 4 tyst för dig själv.');
  const barTxt = (b) => [].concat(b).map((k) => CHORD_DB[k].name).join(' · ');

  const SK = RING_SKINS[skin] || RING_SKINS.neon, glow = INTRO_GLOW[skin] || INTRO_GLOW.neon;
  const introEl = intro ? html`<div key=${intro} className="jam-intro" aria-hidden="true" ref=${introR} style=${{ '--a': glow[0], '--b': glow[1] }}>
    <div className="ji-group">
    <div className="ji-rays"></div>
    <div className="ji-ring"></div>
    <div className="ji-dot"></div>
    <svg className="ji-mic" ref=${(el) => { if (el) dot.current = el; }} viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="jiMicG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style=${{ stopColor: '#fff' }} /><stop offset=".45" style=${{ stopColor: 'var(--a)' }} /><stop offset="1" style=${{ stopColor: 'var(--b)' }} /></linearGradient></defs>
      <g stroke="url(#jiMicG)" strokeWidth="2.6">
        <rect className="ji-draw" pathLength="1" x="23" y="8" width="18" height="30" rx="9" />
        <path className="ji-draw" pathLength="1" style=${{ animationDelay: '.75s' }} d="M15 30a17 17 0 0 0 34 0" />
        <path className="ji-draw" pathLength="1" style=${{ animationDelay: '.95s' }} d="M32 47v8M24 57h16" />
        <path className="ji-grille" d="M27 17h10M27 22h10M27 27h10" strokeWidth="1.6" />
      </g>
      <g className="ji-waves" stroke="url(#jiMicG)" strokeWidth="2.2">
        <path style=${{ animationDelay: '1.15s' }} d="M10 19q-5 9 0 18M54 19q5 9 0 18" />
        <path style=${{ animationDelay: '1.35s' }} d="M4 14q-8 14 0 28M60 14q8 14 0 28" />
      </g>
    </svg>
    </div>
  </div>` : null;
  const micSvg = (id) => html`<svg viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <defs><linearGradient id=${id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style=${{ stopColor: '#fff' }} /><stop offset=".45" style=${{ stopColor: 'var(--a)' }} /><stop offset="1" style=${{ stopColor: 'var(--b)' }} /></linearGradient></defs>
    <g stroke=${'url(#' + id + ')'} strokeWidth="3.4"><rect x="23" y="8" width="18" height="30" rx="9" /><path d="M15 30a17 17 0 0 0 34 0M32 47v8M24 57h16" /></g></svg>`;
  return html`<div className=${'jam-wrap' + (intro ? ' intro' : '')} style=${{ display: 'grid', gap: 18 }}>
    <div className="section-head"><h2>Jamma</h2><p>Spela fritt, så räknar appen ut ackord, tempo och komp.</p></div>
    ${micErr ? MIC_BLOCKED : null}
    <section className="card jam">
      ${calOpen ? html`<${StrumCal} easy=${easy} onClose=${() => { setCalOpen(false); setCalInfo(strumCal()); }} />` : null}
      ${phase === 'idle' && !calOpen ? html`<div className="chal">
        ${riskBox}
        <p className="lead">Lägg telefonen nära gitarren och spela minst 8 takter.</p>
        <div className="jam-comp">
          <label className="label" htmlFor="jam-comp">Komp i bakgrunden</label>
          <select id="jam-comp" className="bs-select" value=${comp} onChange=${(e) => setComp(e.target.value)}>
            <option value="">Inget komp</option>
            <option value="follow:acoustic">Följer mig · akustiskt</option>
            <option value="follow:reggae">Följer mig · reggae</option>
            <option value="follow:steppers">Följer mig · steppers</option>
            <option value="draft">Det som ligger i Beatstudion nu</option>
            ${MY_BEATS.map((b) => html`<option key=${b.id} value=${b.id}>${String(b.name).includes(String(b.bpm)) ? b.name + ' BPM' : b.name + ' · ' + b.bpm + ' BPM'}</option>`)}
          </select>
          ${comp.startsWith('follow:') ? html`<small className="muted">Bandet väntar tills appen hört ditt tempo, sedan spelar det bas och trummor till det du spelar och följer med om du ökar eller saktar ner. Använd hörlurar.</small>` : comp ? html`<label className="jam-check"><input type="checkbox" checked=${compGtr} onChange=${(e) => setCompGtr(e.target.checked)} /> Appens gitarr med i kompet</label>
          <small className="muted">Använd hörlurar, så hör mikrofonen bara din gitarr. Inspelningen får både din gitarr och kompet.</small>` : null}
        </div>
        <button className="play" onClick=${start}>${I.play}Börja jamma</button>
        <div className="jam-cal">${calInfo ? html`<span>Appen känner dina slag · ${Math.round(calInfo.acc * 100)} % rätt i testet</span>` : html`<span>Vill du att appen ska höra om du slår upp eller ner?</span>`}
          <button className="btn" onClick=${() => setCalOpen(true)}>${calInfo ? 'Gör om testet' : 'Lär appen dina slag'}</button></div>
        <label className="jam-check jam-vid"><input type="checkbox" checked=${vidOn} onChange=${(e) => { setVidOn(e.target.checked); try { localStorage.setItem('ng-jam-video', e.target.checked ? '1' : '0'); } catch (x) {} }} /> Filma mig också med framkameran</label>
        <details className="more jam-more"><summary>Ringens färg och tips</summary>
          <div style=${{ display: 'grid', gap: 12, marginTop: 10 }}><div className="row" style=${{ gap: 10, alignItems: 'center' }}>${SkinPick}</div>
          <small className="muted">Spela i jämnt tempo och byt gärna ackord på första slaget i takten, då hittar appen taktarten lättare.</small></div></details></div>` : null}
      ${phase === 'run' ? html`<div className="jam-run">
        <div className="jam-top">
          <div className=${'jam-rec' + (paused ? ' is-paused' : '')}><i></i>${paused ? 'Pausad' : 'Spelar in'} ${fmtDur(Math.max(0, live.secs))}</div>
          <span className="jam-dock" ref=${(el) => { dockR.current = el; if (el && !intro) dot.current = el; }} style=${{ '--a': glow[0], '--b': glow[1] }}>${micSvg('jamDockG')}${introEl}</span>
          <span className="jam-streak">${FlameIcon}<span ref=${streakR}>0 slag i takt</span></span>
        </div>
        <div className="jam-stage">
          <canvas className="jam-ring" ref=${cvR} aria-hidden="true"></canvas>
          ${camLive ? html`<${SelfiePip} vref=${selfR} />` : null}
          <span className="jam-cheer" ref=${cheerR} aria-live="polite"></span>
        </div>
        <div className="jam-live">
          <span><b>${live.bpm || '–'}</b> BPM</span>
          ${rotBtn}
          <span style=${{ flex: 1 }}></span>
          ${SkinPick}
        </div>
        <small className="muted" style=${{ minHeight: 20, textAlign: 'center' }}>${trail.length ? trail.map((k) => CHORD_DB[k].name).join(' · ') : 'Appen lyssnar. Spela på.'}</small>
        <div className="jam-comp-live">
          <label className="label" htmlFor="jam-comp-live">Komp</label>
          <select id="jam-comp-live" className="bs-select" value=${comp} onChange=${(e) => changeComp(e.target.value)}>
            <option value="">Inget komp</option>
            <option value="follow:acoustic">Följer mig · akustiskt</option>
            <option value="follow:reggae">Följer mig · reggae</option>
            <option value="follow:steppers">Följer mig · steppers</option>
            <option value="draft">Beatstudion nu</option>
            ${MY_BEATS.map((b) => html`<option key=${b.id} value=${b.id}>${String(b.name).includes(String(b.bpm)) ? b.name + ' BPM' : b.name + ' · ' + b.bpm + ' BPM'}</option>`)}
          </select>
          ${comp && !comp.startsWith('follow:') ? html`<label className="jam-check"><input type="checkbox" checked=${compGtr} onChange=${(e) => changeComp(comp, e.target.checked)} /> Appens gitarr med</label>` : null}
        </div>
        <div className="jam-loop">
          <span className="label">Loop</span>
          ${loopUI.s === 'idle' ? html`${[2, 4, 8].map((n) => html`<button key=${n} className="btn" onClick=${() => loopRec(n)}>${n} takter</button>`)}`
          : loopUI.s === 'wait' ? html`<span className="jam-loop-st">Loopen börjar på nästa etta …</span><button className="btn" onClick=${() => loopClear()}>Avbryt</button>`
          : loopUI.s === 'rec' ? html`<span className="jam-loop-st rec"><i></i>Spelar in loopen …</span>`
          : html`<span className="jam-loop-st">${loopUI.layers} ${loopUI.layers === 1 ? 'lager' : 'lager'} loopar</span><button className="btn" onClick=${() => loopRec(loopUI.bars)}>+ Lager</button><button className="btn" onClick=${loopUndo}>Ångra</button><button className="btn" onClick=${() => loopClear()}>Rensa</button>`}
        </div>
        ${paused ? html`<p className="jam-paused">Pausat. Välj komp och lyssna in dig, inspelningen står still tills du fortsätter.</p>` : null}
        <div className="jam-btns">
          <button className=${'btn jam-pause' + (paused ? ' primary' : '')} onClick=${togglePause}>${paused ? '▶ Fortsätt' : '⏸ Paus'}</button>
          <button className="play stop" onClick=${finish}>${I.stop}Klar, visa vad jag spelade</button>
        </div></div>` : null}
      ${phase === 'done' && res ? html`<div className="jam-res">
        <span className="ls-kicker">Din jam · ${fmtDur(res.dur)}</span>
        <h2 className="home-h1">Det här spelade du</h2>
        ${!res.chords.length && !res.bpm ? html`<p className="lead">Appen hörde inte tillräckligt. Spela lite längre och lite starkare, eller kalibrera mikrofonen under Stämning.</p>` : null}
        ${res.loop.length ? html`<div className="jam-block"><span className="label">Ackord, takt för takt</span>
          <div className="ns-bars jam-bars">${res.loop.map((b, i) => html`<span key=${i}>${barTxt(b)}</span>`)}</div>
          ${res.bars.length > res.loop.length ? html`<small className="muted">Rundan upprepades. Hela jammet var ${res.bars.length} takter.</small>` : null}</div>`
          : res.chords.length ? html`<div className="jam-block"><span className="label">Ackord</span><div className="ns-bars jam-bars">${res.chords.map((k) => html`<span key=${k}>${CHORD_DB[k].name}</span>`)}</div></div>` : null}
        ${res.chords.length ? html`<div className="diagrams" style=${{ gridTemplateColumns: `repeat(${Math.min(4, res.chords.length)}, minmax(0, 1fr))` }}>
          ${res.chords.slice(0, 8).map((k) => html`<${Diagram} key=${k} k=${k} easy=${easy} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`)}</div>` : null}
        ${res.bpm ? html`<div className="jam-stats">
          <div className="stat"><b>${res.bpm}</b><span>BPM</span></div>
          <div className="stat"><b>${res.meter}/4</b><span>${res.meter === 3 ? 'Valstakt' : 'Fyrtakt'}</span></div>
          <div className="stat"><b>${res.steady} %</b><span>Jämnhet</span></div>
          ${res.best >= 8 ? html`<div className="stat"><b>${res.best}</b><span>Slag i takt i rad</span></div>` : null}
        </div>
        <p className="muted" style=${{ margin: 0, fontSize: 13 }}>${steadyTxt(res.steady)}</p>
        <div className="jam-block"><span className="label">Kompet: ${res.name}</span>
          <${BeatStrip} pattern=${res.pattern} accents=${[0]} cur=${-1} onEdit=${flipStrum} />
          ${res.strum && res.strum.heard ? html`<small className="muted">Appen hörde <b>${res.strum.down}</b> nedslag och <b>${res.strum.up}</b> uppslag.${res.strum.odd >= 3 ? html` <b>${res.strum.odd}</b> slag gick åt andra hållet än armen brukar, till exempel två nedslag i rad.` : null}${res.strum.q < 2 && res.strum.src !== 'cal' ? ' Pilarna följer mest takten. Låt appen lära sig dina slag, så blir de säkrare.' : ''} Tryck på en pil om den blev fel.</small>`
          : html`<small className="muted">Ner på slagen, upp mellan dem, så som armen rör sig när du kompar. Tryck på en pil om du slog på ett annat sätt.</small>`}
          ${res.barPats && res.barPats.length > 1 && res.barPats.some((b) => b.join('') !== res.barPats[0].join('')) ? html`<details className="more jam-more"><summary>Takt för takt</summary>
            <ol className="jam-barpats">${res.barPats.slice(0, 16).map((b, i) => html`<li key=${i}><span className="mono">${i + 1}</span><${BeatStrip} pattern=${b} accents=${[]} cur=${-1} /></li>`)}</ol></details>` : null}</div>`
          : res.chords.length ? html`<p className="muted">Spela fler slag i jämn takt så kan appen räkna ut tempo och komp.</p>` : null}
        ${res.parts && res.parts.length > 1 ? html`<div className="jam-block"><span className="label">Delar i jammet</span>
          <ol className="jam-parts">${res.parts.map((p, i) => html`<li key=${i}>
            <div className="jp-head"><b>Del ${i + 1}</b><span className="mono">${fmtDur(p.from)}–${fmtDur(p.to)}</span></div>
            <div className="jp-tags"><span>${p.bpm || '–'} BPM</span><span>${p.meter}/4</span><span>${p.sixteen ? 'Sextondelar' : 'Åttondelar'}</span><span>${p.name}</span></div>
            ${p.pattern ? html`<${BeatStrip} pattern=${p.pattern} accents=${[0]} cur=${-1} />` : null}
            ${p.loop.length ? html`<div className="ns-bars">${p.loop.map((b, j) => html`<span key=${j}>${barTxt(b)}</span>`)}</div>` : null}
          </li>`)}</ol></div>` : null}
        ${res.loop.length ? html`<div className="row" style=${{ gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick=${playLoop}>Lyssna på rundan</button>
          ${res.bpm ? html`<input type="text" className="jam-name" aria-label="Namn på låten" value=${name} onInput=${(e) => setName(e.target.value)} onChange=${() => {}} />
            <button className="btn primary" onClick=${save}>Spara som låt</button>` : null}
        </div>
` : null}
        ${riskBox}
        <button className="play" style=${{ justifySelf: 'center' }} onClick=${start}>${I.play}Jamma igen</button>
      </div>` : null}
    </section>
    ${recs.length ? html`<section className="card recs" aria-label="Dina jam-inspelningar">
      <div className="section-head" style=${{ margin: 0 }}><h3>Dina jam-inspelningar</h3><p>Appen sparar de ${JAM_MAX_VID} senaste filmerna och ${JAM_MAX_ALL} inspelningarna. Det som är sparat i telefonen rensas bort först.</p></div>
      <ul className="rec-list">${recs.map((r) => html`<${RecItem} key=${r.id} r=${r} onDel=${(id) => RecDB.del(id).then(loadRecs)} />`)}</ul>
    </section>` : null}
  </div>`;
}

