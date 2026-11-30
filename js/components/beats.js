/* ---------------------------------------------------------------- beatstudion */
// Beatstudion: en enkel beatmaker och sampler. 8 pads med trummor eller egna ljud, 16 rutor per takt och en bas som följer ackorden.
const PAD_KINDS = {
  kick: { name: 'Bas\u00adtrumma', ch: [['djup', 'Djup'], ['snartig', 'Snärtig'], ['tight', 'Tight'], ['lofi', 'Lo-fi']] },
  snare: { name: 'Virvel', ch: [['full', 'Full'], ['tight', 'Tight'], ['kant', 'Kantslag'], ['borste', 'Borste']] },
  b808: { name: '808-bas', ch: [['kort', 'Kort'], ['lang', 'Lång']] },
  rim: { name: 'Kant\u00adslag' },
  clap: { name: 'Hand\u00adklapp' },
  hat: { name: 'Hi-hat', ch: [['tight', 'Tight'], ['luftig', 'Luftig'], ['borste', 'Borste'], ['fot', 'Fot']] },
  ohat: { name: 'Öppen hi-hat', ch: [['tight', 'Kort'], ['luftig', 'Luftig'], ['borste', 'Borste']] },
  shaker: { name: 'Shaker' },
  cowbell: { name: 'Kos\u00adkälla' },
  tom: { name: 'Puka', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  conga: { name: 'Conga', ch: [['lag', 'Låg'], ['hog', 'Hög'], ['oppen', 'Öppen'], ['tumbao', 'Tumbao']] },
  bongo: { name: 'Bongo', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  tamb: { name: 'Tamburin' },
  ride: { name: 'Ride', ch: [['vanlig', 'Vanlig'], ['klocka', 'Klocka'], ['jazz', 'Jazz'], ['borste', 'Borste']] },
  crash: { name: 'Crash', ch: [['vanlig', 'Vanlig'], ['borste', 'Borste']] },
  snap: { name: 'Finger\u00adknäpp' },
  wood: { name: 'Trä\u00adkloss', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  clave: { name: 'Clave' },
  agogo: { name: 'Agogo', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  cabasa: { name: 'Cabasa' },
  shekere: { name: 'Shekere' },
  guiro: { name: 'Guiro' },
  timbal: { name: 'Timbales', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  sweep: { name: 'Borst\u00adsvep' },
  sample: { name: 'Eget ljud' },
};
// vilket inspelat ljud varje trumma och karaktär använder; null = alltid elektronisk
const DRUM_FILES = {
  kick: { _: 'kick', djup: 'kick-deep', tight: 'kick-tight', snartig: 'kick', lofi: null }, snare: { _: 'snare', tight: 'snare-tight', kant: 'rim', borste: 'snare-brush' },
  rim: { _: 'rim' }, clap: { _: 'clap' }, hat: { _: 'hat', luftig: 'hat-semi' }, ohat: { _: 'ohat', tight: 'hat-semi' }, shaker: { _: 'shaker' },
  cowbell: { _: 'cowbell' }, tom: { _: 'tom-lo', hog: 'tom-hi' }, tamb: { _: 'tamb' }, ride: { _: 'ride', klocka: 'ride-bell' }, crash: { _: 'crash' }, wood: { _: 'wood-lo', hog: 'wood-hi' },
};
const DRUM_GAIN = { kick: 1.25, snare: 0.9, rim: 0.85, clap: 0.8, hat: 0.6, ohat: 0.55, shaker: 0.55, cowbell: 0.5, tom: 0.85, tamb: 0.55, ride: 0.5, crash: 0.55, wood: 0.6,
  sweep: 0.9, conga: 0.85, bongo: 0.8, agogo: 0.5, cabasa: 0.55, shekere: 0.55, guiro: 0.5, timbal: 0.8, clave: 0.6 };
const BASS_CH = [['akustisk', 'Akustisk'], ['mjuk', 'Mjuk'], ['rund', 'Rund'], ['dub', 'Dub'], ['snartig', 'Snärtig'], ['sub', 'Sub'], ['synt', 'Synt']];
const PAD_COLORS = ['#ff5c8a', '#ffb84d', '#ffd23f', '#2ee6b8', '#33d6ff', '#8a5cff', '#ff8a4c', '#e2e2ea', '#9be15d', '#f06bd0'];
const BEAT_PROGS = [['G', 'C', 'Em', 'D'], ['Am', 'F', 'C', 'G'], ['Em', 'C', 'G', 'D'], ['A', 'D'], ['Em', 'D'], ['C', 'G', 'Am', 'F'], ['Dm', 'A']];
const DEFAULT_PADS = () => [
  { id: 'p1', kind: 'kick', ch: 'djup', vol: 0.95 }, { id: 'p2', kind: 'snare', ch: 'full', vol: 0.85 },
  { id: 'p3', kind: 'rim', vol: 0.8 }, { id: 'p4', kind: 'hat', ch: 'tight', vol: 0.75 },
  { id: 'p5', kind: 'ohat', ch: 'tight', vol: 0.7 }, { id: 'p6', kind: 'clap', vol: 0.8 },
  { id: 'p7', kind: 'shaker', vol: 0.7 }, { id: 'p8', kind: 'sample', vol: 0.9, semi: 0, lenI: 0 },
];
// färdiga komp: en rad per pad (bastrumma, virvel, kantslag, hi-hat, öppen hi-hat, handklapp, shaker), x = slag, o = svagt slag; basen: R = grundton, 5 = kvint, 8 = oktav
const BEAT_PRESETS = [
  { name: 'One drop', bpm: 74, swing: 0.12, ch: { p1: 'djup' }, bassCh: 'dub', rows: ['........x.......', '................', '........x.......', 'o.x.o.x.o.x.o.x.'], bass: 'R.....5.R...8...' },
  { name: 'Rockers', bpm: 80, swing: 0.1, ch: { p1: 'djup' }, bassCh: 'dub', rows: ['x.......x.......', '................', '........x.......', 'x.x.x.x.x.x.x.x.'], bass: 'R..R..5.R...8.5.' },
  { name: 'Steppers', bpm: 84, swing: 0.08, ch: { p1: 'tight' }, bassCh: 'rund', rows: ['x...x...x...x...', '................', '........x.......', '..x...x...x...x.', '..............x.'], bass: 'R.R.R.R.R.R.8.5.' },
  { name: 'Dub', bpm: 70, swing: 0.15, ch: { p1: 'djup', p5: 'luftig' }, bassCh: 'dub', rows: ['........x.......', '................', '........x.......', '................', '......x.......x.', '................', 'o.x.o.x.o.x.o.x.'], bass: 'R.......5...R...' },
  { name: 'Pop', bpm: 100, swing: 0, ch: { p1: 'snartig' }, bassCh: 'rund', rows: ['x.....x.x.......', '....x.......x...', '................', 'x.x.x.x.x.x.x.x.'], bass: 'R.....R.R...5...' },
  { name: 'Ballad', bpm: 70, swing: 0, ch: { p1: 'djup' }, bassCh: 'rund', rows: ['x.........x.....', '........x.......', '................', 'x...x...x...x...', '................', '................', 'x.o.x.o.x.o.x.o.'], bass: 'R.......5.......' },
  { name: 'Rock', bpm: 112, swing: 0, ch: { p1: 'snartig', p2: 'full' }, bassCh: 'snartig', rows: ['x.....x.x.....x.', '....x.......x...', '................', 'x.x.x.x.x.x.x.x.'], bass: 'R.R.R.R.R.R.R.R.' },
  { name: 'Funk', bpm: 96, swing: 0.05, ch: { p1: 'snartig', p2: 'tight' }, bassCh: 'snartig', rows: ['x..x......x.....', '....x..o.o..x...', '................', 'xoxoxoxoxoxoxoxo'], bass: 'R..8..R...5.R.8.' },
  { name: 'Hiphop', bpm: 88, swing: 0.22, ch: { p1: 'djup', p2: 'tight' }, bassCh: 'dub', rows: ['x......x..x.....', '....x.......x...', '................', 'x.x.x.x.x.x.x.x.'], bass: 'R......R..5.....' },
];
const emptyRows = (pads) => Object.fromEntries(pads.map((p) => [p.id, new Array(16).fill(0)]));
function beatFromPreset(pr, keepPads) {
  const pads = (keepPads || DEFAULT_PADS()).map((p) => ({ ...p, ...(pr.ch[p.id] && p.kind !== 'sample' ? { ch: pr.ch[p.id] } : {}) }));
  const rows = emptyRows(pads);
  pr.rows.forEach((r, i) => { const p = pads[i]; if (p) rows[p.id] = [...r].map((c) => (c === 'x' ? 2 : c === 'o' ? 1 : 0)); });
  const gp = { 'One drop': 'reggae', Rockers: 'reggae', Steppers: 'steppers', Dub: 'reggae', Pop: 'pop', Ballad: 'ballad', Rock: 'attondelar', Funk: 'attondelar', Hiphop: 'ballad' }[pr.name] || 'pop';
  return grooveMigrate({ id: 'b' + Date.now(), name: pr.name, bpm: pr.bpm, swing: pr.swing, pads, rows, bass: [...pr.bass].map((c) => (c === '.' ? '' : c)), bassCh: pr.bassCh, bassVol: 0.9, prog: 0, gtr: [...GTR_PATTERNS[gp][0]].map((c) => (c === '.' ? '' : c)), gtrVol: 0.7 });
}
// sparade komp i det gamla formatet flyttas över till v2 när de läses (se grooveMigrate)
let MY_BEATS = (() => { try { return JSON.parse(localStorage.getItem('ng-beats') || '[]').map(grooveMigrate); } catch (e) { return []; } })();
const saveBeats = (list) => { MY_BEATS = list; try { localStorage.setItem('ng-beats', JSON.stringify(list)); } catch (e) {} };
const SMP_BUF = {};
// klipp bort tystnad i början och slutet och jämna ut volymen
function trimBuf(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate; let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  if (!peak) return buf;
  let a = 0, b = d.length - 1; while (a < d.length && Math.abs(d[a]) < peak * 0.08) a++; while (b > a && Math.abs(d[b]) < peak * 0.03) b--;
  a = Math.max(0, a - Math.round(sr * 0.004)); b = Math.min(d.length - 1, b + Math.round(sr * 0.05));
  const out = engine.ctx.createBuffer(1, b - a + 1, sr), o = out.getChannelData(0), g = 0.9 / peak, fade = Math.min(400, o.length);
  for (let i = 0; i < o.length; i++) o[i] = d[a + i] * g * (i > o.length - fade ? (o.length - i) / fade : 1);
  return out;
}
async function loadSample(id) {
  if (!id) return null; if (SMP_BUF[id]) return SMP_BUF[id];
  engine.init();
  const r = ((await RecDB.list('sample')) || []).find((x) => x.id === id); if (!r) return null;
  const buf = await engine.ctx.decodeAudioData(await r.blob.arrayBuffer());
  return (SMP_BUF[id] = trimBuf(buf));
}
const loadBeatSamples = (b) => b && b.pads.forEach((p) => p.kind === 'sample' && p.rec && loadSample(p.rec).catch(() => {}));
function playPad(p, t, vel = 1) {
  if (p.kind === 'sample') { const b = SMP_BUF[p.rec]; if (b) engine.sampleHit(b, t, vel * (p.vol ?? 0.9), { semi: p.semi || 0, len: [0, 0.45, 0.18][p.lenI || 0] }); return; }
  engine.wantDrum(p.kind, p.ch || ''); engine.drum(p.kind, t, vel * (p.vol ?? 0.85), p.ch || '', undefined, vel);
}
// ett sextondelssteg: trummor från padsen och basen på ackordets grundton, kvint eller oktav
const GTR_PATTERNS = {
  pop: ['D...D.U...U.D.U.', 'Pop/folk: ner, ner-upp, upp, ner-upp'], ballad: ['D.......D...D.U.', 'Ballad: lugna nedslag'],
  attondelar: ['D.U.D.U.D.U.D.U.', 'Åttondelar: ner-upp hela tiden'], reggae: ['....S.......S...', 'Reggae: skank på 2 och 4'],
  steppers: ['..S...S...S...S.', 'Reggae: skank på varje &'], bossa: ['D..U..D...U..D..', 'Bossa: synkoperat'],
};
// ett sextondelssteg (äldre anrop): groovemotorn spelar trummor, bas och komp. t = rutans tid utan swing.
function beatStep(b, s, t, sd16, root, minor = false, key = null) { grooveStep(b, s, t, sd16, { root, minor, key }); }

// hämta ett komp: 'draft' = det som ligger i Beatstudion just nu, annars ett sparat
function getBeat(id) {
  if (!id) return null;
  if (id === 'draft') { try { const d = JSON.parse(localStorage.getItem('ng-beat-draft')); return d && d.pads ? grooveMigrate(d) : beatFromPreset(BEAT_PRESETS[0]); } catch (e) { return beatFromPreset(BEAT_PRESETS[0]); } }
  return MY_BEATS.find((b) => b.id === id) || null;
}
// spela ett komp i loop i bakgrunden; t0 = när första slaget ligger (AudioContext-tid)
function playBeatLoop(beat, { gtr = false } = {}) {
  const h = grooveStart(beat, { gtr });
  return { stop: h.stop, t0: h.t0, bpm: h.bpm, name: beat.name };
}

/* ---------------------------------------------------------------- Beatstudions gränssnitt */
// Två tryck: välj stil, spela. Överraska mig spelar direkt. Reglagen är de musikaliska (gung, känsla, fills, ljud, spår);
// stegsekvensern, ackorden, tonarten och längden ligger under Avancerat. Ljudet kommer från groovemotorn (groove-engine.js).
const GENRE_SHORT = {
  soul: 'Motown och Stax, tamburin på 2 och 4', neosoul: 'Sen virvel och mjuka septimackord', reggae: 'One drop, skank på 2 och 4',
  jazz: 'Swing på ride och gående bas', bossa: 'Bossa-klave och nylongitarr', funk: 'Sextondelar och ghost notes',
  hiphop: 'Boom bap med MPC-gung', rock: 'Raka åttondelar och fills', blues: 'Shuffle i triol, 12 takter',
  country: 'Train beat och växelbas', afrobeat: 'Tony Allen och koskälla',
};
// ljudväljaren (Komp och Klaviatur). Lokala instrument läggs till här med sitt id ('local:<id>') och en rad i KEY_VOICES (engine.js)
const COMP_INST = [['nylon', 'Nylon'], ['ren', 'Elgitarr'], ['crunch', 'Crunch'], ['piano', 'Piano'], ['upright', 'Upright'], ['rhodes', 'Elpiano'], ['wurli', 'Wurli'], ['orgel', 'Orgel'], ['clav', 'Clavinet']];
const KEYS_INST = [['orgel', 'Orgel'], ['piano', 'Piano'], ['upright', 'Upright'], ['rhodes', 'Elpiano'], ['wurli', 'Wurli'], ['clav', 'Clavinet'], ['blas', 'Blås'], ['sax', 'Sax']];
const BS_LBL = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
const BS_DICE = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>`;
const bsGenre = (b) => (b && b.genre && GROOVE_GENRES[b.genre]) || null;
// koden följer tempot man har ställt in (genre.variant.bpm.frö)
const bsCode = (b) => (b && bsGenre(b) && b.variant && b.seed != null ? [b.genre, b.variant, b.bpm, (b.seed >>> 0).toString(36)].join('.') : '');
// genrens rytm i miniatyr på kortet: cymbal, virvel och bastrumma i första varianten
const bsMini = (gid) => {
  const T = GROOVE_GENRES[gid].variants[0].tracks;
  return [T.hat || T.ride || T.shaker, T.snare || T.rim || T.clap, T.kick].map((p) => grPat(p).vel);
};
// flytta ett ackord n halvtoner (bara till grepp som finns i CHORD_DB)
const BS_ROOTS = [['C'], ['C#', 'Db'], ['D'], ['Eb', 'D#'], ['E'], ['F'], ['F#', 'Gb'], ['G'], ['Ab', 'G#'], ['A'], ['Bb', 'A#'], ['B']];
function bsTrans(k, n) {
  const m = /^([A-G][#b]?)(.*)$/.exec(k); if (!m || GR_PC[m[1]] == null) return null;
  for (const r of BS_ROOTS[(GR_PC[m[1]] + n + 120) % 12]) if (CHORD_DB[r + m[2]]) return r + m[2];
  return null;
}
const bsKeyName = (k) => { const nm = (CHORD_DB[k] && CHORD_DB[k].name) || k, m = /^([A-G][#b]?)(m(?!aj))?/.exec(nm); return m ? m[1] + (m[2] || '') : nm; };
// ackorden ur en låt: första delen med minst två olika ackord, högst 8 takter
function bsSongChords(s) {
  const take = (p) => (p.bars || []).map((b) => (Array.isArray(b) ? b[0] : b)).map((k) => (CHORD_DB[k] ? k : grBaseKey(k))).filter(Boolean);
  const parts = s.form || []; let best = null;
  for (const p of parts) { const c = take(p); if (new Set(c).size >= 2) { best = c; break; } }
  if (!best && parts[0]) best = take(parts[0]);
  return best && best.length ? best.slice(0, 8) : null;
}
const bsFeel = (h) => (h < 0.15 ? 'Stramt' : h < 0.45 ? 'Levande' : 'Löst');

// Takten just nu: ackordet som spelas, nästa, och sextondelarna (bastrumma som prick, virvel som streck) som lyser i takt
function BsLive({ beat, bar, playing }) {
  const ch = beatChords(beat), n = ch.length, i = playing ? bar % n : 0, now = ch[i], nx = ch[(i + 1) % n];
  const kinds = (k) => beat.pads.filter((p) => !p.mute && p.kind === k).map((p) => beat.rows[p.id] || []);
  const kick = kinds('kick'), sn = [...kinds('snare'), ...kinds('rim'), ...kinds('clap')];
  const has = (rows, s) => rows.some((r) => r[s]);
  return html`<section className="bsx-live" aria-label="Takten just nu">
    <div className="bsx-chords">
      <div className="bsx-cnow"><span className="bsx-k">Nu</span><b key=${i + '-' + now} className="bsx-now">${CHORD_DB[now] ? CHORD_DB[now].name : now}</b></div>
      <div className="bsx-cnext"><span className="bsx-k">Sedan</span><b>${CHORD_DB[nx] ? CHORD_DB[nx].name : nx}</b></div>
      <span className="bsx-barno">${'Takt ' + (i + 1) + ' av ' + n}</span>
    </div>
    <div className="bsx-steps" aria-hidden="true">${[0, 1, 2, 3].map((g) => html`<div key=${g} className="bsx-grp">
      ${[0, 1, 2, 3].map((j) => { const s = g * 4 + j; return html`<i key=${s} data-st=${s} className=${'bsx-st' + (has(kick, s) ? ' k' : '') + (has(sn, s) ? ' s' : '')}></i>`; })}
      <span>${g + 1}</span></div>`)}</div>
  </section>`;
}

function BeatStudio({ toast, onJam }) {
  const hadDraft = useMemo(() => { try { return !!localStorage.getItem('ng-beat-draft'); } catch (e) { return false; } }, []);
  const [beat, setBeatS] = useState(() => { try { const d = JSON.parse(localStorage.getItem('ng-beat-draft')); if (d && d.pads) return grooveMigrate(d); } catch (e) {} return Groove.make({ genre: 'soul', variant: 'motown', seed: 4711 }); });
  const beatR = useRef(beat);
  // beatR är alltid det senaste kompet, så att uppspelningen hör ändringar direkt och Spela efter Överraska mig får det nya
  const setBeat = (fn) => { const nb = typeof fn === 'function' ? fn(beatR.current) : fn; beatR.current = nb; try { localStorage.setItem('ng-beat-draft', JSON.stringify(nb)); } catch (e) {} setBeatS(nb); };
  const [view, setView] = useState('pick');
  const [playing, setPlaying] = useState(false);
  const [bar, setBar] = useState(0);
  const [practice, setPractice] = useState(false);
  const [supGenre, setSupGenre] = useState('valfri');
  const [supTempo, setSupTempo] = useState(null);
  const [saved, setSaved] = useState(MY_BEATS);
  const [askDel, setAskDel] = useState(null);
  const [imp, setImp] = useState(''), [impErr, setImpErr] = useState(false);
  const [wav, setWav] = useState(null);
  const [sel, setSel] = useState('p1');
  const [barSel, setBarSel] = useState(null);
  const [smpRec, setSmpRec] = useState(null);
  const [recMode, setRecMode] = useState(false);
  const [flash, setFlash] = useState({});
  const run = useRef(null), root = useRef(null);
  useEffect(() => { loadBeatSamples(beat); engine.init(); engine.loadDrums(); return () => stop(); }, []);

  const stop = () => {
    const st = run.current; if (!st) return; run.current = null;
    st.stop(); engine.log = []; setPlaying(false); setBar(0);
  };
  const play = () => {
    stop(); engine.init();
    // låtvyns ackordruta (PlayAlong) följer engine.log, en post per åttondel
    const st = grooveStart(() => beatR.current, { onStep: (s, b, t) => { if (s % 2) return; engine.log.push({ t, step: s / 2, bar: b, sd: 30 / beatR.current.bpm }); if (engine.log.length > 40) engine.log.shift(); } });
    run.current = st; setPlaying(true); setBar(0);
  };
  // stegen som lyser: klassen sätts direkt i DOM, så att inte hela studion ritas om 16 gånger per takt
  useEffect(() => {
    if (!playing) return;
    let raf, last = -1, lastBar = -1;
    const mark = (s) => { const r = root.current; if (!r) return; r.querySelectorAll('.is-now').forEach((e) => e.classList.remove('is-now')); if (s >= 0) r.querySelectorAll('[data-st="' + s + '"]').forEach((e) => e.classList.add('is-now')); };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const st = run.current; if (!st || !engine.ctx) return;
      const now = engine.ctx.currentTime - engine.lat(); let m = null; for (const x of st.marks) if (x.t <= now) m = x;
      if (!m) return;
      if (m.step !== last || m.bar !== lastBar) { last = m.step; mark(m.step); }
      if (m.bar !== lastBar) { lastBar = m.bar; setBar(m.bar); }
    };
    loop();
    return () => { cancelAnimationFrame(raf); mark(-1); };
  }, [playing, view]);

  const G = bsGenre(beat), genres = useMemo(() => Groove.genres(), []);
  const gInfo = G ? genres.find((g) => g.id === beat.genre) : null;
  const restart = () => { if (run.current) play(); };
  const pickGenre = (id) => {
    const b = Groove.make({ genre: id }, beatR.current); setBeat(b); setBarSel(null); setSel(b.pads[0] ? b.pads[0].id : 'bass');
    setView('play'); window.scrollTo({ top: 0 }); restart();
  };
  const surprise = () => {
    const b = Groove.surprise(supGenre, supTempo, beatR.current); setBeat(b); setBarSel(null); setSel(b.pads[0] ? b.pads[0].id : 'bass');
    if (view !== 'play') { setView('play'); window.scrollTo({ top: 0 }); }
    play();
  };
  const pickVariant = (vid) => {
    const b = beatR.current, V = gInfo && gInfo.variants.find((v) => v.id === vid); if (!V) return;
    const keep = b.bpm >= V.bpm[0] && b.bpm <= V.bpm[1] ? b.bpm : null;
    setBeat(Groove.make({ genre: b.genre, variant: vid, seed: b.seed, bpm: keep }, b));
  };
  const back = () => { stop(); setPractice(false); setView('pick'); window.scrollTo({ top: 0 }); };
  const openBeat = (b) => { const nb = grooveMigrate(JSON.parse(JSON.stringify(b))); setBeat(nb); loadBeatSamples(nb); setSel(nb.pads[0] ? nb.pads[0].id : 'bass'); setBarSel(null); setView('play'); window.scrollTo({ top: 0 }); restart(); };

  // spara, dela, importera och ljudfil
  const save = () => {
    const b = { ...beatR.current, name: (beatR.current.name || 'Mitt beat').trim() || 'Mitt beat' };
    setBeat(b); const list = Groove.save(b); setSaved(list);
    toast && toast({ x: '♪', t: 'Beatet är sparat', s: 'Det finns under Mina beats, och som kompband i låtvyn och i Jamma.' });
  };
  const remove = (id) => { if (askDel !== id) { setAskDel(id); return; } setSaved(Groove.remove(id)); setAskDel(null); };
  const code = bsCode(beat);
  const share = async () => {
    if (!code) return;
    const text = code;
    try {
      const P = NATIVE && window.Capacitor.Plugins;
      if (P && P.Share) { await P.Share.share({ title: beat.name, text, dialogTitle: 'Dela beatet' }); return; }
      if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: beat.name, text }); return; }
      await navigator.clipboard.writeText(text);
      toast && toast({ x: '✓', t: 'Koden är kopierad', s: text });
    } catch (e) { if (!/abort|cancel/i.test(String((e && (e.name + e.message)) || ''))) toast && toast({ x: '⚠️', t: 'Koden gick inte att dela', s: text }); }
  };
  const doImport = () => {
    const s = imp.trim().split(/\s+/).pop() || '', b = Groove.fromCode(s);
    if (!b) { setImpErr(true); return; }
    setImpErr(false); setImp(''); setBeat(b); setSel(b.pads[0] ? b.pads[0].id : 'bass'); setView('play'); window.scrollTo({ top: 0 });
  };
  const exportWav = async () => {
    if (wav === 'busy') return;
    setWav('busy');
    try {
      const b = beatR.current, n = beatChords(b).length, bars = Math.min(24, n * Math.max(1, Math.ceil(8 / n)));
      const blob = Groove.wav(await Groove.render(b, { bars }));
      const nm = (b.name || 'beat').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'beat';
      const ok = await saveFile(blob, nm + '.wav', b.name || 'Beat');
      setWav(ok ? 'done' : null); if (ok) setTimeout(() => setWav((w) => (w === 'done' ? null : w)), 2600);
    } catch (e) { setWav('err'); }
  };

  // ljud och reglage
  const preview = (fn) => { if (run.current) return; engine.init(); fn(engine.ctx.currentTime + 0.02); };
  const k0 = beatChords(beat)[0];
  const setComp = (id) => {
    setBeat((b) => ({ ...b, gtrTone: id, gtrMute: false })); engine.wantInst(id);
    engine.ready().then(() => preview((t) => { const fr = voicing(grBaseKey(k0) || 'C', false).frets; if (id === 'nylon') engine.strum(fr, t, 'D', { vel: 0.8 }); else if (id === 'ren' || id === 'crunch') engine.strumEl(fr, t, 'D', { vel: 0.8, tone: id }); else grComp(engine, id, 'D', t, 0.15, 6, k0, grChordInfo(k0), 0.8, {}, 0); }));
  };
  const setKeys = (id) => { setBeat((b) => ({ ...b, keysInst: id, keysMute: false })); engine.wantInst(id); engine.ready().then(() => preview((t) => grComp(engine, id, 'D', t, 0.15, 6, k0, grChordInfo(k0), 0.6, {}, 0))); };
  const setBassCh = (id) => { setBeat((b) => ({ ...b, bassCh: id, bassMute: false })); engine.wantInst(id); engine.ready().then(() => preview((t) => engine.bassAs(grChordInfo(k0).hz, t, 0.45, beat.bassVol ?? 0.9, id))); };
  const drumsOff = beat.pads.length > 0 && beat.pads.every((p) => p.mute);
  const setDrumLvl = (L) => setBeat((b) => { const o = b.drumLvl ?? 1; return { ...b, drumLvl: L, pads: b.pads.map((p) => ({ ...p, vol: Math.round(((p.vol ?? 0.85) * L) / o * 1000) / 1000 })) }; });
  const fillsOn = !!(beat.fills && beat.fills.length), fillMode = !fillsOn || beat.fillsMute || !beat.fillEvery ? 0 : beat.fillEvery <= 4 ? 4 : 8;
  const swMax = (beat.swingUnit || 16) === 8 ? 1.3 : 1.05;
  const tracks = [
    { id: 'drums', name: 'Trummor', off: drumsOff, lvl: beat.drumLvl ?? 1, max: 1.5, min: 0.1, set: setDrumLvl, tog: (on) => setBeat((b) => ({ ...b, pads: b.pads.map((p) => ({ ...p, mute: !on })) })) },
    { id: 'bass', name: 'Bas', off: !!beat.bassMute, lvl: beat.bassVol ?? 0.9, max: 1.2, min: 0, set: (v) => setBeat((b) => ({ ...b, bassVol: v })), tog: (on) => setBeat((b) => ({ ...b, bassMute: !on })) },
    { id: 'gtr', name: 'Komp', off: !!beat.gtrMute, lvl: beat.gtrVol ?? 0.7, max: 1.2, min: 0, set: (v) => setBeat((b) => ({ ...b, gtrVol: v })), tog: (on) => setBeat((b) => ({ ...b, gtrMute: !on })) },
    ...(beat.keys ? [{ id: 'keys', name: 'Klaviatur', off: !!beat.keysMute, lvl: beat.keysVol ?? 0.4, max: 1, min: 0, set: (v) => setBeat((b) => ({ ...b, keysVol: v })), tog: (on) => setBeat((b) => ({ ...b, keysMute: !on })) }] : []),
  ];

  // ackord, tonart och längd
  const chords = beatChords(beat);
  const setChords = (c) => setBeat((b) => ({ ...b, chords: c }));
  const known = useMemo(() => { try { return loadProg().chordsOk || []; } catch (e) { return []; } }, []);
  const palette = [...new Set([...known, ...chords, 'C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F'])].filter((k) => CHORD_DB[k]);
  const keys = []; for (let n = 0; n < 12; n++) { const t = chords.map((k) => bsTrans(k, n)); if (t.every(Boolean)) keys.push({ n, t, name: bsKeyName(t[0]) }); }
  const songs = useMemo(() => [...INITIAL_SONGS, ...loadCustom()].map((s) => ({ id: s.id || s.title, title: s.title, c: bsSongChords(s) })).filter((s) => s.c && s.title), []);
  const setLen = (n) => setChords(Array.from({ length: n }, (_, i) => chords[i % chords.length]));

  // stegsekvensern
  const rowsAll = [
    ...beat.pads.map((pd) => ({ key: pd.id, name: PAD_KINDS[pd.kind] ? PAD_KINDS[pd.kind].name.replace(/­/g, '') : pd.kind, cells: beat.rows[pd.id] || new Array(16).fill(0), mute: !!pd.mute, pad: pd })),
    { key: 'bass', name: 'Bas', cells: beat.bass || new Array(16).fill(''), mute: !!beat.bassMute },
    { key: 'gtr', name: 'Komp', cells: beat.gtr || new Array(16).fill(''), mute: !!beat.gtrMute },
    ...(beat.keys ? [{ key: 'keys', name: 'Klaviatur', cells: beat.keys, mute: !!beat.keysMute }] : []),
  ];
  const selRow = rowsAll.find((r) => r.key === sel) || rowsAll[0];
  const setPad = (id, ch) => setBeat((b) => ({ ...b, pads: b.pads.map((p) => (p.id === id ? { ...p, ...ch } : p)) }));
  const BASS_ORD = ['', 'R', '3', '5', '8'], COMP_ORD = ['', 'D', 'U', 'X', 'S'];
  const tapStep = (k) => {
    const r = selRow;
    if (r.key === 'bass') { setBeat((b) => ({ ...grTouch(b, 'bass'), bass: (b.bass || new Array(16).fill('')).map((v, j) => (j === k ? BASS_ORD[(BASS_ORD.indexOf(v) + 1) % BASS_ORD.length] : v)) })); return; }
    if (r.key === 'gtr' || r.key === 'keys') { const tk = r.key; setBeat((b) => { const g = b[tk] || new Array(16).fill(''); return { ...grTouch(b, tk), [tk]: g.map((v, j) => (j === k ? COMP_ORD[(Math.max(0, COMP_ORD.indexOf(v.toUpperCase())) + 1) % COMP_ORD.length] : v)) }; }); return; }
    const pd = r.pad; setBeat((b) => grRowEdit(b, pd.id, (b.rows[pd.id] || new Array(16).fill(0)).map((v, j) => (j === k ? [2, 0, 1][v] : v))));
    if (!run.current && !r.cells[k]) { engine.init(); playPad(pd, engine.ctx.currentTime + 0.005, 1); }
  };
  const stepTxt = (v) => (selRow.key === 'bass' ? v : selRow.key === 'gtr' || selRow.key === 'keys' ? ({ D: '↓', U: '↑', X: '×', S: 'S', K: 'k', B: 'B' }[String(v).toUpperCase()] || (v ? '·' : '')) : v === 1 ? '·' : '');
  const clearDrums = () => setBeat((b) => ({ ...b, rows: emptyRows(b.pads), vel: {}, prob: {}, bars: { ...(b.bars || {}), B: Object.fromEntries(Object.entries((b.bars && b.bars.B) || {}).filter(([k]) => ['bass', 'gtr', 'keys'].includes(k))) }, fillEvery: 0 }));

  // slå själv på trummorna, och spela in ett eget ljud
  const hitPad = (pd) => {
    engine.init(); const c = engine.ctx; playPad(pd, c.currentTime + 0.005, 1);
    setFlash((f) => ({ ...f, [pd.id]: Date.now() })); vib(8);
    const st = run.current;
    if (recMode && st && st.marks.length) {
      const m = st.marks.filter((x) => x.t <= c.currentTime).pop(); if (!m) return;
      const s = (m.step + Math.round((c.currentTime - m.t) / m.sd16) + 16) % 16;
      setBeat((b) => grRowEdit(b, pd.id, (b.rows[pd.id] || new Array(16).fill(0)).map((v, k) => (k === s ? 2 : v))));
    }
  };
  const recordSample = async (id) => {
    if (smpRec) { smpRec.stop(); return; }
    const m = new Mic();
    try { await m.start({ aec: false }); } catch (e) { toast && toast({ x: '🎙', t: 'Mikrofonen är blockerad', s: 'Tillåt mikrofonen för appen och försök igen.' }); return; }
    const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';
    const mr = new MediaRecorder(m.stream, mime ? { mimeType: mime } : undefined), chunks = [], at = Date.now();
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const ctl = { stop: () => { try { if (mr.state !== 'inactive') mr.stop(); } catch (e) {} } };
    mr.onstop = async () => {
      m.stop(); clearTimeout(ctl.to); setSmpRec(null);
      if (!chunks.length) return;
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), rid = 'smp-' + at, pd = beatR.current.pads.find((p) => p.id === id), old = pd && pd.rec;
      try {
        await RecDB.put({ id: rid, song: 'sample', title: 'Eget ljud', at, dur: (Date.now() - at) / 1000, blob });
        const buf = await loadSample(rid);
        if (old && !MY_BEATS.some((b) => b.pads.some((p) => p.rec === old))) { RecDB.del(old).catch(() => {}); delete SMP_BUF[old]; }
        setPad(id, { kind: 'sample', rec: rid });
        if (buf) engine.sampleHit(buf, engine.ctx.currentTime + 0.02, 1);
      } catch (e) { toast && toast({ x: '⚠️', t: 'Ljudet gick inte att spara' }); }
    };
    mr.start(); ctl.to = setTimeout(ctl.stop, 3000); setSmpRec(ctl);
  };

  const easy = (() => { try { return localStorage.getItem('ng-easy') === '1'; } catch (e) { return false; } })();
  const paBars = useMemo(() => chords.map((k) => mkBar(k, G ? G.name : 'Beatet')), [chords.join(' '), G && G.name]);
  const togglePractice = () => { const on = !practice; setPractice(on); if (on && !run.current) play(); };

  // ---------------------------------------------------------------- välj stil
  if (view === 'pick') return html`<div className="bsx bsx-pick" ref=${root}>
    ${hadDraft ? html`<button type="button" className="bsx-resume" onClick=${() => setView('play')}>
      <span><span className="bsx-k">Fortsätt med</span><b>${beat.name || 'Mitt beat'}</b></span><span className="bsx-arrow" aria-hidden="true">›</span></button>` : null}
    <section className="bsx-sup" aria-label="Överraska mig">
      <button type="button" className="bsx-supbtn" onClick=${surprise}>${BS_DICE}Överraska mig</button>
      <div className="bsx-supopts">
        <label className="bsx-field"><span className="bsx-k">Stil</span>
          <select className="bs-select" value=${supGenre} onChange=${(e) => setSupGenre(e.target.value)}><option value="valfri">Valfri</option>${genres.map((g) => html`<option key=${g.id} value=${g.id}>${g.name}</option>`)}</select></label>
        <div className="seg" role="group" aria-label="Tempo">${Object.entries(Groove.tempi()).map(([id, [lo, hi, l]]) => html`<button key=${id} aria-pressed=${supTempo === id} onClick=${() => setSupTempo(supTempo === id ? null : id)} title=${lo + '–' + hi + ' BPM'}>${l}</button>`)}</div>
      </div>
    </section>
    <section className="bsx-sec" aria-labelledby="bsx-gh">
      <h3 id="bsx-gh" className="bsx-h3">Välj stil</h3>
      <ul className="bsx-genres">${genres.map((g) => { const mini = bsMini(g.id); return html`<li key=${g.id}><button type="button" className=${'bsx-g' + (beat.genre === g.id && hadDraft ? ' on' : '')} onClick=${() => pickGenre(g.id)}>
        <span className="bsx-mini" aria-hidden="true">${mini.map((row, ri) => html`<span key=${ri} className="bsx-mrow">${[0, 1, 2, 3].map((q) => html`<span key=${q}>${[0, 1, 2, 3].map((j) => { const v = row[q * 4 + j]; return html`<i key=${j} style=${{ opacity: v ? 0.25 + v * 0.75 : 0.08 }}></i>`; })}</span>`)}</span>`)}</span>
        <b>${g.name}</b><span>${GENRE_SHORT[g.id] || ''}</span><small>${g.bpm[0] + '–' + g.bpm[1] + ' BPM'}</small></button></li>`; })}</ul>
    </section>
    <div className="band-div" aria-hidden="true"></div>
    <section className="bsx-sec bsx-minesec" aria-labelledby="bsx-mh">
      <h3 id="bsx-mh" className="bsx-h3">Mina beats</h3>
      ${saved.length ? html`<ul className="bsx-mine">${saved.map((b) => { const g = bsGenre(b); return html`<li key=${b.id}>
        <button type="button" className="bsx-mopen" onClick=${() => openBeat(b)}><b>${b.name}</b><span>${g ? g.name : 'Eget'}${' · ' + b.bpm + ' BPM'}</span></button>
        <button type="button" className=${'bsx-del' + (askDel === b.id ? ' ask' : '')} aria-label=${'Ta bort ' + b.name} onClick=${() => remove(b.id)} onBlur=${() => askDel === b.id && setTimeout(() => setAskDel(null), 200)}>${askDel === b.id ? 'Ta bort' : '×'}</button></li>`; })}</ul>`
        : html`<p className="bsx-empty">Spara ett beat så hamnar det här. Sparade beats kan också väljas som kompband i låtvyn.</p>`}
      <form className="bsx-imp" onSubmit=${(e) => { e.preventDefault(); doImport(); }}>
        <label className="bsx-k" htmlFor="bsx-code">Öppna med en kod</label>
        <div className="bsx-namerow"><input id="bsx-code" className="bsx-in" type="text" autoComplete="off" autoCapitalize="off" spellCheck="false" placeholder="reggae.onedrop.74.k3x9q" value=${imp} onInput=${(e) => { setImp(e.target.value); setImpErr(false); }} onChange=${() => {}} aria-invalid=${impErr} aria-describedby=${impErr ? 'bsx-imperr' : null} />
          <button type="submit" className="bsx-btn" disabled=${!imp.trim()}>Öppna</button></div>
        ${impErr ? html`<p id="bsx-imperr" className="bsx-err" role="alert">Koden känns inte igen. Den ska se ut som reggae.onedrop.74.k3x9q.</p>` : null}
      </form>
    </section>
  </div>`;

  // ---------------------------------------------------------------- spelvyn
  const sw = Math.round(50 + ((beat.swing || 0) * 50) / 3);
  return html`<div className="bsx bsx-play" ref=${root}>
    <div className="bsx-main">
      <header className="bsx-head">
        <button type="button" className="sub-back" onClick=${back}>${BACK_ICON}Stilar</button>
        <div className="bsx-title"><h2>${G ? G.name : beat.name || 'Mitt beat'}</h2>${G ? html`<span>${GENRE_SHORT[beat.genre]}</span>` : null}</div>
        ${gInfo && gInfo.variants.length > 1 ? html`<div className="bsx-chips" role="group" aria-label="Variant">${gInfo.variants.map((v) => html`<button key=${v.id} type="button" className=${'chip' + (beat.variant === v.id ? ' on' : '')} aria-pressed=${beat.variant === v.id} onClick=${() => pickVariant(v.id)}>${v.name}</button>`)}</div>` : null}
      </header>
      ${practice ? html`<div className="bsx-pa"><${PlayAlong} bars=${paBars} startBar=${0} playing=${playing} easy=${easy} />
        <label className="sw-row"><input type="checkbox" checked=${!beat.gtrMute} onChange=${(e) => setBeat((b) => ({ ...b, gtrMute: !e.target.checked }))} />Appens komp spelar med</label></div>`
      : html`<${BsLive} beat=${beat} bar=${bar} playing=${playing} />`}
      <div className="bsx-transport">
        <button type="button" className=${'play' + (playing ? ' stop' : '')} onClick=${() => (playing ? stop() : play())}>${playing ? I.stop : I.play}${playing ? 'Stoppa' : 'Spela'}</button>
        <${Bpm} value=${beat.bpm} set=${(v) => setBeat((b) => ({ ...b, bpm: v }))} min=${50} max=${200} />
      </div>
      <div className="bsx-acts">
        <button type="button" className="bsx-btn" onClick=${surprise}>${BS_DICE}Överraska mig</button>
        <button type="button" className="bsx-btn" aria-pressed=${practice} onClick=${togglePractice}>${practice ? 'Visa takten' : 'Spela gitarr till det här'}</button>
      </div>
    </div>

    <div className="bsx-side">
      <section className="bsx-sec" aria-labelledby="bsx-kh">
        <h3 id="bsx-kh" className="bsx-h3">Känsla</h3>
        <label className="bsx-sl"><span>Gung</span><input type="range" min="0" max=${swMax} step="0.01" value=${beat.swing || 0} onInput=${(e) => setBeat((b) => ({ ...b, swing: +e.target.value }))} onChange=${() => {}} /><output>${sw + ' %'}</output></label>
        <label className="bsx-sl"><span>Känsla</span><input type="range" min="0" max="1" step="0.01" value=${beat.human ?? 0.3} onInput=${(e) => setBeat((b) => ({ ...b, human: +e.target.value }))} onChange=${() => {}} /><output>${bsFeel(beat.human ?? 0.3)}</output></label>
        ${fillsOn ? html`<div className="bsx-sl"><span>Fills</span><div className="seg" role="group" aria-label="Fills">${[[0, 'Av'], [8, 'Ibland'], [4, 'Ofta']].map(([n, l]) => html`<button key=${n} aria-pressed=${fillMode === n} onClick=${() => setBeat((b) => ({ ...b, fillEvery: n, fillsMute: !n }))}>${l}</button>`)}</div></div>` : null}
      </section>

      <section className="bsx-sec" aria-labelledby="bsx-lh">
        <h3 id="bsx-lh" className="bsx-h3">Ljud</h3>
        <div className="bsx-inst"><span className="bsx-k">Komp</span><div className="seg" role="group" aria-label="Komp">${COMP_INST.map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.gtrTone || 'nylon') === id} onClick=${() => setComp(id)}>${l}</button>`)}</div></div>
        <div className="bsx-inst"><span className="bsx-k">Bas</span><div className="seg" role="group" aria-label="Bas">${BASS_CH.map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.bassCh || 'rund') === id} onClick=${() => setBassCh(id)}>${l}</button>`)}</div></div>
        ${beat.keys ? html`<div className="bsx-inst"><span className="bsx-k">Klaviatur</span><div className="seg" role="group" aria-label="Klaviatur">${KEYS_INST.map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.keysInst || 'orgel') === id} onClick=${() => setKeys(id)}>${l}</button>`)}</div></div>` : null}
      </section>

      <section className="bsx-sec" aria-labelledby="bsx-th">
        <h3 id="bsx-th" className="bsx-h3">Spår</h3>
        <ul className="bsx-tracks">${tracks.map((t) => html`<li key=${t.id} className=${'bsx-tr' + (t.off ? ' off' : '')}>
          <label className="sw-row"><input type="checkbox" checked=${!t.off} onChange=${(e) => t.tog(e.target.checked)} />${t.name}</label>
          <input type="range" aria-label=${'Nivå, ' + t.name} min=${t.min} max=${t.max} step="0.01" value=${t.lvl} onInput=${(e) => t.set(+e.target.value)} onChange=${() => {}} /></li>`)}</ul>
      </section>

      <div className="band-div" aria-hidden="true"></div>

      <section className="bsx-sec" aria-labelledby="bsx-sh">
        <h3 id="bsx-sh" className="bsx-h3">Spara och dela</h3>
        <form className="bsx-namerow" onSubmit=${(e) => { e.preventDefault(); save(); }}>
          <input className="bsx-in" type="text" aria-label="Namn på beatet" value=${beat.name || ''} onInput=${(e) => setBeat((b) => ({ ...b, name: e.target.value }))} onChange=${() => {}} />
          <button type="submit" className="bsx-btn main">Spara</button>
        </form>
        <div className="bsx-acts">
          ${code ? html`<button type="button" className="bsx-btn" onClick=${share}>Dela koden</button>` : null}
          <button type="button" className="bsx-btn" onClick=${exportWav} disabled=${wav === 'busy'} aria-live="polite">${wav === 'busy' ? 'Gör ljudfilen …' : wav === 'done' ? '✓ Ljudfilen är sparad' : wav === 'err' ? 'Försök igen: spara som ljudfil' : 'Spara som ljudfil'}</button>
          ${onJam ? html`<button type="button" className="bsx-btn" onClick=${() => { stop(); const kn = MY_BEATS.some((x) => x.id === beat.id); try { localStorage.setItem('ng-jam-comp', kn ? beat.id : 'draft'); } catch (e) {} onJam(); }}>Jamma och spela in</button>` : null}
        </div>
        ${code ? html`<p className="bsx-code"><span>Kod </span><b>${code}</b><span className="bsx-note"> ger samma grundbeat igen, utan egna ändringar i Avancerat.</span></p>` : null}
      </section>

      <details className="more bsx-adv">
        <summary>Avancerat: ackord, längd och trummor</summary>
        <div className="bsx-advin">
          <section className="bsx-sec" aria-label="Ackord">
            <span className="bsx-k">Ackord, en takt var</span>
            <div className="bsx-prog" role="group" aria-label="Ackordschema">${chords.map((k, i) => html`<button key=${i} type="button" className="bsx-pc" aria-pressed=${barSel === i} onClick=${() => setBarSel(barSel === i ? null : i)}><small>${i + 1}</small>${CHORD_DB[k] ? CHORD_DB[k].name : k}</button>`)}</div>
            ${barSel != null && barSel < chords.length ? html`<div className="bsx-palette" role="group" aria-label=${'Ackord i takt ' + (barSel + 1)}>${palette.map((k) => html`<button key=${k} type="button" className=${'chip' + (chords[barSel] === k ? ' on' : '')} onClick=${() => setChords(chords.map((c, i) => (i === barSel ? k : c)))}>${CHORD_DB[k].name}</button>`)}</div>` : null}
            <div className="bsx-inst"><span className="bsx-k">Längd</span><div className="seg" role="group" aria-label="Längd i takter">${[2, 4, 8, 12].map((n) => html`<button key=${n} aria-pressed=${chords.length === n} onClick=${() => { setLen(n); setBarSel(null); }}>${n + ' takter'}</button>`)}</div></div>
            ${keys.length > 1 ? html`<div className="bsx-inst"><span className="bsx-k">Tonart</span><div className="bsx-chips" role="group" aria-label="Tonart">${keys.map((o) => html`<button key=${o.n} type="button" className=${'chip' + (o.n === 0 ? ' on' : '')} aria-pressed=${o.n === 0} onClick=${() => o.n && setChords(o.t)}>${o.name}</button>`)}</div></div>` : null}
            ${songs.length ? html`<label className="bsx-inst"><span className="bsx-k">Ackord från en låt</span>
              <select className="bs-select" value="" onChange=${(e) => { const s = songs.find((x) => x.id === e.target.value); if (s) { setChords(s.c.slice()); setBarSel(null); } }}><option value="">Välj en låt …</option>${songs.map((s) => html`<option key=${s.id} value=${s.id}>${s.title + ' · ' + s.c.map((k) => CHORD_DB[k].name).join(' ')}</option>`)}</select></label>` : null}
          </section>

          <section className="bsx-sec" aria-label="Stegsekvensern">
            <span className="bsx-k">Trummor, bas och komp</span>
            <div className="bsx-ov">${rowsAll.map((r) => html`<button key=${r.key} type="button" className=${'bsx-orow' + (sel === r.key ? ' sel' : '') + (r.mute ? ' off' : '')} aria-pressed=${sel === r.key} onClick=${() => { setSel(r.key); if (r.pad && !run.current) { engine.init(); playPad(r.pad, engine.ctx.currentTime + 0.005, 1); } }}>
              <span className="bsx-oname">${r.name}</span><span className="bsx-ocells" aria-hidden="true">${r.cells.map((v, k) => html`<i key=${k} data-st=${k} className=${(v ? 'on' : '') + (v === 1 ? ' gh' : '') + (k % 4 === 0 ? ' b' : '')}></i>`)}</span></button>`)}</div>
            <div className="bsx-ed">
              <div className="bsx-edh"><b>${selRow.name}</b><span>${selRow.key === 'bass' ? 'R grundton · 3 ters · 5 kvint · 8 oktav' : selRow.key === 'gtr' || selRow.key === 'keys' ? '↓ ner · ↑ upp · × dämpat · S skank' : 'Tryck en gång för slag, två för svagt slag, tre för tyst'}</span></div>
              <div className="bsx-cells">${[0, 1, 2, 3].map((g) => html`<div key=${g} className="bsx-cg">${[0, 1, 2, 3].map((j) => { const k = g * 4 + j, v = selRow.cells[k]; return html`<div key=${k} className="bsx-cc">
                <button type="button" data-st=${k} className=${'bsx-c' + (v ? ' on' : '') + (v === 1 ? ' gh' : '')} aria-pressed=${!!v} aria-label=${selRow.name + ', slag ' + BS_LBL[k] + ', ruta ' + (k + 1)} onClick=${() => tapStep(k)}>${stepTxt(v)}</button>
                <span className=${j === 0 ? 'b' : ''}>${BS_LBL[k]}</span></div>`; })}</div>`)}</div>
              ${selRow.pad ? html`<div className="bsx-padopt">
                ${PAD_KINDS[selRow.pad.kind] && PAD_KINDS[selRow.pad.kind].ch ? html`<div className="seg" role="group" aria-label="Hur det låter">${PAD_KINDS[selRow.pad.kind].ch.map(([id, l]) => html`<button key=${id} aria-pressed=${selRow.pad.ch === id} onClick=${() => { setPad(selRow.pad.id, { ch: id }); engine.wantDrum(selRow.pad.kind, id); engine.ready().then(() => preview((t) => engine.drum(selRow.pad.kind, t, selRow.pad.vol ?? 0.85, id, beat.kit || 'riktig', 0.85))); }}>${l}</button>`)}</div>` : null}
                <label className="bsx-sl"><span>Volym</span><input type="range" min="0" max="1.2" step="0.01" value=${selRow.pad.vol ?? 0.85} onInput=${(e) => setPad(selRow.pad.id, { vol: +e.target.value })} onChange=${() => {}} /><output>${Math.round((selRow.pad.vol ?? 0.85) * 100)}</output></label>
                <label className="sw-row"><input type="checkbox" checked=${!selRow.pad.mute} onChange=${(e) => setPad(selRow.pad.id, { mute: !e.target.checked })} />Spelar</label>
                <label className="bsx-inst"><span className="bsx-k">Byt ljud</span><select className="bs-select" value=${selRow.pad.kind} onChange=${(e) => setPad(selRow.pad.id, { kind: e.target.value, ch: ((PAD_KINDS[e.target.value].ch || [[]])[0] || [])[0] || '' })}>${Object.entries(PAD_KINDS).map(([id, k]) => html`<option key=${id} value=${id}>${k.name.replace(/­/g, '')}</option>`)}</select></label>
                ${selRow.pad.kind === 'sample' ? html`<button type="button" className=${'bsx-btn' + (smpRec ? ' main' : '')} onClick=${() => recordSample(selRow.pad.id)}>${smpRec ? '■ Stoppa inspelningen' : selRow.pad.rec ? '● Spela in ett nytt ljud' : '● Spela in ett ljud (högst 3 sekunder)'}</button>` : null}
              </div>` : selRow.key === 'bass' ? html`<div className="seg" role="group" aria-label="Tonlängd">${[['kort', 'Korta toner'], ['lang', 'Långa toner']].map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.bassLen || 'lang') === id} onClick=${() => setBeat((b) => ({ ...b, bassLen: id }))}>${l}</button>`)}</div>` : null}
            </div>
            <div className="bsx-acts">
              <div className="seg" role="group" aria-label="Trumset">${[['riktig', 'Riktiga trummor'], ['elektronisk', 'Elektroniska']].map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.kit || 'riktig') === id} onClick=${() => setBeat((b) => ({ ...b, kit: id }))}>${l}</button>`)}</div>
              <button type="button" className="bsx-btn" onClick=${clearDrums}>Rensa trummorna</button>
            </div>
          </section>

          <section className="bsx-sec" aria-label="Slå själv">
            <div className="bsx-inst"><span className="bsx-k">Slå själv på trummorna</span>
              <label className="sw-row"><input type="checkbox" checked=${recMode} onChange=${(e) => setRecMode(e.target.checked)} />Spela in i takten medan beatet spelar</label></div>
            <div className="bs-pads">${beat.pads.map((pd) => html`<button key=${pd.id} type="button" className="bs-pad" onPointerDown=${(e) => { e.preventDefault(); hitPad(pd); }} onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hitPad(pd); } }}>
              <span key=${flash[pd.id] || 0} className="bs-glow"></span><b>${PAD_KINDS[pd.kind] ? PAD_KINDS[pd.kind].name : pd.kind}</b></button>`)}</div>
          </section>
        </div>
      </details>
    </div>
  </div>`;
}
