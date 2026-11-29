/* Fritt spel: spela vad du vill. Appen känner igen ackorden, hör rytmen och ger feedback efteråt */
/* Följder och riff: innehållet från A3-arken */
const GUIDE_KEYS = { G: ['G', 'C', 'D', 'Em', 'Am', 'Bm'], C: ['C', 'F', 'G', 'Am', 'Dm', 'Em'], D: ['D', 'G', 'A', 'Bm', 'Em', 'F#m'], A: ['A', 'D', 'E', 'F#m', 'Bm', 'C#m'], F: ['F', 'Bb', 'C', 'Dm', 'Gm', 'Am'] };
const GUIDE_DEG = [['I', 'Hemma'], ['IV', 'Ut på tur'], ['V', 'Vill hem'], ['vi', 'Vemod'], ['ii', 'Mjuk väg'], ['iii', 'Krydda']];
const GUIDE_IDX = { I: 0, IV: 1, V: 2, vi: 3, ii: 4, iii: 5 };
const GUIDE_PROGS = [['Poppens klassiker', 'I V vi IV'], ['Melankolisk pop', 'vi IV I V'], ['Rock, country och blues', 'I IV V'], ['50-talsballad', 'I vi IV V'], ['Ljust och lyftande', 'I IV vi V'], ['Mörkt driv', 'vi IV V'], ['Mjukt avslut', 'ii V I']];
const GUIDE_NEXT = [['I', 'IV V vi ii'], ['IV', 'V I ii vi'], ['V', 'I vi IV'], ['vi', 'IV V ii'], ['ii', 'V IV'], ['iii', 'vi IV']];
const REGGAE_PROGS = [['Tvåackordsgung, två takter på varje', 'Am D'], ['Glad rootsreggae', 'G C D C'], ['Mollgung', 'Em D C D'], ['Solskensreggae', 'G Em C D']];
const RIFFS = [
  ['Blues', 'Huvudriffet', 'E-blues', 'E0 E3 A0 A1 A2 E3 E0', 'Gör det två gånger. A-strängens band 1 är bluesnoten.'],
  ['Blues', 'Nedgången', 'E-blues', 'D2 D0 A2 A0 E3 E0', 'Avslutet efter huvudriffet. Låt öppna E klinga ut.'],
  ['Blues', 'Boogiegång', 'E-blues', 'E0 E4 A2 A4 D0 A4 A2 E4', 'Jämnt och gungande. Lillfingret tar band 4.'],
  ['Blues', 'Samma blues, ljusare', 'A-blues', 'A0 A3 D0 D1 D2 A3 A0', 'Huvudriffet flyttat en sträng upp.'],
  ['Blues', 'Ljus nedgång', 'A-blues', 'G2 G0 D2 D0 A3 A0', 'Avslutet till riffet ovanför.'],
  ['Plock', 'Am-plock', 'A-moll', 'A0 D2 G2 B1 G2 D2', 'Håll Am-greppet och plocka en sträng i taget.'],
  ['Plock', 'Em-plock', 'E-moll', 'E0 A2 D2 G0 B0 G0 D2 A2', 'Håll Em-greppet hela tiden. Mjukt och drömskt.'],
  ['Melodi', 'Promenad till C', 'G-dur', 'E3 A0 A2 A3 A2 A0 E3', 'Från G upp till C och tillbaka.'],
  ['Melodi', 'Spansk känsla', 'E-frygisk', 'e0 e1 e3 e1 e0 B3 B1 B0', 'Långsamt och med eftertryck.'],
  ['Melodi', 'Ljus slinga', 'E-moll', 'B0 B3 e0 e3 e0 B3 B0 G2', 'Upp och ner på de tunna strängarna. Solo över Em.'],
  ['Reggae', 'Basgång i Am', 'Am', 'A0 A0 E3 A0 A3 A0', 'Låt pauserna höras.'],
  ['Reggae', 'Från Am till D', 'Am och D', 'A0 A2 A3 D0 D4 D2 D0', 'Passar tvåackordsgunget.'],
  ['Reggae', 'Basgång i G', 'G-dur', 'E3 E3 A2 D0 D0 A2 E3', 'Studsigt och lugnt.'],
  ['Reggae', 'Em-gung', 'Em', 'E0 E3 A0 A2 D0 A2 E3', 'Mörkt och mjukt.'],
  ['Reggae', 'Ljus melodi i Am', 'Am', 'B1 B3 e0 B3 B1 G2', 'Spela mellan sångraderna.'],
  ['Reggae', 'Solskensmelodi', 'G-dur', 'e3 e0 B3 B0 B3 e0 e3', 'Lätt och glatt.'],
];
const TAB_STR = ['e', 'B', 'G', 'D', 'A', 'E'];
const TAB_IDX = { E: 0, A: 1, D: 2, G: 3, B: 4, e: 5 };
function playRiff(tab) {
  const t0 = engine.now() + 0.05;
  tab.split(' ').forEach((n, i) => { const si = TAB_IDX[n[0]], m = OPEN_MIDI[si] + Number(n.slice(1)); engine.note(440 * Math.pow(2, (m - 69) / 12), t0 + i * 0.36, { vel: 0.9, wound: si < 3 }); });
}
function playProg(list, easy, reggae) {
  const t0 = engine.now() + 0.05;
  list.forEach((k, i) => { if (!CHORD_DB[k]) return; const f = voicing(k, easy).frets;
    if (reggae) [0.4, 1.2, 2.0, 2.8].forEach((b) => engine.strum(f, t0 + i * 3.2 + b, 'D', { vel: 0.9, stagger: 0.006, strings: [3, 4, 5], dur: 0.1 }));
    else engine.strum(f, t0 + i * 1.2, 'D', { vel: 0.85 }); });
}
function RiffTab({ tab }) {
  const notes = tab.split(' ');
  return html`<div className="rtab" role="img" aria-label=${'Tabulatur: ' + tab}>
    ${TAB_STR.map((s) => html`<div key=${s} className="rtab-row"><b>${s}</b>${notes.map((n, i) => html`<span key=${i}>${n[0] === s ? html`<i>${n.slice(1)}</i>` : null}</span>`)}</div>`)}
  </div>`;
}
// ---------------------------------------------------------------- Riffskolan
// Egna riff i nivåer. En ton skrivs sträng+band (E0, A3, e1). "_" efter tonen = två åttondelar lång, "-" = åttondelspaus.
const RIFF_LEVELS = ['En sträng', 'Två strängar', 'Plock', 'Melodi och solo', 'Reggae'];
const RIFF_LIB = [
  { id: 'forsta', lv: 0, name: 'Första riffet', key: 'E-moll', bpm: 90, tab: 'E0 E0 E3 E0 E5_ E3 E0_', tip: 'Bara den tjockaste strängen. Band 3 med ringfingret, band 5 med lillfingret.' },
  { id: 'galopp', lv: 0, name: 'Galopp på A', key: 'A-moll', bpm: 95, tab: 'A0 A0 A3 A0 A5 A3 A0_', tip: 'Samma form som Första riffet, en sträng upp. Håll handen still och låt fingrarna jobba.' },
  { id: 'gung-d', lv: 0, name: 'Gung på D', key: 'D-dur', bpm: 85, tab: 'D0 D2 D0 D2 D4 D2 D0_', tip: 'Pekfingret på band 2, lillfingret på band 4. Lugnt och gungande.' },
  { id: 'okenrock', lv: 0, name: 'Ökenrock', key: 'E-moll', bpm: 100, tab: 'E0 - E0 E3 E0 E5 E3 E0', tip: 'Pausen efter första tonen ger rytmen. Dämpa strängen med handflatan.' },
  { id: 'blues-huvud', lv: 1, name: 'Bluesriffet', key: 'E-blues', bpm: 80, tab: 'E0 E3 A0 A1 A2 E3 E0_', tip: 'Gör det två gånger. A-strängens band 1 är bluesnoten.' },
  { id: 'blues-ned', lv: 1, name: 'Bluesnedgången', key: 'E-blues', bpm: 80, tab: 'D2 D0 A2 A0 E3 E0_', tip: 'Avslutet efter bluesriffet. Låt öppna E klinga ut.' },
  { id: 'garage', lv: 1, name: 'Garagerock', key: 'A-moll', bpm: 110, tab: 'A0 A0 A3 A0 D0 D2 A3 A0', tip: 'Hårt och rakt. Allt med nedslag med plektrum eller tummen.' },
  { id: 'boogie', lv: 1, name: 'Boogiegång', key: 'E-dur', bpm: 90, tab: 'E0 E4 A2 A4 D0 A4 A2 E4', tip: 'Jämnt och gungande. Lillfingret tar band 4.' },
  { id: 'ljus-blues', lv: 1, name: 'Bluesriffet, ljusare', key: 'A-blues', bpm: 80, tab: 'A0 A3 D0 D1 D2 A3 A0_', tip: 'Bluesriffet flyttat en sträng upp.' },
  { id: 'am-plock', lv: 2, name: 'Am-plock', key: 'A-moll', bpm: 80, tab: 'A0 D2 G2 B1 G2 D2 G2 B1', tip: 'Håll Am-greppet och plocka en sträng i taget.' },
  { id: 'em-plock', lv: 2, name: 'Em-plock', key: 'E-moll', bpm: 80, tab: 'E0 A2 D2 G0 B0 G0 D2 A2', tip: 'Håll Em-greppet hela tiden. Mjukt och drömskt.' },
  { id: 'g-plock', lv: 2, name: 'G-plock', key: 'G-dur', bpm: 80, tab: 'E3 D0 G0 B0 G0 D0 G0 B0', tip: 'Håll G-greppet. Tummen på basen, fingrarna på de ljusa strängarna.' },
  { id: 'c-plock', lv: 2, name: 'C-plock', key: 'C-dur', bpm: 80, tab: 'A3 D2 G0 B1 G0 D2 G0 B1', tip: 'Håll C-greppet. Samma rörelse som G-plocket, en sträng upp i basen.' },
  { id: 'd-plock', lv: 2, name: 'D-plock', key: 'D-dur', bpm: 80, tab: 'D0 G2 B3 e2 B3 G2 B3 e2', tip: 'Håll D-greppet och plocka uppåt och ner igen.' },
  { id: 'promenad', lv: 3, name: 'Promenad till C', key: 'G-dur', bpm: 85, tab: 'E3 A0 A2 A3 A2 A0 E3_', tip: 'Från G upp till C och tillbaka. Passar mellan G och C i många låtar.' },
  { id: 'spansk', lv: 3, name: 'Spansk känsla', key: 'E-frygisk', bpm: 75, tab: 'e0 e1 e3 e1 e0 B3 B1 B0_', tip: 'Långsamt och med eftertryck. Klingar extra fint på nylon.' },
  { id: 'ljus-slinga', lv: 3, name: 'Ljus slinga', key: 'E-moll', bpm: 85, tab: 'B0 B3 e0 e3 e0 B3 B0 G2', tip: 'Upp och ner på de tunna strängarna. Ett litet solo över Em.' },
  { id: 'country', lv: 3, name: 'Countryslinga', key: 'D-dur', bpm: 95, tab: 'D0 D2 D4 G0 G2 G0 D4 D2', tip: 'Glad och studsig. Passar över D och G.' },
  { id: 'kvallssolo', lv: 3, name: 'Kvällssolo', key: 'A-moll', bpm: 80, tab: 'G2 B1 B3 e0 B3 B1 G2_', tip: 'Långsamt och sjungande. Låt sista tonen klinga.' },
  { id: 'reggae-am', lv: 4, name: 'Basgång i Am', key: 'Am', bpm: 75, tab: 'A0 A0 E3 A0 A3 A0_', tip: 'Låt pauserna höras.' },
  { id: 'reggae-amd', lv: 4, name: 'Från Am till D', key: 'Am och D', bpm: 75, tab: 'A0 A2 A3 D0 D4 D2 D0_', tip: 'Passar tvåackordsgunget.' },
  { id: 'reggae-g', lv: 4, name: 'Basgång i G', key: 'G-dur', bpm: 75, tab: 'E3 E3 A2 D0 D0 A2 E3_', tip: 'Studsigt och lugnt.' },
  { id: 'reggae-em', lv: 4, name: 'Em-gung', key: 'Em', bpm: 75, tab: 'E0 E3 A0 A2 D0 A2 E3_', tip: 'Mörkt och mjukt.' },
  { id: 'reggae-sol', lv: 4, name: 'Solskensmelodi', key: 'G-dur', bpm: 80, tab: 'e3 e0 B3 B0 B3 e0 e3_', tip: 'Lätt och glatt.' },
];
const RS_STR = ['E', 'A', 'D', 'G', 'B', 'e'], RS_NAME = ['tjocka E-strängen', 'A-strängen', 'D-strängen', 'G-strängen', 'B-strängen', 'tunna e-strängen'];
function riffParse(tab) {
  const notes = []; let t = 0;
  for (const tok of tab.trim().split(/\s+/)) {
    if (tok === '-') { t++; continue; }
    const s = RS_STR.indexOf(tok[0]), f = parseInt(tok.slice(1), 10), d = tok.endsWith('_') ? 2 : 1;
    if (s < 0 || isNaN(f)) continue; notes.push({ s, f, d, t, m: OPEN_MIDI[s] + f }); t += d;
  }
  return { notes, L: Math.max(8, Math.ceil(t / 8) * 8) };
}
const riffProg = () => ngSet('ng-riffs', {});
// Tabben: sex strängar, tunnaste överst. Aktuell ton lyser, klara toner blir gröna.
function RiffSheet({ P, cur, done }) {
  const W = 34, x0 = 26, w = x0 + P.L * W + 10, H = 6 * 22 + 12;
  return html`<div className="rs-sheet"><svg viewBox=${'0 0 ' + w + ' ' + H} width=${w} height=${H} role="img" aria-label="Tabulatur">
    ${[5, 4, 3, 2, 1, 0].map((s, r) => html`<g key=${s}><text x="6" y=${16 + r * 22} className="rs-sn">${RS_STR[s]}</text><line x1=${x0 - 4} x2=${w - 6} y1=${12 + r * 22} y2=${12 + r * 22} className="rs-line" /></g>`)}
    ${Array.from({ length: P.L / 8 + 1 }, (_, b) => html`<line key=${'b' + b} x1=${x0 - 6 + b * 8 * W} x2=${x0 - 6 + b * 8 * W} y1="12" y2=${12 + 5 * 22} className="rs-bar" />`)}
    ${P.notes.map((n, i) => { const cx = x0 + n.t * W + 8, cy = 12 + (5 - n.s) * 22, on = i === cur, ok = done && done[i];
      return html`<g key=${i} className=${'rs-n' + (on ? ' on' : '') + (ok ? ' ok' : '')}>${n.d > 1 ? html`<rect x=${cx} y=${cy - 3} width=${W * (n.d - 1)} height="6" rx="3" className="rs-hold" />` : null}<circle cx=${cx} cy=${cy} r="10" /><text x=${cx} y=${cy + 4}>${n.f}</text></g>`; })}
  </svg></div>`;
}
// Liten greppbräda: var nästa ton ska tas
function RiffNeck({ n }) {
  const W = 300, H = 112, fx = (f) => 24 + f * 46, sy = (s) => 14 + (5 - s) * 17;
  return html`<svg className="rs-neck" viewBox=${'0 0 ' + W + ' ' + H} role="img" aria-label=${n ? RS_NAME[n.s] + ', band ' + n.f : ''}>
    <rect x="22" y="8" width="5" height=${5 * 17 + 12} className="rs-nut" />
    ${[1, 2, 3, 4, 5, 6].map((f) => html`<line key=${f} x1=${fx(f) + 2} x2=${fx(f) + 2} y1="8" y2=${5 * 17 + 20} className="rs-fret" />`)}
    ${[3, 5].map((f) => html`<circle key=${'d' + f} cx=${fx(f) - 21} cy=${H / 2 - 4} r="4" className="rs-dot" />`)}
    ${[0, 1, 2, 3, 4, 5].map((s) => html`<line key=${'s' + s} x1="10" x2=${W - 6} y1=${sy(s)} y2=${sy(s)} className="rs-str" style=${{ strokeWidth: 1 + (5 - s) * 0.35 }} />`)}
    ${n ? (n.f === 0 ? html`<circle cx="12" cy=${sy(n.s)} r="8" className="rs-target open" />` : html`<circle cx=${fx(n.f) - 21} cy=${sy(n.s)} r="10" className="rs-target" /><text x=${fx(n.f) - 21} y=${sy(n.s) + 4} className="rs-tt">${n.f}</text>`) : null}
  </svg>`;
}
function RiffSchool({ award, start }) {
  const [sel, setSel] = useState(start || null), [mode, setMode] = useState('idle'), [bpm, setBpm] = useState(70), [cur, setCur] = useState(-1), [done, setDone] = useState(null);
  const [msg, setMsg] = useState(''), [score, setScore] = useState(null), [prog, setProg] = useState(riffProg), [lv, setLv] = useState(0), [micErr, setMicErr] = useState(false);
  const R = useRef(null), riff = sel ? RIFF_LIB.find((r) => r.id === sel) : null, P = useMemo(() => (riff ? riffParse(riff.tab) : null), [sel]);
  const stop = () => { const r = R.current; R.current = null; if (r) { cancelAnimationFrame(r.raf); clearTimeout(r.to); if (r.m) { r.m.stop(); window.__ngMicOn = false; } } setMode('idle'); setCur(-1); };
  useEffect(() => () => stop(), []);
  useEffect(() => { if (start && RIFF_LIB.some((x) => x.id === start)) open(start); }, []); // öppnad från dagens pass
  const save = (id, patch) => { const p = { ...riffProg() }; p[id] = { ...(p[id] || {}), ...patch }; ngPut('ng-riffs', p); setProg(p); };
  const open = (id) => { stop(); setSel(id); const r = RIFF_LIB.find((x) => x.id === id); setBpm(Math.max(40, Math.round((r.bpm * 0.7) / 5) * 5)); setDone(null); setScore(null); setMsg(''); window.scrollTo({ top: 0 }); };
  const E = () => 30 / bpm; // åttondel i sekunder
  // Lyssna: riffet i loop med en mjuk klick på varje slag
  const listen = () => {
    if (mode === 'listen') { stop(); return; } stop(); engine.init();
    const r = { raf: 0, to: 0 }; R.current = r; setMode('listen'); setDone(null);
    const e = E(), len = P.L * e;
    const sched = (t0) => { P.notes.forEach((n) => engine.note(440 * Math.pow(2, (n.m - 69) / 12), t0 + n.t * e, { vel: 0.95, dur: n.d * e * 1.6, wound: n.s < 3 })); for (let k = 0; k < P.L; k += 2) engine.click(t0 + k * e, k % 8 === 0); r.to = setTimeout(() => R.current === r && sched(t0 + len), (t0 + len - engine.ctx.currentTime - 0.3) * 1000); };
    r.t0 = engine.now() + 0.1; sched(r.t0);
    const tick = () => { if (R.current !== r) return; r.raf = requestAnimationFrame(tick); const q = (((engine.ctx.currentTime - engine.lat() - r.t0) / e) % P.L + P.L) % P.L; let i = -1; P.notes.forEach((n, j) => { if (q >= n.t - 0.05 && q < n.t + n.d - 0.05) i = j; }); setCur(i); };
    r.raf = requestAnimationFrame(tick);
  };
  const micOn = async () => { const m = new Mic(); try { await m.start({ aec: false }); } catch (e) { setMicErr(true); return null; } window.__ngMicOn = true; setMicErr(false); return m; };
  const midiOf = (m) => { const p = m.pitch(); return p.hz > 0 && p.clarity > 0.8 ? 69 + 12 * Math.log2(p.hz / 440) : null; };
  // Öva ton för ton: appen väntar tills du spelat rätt ton, sedan nästa
  const steps = async () => {
    if (mode === 'steps') { stop(); return; } stop(); const m = await micOn(); if (!m) return;
    const cal = micCal(), r = { m, raf: 0, i: 0, ok: new Array(P.notes.length).fill(false), env: 0.01, prev: 0, armed: true, hit: 0, laps: 0, t0: performance.now(), miss: 0 };
    R.current = r; setMode('steps'); setCur(0); setDone(r.ok.slice()); setMsg('');
    const tick = () => {
      if (R.current !== r) return; r.raf = requestAnimationFrame(tick); m.read(); const v = m.rms();
      if (v > cal.onset * 0.5 && v > r.env * 1.3 && v > r.prev * 1.08) r.armed = true; // ett nytt anslag
      r.env = r.env * 0.92 + v * 0.08; r.prev = v;
      const md = midiOf(m), n = P.notes[r.i]; if (md == null) { r.hit = 0; return; }
      // en annan ton än den förra räknas alltid som ett nytt anslag
      if (r.lastOk != null && Math.abs(md - r.lastOk) > 0.6) r.armed = true;
      if (!r.armed) { r.hit = 0; return; }
      if (Math.abs(md - n.m) < 0.5) { if (++r.hit >= 3) {
        r.hit = 0; r.armed = false; r.lastOk = n.m; r.ok[r.i] = true; r.i++;
        if (r.i >= P.notes.length) { r.laps++; const secs = (performance.now() - r.t0) / 1000; setMsg(tr('Varv') + ' ' + r.laps + ' ' + tr('klart') + ' · ' + secs.toFixed(1) + ' s'); if (r.laps === 3) { save(riff.id, { steps: true }); award && award(10, 'Riff inlärt: ' + riff.name, (n) => addTag(n, 'riff:' + riff.id)); } r.i = 0; r.t0 = performance.now(); r.ok = r.ok.map(() => false); }
        setCur(r.i); setDone(r.ok.slice()); } }
      else if (Math.abs(md - n.m) >= 0.5 && r.hit === 0 && Math.abs(md - Math.round(md)) < 0.25) { const wr = Math.round(md); if (wr !== r.lastWrong) { r.lastWrong = wr; setMsg(wr < n.m ? tr('För lågt, prova en annan sträng eller ett högre band') : tr('För högt, prova en tjockare sträng eller ett lägre band')); } }
    };
    r.raf = requestAnimationFrame(tick);
  };
  // Spela i takt: inräkning, sedan två varv med klick. Appen kollar tonen och tajmingen för varje ton.
  const inTime = async () => {
    if (mode === 'time') { stop(); return; } stop(); const m = await micOn(); if (!m) return; engine.init();
    const cal = micCal(), e = E(), c = engine.ctx, t0 = c.currentTime + 0.3 + 8 * e, laps = 2, total = P.notes.length * laps;
    for (let k = 0; k < 8 + P.L * laps; k += 2) engine.click(c.currentTime + 0.3 + k * e, k % 8 === 0);
    const r = { m, raf: 0, env: 0.01, prev: 0, on: [], res: new Array(total).fill(null) }; R.current = r; setMode('time'); setScore(null); setDone(null); setMsg(tr('Räkna in: 1, 2, 3, 4'));
    const due = (k) => t0 + (Math.floor(k / P.notes.length) * P.L + P.notes[k % P.notes.length].t) * e + engine.lat();
    const tick = () => {
      if (R.current !== r) return; r.raf = requestAnimationFrame(tick); m.read(); const v = m.rms(), now = c.currentTime;
      const mdN = midiOf(m), rm = mdN == null ? null : Math.round(mdN);
      if (rm != null && rm === r.cand) r.cn++; else { r.cand = rm; r.cn = 1; }
      const newNote = r.cn === 2 && rm !== r.stable; if (r.cn >= 2) r.stable = rm;
      const isOn = (v > cal.onset * 0.5 && v > r.env * 1.3 && v > r.prev * 1.08) || newNote;
      if (isOn && (!r.on.length || now - r.on[r.on.length - 1].t > 0.08)) r.on.push({ t: now - (newNote ? 0.06 : 0.03), md: [] });
      r.env = r.env * 0.92 + v * 0.08; r.prev = v;
      const last = r.on[r.on.length - 1]; if (last && now - last.t < 0.18 && mdN != null) last.md.push(mdN);
      // bedöm toner vars fönster passerat
      for (let k = 0; k < total; k++) { if (r.res[k] !== null) continue; const d = due(k); if (now < d + 0.25) break;
        const n = P.notes[k % P.notes.length], o = r.on.find((x) => Math.abs(x.t - d) < 0.16 && !x.used);
        let res = 'miss'; if (o) { o.used = true; const okP = o.md.some((x) => Math.abs(x - n.m) < 0.5); res = okP ? (Math.abs(o.t - d) < 0.07 ? 'perfekt' : 'bra') : 'fel ton'; }
        r.res[k] = res; }
      const q = (now - engine.lat() - t0) / e; if (q < 0) { setMsg(tr('Räkna in') + ': ' + Math.min(4, Math.floor((q + 8) / 2) + 1)); return; }
      const lap = Math.floor(q / P.L), qq = q - lap * P.L; let i = -1; P.notes.forEach((n, j) => { if (qq >= n.t - 0.1 && qq < n.t + n.d - 0.1) i = j; }); setCur(lap < laps ? i : -1);
      const L0 = lap * P.notes.length; setDone(P.notes.map((_, j) => { const x = r.res[Math.min(total - 1, (lap < laps ? L0 : total - P.notes.length) + j)]; return x === 'perfekt' || x === 'bra'; }));
      setMsg(lap < laps ? tr('Varv') + ' ' + (lap + 1) + ' ' + tr('av') + ' ' + laps : '');
      if (r.res.every((x) => x !== null)) {
        const pts = r.res.reduce((s, x) => s + (x === 'perfekt' ? 1 : x === 'bra' ? 0.7 : 0), 0), pct = Math.round((pts / total) * 100);
        const best = (riffProg()[riff.id] || {}).bpm || 0, clear = pct >= 75;
        if (clear && bpm > best) { save(riff.id, { bpm }); award && award(bpm >= riff.bpm ? 20 : 10, 'Riff i takt: ' + riff.name + ' ' + bpm + ' BPM', (n) => addTag(n, 'riff:' + riff.id)); }
        else if (clear) award && award(0, '', (n) => addTag(n, 'riff:' + riff.id), true);
        setScore({ pct, clear, n: r.res.filter((x) => x === 'perfekt').length, b: r.res.filter((x) => x === 'bra').length, w: r.res.filter((x) => x === 'fel ton').length, mi: r.res.filter((x) => x === 'miss').length });
        stop(); setMsg(''); }
    };
    r.raf = requestAnimationFrame(tick);
  };
  if (!riff) {
    const list = RIFF_LIB.filter((r) => r.lv === lv);
    return html`<div className="ds-page rs-page">
      <div><h2 className="page">Riff</h2><p className="lead">Riff att lära sig ton för ton. Lyssna först, öva sedan i din egen takt medan appen lyssnar, och spela till sist i takt.</p></div>
      <div className="seg rs-levels" role="group" aria-label="Nivå">${RIFF_LEVELS.map((l, i) => html`<button key=${i} aria-pressed=${lv === i} onClick=${() => setLv(i)}>${l}</button>`)}</div>
      <div className="rs-list">${list.map((r) => { const p = prog[r.id] || {}; return html`<button key=${r.id} className="rs-item" onClick=${() => open(r.id)}>
        <span className="rs-it"><b>${r.name}</b><span>${r.key} · ${riffParse(r.tab).notes.length} ${tr('toner')}</span></span>
        <span className="rs-badges">${p.steps ? html`<span className="rs-b ok">✓ ${tr('Inlärt')}</span>` : null}${p.bpm ? html`<span className="rs-b">${p.bpm} BPM</span>` : null}</span></button>`; })}</div>
    </div>`;
  }
  const n = cur >= 0 ? P.notes[cur] : null, best = (prog[riff.id] || {}).bpm;
  return html`<div className="ds-page rs-page">
    <div className="row between"><button className="btn" onClick=${() => { stop(); setSel(null); }}>← ${tr('Alla riff')}</button><span className="muted">${RIFF_LEVELS[riff.lv]}</span></div>
    <div><h2 className="page">${riff.name}</h2><p className="lead">${riff.tip}</p></div>
    ${micErr ? MIC_BLOCKED : null}
    <section className="card rs-card">
      <${RiffSheet} P=${P} cur=${cur} done=${done} />
      ${mode === 'steps' && n ? html`<div className="rs-next"><${RiffNeck} n=${n} /><div><b>${RS_NAME[n.s]}, ${n.f === 0 ? tr('öppen') : tr('band') + ' ' + n.f}</b><span className="muted">${tr('Spela tonen, så går appen vidare.')}</span></div></div>` : null}
      ${msg ? html`<p className="rs-msg">${msg}</p>` : null}
      ${score ? html`<div className=${"rs-score" + (score.clear ? " ok" : "")}><b>${score.pct + ' %'}</b><span>${score.clear ? tr('Klarat i') + ' ' + bpm + ' BPM!' + (bpm < riff.bpm ? ' ' + tr('Höj tempot ett snäpp.') : '') : tr('Nästan. Sänk tempot eller öva ton för ton en stund.')}</span><small>${[[tr('Perfekt'), score.n], [tr('Bra'), score.b], [tr('Fel ton'), score.w], [tr('Miss'), score.mi]].map(([l, v]) => l + ' ' + v).join(' · ')}</small></div>` : null}
      <div className="rs-tempo"><span className="label">Tempo</span><button className="btn" onClick=${() => setBpm(Math.max(40, bpm - 5))} disabled=${mode !== 'idle'}>−</button><b className="mono">${bpm} BPM</b><button className="btn" onClick=${() => setBpm(Math.min(160, bpm + 5))} disabled=${mode !== 'idle'}>+</button>
        <small className="muted">${tr('Mål')} ${riff.bpm}${best ? ' · ' + tr('ditt bästa') + ' ' + best : ''}</small></div>
      <div className="rs-modes">
        <button className=${'btn' + (mode === 'listen' ? ' primary' : '')} onClick=${listen}>${mode === 'listen' ? tr('Stoppa') : '1. ' + tr('Lyssna')}</button>
        <button className=${'btn' + (mode === 'steps' ? ' primary' : '')} onClick=${steps}>${mode === 'steps' ? tr('Stoppa') : '2. ' + tr('Ton för ton')}</button>
        <button className=${'btn' + (mode === 'time' ? ' primary' : '')} onClick=${inTime}>${mode === 'time' ? tr('Stoppa') : '3. ' + tr('Spela i takt')}</button>
      </div>
      <small className="muted">${tr('Siffran är bandet, 0 är öppen sträng. Tunnaste strängen överst, som i en vanlig tabb. En avlång ton ska hållas två åttondelar.')}</small>
    </section>
  </div>`;
}
