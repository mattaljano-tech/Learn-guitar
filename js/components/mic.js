/* ---------------------------------------------------------------- mikrofon: tonhöjd och ackordkoll */
const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
// McLeod-metoden: normaliserad autokorrelation, väljer första starka toppen (undviker oktavfel)
function detectPitch(buf, sr) {
  const N = buf.length; let e = 0;
  for (let i = 0; i < N; i++) e += buf[i] * buf[i];
  const rms = Math.sqrt(e / N);
  if (rms < 0.004) return { hz: -1, clarity: 0, rms };
  const minLag = Math.floor(sr / 1100), maxLag = Math.min(Math.floor(sr / 65), Math.floor(N / 2));
  const nsdf = new Float32Array(maxLag + 2);
  for (let tau = minLag; tau <= maxLag + 1; tau++) {
    let acf = 0, m = 0;
    for (let j = 0; j < N - tau; j++) { const a = buf[j], b = buf[j + tau]; acf += a * b; m += a * a + b * b; }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }
  // nyckeltoppar: max i varje positivt område
  const peaks = []; let pos = false, best = -1, bi = -1;
  for (let tau = minLag + 1; tau <= maxLag; tau++) {
    const v = nsdf[tau];
    if (v > 0 && nsdf[tau - 1] <= 0) { pos = true; best = -1; }
    if (pos && v > best) { best = v; bi = tau; }
    if (pos && v <= 0 && nsdf[tau - 1] > 0) { pos = false; if (bi > 0) peaks.push(bi); }
  }
  if (pos && bi > 0) peaks.push(bi);
  if (!peaks.length) return { hz: -1, clarity: 0, rms };
  const top = Math.max(...peaks.map((t) => nsdf[t]));
  const t0 = peaks.find((t) => nsdf[t] >= 0.9 * top);
  const a = nsdf[t0 - 1], b = nsdf[t0], c = nsdf[t0 + 1], den = a - 2 * b + c;
  const tau = den ? t0 + (a - c) / (2 * den) : t0;
  return { hz: sr / tau, clarity: b, rms };
}
// Studioljud för inspelningen: tar bort muller, tämjer telefonmikrofonens boomiga bas, ger gitarren lite luft,
// jämnar ut nivån och lägger på ett litet rum. Påverkar bara inspelningen, inte det appen lyssnar på.
function studioChain(c, input, output) {
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85; hp.Q.value = 0.7;
  const mud = c.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 220; mud.Q.value = 1.1; mud.gain.value = -4;
  const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 4500; air.gain.value = 3.5;
  const pres = c.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2500; pres.Q.value = 0.9; pres.gain.value = 2;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -26; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.012; comp.release.value = 0.22;
  const make = c.createGain(); make.gain.value = 2.2;
  // litet rum: brus som klingar av på ca en sekund
  const len = Math.round(c.sampleRate * 1.1), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1); }
  const conv = c.createConvolver(); conv.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.16; const dry = c.createGain(); dry.gain.value = 1;
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
  input.connect(hp); hp.connect(mud); mud.connect(pres); pres.connect(air); air.connect(comp); comp.connect(make);
  make.connect(dry); make.connect(conv); conv.connect(wet); dry.connect(lim); wet.connect(lim); lim.connect(output);
  return [hp, mud, pres, air, comp, make, conv, wet, dry, lim];
}
class Mic {
  async start(opts = {}) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nosupport');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !!opts.aec, noiseSuppression: false, autoGainControl: false } });
    engine.init(); const c = engine.ctx;
    this.src = c.createMediaStreamSource(this.stream); this.an = c.createAnalyser(); this.an.fftSize = 8192; this.an.smoothingTimeConstant = 0;
    this.src.connect(this.an); this.time = new Float32Array(8192); this.freq = new Float32Array(this.an.frequencyBinCount);
  }
  read() { this.an.getFloatTimeDomainData(this.time); }
  rms() { const t = this.time; let e = 0; for (let i = t.length - 1024; i < t.length; i++) e += t[i] * t[i]; return Math.sqrt(e / 1024); }
  pitch() { return detectPitch(this.time.subarray(this.time.length - 2048), engine.ctx.sampleRate); }
  chroma() { return chromaFrom(this.an, this.freq); }
  // vilka toner som klingar: verkliga toppar i spektrumet, var och en kopplad till närmaste ton (MIDI), adderas till acc
  notes(acc) {
    this.an.getFloatFrequencyData(this.freq);
    const fr = this.freq, binHz = engine.ctx.sampleRate / this.an.fftSize, lo = Math.ceil(70 / binHz), hi = Math.floor(1000 / binHz);
    let fm = -1e9; for (let i = lo; i < hi; i++) if (fr[i] > fm) fm = fr[i];
    const floor = fm - 30; // topper minst 3 % av den starkaste
    for (let k = lo; k < hi; k++) {
      const b = fr[k]; if (b <= floor || b <= fr[k - 1] || b < fr[k + 1]) continue;
      const la = fr[k - 1] / 8.686, lb = b / 8.686, lc = fr[k + 1] / 8.686, den = la - 2 * lb + lc;
      const f = (k + (den ? (0.5 * (la - lc)) / den : 0)) * binHz, md = 69 + 12 * Math.log2(f / 440), m = Math.round(md);
      if (Math.abs(md - m) < 0.4 && m >= 0 && m < 128) acc[m] += Math.pow(10, b / 20);
    }
  }
  stop() { if (this.stream) this.stream.getTracks().forEach((t) => t.stop()); if (this.src) this.src.disconnect(); this.stream = null; }
}
// Tonklasser 0–11 (C … B) ur ett spektrum, 70–1000 Hz, amplitudviktat
function chromaFrom(an, freq) {
  an.getFloatFrequencyData(freq);
  const sr = engine.ctx.sampleRate, binHz = sr / an.fftSize, ch = new Array(12).fill(0); let tot = 0;
  for (let i = Math.ceil(70 / binHz); i < freq.length && i * binHz <= 1000; i++) {
    const m = Math.pow(10, freq[i] / 20), pc = ((Math.round(12 * Math.log2((i * binHz) / 440)) + 69) % 12 + 12) % 12;
    ch[pc] += m; tot += m;
  }
  return { ch, tot };
}
const chordPcs = (k, easy) => new Set(voicing(k, easy).frets.map((f, i) => (f < 0 ? null : (OPEN_MIDI[i] + f) % 12)).filter((x) => x !== null));
const STR_NAME = ['E', 'A', 'D', 'G', 'B', 'e'];
// Mikrofonkalibrering: rummets brusnivå och hur starkt din gitarr hörs. Används av stämmare, greppkoll m.fl.
const SENS = { lag: 1.6, normal: 1, hog: 0.6 };
function micCal() {
  let c = null; try { c = JSON.parse(localStorage.getItem('ng-mic-cal') || 'null'); } catch (e) {}
  c = c || { floor: 0.004, strum: 0.08, sens: 'normal', done: false };
  const k = SENS[c.sens] || 1;
  return { ...c, onset: Math.max(0.008, c.floor * 3, c.strum * 0.18) * k, gate: Math.max(0.003, c.floor * 1.6) * k };
}
function saveMicCal(c) { try { localStorage.setItem('ng-mic-cal', JSON.stringify(c)); } catch (e) {} }
// Bedöm ett anslag utifrån varje tons grundfrekvens. Toner som bara är övertoner av ackordets egna toner räknas inte som fel.
function judgeChord(k, easy, acc) {
  const v = voicing(k, easy), strings = [], tips = [];
  const want = new Set(), harm = new Set();
  v.frets.forEach((f, i) => { if (f >= 0) want.add(OPEN_MIDI[i] + f); });
  want.forEach((m) => [12, 19, 24, 28, 31, 34, 36].forEach((d) => harm.add(m + d)));
  const E = (m) => acc[m] || 0, Ef = (m) => (m < 50 ? Math.max(E(m), E(m + 12) * 0.6) : E(m)); // låga toner tar mobilmikrofonen dåligt
  const ref = Math.max(...[...want].map(Ef)) || 1e-9;
  for (let i = 0; i < 6; i++) {
    const f = v.frets[i];
    if (f < 0) { strings.push({ i, st: 'x' }); continue; }
    const m = OPEN_MIDI[i] + f;
    strings.push({ i, st: Ef(m) >= 0.1 * ref ? 'ok' : 'weak', f, fi: v.fingers[i], m });
  }
  const odd = (m, th) => !want.has(m) && E(m) > (harm.has(m) ? 0.9 : th) * ref;
  strings.forEach((s) => {
    if (s.st === 'x') { if (odd(OPEN_MIDI[s.i], 0.25)) { s.st = 'extra'; tips.push(`Slå inte an ${STR_NAME[s.i]}-strängen i ${CHORD_DB[k].name}.`); } return; }
    if (s.f > 0 && odd(OPEN_MIDI[s.i], 0.2)) { s.st = 'weak'; tips.push(`${STR_NAME[s.i]}-strängen låter öppen. Tryck ner ${s.fi}:an ordentligt på band ${s.f}.`); return; }
    if (s.f > 0 && (odd(s.m + 1, 0.45) || odd(s.m - 1, 0.45))) { s.st = 'weak'; tips.push(`${STR_NAME[s.i]}-strängen låter som fel band. Kolla att ${s.fi}:an ligger på band ${s.f}.`); return; }
    if (s.st === 'weak') tips.push(s.f > 0 ? `${STR_NAME[s.i]}-strängen hörs dåligt. Tryck ner ${s.fi}:an på band ${s.f} hårdare, nära bandstaven.` : `Den öppna ${STR_NAME[s.i]}-strängen hörs inte. Se till att inget finger nuddar den.`);
  });
  return { ok: tips.length === 0, strings, tips: [...new Set(tips)].slice(0, 3) };
}
function Needle({ value, label, sub, good, range = 50, unitL = 'låg', unitR = 'hög' }) {
  // value i -range..range, null = ingen signal
  const v = value == null ? 0 : Math.max(-range, Math.min(range, value)), ang = (v / range) * 60;
  const col = value == null ? 'var(--faint)' : good ? 'var(--leaf)' : Math.abs(v) < range * 0.4 ? 'var(--brass)' : 'var(--ember)';
  return html`<div style=${{ display: 'grid', justifyItems: 'center', gap: 4 }}>
    <svg viewBox="0 0 300 175" style=${{ width: '100%', maxWidth: 380 }} aria-hidden="true">
      <path d="M40 150 A110 110 0 0 1 260 150" fill="none" stroke="var(--surface-3)" strokeWidth="16" strokeLinecap="round" />
      <path d="M128 43 A110 110 0 0 1 172 43" fill="none" stroke="var(--leaf)" strokeWidth="16" opacity=".5" />
      ${[-60, -40, -20, 0, 20, 40, 60].map((a) => { const r = (a - 90) * Math.PI / 180; return html`<line key=${a} x1=${150 + 88 * Math.cos(r)} y1=${150 + 88 * Math.sin(r)} x2=${150 + 96 * Math.cos(r)} y2=${150 + 96 * Math.sin(r)} stroke="var(--faint)" strokeWidth="2" />`; })}
      <g style=${{ transform: `rotate(${ang}deg)`, transformOrigin: '150px 150px', transition: 'transform .12s ease-out' }}>
        <line x1="150" y1="150" x2="150" y2="48" stroke=${col} strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="150" cy="150" r="10" fill=${col} />
      <text x="34" y="172" fill="var(--muted)" fontSize="12" fontWeight="700">${unitL}</text>
      <text x="266" y="172" textAnchor="end" fill="var(--muted)" fontSize="12" fontWeight="700">${unitR}</text>
    </svg>
    <div style=${{ fontFamily: 'var(--f-display)', fontWeight: 800, fontSize: 44, lineHeight: 1, color: col }}>${label}</div>
    <div className="muted mono" style=${{ fontSize: 13, minHeight: 20 }}>${sub}</div>
  </div>`;
}

const MIC_BLOCKED = html`<div className="coach" style=${{ background: 'color-mix(in oklab,var(--ember) 10%,var(--surface-2))' }}>
  <div className="big" style=${{ color: 'var(--ember)', fontSize: 26 }}>Mic</div>
  <div style=${{ display: 'grid', gap: 6 }}><b>Mikrofonen gick inte att starta</b>
    <p className="muted" style=${{ fontSize: 13 }}>Inne i Claude är mikrofonen blockerad. Öppna appen från din startskärm (eller adressen på GitHub Pages) i Chrome och tillåt mikrofonen när Chrome frågar.</p></div></div>`;

function MicCalib({ onDone }) {
  const [cal, setCal] = useState(micCal);
  const [step, setStep] = useState('idle'); // idle | quiet | strum | done | blocked
  const [count, setCount] = useState(0);
  const mic = useRef(null), raf = useRef(0), lvl = useRef(null);
  const stop = () => { cancelAnimationFrame(raf.current); if (mic.current) mic.current.stop(); mic.current = null; };
  useEffect(() => stop, []);
  const run = async () => {
    try {
      const m = new Mic(); await m.start({ aec: false }); mic.current = m;
      setStep('quiet'); setCount(0);
      const t0 = performance.now(), Q = []; const P = []; let env = 0.01, last = 0, peak = 0, inHit = false, shown = false;
      const loop = (t) => {
        raf.current = requestAnimationFrame(loop); m.read(); const r = m.rms();
        if (lvl.current) lvl.current.style.width = Math.min(100, r * 600) + '%';
        if (t - t0 < 2200) { if (t - t0 > 300) Q.push(r); return; }
        if (!shown) { shown = true; setStep('strum'); }
        const floor = Q.reduce((a, b) => a + b, 0) / Math.max(1, Q.length);
        if (!inHit && r > Math.max(0.006, floor * 4) && r > env * 2.2 && t - last > 500) { inHit = true; peak = r; last = t; }
        if (inHit) { peak = Math.max(peak, r); if (t - last > 350) { inHit = false; P.push(peak); setCount(P.length); } }
        env = env * 0.9 + r * 0.1;
        if (P.length >= 3) {
          stop(); const strum = [...P].sort((a, b) => a - b)[1];
          const c = { floor, strum, sens: cal.sens || 'normal', done: true }; saveMicCal(c); setCal(micCal()); setStep('done'); onDone && onDone();
        } else if (t - t0 > 20000) { stop(); setStep('idle'); }
      };
      raf.current = requestAnimationFrame(loop);
    } catch (e) { setStep('blocked'); }
  };
  const setSens = (v) => { const c = { ...cal, sens: v }; saveMicCal(c); setCal(micCal()); };
  const noise = cal.floor < 0.004 ? 'tyst' : cal.floor < 0.012 ? 'lite brus' : 'mycket brus';
  return html`<section className="card" style=${{ display: 'grid', gap: 12 }}>
    <div className="section-head" style=${{ margin: 0 }}><h3>Kalibrera mikrofonen</h3><p>${cal.done ? 'Kalibrerad · ' + noise + ' i rummet' : 'Gör en gång, tar 15 sekunder'}</p></div>
    ${step === 'idle' || step === 'done' ? html`<div className="row between">
      <p className="lead" style=${{ flex: '1 1 220px' }}>${step === 'done' ? 'Klart! Stämmaren och greppkollen är nu inställda efter din gitarr och ditt rum.' : 'Appen lär sig hur tyst det är i rummet och hur starkt din gitarr hörs. Då blir stämmaren, greppkollen och mikrofonläget mycket säkrare.'}</p>
      <button className=${step === 'done' ? 'btn' : 'play'} onClick=${run}>${step === 'done' ? 'Kalibrera igen' : html`${I.play}Starta kalibrering`}</button></div>` : null}
    ${step === 'quiet' || step === 'strum' ? html`<div className="coach">
      <div className="big">${step === 'quiet' ? 'Tyst' : count + '/3'}</div>
      <div style=${{ display: 'grid', gap: 8 }}><b>${step === 'quiet' ? 'Var helt tyst i två sekunder…' : 'Slå an alla sex strängarna, tre gånger med en paus emellan'}</b>
        <div className="gh-lvl cc-lvl"><i ref=${lvl}></i></div></div></div>` : null}
    ${step === 'blocked' ? MIC_BLOCKED : null}
    <div className="row between"><span className="label">Känslighet</span>
      <div className="seg" role="group" aria-label="Känslighet">
        ${[['lag', 'Låg'], ['normal', 'Normal'], ['hog', 'Hög']].map(([k, l]) => html`<button key=${k} aria-pressed=${(cal.sens || 'normal') === k} onClick=${() => setSens(k)}>${l}</button>`)}
      </div></div>
    <p className="muted" style=${{ fontSize: 12 }}>Reagerar appen på ljud fast du inte spelar: välj Låg. Missar den dina slag: välj Hög.</p>
  </section>`;
}

function MicTools({ easy, onTuned, onChordOk }) {
  const [mode, setMode] = useState('tune');
  const [state, setState] = useState('off');
  const [read, setRead] = useState({ cents: null, str: null, hz: null, live: false });
  const [target, setTarget] = useState('auto');
  const [hold, setHold] = useState(0);
  const [chord, setChord] = useState('Em');
  const mic = useRef(null), raf = useRef(0), S = useRef({});
  S.current = { target };
  const stop = () => { cancelAnimationFrame(raf.current); if (mic.current) mic.current.stop(); mic.current = null; setState('off'); };
  useEffect(() => stop, []);
  const start = async () => {
    try {
      const m = new Mic(); await m.start({ aec: false }); mic.current = m; setState('on');
      const T = { hist: [], lock: null, lockT: 0, lastValid: 0, env: 0.01, ema: null, holdT: 0, far: 0, last: 0 };
      const loop = (t) => {
        raf.current = requestAnimationFrame(loop);
        if (t - T.last < 45) return; const dt = t - T.last; T.last = t;
        m.read(); const r = m.rms(), pr = m.pitch(), tgt = S.current.target;
        const cal = T.cal || (T.cal = micCal()); const onset = r > cal.onset && r > T.env * 2.2; T.env = T.env * 0.85 + r * 0.15;
        if (onset) { T.hist = []; T.ema = null; if (tgt === 'auto') T.lock = null; }
        const valid = pr.hz > 60 && pr.hz < 1000 && pr.clarity > 0.88 && r > cal.gate;
        if (valid) {
          T.hist.push(pr.hz); if (T.hist.length > 5) T.hist.shift();
          let med = [...T.hist].sort((a, b) => a - b)[Math.floor(T.hist.length / 2)];
          const nearest = (hz) => { let bd = 1e9, bi = 0; STRINGS.forEach((x, i) => { const d = Math.abs(1200 * Math.log2(hz / x.freq)); if (d < bd) { bd = d; bi = i; } }); return bi; };
          let idx;
          if (tgt !== 'auto') idx = tgt;
          else {
            if (T.lock == null || t - T.lastValid > 900) T.lock = nearest(med);
            // byt sträng bara om en annan sträng hörs tydligt flera gånger i rad
            const cand = nearest(med), dist = Math.abs(1200 * Math.log2(med / STRINGS[T.lock].freq));
            T.far = cand !== T.lock && dist > 300 ? T.far + 1 : 0;
            if (T.far >= 4) { T.lock = cand; T.far = 0; T.ema = null; }
            idx = T.lock;
          }
          const ref = STRINGS[idx].freq;
          while (med > ref * 1.42) med /= 2; while (med < ref / 1.42) med *= 2; // oktavfel
          const cents = 1200 * Math.log2(med / ref);
          T.ema = T.ema == null ? cents : T.ema * 0.6 + cents * 0.4; T.lastValid = t;
          setRead({ cents: T.ema, str: idx, hz: med, live: true });
          if (Math.abs(T.ema) < 6) { T.holdT += dt; if (T.holdT > 1000) { T.holdT = -1e9; onTuned(idx); } } else if (T.holdT > 0) T.holdT = 0;
          setHold(Math.max(0, Math.min(1, T.holdT / 1000)));
        } else if (t - T.lastValid > 1200) { setRead((x) => (x.live ? { ...x, live: false } : x)); if (T.holdT > 0) T.holdT = 0; setHold(0); }
      };
      raf.current = requestAnimationFrame(loop);
    } catch (e) { setState('blocked'); }
  };
  const live = read.live, cents = live ? read.cents : null, good = cents != null && Math.abs(cents) < 6;
  return html`<section className="card" style=${{ display: 'grid', gap: 16 }}>
    <div className="row between">
      <div className="seg" role="group" aria-label="Mikrofonläge">
        <button aria-pressed=${mode === 'tune'} onClick=${() => setMode('tune')}>Stämmare</button>
        <button aria-pressed=${mode === 'chord'} onClick=${() => { stop(); setMode('chord'); }}>Kolla grepp</button>
      </div>
      ${state === 'on' && mode === 'tune' ? html`<button className="chip warn" onClick=${stop}>Stäng av mikrofonen</button>` : null}
    </div>
    ${mode === 'tune' ? html`
      ${state === 'off' ? html`<div style=${{ display: 'grid', gap: 12, justifyItems: 'start' }}>
        <p className="lead">Knäpp en sträng i taget och låt den klinga. Nålen visar om strängen är för låg eller för hög. Grönt i mitten betyder stämd.</p>
        <button className="play" onClick=${start}>${I.play}Starta mikrofonen</button></div>` : null}
      ${state === 'blocked' ? MIC_BLOCKED : null}
      ${state === 'on' ? html`<div style=${{ display: 'grid', gap: 14 }}>
        <div className="seg" role="group" aria-label="Sträng" style=${{ justifySelf: 'center' }}>
          <button aria-pressed=${target === 'auto'} onClick=${() => setTarget('auto')}>Auto</button>
          ${STRINGS.map((s, i) => html`<button key=${i} aria-pressed=${target === i} onClick=${() => setTarget(i)}>${s.note}</button>`)}
        </div>
        <${Needle} value=${cents} good=${good} label=${read.str == null ? '–' : STRINGS[read.str].note + (good ? ' ✓' : '')}
          sub=${!live ? (read.str == null ? 'Knäpp en sträng' : 'Knäpp ' + STRINGS[read.str].note + '-strängen igen, eller en annan sträng') : (cents > 0 ? '+' : '') + cents.toFixed(0) + ' cent' + (good ? ' · stämd' : cents < 0 ? ' · vrid upp' : ' · vrid ner')} />
        <div className="xpbar" style=${{ maxWidth: 300, justifySelf: 'center', width: '100%' }}><i style=${{ width: hold * 100 + '%', background: 'var(--leaf)' }}></i></div>
        <p className="muted" style=${{ fontSize: 12, textAlign: 'center' }}>Auto låser fast vid strängen du knäppte, även när tonen klingar av. Krånglar det: välj strängen själv ovan.</p>
      </div>` : null}` : html`<div style=${{ display: 'grid', gap: 12 }}>
        <div className="seg" role="group" aria-label="Ackord" style=${{ justifySelf: 'start', maxWidth: '100%' }}>
          ${['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'F'].map((k) => html`<button key=${k} aria-pressed=${chord === k} onClick=${() => setChord(k)}>${k}</button>`)}
        </div>
        <${ChordCheck} k=${chord} easy=${easy} onOk=${onChordOk} />
      </div>`}
  </section>`;
}

function ChordCheck({ k, easy, onOk }) {
  const [state, setState] = useState('off'); // off | on | blocked
  const [phase, setPhase] = useState('wait'); // wait | listen | result
  const [res, setRes] = useState(null);
  const [streak, setStreak] = useState(0);
  const mic = useRef(null), raf = useRef(0), lvl = useRef(null), K = useRef({});
  K.current = { k, easy, onOk };
  const stop = () => { cancelAnimationFrame(raf.current); if (mic.current) mic.current.stop(); mic.current = null; setState('off'); setPhase('wait'); };
  useEffect(() => stop, []);
  useEffect(() => { setRes(null); setPhase('wait'); setStreak(0); }, [k, easy]);
  const start = async () => {
    try {
      const m = new Mic(); await m.start({ aec: false }); mic.current = m; setState('on'); setPhase('wait');
      const C = { env: 0.01, last: -1e9, onset: null, acc: null, cal: micCal() };
      const loop = (t) => {
        raf.current = requestAnimationFrame(loop);
        m.read(); const r = m.rms();
        if (lvl.current) lvl.current.style.width = Math.min(100, r * 600) + '%';
        if (!C.onset && r > C.cal.onset && r > C.env * 2.5 && t - C.last > 700) { C.onset = t; C.acc = new Array(128).fill(0); setPhase('listen'); }
        C.env = C.env * 0.9 + r * 0.1;
        if (C.onset) {
          const age = t - C.onset;
          if (age > 120 && age < 900) m.notes(C.acc);
          if (age >= 900) {
            const s = K.current, out = judgeChord(s.k, s.easy, C.acc);
            setRes(out); setPhase('result'); C.last = t; C.onset = null;
            setStreak((n) => (out.ok ? n + 1 : 0));
            if (out.ok && s.onOk) s.onOk(s.k);
          }
        }
      };
      raf.current = requestAnimationFrame(loop);
    } catch (e) { setState('blocked'); }
  };
  const name = CHORD_DB[k].name;
  return html`<div className="cc">
    ${state === 'off' ? html`<div className="row between" style=${{ alignItems: 'center' }}>
      <p className="lead" style=${{ flex: '1 1 220px' }}>Ta greppet ${name}, tryck på knappen och slå an en gång. Appen lyssnar och säger vilka strängar som låter rätt.</p>
      <button className="play" onClick=${start}>${I.play}Kolla mitt ${name}</button></div>` : null}
    ${state === 'blocked' ? MIC_BLOCKED : null}
    ${state === 'on' ? html`<div style=${{ display: 'grid', gap: 12 }}>
      <div className="row between">
        <b style=${{ fontSize: 15 }}>${phase === 'listen' ? 'Lyssnar…' : phase === 'result' ? 'Slå an igen för att prova en gång till' : 'Slå an ' + name + ' en gång och låt det klinga'}</b>
        <button className="chip warn" onClick=${stop}>Stäng av</button>
      </div>
      <div className="gh-lvl cc-lvl"><i ref=${lvl}></i></div>
      ${res ? html`<div className=${'cc-res ' + (res.ok ? 'ok' : 'bad')}>
        <div className="cc-head"><span className="cc-icon">${res.ok ? '✓' : '!'}</span>
          <div><b>${res.ok ? 'Rätt! ' + name + ' klingar rent' : 'Nästan! Det här kan bli bättre:'}</b>
          ${res.ok && streak > 1 ? html`<small>${streak} rätt i rad</small>` : null}</div></div>
        <div className="cc-strings">${res.strings.map((s) => html`<span key=${s.i} className=${'cc-s ' + s.st}><b>${STR_NAME[s.i]}</b><i>${s.st === 'ok' ? '✓' : s.st === 'x' ? '×' : s.st === 'extra' ? 'slå inte' : 'svag'}</i></span>`)}</div>
        ${res.tips.length ? html`<ul className="cc-tips">${res.tips.map((x, i) => html`<li key=${i}>${x}</li>`)}</ul>` : null}
      </div>` : null}
    </div>` : null}
  </div>`;
}

/* Rytmmätaren: knacka på varje & och se om du ligger före eller efter */
function RhythmMeter({ active, onHit }) {
  const [last, setLast] = useState(null);
  const [tally, setTally] = useState({ p: 0, g: 0, m: 0, streak: 0 });
  const hit = () => {
    if (!active || !engine.ctx) return;
    const now = engine.ctx.currentTime - engine.lat() * 0.5;
    const offs = engine.log.filter((x) => x.step % 2 === 1).map((x) => (now - x.t) * 1000);
    if (!offs.length) return;
    const ms = offs.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    const grade = Math.abs(ms) < 40 ? 'p' : Math.abs(ms) < 90 ? 'g' : 'm';
    setLast({ ms, grade, id: Math.random() });
    setTally((t) => { const n = { ...t, [grade]: t[grade] + 1, streak: grade === 'm' ? 0 : t.streak + 1 }; onHit(grade, n.streak); return n; });
  };
  useEffect(() => {
    const h = (e) => { if (active && (e.code === 'Enter' || e.code === 'KeyJ')) { e.preventDefault(); hit(); } };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  const total = tally.p + tally.g + tally.m;
  return html`<section className="card" style=${{ display: 'grid', gap: 14 }}>
    <div className="section-head" style=${{ margin: 0 }}><h3>Rytmmätare</h3><p>Starta tränaren och tryck på knappen i takt med ditt tjack på varje &.</p></div>
    <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 18, alignItems: 'center' }}>
      <${Needle} value=${last ? last.ms : null} range=${150} good=${last && last.grade === 'p'} unitL="för tidigt" unitR="för sent"
        label=${!last ? '–' : last.grade === 'p' ? 'Perfekt!' : last.grade === 'g' ? 'Bra' : 'Miss'}
        sub=${last ? (last.ms > 0 ? '+' : '') + Math.round(last.ms) + ' ms' : active ? 'Tryck på varje &' : 'Starta tränaren först'} />
      <div style=${{ display: 'grid', gap: 12, justifyItems: 'center' }}>
        <button className="tapbtn" disabled=${!active} style=${{ opacity: active ? 1 : 0.45 }} onPointerDown=${(e) => { e.preventDefault(); hit(); }}>TJACK</button>
        <div className="stats" style=${{ width: '100%' }}>
          <div className="stat"><b style=${{ color: 'var(--leaf)' }}>${tally.p}</b><span>Perfekt</span></div>
          <div className="stat"><b style=${{ color: 'var(--brass)' }}>${tally.g}</b><span>Bra</span></div>
          <div className="stat"><b>${total ? Math.round((tally.p + tally.g) / total * 100) : 0}%</b><span>Träffsäkerhet</span></div>
        </div>
        <p className="muted" style=${{ fontSize: 12 }}>På datorn: tangenten <span className="kbd">J</span> eller <span className="kbd">Enter</span>.</p>
      </div>
    </div>
  </section>`;
}

