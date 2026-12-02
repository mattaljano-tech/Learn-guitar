/* ---------------------------------------------------------------- 3D-hand: greppet som du ser det */
// Renderad i Blender: ett kort klipp per ackordbyte. Handen lyfter, flyttar och landar på slaget.
// Klippet startar på sista åttondelen före bytet och spelas i den takt som gör att fingrarna landar exakt på ettan.
const HAND_PAIRS = [['A','D'],['A','G'],['A7sus4','Em7'],['A7sus4','G_rock'],['Am','C'],['Am','E7'],['Am','Em'],['Am','F'],['Am','G'],['Bm','C'],['C','Am'],['C','Bm'],['C','D'],['C','Dm'],['C','Em'],['C','F'],['C','G'],['D','A'],['D','Am'],['D','C'],['D','Em'],['D','F'],['D','G'],['D/F#','D'],['Dm','E'],['Dsus4','A7sus4'],['E','Am'],['E7','G'],['Em','Am'],['Em','C'],['Em','F'],['Em7','A7sus4'],['Em7','G_rock'],['F','Am'],['F','C'],['F','G'],['G','A'],['G','Am'],['G','Bm'],['G','C'],['G','D'],['G','D/F#'],['G','Em'],['G_rock','Dsus4'],['G_rock','Em7'],['A','E'],['A7sus4','Cadd9'],['Am','Dm'],['C','E'],['Cadd9','Dsus4'],['Cadd9','Em7'],['Dm','Am'],['Dm','C'],['Dsus4','Em7'],['E','A'],['E','D'],['E','F'],['Em7','Cadd9'],['G','Em7'],['G_rock','C']];
// Grepp som tas exakt som ett annat (bara basen slås från en öppen sträng) använder det greppets klipp
const HAND_SAME = { 'Am/E': 'Am', 'C/E': 'C' };
const handSame = (k) => HAND_SAME[k] || k;
const HAND_SET = new Set(HAND_PAIRS.map((p) => p.join('>')));
Object.keys(HAND_SAME).forEach((k) => HAND_PAIRS.forEach(([a, b]) => {
  if (a === HAND_SAME[k]) HAND_SET.add(k + '>' + b);
  if (b === HAND_SAME[k]) HAND_SET.add(a + '>' + k);
}));
const HAND_MOVE = 12 / 24; // sekunder från lyft till landning i klippet
const hk = (k) => k.replace('/', '_').replace('#', 's');
const handClip = (a, b) => 'hand/' + hk(handSame(a)) + '__' + hk(handSame(b)) + '.webm';
/* ---------------------------------------------------------------- Bytescoachen: så byter du ackord */
// Visar steg för steg hur fingrarna rör sig mellan två grepp: ankare stannar, glidfingrar glider,
// basfingret landar först och resten följer som en form.
const CC_SN = ['tjocka E', 'A', 'D', 'G', 'B', 'tunna e'];
const fSpots = (v) => { const m = {}; v.fingers.forEach((fi, i) => { if (fi > 0 && v.frets[i] > 0) (m[fi] = m[fi] || []).push({ s: i, f: v.frets[i] }); }); return m; };
function analyzeChange(a, b, easy) {
  const va = voicing(a, easy), vb = voicing(b, easy), A = fSpots(va), B = fSpots(vb), list = [];
  [1, 2, 3, 4].forEach((fi) => {
    const p = A[fi], q = B[fi]; if (!p && !q) return;
    let type;
    if (p && q) {
      const same = p.length === q.length && p.every((x, j) => x.s === q[j].s && x.f === q[j].f);
      type = same ? 'stay' : p.length === 1 && q.length === 1 && p[0].s === q[0].s ? 'slide' : 'move';
    } else type = p ? 'lift' : 'place';
    list.push({ fi, type, p, q, barre: (p && p.length > 1) || (q && q.length > 1) });
  });
  const movers = list.filter((x) => x.type === 'move' && !x.barre);
  let shape = null;
  if (movers.length >= 2) {
    const ds = movers[0].q[0].s - movers[0].p[0].s, df = movers[0].q[0].f - movers[0].p[0].f;
    if (ds !== 0 && movers.every((m) => m.q[0].s - m.p[0].s === ds && m.q[0].f - m.p[0].f === df)) shape = { ds, df };
  }
  const goers = list.filter((x) => x.q && x.type !== 'stay').sort((x, y) => x.q[0].s - y.q[0].s);
  const lead = goers.length > 1 && !shape ? goers[0].fi : null;
  let score = 0;
  list.forEach((x) => {
    if (x.type === 'move') score += 1 + Math.abs(x.q[0].s - x.p[0].s) * 0.5 + Math.abs(x.q[0].f - x.p[0].f) + (x.barre ? 3 : 0);
    if (x.type === 'slide') score += 0.5;
    if (x.type === 'place') score += 1.5 + (x.barre ? 3 : 0);
  });
  if (shape) score *= 0.6;
  score -= list.filter((x) => x.type === 'stay').length;
  const level = score <= 4 ? 1 : score <= 9 ? 2 : 3;
  const mute = vb.frets.map((f, i) => (f < 0 ? CC_SN[i] : null)).filter(Boolean);
  return { va, vb, list, lead, shape, level, mute };
}
const spotTxt = (s) => (s.length > 1 ? 'band ' + s[0].f + ' som barré' : CC_SN[s[0].s] + '-strängen, band ' + s[0].f);
const CC_VERB = { stay: 'Stannar', slide: 'Glider', move: 'Flyttar', lift: 'Lyfts bort', place: 'Sätts ner' };
const ccLine = (x) => x.type === 'stay' ? 'Ligger kvar på ' + spotTxt(x.p) + '. Släpp bara trycket lite, lyft inte.'
  : x.type === 'slide' ? 'Glider längs ' + CC_SN[x.p[0].s] + '-strängen från band ' + x.p[0].f + ' till ' + x.q[0].f + '. Håll kontakt med strängen.'
  : x.type === 'move' ? (Math.abs(x.q[0].s - x.p[0].s) === 1 && x.q[0].f === x.p[0].f && !x.barre ? 'Hoppar en sträng, till ' + spotTxt(x.q) + '.' : 'Flyttar till ' + spotTxt(x.q) + '.')
  : x.type === 'lift' ? 'Behövs inte i nästa grepp. Lyft det samtidigt som de andra.' : 'Sätts ner på ' + spotTxt(x.q) + '.';
const easeIO = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const CC_PH = [0.9, 0.9, 1.5, 1.2]; // utgångsläge, förbered, flytta, landa (sekunder i normalt tempo)

function ChangeCoach({ from, to, easy, compact = false, onSwap }) {
  const [rev, setRev] = useState(false);
  const [slow, setSlow] = useState(true);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const tRef = useRef(0), phRef = useRef(-1), vidRef = useRef(null);
  const [a, b] = rev ? [to, from] : [from, to];
  const an = useMemo(() => analyzeChange(a, b, easy), [a, b, easy]);
  const k = slow ? 1.7 : 1, D = CC_PH.map((d) => d * k), T = D.reduce((s, d) => s + d, 0);
  const ends = D.reduce((acc, d) => [...acc, (acc[acc.length - 1] || 0) + d], []);
  useEffect(() => { tRef.current = 0; phRef.current = -1; setT(0); setRev(false); setPlaying(false); }, [from, to, easy]);
  const phaseAt = (x) => { const i = ends.findIndex((e) => x < e - 1e-6); return i < 0 ? 3 : i; };
  useEffect(() => {
    if (!playing) return;
    let raf, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      let nt = tRef.current + dt, ph = phaseAt(nt);
      if (ph !== phRef.current) {
        phRef.current = ph;
        if (ph === 0) engine.playChord((rev ? voicing(to, easy) : voicing(from, easy)).frets);
        if (ph === 3) engine.playChord((rev ? voicing(from, easy) : voicing(to, easy)).frets);
      }
      if (nt >= T) {
        if (loop) { tRef.current = 0; phRef.current = -1; setT(0); setRev((r) => !r); return; }
        tRef.current = T; setT(T); setPlaying(false); return;
      }
      tRef.current = nt; setT(nt); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, slow, rev, from, to, easy]);
  const start = () => { if (tRef.current >= T - 1e-3) { tRef.current = 0; phRef.current = -1; setT(0); } setPlaying(!playing); };
  const jump = (ph) => { setPlaying(false); const x = ph <= 0 ? 0 : ends[ph - 1] + (ph === 2 ? D[2] * 0.45 : ph === 3 ? D[3] * 0.5 : 0.001); tRef.current = x; phRef.current = ph; setT(x); if (ph === 0) engine.playChord(an.va.frets); if (ph === 3) engine.playChord(an.vb.frets); };
  const ph = phaseAt(t), u = clamp01((t - (ends[1])) / D[2]); // u = förflyttningens framsteg
  const leadF = an.lead;

  // Greppbrädan: stående som ett ackorddiagram
  const allF = [...an.va.frets, ...an.vb.frets].filter((f) => f > 0), maxF = Math.max(4, ...allF), base = maxF > 5 ? maxF - 4 : 1;
  const SX = (i) => 48 + i * 40, FY = (r) => 62 + r * 54, DY = (f) => FY(f - base + 1) - 27;
  const pos = (s) => ({ x1: SX(s[0].s), x2: SX(s[s.length - 1].s), y: DY(s[0].f) });
  const fingerState = (x) => {
    const P = x.p && pos(x.p), Q = x.q && pos(x.q);
    const win = x.fi === leadF ? [0, 0.62] : x.type === 'slide' ? [0.12, 0.8] : leadF ? [0.3, 1] : [0.1, 0.9];
    const e = easeIO(clamp01((u - win[0]) / (win[1] - win[0])));
    const press = ph === 1 || (ph === 2 && u < 1) ? 0.72 : 1;
    if (x.type === 'stay') return { ...P, lift: 0, op: 1, moving: false, glow: ph === 1 || ph === 2 };
    if (x.type === 'lift') return { ...P, lift: ph < 2 ? 0 : e, op: ph < 2 ? (ph === 1 ? press : 1) : 1 - e, moving: ph === 2 && e > 0 && e < 1 };
    if (x.type === 'place') return { ...Q, lift: ph < 2 ? 1 : 1 - e, op: ph < 2 ? 0 : e, moving: ph === 2 && e > 0 && e < 1 };
    const L = x.type === 'slide' ? 0 : Math.sin(Math.PI * e);
    const m = ph < 2 ? 0 : e;
    return { x1: P.x1 + (Q.x1 - P.x1) * m, x2: P.x2 + (Q.x2 - P.x2) * m, y: P.y + (Q.y - P.y) * m, lift: ph < 2 ? 0 : L, op: ph >= 3 || (ph === 2 && e >= 1) ? 1 : press, moving: ph === 2 && e > 0 && e < 1 };
  };
  const showB = ph === 3 || (ph === 2 && u > 0.55);
  const vNow = showB ? an.vb : an.va;
  const fName = (fi) => FINGERS[fi].name.toLowerCase();
  const anchorsN = an.list.filter((x) => x.type === 'stay').map((x) => fName(x.fi));
  const andJoin = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' och ' + l[l.length - 1] : l[0] || '');
  const STEPS = [
    ['Utgångsläge', 'Du håller ' + CHORD_DB[a].name + '. Titta redan nu på var fingrarna ska.'],
    ['Förbered', anchorsN.length ? 'Släpp trycket. ' + andJoin(anchorsN).replace(/^./, (c) => c.toUpperCase()) + ' ligger kvar som ankare.' : 'Släpp trycket och se formen för ' + CHORD_DB[b].name + ' framför dig.'],
    ['Flytta', an.shape ? 'Flytta hela formen på en gång, som en enhet.' : leadF ? FINGERS[leadF].name + ' först, de andra följer direkt efter.' : 'Alla fingrar flyttar samtidigt, bara någon centimeter över strängarna.'],
    ['Landa', 'Alla fingrar på plats. Slå an ' + CHORD_DB[b].name + '.'],
  ];
  const tips = [];
  if (anchorsN.length) tips.push(['Ankare', andJoin(anchorsN).replace(/^./, (c) => c.toUpperCase()) + (anchorsN.length > 1 ? ' ligger kvar. Fingrarna håller' : ' ligger kvar. Fingret håller') + ' handen på rätt ställe, så de andra hittar rätt av sig själva.']);
  an.list.filter((x) => x.type === 'slide').forEach((x) => tips.push(['Glid', FINGERS[x.fi].name + ' glider längs ' + CC_SN[x.p[0].s] + '-strängen. Lyft det inte, bara släpp trycket och dra.']));
  if (an.shape) tips.push(['Samma form', 'Fingrarna bildar samma form i båda greppen. Hela formen flyttar ' + (Math.abs(an.shape.ds) > 1 ? Math.abs(an.shape.ds) + ' strängar ' : 'en sträng ') + (an.shape.ds < 0 ? 'uppåt (mot tjocka E)' : 'nedåt (mot tunna e)') + (an.shape.df ? ' och ' + Math.abs(an.shape.df) + ' band' : '') + '. Lås formen i luften och flytta den som en stämpel.']);
  if (leadF) { const ld = an.list.find((x) => x.fi === leadF); tips.push(['Basen först', FINGERS[leadF].name + ' sätts först, på ' + spotTxt(ld.q) + '. Det ligger närmast basen, och de tjocka strängarna hörs först när du slår an nedåt.']); }
  if (!an.shape && !anchorsN.length && !an.list.some((x) => x.type === 'slide')) tips.push(['Lyft lagom', 'Inga fingrar kan ligga kvar. Lyft alla samtidigt, bara någon centimeter, och landa alla på en gång.']);
  if (an.mute.length) tips.push(['Strängar', 'Slå inte an ' + andJoin(an.mute) + (an.mute.length > 1 ? '-strängarna' : '-strängen') + ' i ' + CHORD_DB[b].name + '.']);
  const clip = HAND_SET.has(a + '>' + b) ? handClip(a, b) : null;
  const lvl = ['', 'Lätt byte', 'Medelsvårt byte', 'Kluring'][an.level];

  return html`<section className=${'card bx' + (compact ? ' bx-compact' : '')} aria-label=${'Så byter du från ' + CHORD_DB[a].name + ' till ' + CHORD_DB[b].name}>
    ${compact ? null : html`<div className="section-head"><h3>Så byter du</h3><p>Steg för steg, finger för finger</p></div>`}
    <div className="bx-head">
      <div className="bx-pair"><b>${CHORD_DB[a].name}</b><span aria-hidden="true">→</span><b>${CHORD_DB[b].name}</b></div>
      <span className=${'bx-lvl l' + an.level}><i></i><i></i><i></i>${lvl}</span>
      <button className="chip" onClick=${() => { setPlaying(false); tRef.current = 0; phRef.current = -1; setT(0); setRev(!rev); }} aria-label="Vänd håll på bytet">⇄ Vänd</button>
    </div>
    <div className="bx-grid">
      <div className="bx-stage">
        <svg viewBox="0 0 296 344" role="img" aria-label=${STEPS[ph][0] + ': ' + STEPS[ph][1]}>
          <defs>
            <linearGradient id="ccwood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--wood-1)"/><stop offset=".5" stopColor="var(--wood-2)"/><stop offset="1" stopColor="var(--wood-1)"/></linearGradient>
            <marker id="ccarr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--text)" /></marker>
          </defs>
          <rect x="30" y=${FY(0)} width="236" height=${FY(5) - FY(0) + 4} rx="4" fill="url(#ccwood)" />
          ${base === 1 ? html`<rect x="26" y=${FY(0) - 8} width="244" height="10" rx="3" fill="var(--bone)" />` : null}
          ${[1, 2, 3, 4, 5].map((r) => html`<g key=${r}><rect x="30" y=${FY(r) - 2} width="236" height="4" fill="#cfc6b6" />
            <text x="14" y=${FY(r) - 23} textAnchor="middle" fill="var(--muted)" fontSize="12" fontWeight="700" fontFamily="var(--f-mono)">${base + r - 1}</text></g>`)}
          ${STRINGS.map((s, i) => html`<g key=${i}>
            <text x=${SX(i)} y="14" textAnchor="middle" fill="var(--muted)" fontSize="12" fontWeight="800" fontFamily="var(--f-mono)">${s.note}</text>
            ${vNow.frets[i] === -1 ? html`<text x=${SX(i)} y="40" textAnchor="middle" fill="var(--ember)" fontSize="17" fontWeight="800">×</text>` : null}
            ${vNow.frets[i] === 0 ? html`<circle cx=${SX(i)} cy="34" r="7" fill="none" stroke="var(--leaf)" strokeWidth="2.4" />` : null}
            <line x1=${SX(i)} y1=${FY(0) - 4} x2=${SX(i)} y2=${FY(5) + 4} stroke=${s.wound ? '#b9ad97' : '#d6ecf6'} strokeWidth=${s.wound ? s.th : s.th + 0.6} strokeDasharray=${s.wound ? '2 1' : null} opacity=${vNow.frets[i] === -1 ? 0.3 : s.wound ? 1 : 0.75} />
          </g>`)}
          ${ph >= 1 && ph <= 2 ? an.list.filter((x) => x.q && x.type !== 'stay').map((x) => { const Q = pos(x.q); return html`<g key=${'g' + x.fi} opacity=".85">
            ${x.q.length > 1 ? html`<rect x=${Q.x1 - 15} y=${Q.y - 15} width=${Q.x2 - Q.x1 + 30} height="30" rx="15" fill="none" stroke=${FINGERS[x.fi].c} strokeWidth="2.4" strokeDasharray="5 4" />`
              : html`<circle cx=${Q.x1} cy=${Q.y} r="15" fill="none" stroke=${FINGERS[x.fi].c} strokeWidth="2.4" strokeDasharray="5 4" />`}</g>`; }) : null}
          ${ph >= 1 && ph <= 2 ? an.list.filter((x) => x.type === 'move' || x.type === 'slide').map((x) => {
            const P = pos(x.p), Q = pos(x.q), x1 = (P.x1 + P.x2) / 2, x2 = (Q.x1 + Q.x2) / 2, mx = (x1 + x2) / 2, my = (P.y + Q.y) / 2 - (x.type === 'slide' ? 0 : 26 + Math.abs(x2 - x1) * 0.1);
            return html`<path key=${'a' + x.fi} d=${x.type === 'slide' ? `M${x1} ${P.y + (Q.y > P.y ? 17 : -17)} L${x2} ${Q.y + (Q.y > P.y ? -17 : 17)}` : `M${x1} ${P.y - 16} Q${mx} ${my - 10} ${x2} ${Q.y - 16}`}
              fill="none" stroke="var(--text)" strokeWidth="2" strokeDasharray=${x.type === 'slide' ? null : '1 5'} strokeLinecap="round" markerEnd="url(#ccarr)" opacity=${ph === 1 ? 0.9 : 0.35} />`;
          }) : null}
          ${an.list.slice().sort((x, y) => (y.barre ? 1 : 0) - (x.barre ? 1 : 0)).map((x) => {
            const s = fingerState(x); if (s.op <= 0.01) return null;
            const r = 16 + s.lift * 5, sh = s.lift * 9, c = FINGERS[x.fi].c, w = s.x2 - s.x1;
            return html`<g key=${'f' + x.fi} opacity=${s.op}>
              ${s.lift > 0.05 ? html`<ellipse cx=${(s.x1 + s.x2) / 2} cy=${s.y + 3} rx=${w / 2 + 14} ry="9" fill="#000" opacity=${0.25 * (1 - s.lift * 0.6)} />` : null}
              ${s.glow ? html`<rect x=${s.x1 - 22} y=${s.y - 22} width=${w + 44} height="44" rx="22" fill="none" stroke="var(--brass)" strokeWidth="3" className="bx-pulse" />` : null}
              <rect x=${s.x1 - r} y=${s.y - r - sh} width=${w + r * 2} height=${r * 2} rx=${r} fill=${c} stroke=${x.fi === leadF && s.moving ? 'var(--text)' : 'rgba(0,0,0,.35)'} strokeWidth=${x.fi === leadF && s.moving ? 2.5 : 1} />
              <text x=${(s.x1 + s.x2) / 2} y=${s.y - sh + 6} textAnchor="middle" fill="#111" fontSize="16" fontWeight="800">${x.fi}</text>
            </g>`;
          })}
        </svg>
      </div>
      <div className="bx-side">
        <ol className="bx-steps">${STEPS.map(([h, p], i) => html`<li key=${i} className=${i === ph ? 'on' : i < ph ? 'done' : ''}><button onClick=${() => jump(i)}><span>${i + 1}</span><b>${h}</b></button>${i === ph ? html`<p>${p}</p>` : null}</li>`)}</ol>
        <div className="bx-ctrl">
          <button className=${'play bx-play' + (playing ? ' stop' : '')} onClick=${start}>${playing ? I.stop : I.play}${playing ? 'Pausa' : t > 0 && t < T ? 'Fortsätt' : 'Visa bytet'}</button>
          <div className="seg" role="group" aria-label="Tempo"><button aria-pressed=${slow} onClick=${() => setSlow(true)}>Långsamt</button><button aria-pressed=${!slow} onClick=${() => setSlow(false)}>Normalt</button></div>
          <button className=${'chip' + (loop ? ' on' : '')} onClick=${() => setLoop(!loop)} aria-pressed=${loop}>Fram och tillbaka</button>
        </div>
        ${compact ? null : html`<ul className="bx-fingers">${an.list.map((x) => html`<li key=${x.fi} className=${'t-' + x.type + (fingerState(x).moving ? ' bx-now' : '')}>
          <span className="fd" style=${{ background: FINGERS[x.fi].c }}>${x.fi}</span>
          <div><b>${FINGERS[x.fi].name}</b> <span className="bx-verb">${CC_VERB[x.type]}${x.fi === leadF ? ' · först' : ''}</span><p>${ccLine(x)}</p></div></li>`)}</ul>`}
      </div>
        ${clip && !compact ? html`<div className="bx-hand"><video ref=${vidRef} src=${clip} muted playsInline preload="metadata"></video>
          <button className="chip" onClick=${() => { const v = vidRef.current; if (v) { v.currentTime = 0; v.play().catch(() => {}); } }}>Se bytet i 3D-handen</button></div>` : null}
    </div>
    <div className="bx-tips">${(compact ? tips.slice(0, 2) : tips).map(([h, p], i) => html`<div key=${i}><b>${h}</b><span>${p}</span></div>`)}</div>
  </section>`;
}
// Taktmarkör i handrutan: en boll som studsar och landar på bytet, eller en mätare som fylls inför bytet.
function HandPulse({ bars, startBar, playing, mode }) {
  const segs = useMemo(() => compressBars(bars), [bars]);
  const el = useRef(null);
  useEffect(() => {
    const set = (p) => { const e = el.current; if (!e) return;
      if (mode === 'ball') e.style.transform = `translateY(${(-4 * p * (1 - p) * 100).toFixed(1)}%)`;
      else { e.style.transform = `scaleX(${p.toFixed(3)})`; e.classList.toggle('hot', p > 0.8); } };
    if (!playing) { set(0); return; }
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const c = clockNow(); if (!c) return;
      const pBar = (c.step + c.frac) / 8;
      if (c.bar < 0) { set(pBar); return; }
      const abs = ((startBar + c.bar) % bars.length + pBar) * 2;
      const k = Math.max(0, segs.findIndex((g) => abs >= g.start && abs < g.start + g.len)), g = segs[k];
      set(Math.min(1, (abs - g.start) / g.len));
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [playing, startBar, segs, bars, mode]);
  return mode === 'ball'
    ? html`<div className="hp-ball-lane" aria-hidden="true"><div className="hp-floor"></div><div className="hp-ball-wrap" ref=${el}><div className="hp-ball"></div></div></div>`
    : html`<div className="hp-meter" aria-hidden="true"><div className="hp-fill" ref=${el}></div></div>`;
}
function Hand3D({ cur, next, upcoming, playing, stepSec, chords, pulse, easy, minis = true }) {
  const pairs = useMemo(() => {
    const out = [];
    for (let i = 0; i < chords.length; i++) for (let j = 0; j < chords.length; j++) if (i !== j && HAND_SET.has(chords[i] + '>' + chords[j])) out.push([chords[i], chords[j]]);
    return out;
  }, [chords.join()]);
  const vids = useRef({});
  const [active, setActive] = useState(null);
  // Viloklipp bland låtens egna klipp: helst ett som börjar i greppet (första bilden),
  // annars ett som slutar i det (sista bilden). Bara klipp som faktiskt finns på sidan.
  const rest = (k, prefer) => {
    if (!k) return null;
    if (prefer && prefer !== k && pairs.some((p) => p[0] === k && p[1] === prefer)) return [k, prefer];
    const a = pairs.find((p) => p[0] === k); if (a) return a;
    const b = pairs.find((p) => p[1] === k); return b ? [b[0], b[1], 'end'] : null;
  };
  const show = (pair, play) => {
    if (!pair) return;
    const id = pair[0] + '>' + pair[1], v = vids.current[id]; if (!v) return;
    setActive(id);
    try {
      v.pause(); v.currentTime = pair[2] === 'end' && v.duration ? Math.max(0, v.duration - 0.05) : 0;
      if (play) { v.playbackRate = Math.min(3, Math.max(0.5, HAND_MOVE / Math.max(0.12, stepSec))); const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    } catch (e) {}
  };
  // Byte på väg: starta klippet en åttondel innan. Annars vila i nuvarande grepp.
  useEffect(() => {
    if (!cur) return;
    if (playing && next && next !== cur && HAND_SET.has(cur + '>' + next)) { show([cur, next], true); return; }
    if (!playing || !active || active.split('>')[1] !== cur) show(rest(cur, next || upcoming), false);
  }, [cur, next, upcoming, playing, pairs]);
  if (!pairs.length) return null;
  return html`<section className="card hand3d" aria-label="Handen på greppbrädan">
    <div className="h3-stage">
      ${pairs.map((p) => { const id = p.join('>'); return html`<video key=${id} ref=${(el) => { if (el) vids.current[id] = el; }} src=${handClip(p[0], p[1])}
        muted playsInline preload="auto" disablePictureInPicture className=${active === id ? 'on' : ''}
        onLoadedData=${() => { const r = rest(cur, next || upcoming); if (r && (!active || active === id) && r[0] + '>' + r[1] === id) show(r, false); }} />`; })}
    </div>
    ${!minis ? (pulse ? html`<div className="h3-cap only-pulse"><div className="h3-gauge">${pulse}</div></div>` : null) : html`<div className="h3-cap">
      ${cur && CHORD_DB[cur] ? html`<div className="h3-mini cur"><b>${CHORD_DB[cur].name}</b><${Diagram} k=${cur} easy=${easy} onClick=${() => engine.playChord(voicing(cur, easy).frets)} /></div>` : null}
      ${upcoming && upcoming !== cur && CHORD_DB[upcoming] ? html`${pulse ? html`<div className="h3-gauge">${pulse}</div>` : html`<svg className="h3-arrow" viewBox="0 0 40 20" aria-label="sedan"><path d="M2 10h32M26 3l8 7-8 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>`}
        <div className="h3-mini nxt"><b>${CHORD_DB[upcoming].name}</b><${Diagram} k=${upcoming} easy=${easy} onClick=${() => engine.playChord(voicing(upcoming, easy).frets)} /></div>` : null}
    </div>`}
  </section>`;
}
/* ---------------------------------------------------------------- skank-animation */
const STR_Y = [62, 79, 96, 113, 130, 147];
function RightHand({ pose, tick = 0, w = 320 }) {
  // pose: 'rest' | 'chop' | 'down' | 'mute'
  const tj = pose === 'chop', du = pose === 'rest';
  return html`<svg viewBox="0 0 320 200" aria-hidden="true">
    <defs><linearGradient id="topw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--top-1)"/><stop offset="1" stopColor="var(--top-2)"/></linearGradient></defs>
    <rect x="0" y="14" width="320" height="180" rx="22" fill="url(#topw)" />
    <circle cx="78" cy="104" r="62" fill="none" stroke="#6b3f1d" strokeWidth="6" strokeDasharray="3 3" /><circle cx="78" cy="104" r="58" fill="#7a4a22" />
    <circle cx="78" cy="104" r="54" fill="#140c06" />
    ${STRING_LIST.map((s, i) => html`<g key=${i}>
      <line x1="0" y1=${STR_Y[i]} x2="320" y2=${STR_Y[i]} stroke=${s.wound ? '#cfc2a8' : '#eef7fb'} strokeWidth=${s.th * 0.8} opacity=${pose === 'mute' ? 0.45 : 0.95} />
      <text x="8" y=${STR_Y[i] - 3} fill="#2a1a0c" fontSize="9" fontWeight="800" fontFamily="var(--f-mono)" opacity=".7">${s.note}</text>
    </g>`)}
    ${(tj || pose === 'down') ? html`<g key=${'r' + tick} className=${tj ? 'ring' : ''}>
      ${[3, 4, 5].map((i) => html`<line key=${i} x1="110" y1=${STR_Y[i]} x2="320" y2=${STR_Y[i]} stroke="var(--leaf)" strokeWidth="3.4" strokeLinecap="round" />`)}
    </g>` : null}
    ${tj || pose === 'down' ? html`<g key=${'t' + tick} className=${tj ? 'trail' : ''} opacity=${tj ? 1 : 0.9}>
      <path d="M282 92 L282 160 M272 148 L282 162 L292 148" fill="none" stroke="var(--leaf)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </g>` : null}
    ${du ? html`<circle key=${'d' + tick} className="thud" cx="196" cy=${STR_Y[0]} r="13" fill="none" stroke="var(--brass)" strokeWidth="4" />` : null}
    ${pose === 'mute' ? html`<text x="215" y="140" textAnchor="middle" fontSize="92" className="emo">✋</text>` : html`<g>
      ${du ? html`<text x="196" y="40" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2a1a0c" letterSpacing="1">TUMME</text>` : null}
      <g transform=${'translate(250,' + (pose === 'down' ? 158 : 102) + ')'}>
        <g key=${'h' + tick} className=${tj ? 'chop' : ''}>
          <text x="0" y="0" textAnchor="middle" fontSize="76" className="emo">👇</text>
        </g>
      </g>
    </g>`}
  </svg>`;
}
function LeftHand({ k, easy, pressed, tick = 0 }) {
  const d = voicing(k, easy), X = (i) => 34 + i * 26, Y = (f) => 30 + f * 38;
  return html`<svg viewBox="0 0 200 196" aria-hidden="true">
    <rect x=${X(0) - 10} y="30" width=${X(5) - X(0) + 20} height="152" rx="6" fill="var(--wood-2)" />
    <rect x=${X(0) - 12} y="24" width=${X(5) - X(0) + 24} height="8" rx="3" fill="var(--bone)" />
    ${[1, 2, 3, 4].map((f) => html`<rect key=${f} x=${X(0) - 10} y=${Y(f) - 1.5} width=${X(5) - X(0) + 20} height="3" fill="#cfc6b6" />`)}
    ${[0, 1, 2, 3, 4, 5].map((i) => html`<line key=${i} x1=${X(i)} y1="24" x2=${X(i)} y2="182" stroke=${i < 3 ? '#cfc2a8' : '#eef7fb'} strokeWidth=${2.6 - i * 0.25} opacity=${pressed ? 1 : 0.5} />`)}
    ${d.frets.map((f, i) => f > 0 ? html`<g key=${'p' + i + (pressed ? tick : '')} className=${pressed ? 'press' : ''}>
      <circle cx=${X(i)} cy=${Y(f) - 19} r="11" fill=${pressed ? (FINGERS[d.fingers[i]] ? FINGERS[d.fingers[i]].c : 'var(--brass)') : 'transparent'}
        stroke=${FINGERS[d.fingers[i]] ? FINGERS[d.fingers[i]].c : 'var(--brass)'} strokeWidth="2.5" strokeDasharray=${pressed ? null : '4 3'} />
      <text x=${X(i)} y=${Y(f) - 15} textAnchor="middle" fontSize="12" fontWeight="800" fill=${pressed ? '#111' : 'var(--text)'}>${d.fingers[i] || ''}</text>
    </g>` : null)}
  </svg>`;
}
/* ---------------------------------------------------------------- tjack-vägen: nivåer */
const TJ_LEVELS = [
  { id: 1, t: 'Bara ner', d: 'Ner på varje siffra. På & går handen upp i luften.', pat: ['D', '-', 'D', '-', 'D', '-', 'D', '-'] },
  { id: 2, t: 'Ner och upp', d: 'Ner på siffran, upp på &. Handen stannar aldrig.', pat: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'] },
  { id: 3, t: 'Luft: missa med flit', d: 'Samma rörelse, men handen går förbi strängarna på två ställen.', pat: ['D', '-', 'D', 'U', 'D', '-', 'D', 'U'] },
  { id: 4, t: 'Tjack på 2 och 4', d: 'Handkanten landar på strängarna på 2 och 4. Kort och dovt.', pat: ['D', '-', 'X', 'U', 'D', '-', 'X', 'U'] },
  { id: 5, t: 'Byt ackord: Em C G D', d: 'Ett ackord per takt. Byt på sista uppslaget.', pat: ['D', '-', 'X', 'U', 'D', '-', 'X', 'U'], loop: ['Em', 'C', 'G', 'D'] },
];
const tjDoneLoad = () => { try { return JSON.parse(localStorage.getItem('ng-tjdone') || '[]'); } catch (e) { return []; } };
function SkankStrip({ chordKey, easy }) {
  return html`<section>
    <div className="section-head"><h3>Så gör du, steg för steg</h3><p>Samma rörelse åtta gånger per takt</p></div>
    <div className="strip">
      <div className="panel"><${RightHand} pose="rest" />
        <div><h4><span className="num">1</span>Duns på siffran</h4><p>Tummen vilar eller knackar lätt på tjocka E-strängen på 1, 2, 3 och 4. Det är ditt ankare i takten.</p></div></div>
      <div className="panel"><${RightHand} pose="down" />
        <div><h4><span className="num">2</span>Tjack på &</h4><p>Snärta pekfingrets nagel neråt över bara G-, B- och e-strängen. Kort och bestämt, som att knäppa bort en smula.</p></div></div>
      <div className="panel"><${LeftHand} k=${chordKey} easy=${easy} pressed=${false} />
        <div><h4><span className="num">3</span>Släpp direkt</h4><p>Lätta på trycket i vänsterhanden direkt efter tjacket, men behåll fingrarna på strängarna. Då dör tonen och det blir reggae.</p></div></div>
    </div>
  </section>`;
}

