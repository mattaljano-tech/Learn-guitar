/* ---------------------------------------------------------------- beatstudion */
// Beatstudion: en enkel beatmaker och sampler. 8 pads med trummor eller egna ljud, 16 rutor per takt och en bas som följer ackorden.
const PAD_KINDS = {
  kick: { name: 'Bas\u00adtrumma', ch: [['djup', 'Djup'], ['snartig', 'Snärtig'], ['tight', 'Tight'], ['lofi', 'Lo-fi']] },
  snare: { name: 'Virvel', ch: [['full', 'Full'], ['tight', 'Tight'], ['kant', 'Kantslag'], ['borste', 'Borste']] },
  b808: { name: '808-bas', ch: [['kort', 'Kort'], ['lang', 'Lång']] },
  rim: { name: 'Kant\u00adslag' },
  clap: { name: 'Hand\u00adklapp' },
  hat: { name: 'Hi-hat', ch: [['tight', 'Tight'], ['luftig', 'Luftig']] },
  ohat: { name: 'Öppen hi-hat', ch: [['tight', 'Kort'], ['luftig', 'Luftig']] },
  shaker: { name: 'Shaker' },
  cowbell: { name: 'Kos\u00adkälla' },
  tom: { name: 'Puka', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  conga: { name: 'Conga', ch: [['lag', 'Låg'], ['hog', 'Hög'], ['oppen', 'Öppen']] },
  bongo: { name: 'Bongo', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  tamb: { name: 'Tamburin' },
  ride: { name: 'Ride', ch: [['vanlig', 'Vanlig'], ['klocka', 'Klocka']] },
  crash: { name: 'Crash' },
  snap: { name: 'Finger\u00adknäpp' },
  wood: { name: 'Trä\u00adkloss', ch: [['lag', 'Låg'], ['hog', 'Hög']] },
  clave: { name: 'Clave' },
  sample: { name: 'Eget ljud' },
};
// vilket inspelat ljud varje trumma och karaktär använder; null = alltid elektronisk
const DRUM_FILES = {
  kick: { _: 'kick', djup: 'kick-deep', tight: 'kick-tight', snartig: 'kick', lofi: null }, snare: { _: 'snare', tight: 'snare-tight', kant: 'rim', borste: 'snare-brush' },
  rim: { _: 'rim' }, clap: { _: 'clap' }, hat: { _: 'hat', luftig: 'hat-semi' }, ohat: { _: 'ohat', tight: 'hat-semi' }, shaker: { _: 'shaker' },
  cowbell: { _: 'cowbell' }, tom: { _: 'tom-lo', hog: 'tom-hi' }, tamb: { _: 'tamb' }, ride: { _: 'ride', klocka: 'ride-bell' }, crash: { _: 'crash' }, wood: { _: 'wood-lo', hog: 'wood-hi' },
};
const DRUM_GAIN = { kick: 1.25, snare: 0.9, rim: 0.85, clap: 0.8, hat: 0.6, ohat: 0.55, shaker: 0.55, cowbell: 0.5, tom: 0.85, tamb: 0.55, ride: 0.5, crash: 0.55, wood: 0.6 };
const BASS_CH = [['akustisk', 'Akustisk'], ['mjuk', 'Mjuk'], ['rund', 'Rund'], ['dub', 'Dub'], ['snartig', 'Snärtig'], ['sub', 'Sub'], ['synt', 'Synt']];
const PAD_COLORS = ['#ff5c8a', '#ffb84d', '#ffd23f', '#2ee6b8', '#33d6ff', '#8a5cff', '#ff8a4c', '#e2e2ea'];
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
  return { id: 'b' + Date.now(), name: pr.name, bpm: pr.bpm, swing: pr.swing, pads, rows, bass: [...pr.bass].map((c) => (c === '.' ? '' : c)), bassCh: pr.bassCh, bassVol: 0.9, prog: 0, gtr: [...GTR_PATTERNS[gp][0]].map((c) => (c === '.' ? '' : c)), gtrVol: 0.7 };
}
let MY_BEATS = (() => { try { return JSON.parse(localStorage.getItem('ng-beats') || '[]'); } catch (e) { return []; } })();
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
  engine.drum(p.kind, t, vel * (p.vol ?? 0.85), p.ch || '');
}
// ett sextondelssteg: trummor från padsen och basen på ackordets grundton, kvint eller oktav
const GTR_PATTERNS = {
  pop: ['D...D.U...U.D.U.', 'Pop/folk: ner, ner-upp, upp, ner-upp'], ballad: ['D.......D...D.U.', 'Ballad: lugna nedslag'],
  attondelar: ['D.U.D.U.D.U.D.U.', 'Åttondelar: ner-upp hela tiden'], reggae: ['....S.......S...', 'Reggae: skank på 2 och 4'],
  steppers: ['..S...S...S...S.', 'Reggae: skank på varje &'], bossa: ['D..U..D...U..D..', 'Bossa: synkoperat'],
};
function beatStep(b, s, t, sd16, root, minor = false, key = null) {
  const gc = (b.gtr || [])[s];
  if (gc && key && !b.gtrMute && CHORD_DB[key]) {
    const fr = voicing(key, false).frets, gv = b.gtrVol ?? 0.7, el = b.gtrTone === 'ren' || b.gtrTone === 'crunch', tone = b.gtrTone;
    if (el) {
      if (gc === 'D') engine.strumEl(fr, t, 'D', { vel: gv * (s % 4 === 0 ? 1 : 0.85), tone });
      else if (gc === 'U') engine.strumEl(fr, t, 'U', { vel: gv * 0.8, tone });
      else if (gc === 'X') { engine.strumEl(fr, t, 'D', { vel: gv * 0.5, dur: 0.035, stagger: 0.005, tone }); engine.noiseHit(t, { freq: 1100, q: 0.8, vel: 0.25, decay: 0.02, dest: engine.bus.g }); }
      else if (gc === 'S') engine.strumEl(fr, t, 'D', { vel: gv * 1.1, strings: [2, 3, 4, 5], dur: 0.09, stagger: 0.006, tone });
    } else if (gc === 'D') engine.strum(fr, t, 'D', { vel: gv * (s % 4 === 0 ? 1 : 0.85) });
    else if (gc === 'U') engine.strum(fr, t, 'U', { vel: gv * 0.8 });
    else if (gc === 'X') engine.chuck(fr, t);
    else if (gc === 'S') engine.chop(fr, t, { vel: gv });
  }
  const h = b.human || 0, wob = () => (h ? (Math.random() - 0.5) * 0.024 * h : 0);
  for (const p of b.pads) { const v = (b.rows[p.id] || [])[s]; if (v && !p.mute) playPad(p, t + wob(), (v === 1 ? 0.4 : 1) * (1 - h * 0.3 * Math.random())); }
  const c = b.bass[s];
  if (c && root && !b.bassMute && !b.bassOff) {
    let n = 1; while (n < 4 && s + n < 16 && !b.bass[s + n]) n++;
    const len = b.bassLen === 'kort' ? Math.min(n, 2) * sd16 * 0.7 : n * sd16 * 0.92;
    engine.bassAs(root * ({ R: 1, 3: minor ? 1.1892 : 1.2599, 5: 1.4983, 8: 2 }[c] || 1), t, len, b.bassVol ?? 0.9, b.bassCh);
  }
}

// Tips i Beatstudion: var ett ljud brukar ligga i takten, för pop/rock och för reggae. Rutorna räknas 1 e & a 2 e & a …
const BEAT_TIPS = {
  kick: { pop: [[0, 8], 'Bastrumman är hjärtslaget. Lägg den på 1 och 3, alltså första rutan i första och tredje gruppen.'], reggae: [[8], 'I reggae (one drop) slår bastrumman bara på 3. Det är det som ger reggaen dess gung.'] },
  snare: { pop: [[4, 12], 'Virveln svarar bastrumman på 2 och 4. Klappa händerna på 2 och 4 så hör du det.'], reggae: [[8], 'I reggae slår virveln eller kantslaget tillsammans med bastrumman på 3.'] },
  rim: { pop: [[4, 12], 'Kantslaget är en mjukare virvel, på 2 och 4.'], reggae: [[8], 'Kantslaget på 3, samtidigt som bastrumman, är klassisk reggae.'] },
  clap: { pop: [[4, 12], 'Handklappen hör hemma på 2 och 4, samma som virveln.'], reggae: [[8], 'I reggae passar en handklapp på 3.'] },
  hat: { pop: [[0, 2, 4, 6, 8, 10, 12, 14], 'Hi-hatten håller tempot jämnt. Lägg den på varje åttondel: alla siffror och alla &.'], reggae: [[2, 6, 10, 14], 'I reggae ligger hi-hatten gärna på baktakten, alltså &-rutorna mellan slagen.'] },
  ohat: { pop: [[14], 'En öppen hi-hat på sista & före nästa 1 ger ett lyft in i nästa takt.'], reggae: [[14], 'En öppen hi-hat på sista & före 1 ger ett luftigt lyft.'] },
  shaker: { pop: [[0, 2, 4, 6, 8, 10, 12, 14], 'Shakern fyller ut, gärna på varje åttondel som hi-hatten.'], reggae: [[2, 6, 10, 14], 'Shakern på &-rutorna förstärker reggaens baktakt.'] },
  cowbell: { pop: [[0, 6, 12], 'Koskällan låter bäst sparsamt, på 1 och ett par ställen till.'], reggae: [[2, 10], 'Koskällan sparsamt, på ett par &-rutor.'] },
  tom: { pop: [[12, 13, 14, 15], 'Pukor passar som en liten upptakt i slutet av takten, på 4 e & a.'], reggae: [[12, 14], 'Pukor i slutet av takten leder in i nästa.'] },
  b808: { pop: [[0, 10], '808-basen är en djup, lång bastrumma. Lägg den på 1 och gärna en till strax efter 3.'], reggae: [[0, 8], '808 på 1 och 3 ger tungt dubtryck.'] },
  conga: { pop: [[6, 10, 14], 'Congan gungar bäst mellan slagen, på &-rutorna.'], reggae: [[2, 6, 10, 14], 'Conga på baktakten, &-rutorna, passar reggae.'] },
  bongo: { pop: [[2, 3, 10, 11], 'Bongon gillar snabba par: & och a efter ett slag.'], reggae: [[6, 14], 'Bongo sparsamt på ett par &-rutor.'] },
  tamb: { pop: [[4, 12], 'Tamburinen på 2 och 4 lyfter refrängen.'], reggae: [[2, 6, 10, 14], 'Tamburin på baktakten ger reggaekänsla.'] },
  ride: { pop: [[0, 2, 4, 6, 8, 10, 12, 14], 'Ride används som en lugnare hi-hat, på varje åttondel.'], reggae: [[2, 6, 10, 14], 'Ride på &-rutorna är ett mjukt alternativ till hi-hat.'] },
  crash: { pop: [[0], 'Crash bara på 1, och helst bara i början av en ny del.'], reggae: [[0], 'Crash sparsamt, på 1.'] },
  snap: { pop: [[4, 12], 'Fingerknäppet på 2 och 4 är mysigt i lugna låtar.'], reggae: [[8], 'Ett knäpp på 3 passar reggae.'] },
  wood: { pop: [[0, 3, 6, 10, 12], 'Träklossen låter bra i ett mönster som 1, a, &, & och 4.'], reggae: [[2, 10], 'Träkloss på ett par &-rutor.'] },
  clave: { pop: [[0, 3, 6, 10, 12], 'Clave-rytmen 3-2: 1, a, &, & och 4. Klassisk latinkänsla.'], reggae: [[0, 6, 12], 'Clave sparsamt i reggae.'] },
  sample: { pop: [[4, 12], 'Ett eget ljud fungerar ofta som virvel på 2 och 4.'], reggae: [[8], 'Prova ditt eget ljud på 3.'] },
  gtr: { pop: ['D...D.U...U.D.U.', 'Gitarren kompar ackorden. Folk-kompet passar nästan allt: ner på 1, ner-upp på 2, upp på &-et efter 3 och ner-upp på 4.'], reggae: ['....S.......S...', 'Reggaegitarr spelar bara korta, dämpade ackord (skank, S) på 2 och 4. Lämna resten tomt.'] },
  bass: { pop: ['R.......5...3...', 'Basen spelar grundtonen (R) på 1, där ackordet byts. På 3 passar kvinten (5), och tersen (3) på 4 leder vidare till nästa ackord.'], reggae: ['R.....5.R...8...', 'Reggaebas: grundton (R) på 1 och 3 och kvint (5) och oktav (8) emellan. Lämna gärna luft, tystnaden är en del av reggae.'] },
};
const REGGAE_PRESETS = ['One drop', 'Rockers', 'Steppers', 'Dub'];

// Överraska mig: ett nytt komp i ett tempo som går att spela gitarr till, med ljud som passar en nylongitarr
const SURPRISE_TEMPI = { lugnt: [62, 74, 'Lugnt'], mellan: [75, 90, 'Mellan'], snabbt: [91, 108, 'Lite snabbare'] };
function surpriseBeat(old, tempo = 'mellan') {
  const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)], some = (a, pr) => a.filter(() => R() < pr);
  const [lo, hi] = SURPRISE_TEMPI[tempo] || SURPRISE_TEMPI.mellan;
  const styles = tempo === 'lugnt' ? ['ballad', 'reggae', 'folk', 'bossa'] : tempo === 'mellan' ? ['pop', 'reggae', 'folk', 'bossa'] : ['pop', 'folk', 'bossa', 'reggae'];
  const style = pick(styles);
  // ett mjukt, akustiskt trumset som inte dränker gitarren
  const sample = old.pads.find((p) => p.kind === 'sample');
  const pads = [
    { id: 'p1', kind: 'kick', ch: pick(['djup', 'snartig']), vol: 0.8 }, { id: 'p2', kind: 'snare', ch: pick(['kant', 'borste', 'full', 'kant']), vol: 0.65 },
    { id: 'p3', kind: 'rim', vol: 0.65 }, { id: 'p4', kind: 'hat', ch: 'tight', vol: 0.45 }, { id: 'p5', kind: 'ohat', ch: 'tight', vol: 0.4 },
    { id: 'p6', kind: 'tamb', vol: 0.45 }, { id: 'p7', kind: 'shaker', vol: 0.55 }, sample ? { ...sample, id: 'p8' } : { id: 'p8', kind: 'sample', vol: 0.9, semi: 0, lenI: 0 },
  ];
  const rows = emptyRows(pads), id = (k) => pads.find((p) => p.kind === k).id, put = (k, steps, v = 2) => steps.forEach((x) => { const r = rows[id(k)]; if (!r[x] || v === 2) r[x] = v; });
  const e8 = [0, 2, 4, 6, 8, 10, 12, 14], off = [2, 6, 10, 14], odd16 = [1, 3, 5, 7, 9, 11, 13, 15], bass = new Array(16).fill('');
  let swing = 0, name = '', bassCh = pick(['akustisk', 'mjuk']), bassLen = 'kort';
  if (style === 'reggae') {
    name = 'Reggae'; swing = 0.1 + R() * 0.08; bassCh = pick(['dub', 'rund']); bassLen = 'lang';
    put('kick', pick([[8], [0, 8]])); put('rim', [8]); put('hat', off); put('hat', some(odd16, 0.15), 1); if (R() < 0.5) put('shaker', e8, 1); if (R() < 0.35) put('ohat', [14]);
    bass[0] = 'R'; [6, 8, 12].forEach((x) => { if (R() < 0.5) bass[x] = pick(['R', '5', '8']); });
  } else if (style === 'folk') {
    name = 'Folk'; swing = R() * 0.06;
    put('kick', [0, 8, ...some([10, 6], 0.35)]); put('snare', [4, 12]); put('shaker', e8); put('shaker', some(odd16, 0.25), 1); if (R() < 0.45) put('tamb', [4, 12]);
    Object.assign(bass, pick([{ 0: 'R', 8: '5' }, { 0: 'R', 6: '3', 8: '5' }, { 0: 'R', 8: '5', 12: '3' }, { 0: 'R', 4: '5', 8: 'R', 12: '5' }]));
  } else if (style === 'ballad') {
    name = 'Ballad'; swing = R() * 0.08;
    put('kick', [0, ...some([10, 6], 0.5)]); put('snare', [8]); put(R() < 0.5 ? 'hat' : 'shaker', e8, 1); put(R() < 0.5 ? 'hat' : 'shaker', [0, 4, 8, 12]);
    Object.assign(bass, pick([{ 0: 'R', 8: '5' }, { 0: 'R', 8: '3' }, { 0: 'R', 10: '5' }])); bassLen = 'lang';
  } else if (style === 'bossa') {
    name = 'Bossa'; swing = 0;
    put('kick', [0, 6, 8, 14]); put('rim', pick([[0, 6, 12], [3, 6, 10, 12], [0, 3, 6, 10, 12]])); put('shaker', [...Array(16).keys()], 1); put('shaker', [0, 4, 8, 12]);
    bass[0] = 'R'; bass[6] = '5'; bass[8] = 'R'; bass[14] = '5'; bassCh = pick(['akustisk', 'mjuk']);
  } else {
    name = 'Pop'; swing = R() * 0.05;
    put('kick', [0, 8, ...some([6, 10], 0.35)]); put('snare', [4, 12]); put('hat', e8); if (R() < 0.3) put('hat', some(odd16, 0.3), 1); if (R() < 0.35) put('ohat', [14]); if (R() < 0.35) put('tamb', [4, 12]);
    Object.assign(bass, pick([{ 0: 'R', 8: 'R' }, { 0: 'R', 8: '5' }, { 0: 'R', 6: 'R', 8: '5' }, { 0: 'R', 4: 'R', 8: '5', 12: '3' }, { 0: 'R', 8: '5', 14: '3' }]));
  }
  const gp = { reggae: R() < 0.7 ? 'reggae' : 'steppers', folk: 'pop', pop: R() < 0.6 ? 'pop' : 'attondelar', ballad: 'ballad', bossa: 'bossa' }[style] || 'pop';
  const gtr = [...GTR_PATTERNS[gp][0]].map((c) => (c === '.' ? '' : c));
  const bpm = lo + Math.round(R() * (hi - lo));
  const gtrTone = style === 'reggae' ? (R() < 0.7 ? 'ren' : 'nylon') : style === 'pop' ? (R() < 0.35 ? 'ren' : 'nylon') : 'nylon';
  return { ...old, gtr, gtrTone, gtrVol: 0.7, gtrMute: false, id: 'b' + Date.now(), name: name + ' ' + bpm, bpm, swing: Math.round(swing * 100) / 100, pads, rows, bass, bassCh, bassLen, bassVol: 0.75, bassMute: false, kit: 'riktig', human: Math.max(old.human || 0, 0.3) };
}

const minorOf = (k) => !!(CHORD_DB[k] && /^[A-G][#b]?m(?!aj)/.test(CHORD_DB[k].name));
// hämta ett komp: 'draft' = det som ligger i Beatstudion just nu, annars ett sparat
function getBeat(id) {
  if (!id) return null;
  if (id === 'draft') { try { const d = JSON.parse(localStorage.getItem('ng-beat-draft')); return d && d.pads ? d : beatFromPreset(BEAT_PRESETS[0]); } catch (e) { return beatFromPreset(BEAT_PRESETS[0]); } }
  return MY_BEATS.find((b) => b.id === id) || null;
}
// spela ett komp i loop i bakgrunden; t0 = när första slaget ligger (AudioContext-tid)
function playBeatLoop(beat, { gtr = false } = {}) {
  engine.stop(); engine.init(); engine.loadDrums(); loadBeatSamples(beat); engine.kit = beat.kit || 'riktig';
  const c = engine.ctx, b = gtr ? beat : { ...beat, gtrMute: true }, st = { next: c.currentTime + 0.12, step: 0, bar: 0 }; st.t0 = st.next;
  const tick = () => {
    while (st.next < c.currentTime + 0.12) {
      const sd16 = 60 / b.bpm / 4, prog = BEAT_PROGS[b.prog || 0], key = prog[st.bar % prog.length];
      beatStep(b, st.step, st.next + (st.step % 2 ? sd16 * (b.swing || 0) : 0), sd16, CHORD_DB[key].root, minorOf(key), key);
      st.next += sd16; if (++st.step === 16) { st.step = 0; st.bar++; }
    }
  };
  st.iv = setInterval(tick, 25); tick();
  return { stop: () => clearInterval(st.iv), t0: st.t0, bpm: b.bpm, name: beat.name };
}

function BeatStudio({ toast, onJam }) {
  const [beat, setBeatS] = useState(() => { try { const d = JSON.parse(localStorage.getItem('ng-beat-draft')); if (d && d.pads) return d; } catch (e) {} return beatFromPreset(BEAT_PRESETS[0]); });
  const beatR = useRef(beat);
  const setBeat = (fn) => setBeatS((old) => { const nb = typeof fn === 'function' ? fn(old) : fn; beatR.current = nb; try { localStorage.setItem('ng-beat-draft', JSON.stringify(nb)); } catch (e) {} return nb; });
  const [sel, setSel] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(-1);
  const [bar, setBar] = useState(0);
  const [recMode, setRecMode] = useState(false);
  const [saved, setSaved] = useState(MY_BEATS);
  const [smpRec, setSmpRec] = useState(null);
  const [flash, setFlash] = useState({});
  const [padMode, setPadMode] = useState('drums');
  const [toneInst, setToneInst] = useState('gitarr');
  const [tipStyle, setTipStyle] = useState(null);
  const [showHow, setShowHow] = useState(false);
  const [supTempo, setSupTempo] = useState('mellan');
  const [bsMode, setBsModeS] = useState(() => { try { return localStorage.getItem('ng-bs-mode') || 'snabbt'; } catch (e) { return 'snabbt'; } });
  const setBsMode = (m) => { setBsModeS(m); try { localStorage.setItem('ng-bs-mode', m); } catch (e) {} };
  const run = useRef(null);
  useEffect(() => { loadBeatSamples(beat); engine.init(); engine.loadDrums(); return () => stop(); }, []);
  useEffect(() => { engine.kit = beat.kit || 'riktig'; }, [beat.kit]);

  const stop = () => {
    const st = run.current; if (!st) return; run.current = null;
    clearInterval(st.iv); cancelAnimationFrame(st.raf); setPlaying(false); setCur(-1);
  };
  const play = () => {
    engine.stop(); engine.init(); stop();
    const c = engine.ctx, st = { next: c.currentTime + 0.06, step: 0, bar: 0, marks: [] }; run.current = st;
    const tick = () => {
      while (st.next < c.currentTime + 0.12) {
        const b = beatR.current, sd16 = 60 / b.bpm / 4, prog = BEAT_PROGS[b.prog || 0], key = prog[st.bar % prog.length];
        const t = st.next + (st.step % 2 ? sd16 * (b.swing || 0) : 0);
        beatStep(b, st.step, t, sd16, b.bassOff ? 0 : CHORD_DB[key].root, /^[A-G][#b]?m(?!aj)/.test(CHORD_DB[key].name), key);
        st.marks.push({ t: st.next, step: st.step, bar: st.bar, sd16 }); if (st.marks.length > 48) st.marks.shift();
        st.next += sd16; if (++st.step === 16) { st.step = 0; st.bar++; }
      }
    };
    st.iv = setInterval(tick, 25); tick();
    let last = -1;
    const draw = () => {
      st.raf = requestAnimationFrame(draw);
      const now = c.currentTime; let m = null; for (const x of st.marks) if (x.t <= now) m = x;
      if (m && m.step !== last) { last = m.step; setCur(m.step); setBar(m.bar); }
    };
    st.raf = requestAnimationFrame(draw);
    setPlaying(true);
  };

  const hitPad = (i) => {
    engine.init(); const p = beat.pads[i], c = engine.ctx;
    playPad(p, c.currentTime + 0.005, 1); setSel(i);
    setFlash((f) => ({ ...f, [p.id]: Date.now() }));
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
    // spela in i rutnätet: slaget hamnar på närmaste sextondel
    const st = run.current;
    if (recMode && st && st.marks.length) {
      const m = st.marks.filter((x) => x.t <= c.currentTime).pop(); if (!m) return;
      const s = (m.step + Math.round((c.currentTime - m.t) / m.sd16) + 16) % 16;
      setBeat((b) => ({ ...b, rows: { ...b.rows, [p.id]: b.rows[p.id].map((v, k) => (k === s ? 2 : v)) } }));
    }
  };
  const tapStep = (k) => {
    if (sel === 'gtr') { cycleGtr(k); return; }
    if (sel === 'bass') { const order = ['', 'R', '3', '5', '8']; setBeat((b) => ({ ...b, bass: b.bass.map((v, j) => (j === k ? order[(order.indexOf(v) + 1) % 5] : v)) })); return; }
    const p = beat.pads[sel];
    setBeat((b) => ({ ...b, rows: { ...b.rows, [p.id]: b.rows[p.id].map((v, j) => (j === k ? [2, 0, 1][v] : v)) } }));
    if (!playing && beat.rows[p.id][k] === 0) { engine.init(); playPad(p, engine.ctx.currentTime + 0.005, 1); }
  };
  const setPad = (i, ch) => setBeat((b) => ({ ...b, pads: b.pads.map((p, j) => (j === i ? { ...p, ...ch } : p)) }));
  const loadPreset = (i) => setBeat((b) => ({ ...beatFromPreset(BEAT_PRESETS[i], b.pads.map((p) => ({ ...p }))), prog: b.prog || 0 }));
  const clear = () => setBeat((b) => ({ ...b, rows: emptyRows(b.pads), bass: new Array(16).fill('') }));

  // spela in ett eget ljud till en pad
  const recordSample = async (i) => {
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
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), id = 'smp-' + at, old = beatR.current.pads[i].rec;
      try {
        await RecDB.put({ id, song: 'sample', title: 'Eget ljud', at, dur: (Date.now() - at) / 1000, blob });
        const buf = await loadSample(id);
        if (old && !MY_BEATS.some((b) => b.pads.some((p) => p.rec === old))) { RecDB.del(old).catch(() => {}); delete SMP_BUF[old]; }
        setPad(i, { kind: 'sample', rec: id });
        if (buf) engine.sampleHit(buf, engine.ctx.currentTime + 0.02, 1);
      } catch (e) { toast && toast({ x: '⚠️', t: 'Ljudet gick inte att spara' }); }
    };
    mr.start(); ctl.to = setTimeout(ctl.stop, 3000); setSmpRec(ctl);
  };

  const save = () => {
    const b = { ...beatR.current, name: (beatR.current.name || 'Mitt komp').trim() };
    const list = MY_BEATS.some((x) => x.id === b.id) ? MY_BEATS.map((x) => (x.id === b.id ? b : x)) : [...MY_BEATS, b];
    saveBeats(list); setSaved(list);
    toast && toast({ x: '♪', t: 'Kompet är sparat', s: 'Välj det under Låtar, i Mixer och känsla.' });
  };
  const open = (b) => { setBeat({ ...b, pads: b.pads.map((p) => ({ ...p })), rows: { ...b.rows }, bass: [...b.bass] }); loadBeatSamples(b); };
  const remove = (b) => { const list = MY_BEATS.filter((x) => x.id !== b.id); saveBeats(list); setSaved(list); };

  const p = sel === 'bass' || sel === 'gtr' ? null : beat.pads[sel], kind = p && PAD_KINDS[p.kind];
  const progK = BEAT_PROGS[beat.prog || 0], keyK = progK[0], keyName = CHORD_DB[keyK].name, minor = /^[A-G][#b]?m(?!aj)/.test(keyName);
  const keyPc = PC_OF[(/^[A-G][#b]?/.exec(keyName) || ['C'])[0]], keyHz = CHORD_DB[keyK].root;
  const scale = minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12];
  const flats = ['F', 'Dm', 'Gm', 'Cm', 'Bb', 'Eb'].includes(keyName);
  const NOTE_N = flats ? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] : ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const nowChord = playing ? progK[bar % progK.length] : keyK, nowPcs = chordPcs(nowChord, false);
  const hitTone = (i) => {
    engine.init(); const t = engine.ctx.currentTime + 0.005, f = keyHz * Math.pow(2, scale[i] / 12);
    if (toneInst === 'bas') engine.bassAs(f, t, 0.55, 1, beat.bassCh); else if (toneInst === 'el') engine.elNote(f * 2, t, { vel: 1, dur: 1.4 }, beat.gtrTone === 'crunch' ? 'crunch' : 'ren'); else engine.note(f * 2, t, { vel: 1, dur: 1.4 });
    setFlash((fl) => ({ ...fl, ['t' + i]: Date.now() }));
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  };
  const prog = BEAT_PROGS[beat.prog || 0], steps = sel === 'bass' ? beat.bass : sel === 'gtr' ? (beat.gtr || new Array(16).fill('')) : beat.rows[p.id];
  const stepLbl = (v) => (sel === 'bass' ? v : sel === 'gtr' ? ({ D: '↓', U: '↑', X: '×', S: 'S' }[v] || '') : v === 1 ? '·' : '');

  const genre = tipStyle || (REGGAE_PRESETS.includes(beat.name) || /^Reggae/.test(beat.name || '') ? 'reggae' : 'pop');
  const tipKind = sel === 'bass' ? 'bass' : sel === 'gtr' ? 'gtr' : p.kind, tip = (BEAT_TIPS[tipKind] || BEAT_TIPS.sample)[genre];
  const tipSteps = sel === 'bass' || sel === 'gtr' ? [...tip[0]].map((c, k) => (c === '.' ? -1 : k)).filter((k) => k >= 0) : tip[0];
  const applyTip = () => {
    if (sel === 'bass') { setBeat((b) => ({ ...b, bass: [...tip[0]].map((c) => (c === '.' ? '' : c)), bassMute: false })); return; }
    if (sel === 'gtr') { setBeat((b) => ({ ...b, gtr: [...tip[0]].map((c) => (c === '.' ? '' : c)), gtrMute: false })); return; }
    setBeat((b) => ({ ...b, rows: { ...b.rows, [p.id]: new Array(16).fill(0).map((_, k) => (tip[0].includes(k) ? 2 : 0)) } }));
    setPad(sel, { mute: false });
  };
  const LBL = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
  const gtrCells = beat.gtr || new Array(16).fill('');
  const rowsAll = [{ key: 'gtr', id: 'gtr', name: 'Gitarr', cells: gtrCells, col: '#d9a866', mute: !!beat.gtrMute }, ...beat.pads.map((pd, i) => ({ key: i, id: pd.id, name: PAD_KINDS[pd.kind].name, cells: beat.rows[pd.id], col: PAD_COLORS[i], mute: !!pd.mute })), { key: 'bass', id: 'bass', name: 'Bas', cells: beat.bass, col: 'var(--brass)', mute: !!beat.bassMute }];
  const selRow = rowsAll.find((r) => r.key === sel) || rowsAll[0];
  const toggleMute = (key) => (key === 'bass' ? setBeat((b) => ({ ...b, bassMute: !b.bassMute })) : key === 'gtr' ? setBeat((b) => ({ ...b, gtrMute: !b.gtrMute })) : setPad(key, { mute: !beat.pads[key].mute }));
  const GORD = ['', 'D', 'U', 'X', 'S'], cycleGtr = (k) => setBeat((b) => { const g = b.gtr || new Array(16).fill(''); return { ...b, gtr: g.map((v, j) => (j === k ? GORD[(GORD.indexOf(v) + 1) % 5] : v)) }; });
  const tapCell = (key, k) => { if (key !== sel) setSel(key); if (key === 'gtr') { cycleGtr(k); return; } if (key === 'bass') { const order = ['', 'R', '3', '5', '8']; setBeat((b) => ({ ...b, bass: b.bass.map((v, j) => (j === k ? order[(order.indexOf(v) + 1) % 5] : v)) })); return; } const pd = beat.pads[key]; setBeat((b) => ({ ...b, rows: { ...b.rows, [pd.id]: b.rows[pd.id].map((v, j) => (j === k ? [2, 0, 1][v] : v)) } })); if (!playing && !beat.rows[pd.id][k]) { engine.init(); playPad(pd, engine.ctx.currentTime + 0.005, 1); } };
  const pickSound = (key) => { setSel(key); if (key !== 'bass' && key !== 'gtr') { engine.init(); playPad(beat.pads[key], engine.ctx.currentTime + 0.005, 1); } };
  const MuteBtn = (r) => html`<button type="button" className=${'bs-mute' + (r.mute ? ' off' : '')} aria-pressed=${!r.mute} aria-label=${(r.mute ? 'Slå på ' : 'Stäng av ') + r.name} onClick=${() => toggleMute(r.key)}>${r.mute ? 'Av' : 'På'}</button>`;

  return html`<div className=${'bs' + (bsMode === 'snabbt' ? ' bs-quick' : '')}>
    <div className="bs-col">
    <div className="seg bs-modeseg" role="group" aria-label="Läge">${[['snabbt', 'Snabbt'], ['bygg', 'Bygg själv']].map(([id, l]) => html`<button key=${id} aria-pressed=${bsMode === id} onClick=${() => setBsMode(id)}>${l}</button>`)}</div>
    <section className="card bs-top">
      <div className="bs-transport">
        <button className=${'play' + (playing ? ' stop' : '')} onClick=${() => (playing ? stop() : play())}>${playing ? I.stop : I.play}${playing ? 'Stopp' : 'Spela'}</button>
        <div className="bs-tempo"><${Bpm} value=${beat.bpm} set=${(v) => setBeat((b) => ({ ...b, bpm: v }))} min=${50} max=${180} /></div>
      </div>
      <details className="more bs-feel"><summary>Känsla: trumset, gung och mänskligt</summary><div className="bs-feel-in">
      <div className="bs-line"><span className="label" style=${{ margin: 0 }}>Trumset</span>
        <div className="seg" role="group" aria-label="Trumset">${[['riktig', 'Riktiga trummor'], ['elektronisk', 'Elektroniska']].map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.kit || 'riktig') === id} onClick=${() => setBeat((b) => ({ ...b, kit: id }))}>${l}</button>`)}</div></div>
      <label className="slider bs-swing"><span>Gung</span><input type="range" min="0" max="0.35" step="0.01" value=${beat.swing || 0} onInput=${(e) => setBeat((b) => ({ ...b, swing: +e.target.value }))} onChange=${() => {}} /><span>${Math.round((beat.swing || 0) / 0.35 * 100)}</span></label>
      <label className="slider bs-swing" title="Gör slagen lite ojämna i tid och styrka, som en riktig trummis"><span>Mänskligt</span><input type="range" min="0" max="1" step="0.01" value=${beat.human || 0} onInput=${(e) => setBeat((b) => ({ ...b, human: +e.target.value }))} onChange=${() => {}} /><span>${Math.round((beat.human || 0) * 100)}</span></label>
      </div></details>
      <div className="bs-surprise">
        <div className="bs-line" style=${{ flexWrap: 'wrap' }}>
          <div className="seg" role="group" aria-label="Tempo för Överraska mig">${Object.entries(SURPRISE_TEMPI).map(([id, [lo, hi, l]]) => html`<button key=${id} aria-pressed=${supTempo === id} onClick=${() => setSupTempo(id)} title=${lo + '–' + hi + ' BPM'}>${l}</button>`)}</div>
          <button className="btn primary" onClick=${() => { setBeat((b) => surpriseBeat(b, supTempo)); setTipStyle(null); }}>✦ Överraska mig</button>
        </div>
        <small className="muted">${SURPRISE_TEMPI[supTempo][0]}–${SURPRISE_TEMPI[supTempo][1]} BPM, med mjuka akustiska trummor som passar nylongitarr.</small>
      </div>
      <div className="label">Eller ta ett färdigt komp</div>
      <div className="bs-presets" role="group" aria-label="Färdiga komp">${BEAT_PRESETS.map((pr, i) => html`<button key=${pr.name} className=${'chip' + (beat.name === pr.name ? ' on' : '')} onClick=${() => loadPreset(i)}>${pr.name}</button>`)}</div>
    </section>

    <section className="card bs-card">
      <div className="bs-h"><b>1</b>Välj ljud</div>
      <div className="bs-presets" role="group" aria-label="Ljud">${rowsAll.map((r) => html`<button key=${r.id} type="button" className=${'chip bs-snd' + (sel === r.key ? ' on' : '') + (r.mute ? ' bs-muted' : '')} style=${{ '--pc': r.col }} onClick=${() => pickSound(r.key)}><i className="bs-dot"></i>${r.name}</button>`)}</div>
      ${sel === 'gtr' ? html`<div className="bs-opts">
        <div className="seg" role="group" aria-label="Gitarrljud">${[['nylon', 'Nylon'], ['ren', 'Elgitarr ren'], ['crunch', 'Elgitarr crunch']].map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.gtrTone || 'nylon') === id} onClick=${() => { setBeat((b) => ({ ...b, gtrTone: id })); engine.init(); const fr = voicing(BEAT_PROGS[beat.prog || 0][0], false).frets; if (id === 'nylon') engine.strum(fr, engine.ctx.currentTime + 0.02, 'D', { vel: 0.8 }); else engine.strumEl(fr, engine.ctx.currentTime + 0.02, 'D', { vel: 0.8, tone: id }); }}>${l}</button>`)}</div>
        <div className="label">Färdiga gitarrkomp</div>
        <div className="bs-presets">${Object.entries(GTR_PATTERNS).map(([id, [pat, l]]) => html`<button key=${id} className="chip" onClick=${() => setBeat((b) => ({ ...b, gtr: [...pat].map((c) => (c === '.' ? '' : c)), gtrMute: false }))}>${l}</button>`)}</div>
        <div className="label">Ackord, en takt var</div>
        <div className="bs-presets">${BEAT_PROGS.map((pg, i) => html`<button key=${i} className=${'chip' + ((beat.prog || 0) === i ? ' on' : '')} onClick=${() => setBeat((b) => ({ ...b, prog: i }))}>${pg.map((k) => CHORD_DB[k].name).join(' ')}</button>`)}</div>
        <div className="bs-line"><label className="slider"><span>Volym</span><input type="range" min="0" max="1.2" step="0.01" value=${beat.gtrVol ?? 0.7} onInput=${(e) => setBeat((b) => ({ ...b, gtrVol: +e.target.value }))} onChange=${() => {}} /><span>${Math.round((beat.gtrVol ?? 0.7) * 100)}</span></label>${MuteBtn(selRow)}</div>
      </div>` : sel === 'bass' ? html`<div className="bs-opts">
        <div className="bs-presets" role="group" aria-label="Basljud">${BASS_CH.map(([id, l]) => html`<button key=${id} className=${'chip' + (beat.bassCh === id ? ' on' : '')} onClick=${() => { setBeat((b) => ({ ...b, bassCh: id })); engine.init(); engine.bassAs(CHORD_DB[(BEAT_PROGS[beat.prog || 0])[0]].root, engine.ctx.currentTime + 0.01, 0.4, beat.bassVol ?? 0.9, id); }}>${l}</button>`)}</div>
        <div className="seg" role="group" aria-label="Tonlängd">${[['kort', 'Korta toner'], ['lang', 'Långa toner']].map(([id, l]) => html`<button key=${id} aria-pressed=${(beat.bassLen || 'lang') === id} onClick=${() => setBeat((b) => ({ ...b, bassLen: id }))}>${l}</button>`)}</div>
        <div className="label">Ackord, en takt var</div>
        <div className="bs-presets">${BEAT_PROGS.map((pg, i) => html`<button key=${i} className=${'chip' + ((beat.prog || 0) === i ? ' on' : '')} onClick=${() => setBeat((b) => ({ ...b, prog: i }))}>${pg.map((k) => CHORD_DB[k].name).join(' ')}</button>`)}</div>
        <div className="bs-line"><label className="slider"><span>Volym</span><input type="range" min="0" max="1.2" step="0.01" value=${beat.bassVol ?? 0.9} onInput=${(e) => setBeat((b) => ({ ...b, bassVol: +e.target.value }))} onChange=${() => {}} /><span>${Math.round((beat.bassVol ?? 0.9) * 100)}</span></label>${MuteBtn(selRow)}</div>
      </div>` : html`<div className="bs-opts">
        ${kind.ch ? html`<div className="seg" role="group" aria-label="Hur det låter">${kind.ch.map(([id, l]) => html`<button key=${id} aria-pressed=${p.ch === id} onClick=${() => { setPad(sel, { ch: id }); engine.init(); engine.drum(p.kind, engine.ctx.currentTime + 0.005, p.vol ?? 0.85, id); }}>${l}</button>`)}</div>` : null}
        ${p.kind === 'sample' ? html`<div className="bs-sample">
          <button className=${'btn' + (smpRec ? ' primary' : '')} onClick=${() => recordSample(sel)}>${smpRec ? '■ Stoppa inspelningen' : p.rec ? '● Spela in ett nytt ljud' : '● Spela in ett ljud'}</button>
          <small className="muted">Knacka på gitarren, spela en kort slinga eller säg något. Högst 3 sekunder, tystnaden klipps bort.</small>
          <label className="slider"><span>Tonhöjd</span><input type="range" min="-12" max="12" step="1" value=${p.semi || 0} onInput=${(e) => setPad(sel, { semi: +e.target.value })} onChange=${() => {}} /><span>${(p.semi > 0 ? '+' : '') + (p.semi || 0)}</span></label>
          <div className="seg" role="group" aria-label="Längd">${['Hela', 'Mellan', 'Kort'].map((l, k) => html`<button key=${l} aria-pressed=${(p.lenI || 0) === k} onClick=${() => setPad(sel, { lenI: k })}>${l}</button>`)}</div>
        </div>` : null}
        <div className="bs-line"><label className="slider"><span>Volym</span><input type="range" min="0" max="1.2" step="0.01" value=${p.vol ?? 0.85} onInput=${(e) => setPad(sel, { vol: +e.target.value })} onChange=${() => {}} /><span>${Math.round((p.vol ?? 0.85) * 100)}</span></label>${MuteBtn(selRow)}</div>
        <details className="bs-swap"><summary>Byt till ett annat ljud, till exempel conga, 808 eller tamburin</summary>
          <select className="bs-select" aria-label="Ljud" value=${p.kind} onChange=${(e) => setPad(sel, { kind: e.target.value, ch: (PAD_KINDS[e.target.value].ch || [[]])[0][0] })}>${Object.entries(PAD_KINDS).map(([id, k]) => html`<option key=${id} value=${id}>${k.name.replace('­', '')}</option>`)}</select></details>
      </div>`}
    </section>

    <section className="card bs-card">
      <div className="bs-h"><b>2</b>Placera ${selRow.name.replace('­', '').toLowerCase()}</div>
      <div className="bs-tip">
        <div className="bs-tip-top"><span className="bs-tip-k">Tips</span>
          <div className="seg" role="group" aria-label="Stil för tipsen">${[['pop', 'Pop/rock'], ['reggae', 'Reggae']].map(([id, l]) => html`<button key=${id} aria-pressed=${genre === id} onClick=${() => setTipStyle(id)}>${l}</button>`)}</div></div>
        <p>${tip[1]}</p>
        <div className="row" style=${{ gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick=${applyTip}>Lägg in förslaget</button><span className="muted" style=${{ fontSize: 12.5 }}>Rutorna med streckad ram passar.</span></div>
      </div>
      <p className="bs-hint">${sel === 'gtr' ? 'Tryck i en ruta för nedslag (↓), uppslag (↑), dämpat slag (×), reggae-skank (S) eller tyst. Gitarren följer ackorden.' : sel === 'bass' ? 'Tryck i en ruta för grundton (R), ters (3), kvint (5), oktav (8) eller tyst. Basen följer ackorden.' : 'Tryck i en ruta för ett slag, igen för ett svagare slag, en tredje gång för att ta bort.'}
        <button type="button" className="bs-how-btn" onClick=${() => setShowHow(!showHow)}>${showHow ? 'Dölj' : 'Hur funkar en takt?'}</button></p>
      ${showHow ? html`<div className="bs-how">
        <p><b>En takt har fyra slag:</b> 1, 2, 3 och 4. Räkna högt i tempot: ett, två, tre, fyra, ett, två …</p>
        <p><b>Mellan slagen</b> finns tre rutor till: e, & och a. Säg ”ett-e-och-a, två-e-och-a” så hamnar du på rätt ruta.</p>
        <p><b>Grundregeln:</b> bastrumman på 1 och 3, virveln på 2 och 4 och hi-hatten på alla siffror och &. Reggae vänder på det: allt tungt landar på 3.</p>
      </div>` : null}
      <div className="bs-bar">${[0, 1, 2, 3].map((g) => html`<div key=${g} className="bs-grp">${[0, 1, 2, 3].map((j) => { const k = g * 4 + j, v = steps[k]; return html`<div key=${k} className="bs-nc">
        <button type="button" className=${'bs-step' + (v ? ' bs-on' : '') + (v === 1 ? ' bs-ghost' : '') + (k === cur ? ' bs-now' : '') + (tipSteps.includes(k) ? ' bs-tipc' : '')} style=${{ '--pc': selRow.col }} aria-pressed=${!!v} aria-label=${'Slag ' + LBL[k] + ', ruta ' + (k + 1)} onClick=${() => tapStep(k)}>${stepLbl(v)}</button>
        <span className=${j === 0 ? 'bs-b' : ''}>${LBL[k]}</span></div>`; })}</div>`)}</div>
      ${sel === 'bass' && playing ? html`<span className="muted" style=${{ fontSize: 13 }}>Ackord nu: ${CHORD_DB[prog[bar % prog.length]].name}</span>` : null}
    </section>
    </div>

    <div className="bs-col">
    <section className="card bs-over" aria-label="Hela kompet">
      <div className="bs-h"><b>3</b>Hela kompet</div>
      <p className="bs-hint">Tryck på ett namn för att välja det, i en ruta för att ändra den, eller På/Av för att stänga av en del.</p>
      ${rowsAll.map((r) => html`<div key=${r.id} className=${'bs-orow' + (sel === r.key ? ' bs-sel' : '') + (r.mute ? ' bs-muted' : '')}>
        ${MuteBtn(r)}
        <button type="button" className="bs-oname" onClick=${() => setSel(r.key)}>${r.name.replace('­', '')}</button>
        <span className="bs-ocells">${r.cells.map((v, k) => html`<button type="button" key=${k} aria-label=${r.name.replace('­', '') + ', ruta ' + (k + 1)} className=${'bs-c' + (v ? ' bs-on' : '') + (v === 1 ? ' bs-ghost' : '') + (k === cur ? ' bs-now' : '') + (k % 4 === 0 ? ' bs-beat' : '')} style=${{ '--pc': r.col }} onClick=${() => tapCell(r.key, k)}></button>`)}</span></div>`)}
      <div className="row" style=${{ gap: 8 }}><button className="btn" onClick=${clear}>Rensa takten</button></div>
    </section>

    <details className="card bs-live">
      <summary className="bs-h">Spela live med padsen</summary>
      <div className="bs-modebar">
        <div className="seg" role="group" aria-label="Vad padsen spelar">${[['drums', 'Trummor'], ['tones', 'Toner']].map(([id, l]) => html`<button key=${id} aria-pressed=${padMode === id} onClick=${() => setPadMode(id)}>${l}</button>`)}</div>
        ${padMode === 'tones' ? html`<div className="seg" role="group" aria-label="Instrument">${[['gitarr', 'Nylon'], ['el', 'Elgitarr'], ['bas', 'Bas']].map(([id, l]) => html`<button key=${id} aria-pressed=${toneInst === id} onClick=${() => setToneInst(id)}>${l}</button>`)}</div>`
          : html`<button className=${'chip' + (recMode ? ' on' : '')} onClick=${() => setRecMode(!recMode)} title="Slå på padsen medan kompet spelar, så hamnar slagen i takten">● Spela in i takten</button>`}
      </div>
      ${padMode === 'tones' ? html`<section className="bs-pads" aria-label="Tonpads">${scale.map((semi, i) => { const pc = (keyPc + semi) % 12, inCh = nowPcs.has(pc); return html`<button key=${i} type="button"
        className=${'bs-pad bs-tone' + (inCh ? ' bs-inch' : '')} style=${{ '--pc': PAD_COLORS[i] }}
        onPointerDown=${(e) => { e.preventDefault(); hitTone(i); }} onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hitTone(i); } }}>
        <span key=${flash['t' + i] || 0} className="bs-glow"></span><b>${NOTE_N[pc]}${i === 7 ? '′' : ''}</b><small>${inCh ? 'i ' + CHORD_DB[nowChord].name : ''}</small></button>`; })}</section>
      <small className="muted">${(/^[A-G][#b]?/.exec(keyName) || ['C'])[0]}-${minor ? 'moll' : 'dur'}. Tonerna som passar ackordet just nu är markerade.</small>`
      : html`<section className="bs-pads" aria-label="Pads">${beat.pads.map((pd, i) => html`<button key=${pd.id} type="button"
        className=${'bs-pad' + (sel === i ? ' bs-sel' : '') + (playing && beat.rows[pd.id][cur] && !pd.mute ? ' bs-hit' : '')}
        style=${{ '--pc': PAD_COLORS[i] }} onPointerDown=${(e) => { e.preventDefault(); hitPad(i); }}
        onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hitPad(i); } }}>
        <span key=${flash[pd.id] || 0} className="bs-glow"></span><b>${PAD_KINDS[pd.kind].name}</b></button>`)}</section>`}
    </details>

    <section className="card bs-save">
      <div className="label">Spara kompet</div>
      <div className="row" style=${{ gap: 8 }}>
        <input type="text" className="jam-name" aria-label="Namn på kompet" value=${beat.name || ''} onInput=${(e) => setBeat((b) => ({ ...b, name: e.target.value }))} onChange=${() => {}} />
        <button className="btn primary" onClick=${save}>Spara</button>
      </div>
      ${onJam ? html`<button className="btn" onClick=${() => { stop(); const known = MY_BEATS.some((x) => x.id === beat.id); try { localStorage.setItem('ng-jam-comp', known ? beat.id : 'draft'); } catch (e) {} onJam(); }}>🎙 Jamma till kompet och spela in</button>` : null}
      ${saved.length ? html`<div className="bs-presets">${saved.map((b) => html`<span key=${b.id} className="bs-saved"><button className=${'chip' + (b.id === beat.id ? ' on' : '')} onClick=${() => open(b)}>${b.name}</button><button className="bs-del" aria-label=${'Ta bort ' + b.name} onClick=${() => remove(b)}>×</button></span>`)}</div>` : html`<small className="muted">Sparade komp kan du välja som kompband under Låtar.</small>`}
    </section>
    </div>
  </div>`;
}

