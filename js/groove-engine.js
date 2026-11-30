/* ---------------------------------------------------------------- groovemotorn */
// Spelar Beatstudions komp med mänsklig känsla: swing (8- eller 16-dels), genrens mikrotiming (sen virvel, hi-hat före),
// velocity per slag, ghost notes som kommer ibland, variationstakt, fills var 4:e/8:e takt och bas/ackord som följer ackordschemat.
// Allt slumpmässigt är seedat: samma frö, takt och slag ger samma lilla avvikelse, så ett beat låter likadant när det spelas igen eller renderas.

// Upprepbara slumptal
function grHash(seed, a = 0, b = 0, c = 0) {
  let h = (seed | 0) ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca77) ^ Math.imul(c + 13, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function grRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// ungefär normalfördelad, standardavvikelse 1
const grGauss = (seed, a, b, c) => (grHash(seed, a, b, c) + grHash(seed, a, b, c + 101) + grHash(seed, a, b, c + 202) - 1.5) * 2;

// "X.g.x?.." -> velocity och sannolikhet per ruta
function grPat(str) {
  const vel = new Array(16).fill(0), prob = new Array(16).fill(1); let any = false;
  [...String(str || '')].slice(0, 16).forEach((ch, k) => { vel[k] = GROOVE_VEL[ch] || 0; if (GROOVE_PROB[ch]) { prob[k] = GROOVE_PROB[ch]; any = true; } });
  return { vel, prob: any ? prob : null };
}
const grRows = (vel) => vel.map((v) => (v >= 0.5 ? 2 : v > 0 ? 1 : 0));
const grSyms = (str) => [...String(str || '').padEnd(16, '.')].slice(0, 16).map((c) => (c === '.' ? '' : c));

// ackordets byggstenar ur namnet: grundton, ters, kvint, septima och grundtonens frekvens i basläget (E1–D#2)
const GR_PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function grChordInfo(key, rootHz) {
  if (!key && !rootHz) return null;
  const db = key && CHORD_DB[key], nm = String((db && db.name) || key || '').split(/[_/ ]/)[0], m = /^([A-G][#b]?)(.*)$/.exec(nm);
  const pc = m ? GR_PC[m[1]] : ((Math.round(12 * Math.log2(rootHz / 440)) + 69) % 12 + 12) % 12, q = m ? m[2] : '';
  const minor = /^m(?!aj)/.test(q), dim = /dim/.test(q);
  return {
    pc, minor, fifth: dim ? 6 : 7, third: /sus4/.test(q) ? 5 : /sus2/.test(q) ? 2 : minor || dim ? 3 : 4,
    sev: /maj7/.test(q) ? 11 : /7/.test(q) ? 10 : /6/.test(q) ? 9 : 0,
    hz: rootHz || (db && db.root) || 41.2 * Math.pow(2, ((pc - 4 + 12) % 12) / 12),
  };
}
const grBaseKey = (k) => { if (!k) return null; if (CHORD_DB[k]) return k; const m = /^([A-G][#b]?)(m(?!aj))?/.exec(k); return m && CHORD_DB[m[1] + (m[2] || '')] ? m[1] + (m[2] || '') : null; };

// gamla sparade komp (före v2): swing var en andel av en sextondel (0–0,35); nu 0 = rakt, 1 = triol. Allt annat är kvar.
function grooveMigrate(b) {
  if (!b || b.v >= 2) return b;
  return { ...b, v: 2, swing: Math.min(1.3, Math.round((b.swing || 0) * 300) / 100), swingUnit: 16 };
}
// ackordschemat: ett eget (chords) eller ett av Beatstudions färdiga (prog), ett ackord per takt
const beatChords = (b) => (b && b.chords && b.chords.length ? b.chords : BEAT_PROGS[(b && b.prog) || 0] || BEAT_PROGS[0]);

// hur mycket en ruta flyttas av swingen (sekunder)
function grSwing(b, s, sd16) {
  const sw = Math.max(0, b.swing || 0), q = s % 4;
  if ((b.swingUnit || 16) === 8) {
    // åttondelsswing: "och" flyttas mot triolens sista del, och sextondelarna däremellan delar upp det som blir kvar
    const x = 0.5 + Math.min(1.3, sw) / 6, pos = [0, x / 2, x, x + (1 - x) / 2][q];
    return pos * 4 * sd16 - q * sd16;
  }
  return s % 2 ? (Math.min(1.3, sw) * sd16) / 3 : 0;
}
// velocity för en pad i en ruta (0 = tyst), med variationstakten och ghost notes som kommer ibland
function grCell(b, p, s, useB, bar, seed, pi) {
  const Bp = useB && b.bars.B[p.id];
  let v, pr = 1;
  if (Bp) { v = Bp.vel[s]; if (Bp.prob) pr = Bp.prob[s]; }
  else {
    const r = (b.rows[p.id] || [])[s]; if (!r) return 0;
    const vv = b.vel && b.vel[p.id] ? b.vel[p.id][s] || 0 : 0;
    v = r === 2 ? (vv >= 0.5 ? vv : 1) : vv && vv < 0.5 ? vv : 0.4;
    if (b.prob && b.prob[p.id]) pr = b.prob[p.id][s] ?? 1;
  }
  if (!v) return 0;
  if (pr < 1 && grHash(seed, bar, s, 200 + pi) >= pr) return 0;
  return v;
}
// basens ton för ett tecken
function grBassHz(c, info, next, root, st, seed, bar, s) {
  const semi = (n) => root * Math.pow(2, n / 12), third = info ? info.third : 4, fifth = info ? info.fifth : 7;
  switch (c) {
    case 'R': case 'x': return root; case '3': return semi(third); case '5': return semi(fifth); case '8': return root * 2;
    case '7': return semi(info && info.sev ? info.sev : 10); case '6': return semi(9); case '2': return semi(2); case '4': return semi(5); case 'L': return semi(fifth - 12);
    default: break;
  }
  const near = (f, ref) => { while (f < ref / 1.414) f *= 2; while (f > ref * 1.414) f /= 2; return f; };
  const fit = (f) => { while (f < 38) f *= 2; while (f > 165) f /= 2; return f; };
  const nr = next && next.hz ? next.hz : root, prev = st.lastBass || root;
  if (c === 'A' || c === 'B') return fit(near(nr * Math.pow(2, (c === 'A' ? -1 : 1) / 12), prev));
  if (c === 'W') { // gående bas: grundton på ettan, ackordtoner eller skalsteg på 2 och 3, närmande till nästa ackord på 4
    const q = Math.floor(s / 4) % 4;
    if (q === 0) return (st.walkRoot = fit(near(root, prev)));
    const wr = st.walkRoot || root;
    if (q === 3) {
      const r = grHash(seed, bar, 3, 700), tgt = near(nr, prev);
      return fit(r < 0.45 ? tgt * Math.pow(2, -1 / 12) : r < 0.8 ? tgt * Math.pow(2, 1 / 12) : tgt * Math.pow(2, -5 / 12));
    }
    const sev = info && info.sev ? info.sev : 10;
    const P = [[third, fifth], [2, third], [fifth, sev], [12, fifth], [fifth, 12], [third, 2], [fifth, 9]];
    const pk = P[Math.floor(grHash(seed, bar, 0, 701) * P.length)];
    return fit(wr * Math.pow(2, pk[q - 1] / 12));
  }
  return root;
}
// klaviaturens ackord: nära läge kring E4 som glider mjukt mellan ackorden (röstföring); septimackord utan grundton, med nia
function grVoicing(info, inst, st) {
  if (!info) return null;
  const ivs = info.sev ? (inst === 'orgel' || inst === 'blas' || inst === 'sax' ? [0, info.third, info.fifth, info.sev] : [info.third, info.fifth, info.sev, 14]) : [0, info.third, info.fifth];
  const c = st.vc || 64;
  const notes = [...new Set(ivs.map((iv) => { const pc = (info.pc + iv) % 12; let m = 60 + pc; while (m > c + 6) m -= 12; while (m <= c - 6) m += 12; return m; }))].sort((a, b) => a - b);
  const avg = notes.reduce((a, b) => a + b, 0) / notes.length;
  st.vc = Math.max(58, Math.min(68, c + (avg - c) * 0.3 + (64 - c) * 0.2));
  return notes.map((m) => 440 * Math.pow(2, (m - 69) / 12));
}
// ett ackordslag på gitarr, piano (flygel), upright, elpiano (Rhodes), Wurli, orgel, clavinet, blås eller sax – alla med inspelade toner.
// Klaviaturinstrumenten står i KEY_VOICES (engine.js); ett nytt eller lokalt instrument behöver bara en rad där.
const GR_KEYS = ['piano', 'upright', 'rhodes', 'wurli', 'orgel', 'clav', 'blas', 'sax'];
const grIsKeys = (inst) => GR_KEYS.includes(inst) || !!(typeof KEY_VOICES !== 'undefined' && KEY_VOICES[inst]);
function grComp(E, inst, sym, t, sd16, n, key, info, vel, st, s) {
  const S = sym.toUpperCase(), soft = sym !== S, v = vel * (soft ? 0.6 : 1) * (s % 4 === 0 ? 1 : 0.9);
  // hur hårt ackordet slås (utan spårets volym): väljer styrkelagret i de nya instrumenten
  const hit = (soft ? 0.45 : 0.85) * (s % 4 === 0 ? 1 : 0.93), layer = hit + (grHash(st.n || 0, s, 3, 901) - 0.5) * 0.1 >= 0.66 ? 2 : 1;
  const long = n * sd16 * 0.95, short = Math.max(0.07, Math.min(n, 2) * sd16 * 0.55);
  if (grIsKeys(inst)) {
    const fr = grVoicing(info, inst, st); if (!fr) return;
    const dur = S === 'S' || S === 'K' || S === 'X' ? short : long;
    if (inst === 'orgel') { E.organ(fr, t, dur, v * 1.1, layer); return; }
    if (inst === 'blas') { E.horns(fr, t, S === 'D' ? Math.min(long, 0.5) : short + 0.06, v * 1.1, hit); return; }
    if (inst === 'sax') { E.saxes(fr, t, S === 'D' ? long : short + 0.05, v * 1.1, hit, S === 'D'); return; }
    const kv = KEY_VOICES[inst], set = kv.set; if (!E.setReady(set)) return;
    // ackordet bryts lite som av en hand (lägsta tonen först); mjuka slag tar det mjuka lagret
    const dest = kv.bus === 'rhodes' ? E.rhodesIn() : kv.bus === 'wurli' ? E.wurliIn() : null, nu = ['upright', 'wurli'].includes(inst) || kv.hitLayer;
    fr.forEach((f, i) => E.setNote(set, f, t + i * kv.spread, kv.short ? Math.min(dur, short + 0.05) : dur, v * (i === 0 ? 0.85 : 0.75) * (0.95 + grHash(st.n = (st.n || 0) + 1, i, 7, 900) * 0.1),
      { gain: kv.gain, rel: kv.rel, pan: kv.pan, send: kv.send, dest, atk: kv.atk || 0, lp: kv.lp || 0, ...(nu ? { layer } : {}) }));
    // stråkar: cellon tar grundtonen en oktav under ackordet
    if (kv.low && info && E.setReady(kv.low)) { let f = info.hz; while (f < 65) f *= 2; E.setNote(kv.low, f, t, dur, v * 0.8, { gain: kv.gain * 1.6, rel: kv.rel, pan: -0.25, send: kv.send, atk: kv.atk || 0 }); }
    return;
  }
  const gk = grBaseKey(key); if (!gk) return;
  const fr = voicing(gk, false).frets, el = inst === 'ren' || inst === 'crunch';
  if (S === 'B') { // boogie: grundton och kvint, sext, septima, sext – en takt i taget, dämpat med handflatan
    const iv = [7, 9, 10, 9][Math.floor(s / 4) % 4], d = sd16 * 1.7; let r = info ? info.hz : 82.4; while (r < 75) r *= 2;
    const f2 = r * Math.pow(2, iv / 12);
    if (el) { E.elNote(r, t, { vel: v * 0.9, dur: d, pan: -0.1 }, inst); E.elNote(f2, t + 0.004, { vel: v * 0.8, dur: d, pan: -0.05 }, inst); }
    else { E.note(r, t, { vel: v, dur: d, wound: true }); E.note(f2, t + 0.004, { vel: v * 0.85, dur: d, wound: true }); }
    return;
  }
  if (el) {
    if (S === 'D') E.strumEl(fr, t, 'D', { vel: v, tone: inst, dur: long });
    else if (S === 'U') E.strumEl(fr, t, 'U', { vel: v * 0.8, tone: inst, dur: long });
    else if (S === 'X') { E.strumEl(fr, t, 'D', { vel: v * 0.5, dur: 0.035, stagger: 0.005, tone: inst }); E.noiseHit(t, { freq: 1100, q: 0.8, vel: 0.25 * v, decay: 0.02, dest: E.bus.g }); }
    else if (S === 'S') { if (inst === 'ren' && E.setReady('elgitarr')) E.chop(fr, t, { vel: v }); else E.strumEl(fr, t, 'D', { vel: v * 1.1, strings: [2, 3, 4, 5], dur: 0.09, stagger: 0.006, tone: inst }); }
    else if (S === 'K') E.strumEl(fr, t, 'D', { vel: v * 0.8, strings: [1, 2, 3, 4], dur: sd16 * 1.6, stagger: 0.008, tone: inst });
  } else if (S === 'D') E.strum(fr, t, 'D', { vel: v });
  else if (S === 'U') E.strum(fr, t, 'U', { vel: v * 0.8 });
  else if (S === 'X') E.chuck(fr, t);
  else if (S === 'S') E.chop(fr, t, { vel: v });
  else if (S === 'K') E.strum(fr, t, 'D', { vel: v * 0.75, strings: [1, 2, 3, 4], dur: sd16 * 1.6, stagger: 0.009 });
}

// En sextondel av kompet. t = rutans tid på ett rakt rutnät (swingen läggs på här), sd16 = en sextondels längd.
// ctx: key (ackordet nu), next (nästa ackord), root (grundtonens frekvens, annars från ackordet), bar (taktnummer), E (motorn), st (tillstånd mellan rutorna)
function grooveStep(b0, s, t, sd16, ctx = {}) {
  const b = b0.v >= 2 ? b0 : grooveMigrate(b0), E = ctx.E || engine, st = ctx.st || (E.grSt = E.grSt || {});
  const bar = ctx.bar || 0, seed = b.seed || 1, key = ctx.key || null, info = grChordInfo(key, ctx.root), next = ctx.next ? grChordInfo(ctx.next) : null;
  const human = b.human ?? 0.3, kit = b.kit || 'riktig', micro = b.micro || {}, loose = b.loose || {};
  // ctx.fill / ctx.crash (låtens band): fill och crash bestäms av låtens delar i stället för var F:e takt
  const F = b.fillEvery || 0, fills = b.fills || [], fillOn = (F > 0 || ctx.fill != null) && fills.length && !b.fillsMute;
  const fill = fillOn && (ctx.fill != null ? ctx.fill : bar % F === F - 1) ? fills[Math.floor(grHash(seed, bar, 0, 77) * fills.length)] : null;
  const useB = bar % 2 === 1 && !!(b.bars && b.bars.B) && b.varOn !== false;
  const sw = grSwing(b, s, sd16), now = E.ctx.currentTime;
  const at = (ms) => Math.max(now, t + sw + ms / 1000);
  // mänskligt: en liten, seedad vinglighet i tid (mer för röster med loose) och styrka
  const jit = (kind, salt) => human * grGauss(seed, bar, s, salt) * (3 + (loose[kind] || 0));
  const vh = (salt) => 1 + (grHash(seed, bar, s, salt) - 0.5) * 0.3 * human;
  b.pads.forEach((p, pi) => {
    if (p.mute) return;
    let v = grCell(b, p, s, useB, bar, seed, pi); if (!v) return;
    if (fill && s >= fill.from && !(fill.keep || ['kick']).includes(p.kind)) return;
    v *= vh(300 + pi);
    const tt = at((micro[p.kind] || 0) + jit(p.kind, 400 + pi));
    if (p.kind === 'sample') { const buf = typeof SMP_BUF !== 'undefined' && SMP_BUF[p.rec]; if (buf) E.sampleHit(buf, tt, v * (p.vol ?? 0.9), { semi: p.semi || 0, len: [0, 0.45, 0.18][p.lenI || 0] }); return; }
    if (p.kind === 'sweep') { if (kit === 'elektronisk' || !E.sweepRec(tt, sd16 * 7.5, v * (p.vol ?? 0.7))) E.sweep(tt, sd16 * 7.5, v * (p.vol ?? 0.7)); return; }
    E.drum(p.kind, tt, v * (p.vol ?? 0.85), p.ch || '', kit, v);
  });
  if (fill) for (const [kind, fs, fv, fch] of fill.ev) if (fs === s) {
    const pad = b.pads.find((p) => p.kind === kind), vol = pad ? pad.vol ?? 0.85 : GROOVE_VOL[kind] || 0.8;
    E.drum(kind, at((micro[kind] || 0) + jit(kind, 500)), fv * vol * vh(501), fch || (pad && pad.ch) || '', kit, fv * vh(501));
  }
  // crash på ettan efter en fill
  if (s === 0 && fillOn && (ctx.crash != null ? ctx.crash : bar > 0 && bar % F === 0)) { const pf = ctx.crash != null ? { crash: true } : fills[Math.floor(grHash(seed, bar - 1, 0, 77) * fills.length)]; if (pf && pf.crash) E.drum('crash', at(jit('crash', 502)), 0.5 * vh(503), (b.pads.find((p) => p.kind === 'crash') || {}).ch || (b.pads.some((p) => p.ch === 'borste') ? 'borste' : ''), kit, 0.65); }
  // basen
  const BB = useB ? b.bars.B : null, bass = (BB && BB.bass) || b.bass || [], c = bass[s], root = ctx.root || (info && info.hz);
  if (c && c !== '-' && root && !b.bassMute && !b.bassOff) {
    const cap = b.bassMax || 4; let n = 1;
    while (s + n < 16 && (!bass[s + n] || bass[s + n] === '-') && (n < cap || bass[s + n] === '-')) n++;
    const len = c === 'x' ? sd16 * 0.35 : b.bassLen === 'kort' ? Math.min(n, 2) * sd16 * 0.7 : n * sd16 * 0.92;
    const f = grBassHz(c, info || { third: ctx.minor ? 3 : 4, fifth: 7, sev: 0 }, next, root, st, seed, bar, s);
    E.bassAs(f, at((micro.bass || 0) + jit('bass', 601)), len, (b.bassVol ?? 0.9) * (c === 'x' ? 0.45 : s % 4 === 0 ? 1 : 0.88) * vh(602), b.bassCh);
    st.lastBass = f;
  }
  // ackordkomp: gitarren (gtr), klaviaturen (keys) och blåset (horns, bara i låtarnas band)
  if (key) for (const [tk, ik, vk, mk, def] of [['gtr', 'gtrTone', 'gtrVol', 'gtrMute', 'nylon'], ['keys', 'keysInst', 'keysVol', 'keysMute', 'orgel'], ['horns', 'hornsInst', 'hornsVol', 'hornsMute', 'blas']]) {
    const arr = (BB && BB[tk]) || b[tk], sym = arr && arr[s];
    if (!sym || b[mk]) continue;
    let n = 1; while (s + n < 16 && !arr[s + n] && n < 8) n++;
    grComp(E, b[ik] || def, sym, at((micro.comp || 0) + jit('comp', 800 + tk.length)), sd16, n, key, info, (b[vk] ?? 0.7) * vh(810 + tk.length), st[tk] || (st[tk] = {}), s);
  }
}

// ladda det kompet behöver (trummor, bas, klaviatur och blås, elgitarrskank, egna ljud)
function grPrep(b, E = engine) {
  E.loadDrums();
  // trummorna och slagverket med de karaktärer kompet använder (pads, fills, crash), så att de finns redan vid första slaget
  if ((b.kit || 'riktig') !== 'elektronisk') {
    (b.pads || []).forEach((p) => p.kind !== 'sample' && E.wantDrum(p.kind, p.ch || ''));
    (b.fills || []).forEach((f) => (f.ev || []).forEach(([k, , , fch]) => E.wantDrum(k, fch || ((b.pads || []).find((p) => p.kind === k) || {}).ch || '')));
    E.wantDrum('crash', ''); if ((b.pads || []).some((p) => p.ch === 'borste')) E.wantDrum('crash', 'borste');
  }
  [b.gtrTone, b.keysInst, b.hornsInst, b.bassCh || 'rund'].forEach((x) => x && E.wantInst(x));
  if (b.gtrTone === 'nylon') E.want('elgitarr');
  if (typeof loadBeatSamples === 'function') loadBeatSamples(b);
}
// Spela ett komp i loop. src = ett komp eller en funktion som ger det aktuella (så att ändringar hörs direkt).
// Ger { stop(), t0, bpm, name, marks } där marks är de senaste rutorna { t, step, bar, sd16 } (för markören i rutnätet).
function grooveStart(src, { gtr = true, E = engine, onStep = null } = {}) {
  const get = typeof src === 'function' ? src : () => src;
  E.stop(); E.init(); const b0 = grooveMigrate(get()); E.kit = b0.kit || 'riktig'; grPrep(b0, E);
  const c = E.ctx, st = { next: c.currentTime + 0.1, step: 0, bar: 0, marks: [], gs: {} }; st.t0 = st.next;
  const tick = () => {
    const ahead = typeof document !== 'undefined' && document.hidden ? 1.5 : 0.15;
    while (st.next < c.currentTime + ahead) {
      const bb = grooveMigrate(get()), b = gtr ? bb : { ...bb, gtrMute: true }, sd16 = 60 / b.bpm / 4, ch = beatChords(b);
      E.kit = b.kit || 'riktig';
      grooveStep(b, st.step, st.next, sd16, { key: ch[st.bar % ch.length], next: ch[(st.bar + 1) % ch.length], bar: st.bar, E, st: st.gs });
      st.marks.push({ t: st.next, step: st.step, bar: st.bar, sd16 }); if (st.marks.length > 48) st.marks.shift();
      if (onStep) onStep(st.step, st.bar, st.next);
      st.next += sd16; if (++st.step === 16) { st.step = 0; st.bar++; }
    }
  };
  st.iv = setInterval(tick, 25); tick();
  st.stop = () => clearInterval(st.iv);
  st.bpm = b0.bpm; st.name = b0.name;
  return st;
}

// Rendera ett komp till ljud (OfflineAudioContext). only = lista med spår som ska höras (pad-sort eller id, 'bass', 'gtr', 'keys', 'fills').
async function grooveRender(beat, { bars = 8, sr = 44100, only = null, tail = 2 } = {}) {
  let b = grooveMigrate(beat);
  if (only) b = { ...b, pads: b.pads.map((p) => ({ ...p, mute: !only.includes(p.kind) && !only.includes(p.id) })), bassMute: !only.includes('bass'), gtrMute: !only.includes('gtr'), keysMute: !only.includes('keys'), fillsMute: !only.includes('fills') };
  const sd16 = 60 / b.bpm / 4, lead = 0.1, oc = new OfflineAudioContext(2, Math.ceil((lead + bars * 16 * sd16 + tail) * sr), sr);
  const E = new Engine(); E.mine = engine.mine; E.init(oc); E.kit = b.kit || 'riktig'; grPrep(b, E);
  await E.ready();
  const ch = beatChords(b), st = {};
  for (let bar = 0; bar < bars; bar++) for (let s = 0; s < 16; s++) grooveStep(b, s, lead + (bar * 16 + s) * sd16, sd16, { key: ch[bar % ch.length], next: ch[(bar + 1) % ch.length], bar, E, st });
  return oc.startRendering();
}
// AudioBuffer -> WAV (16 bitar)
function grooveWav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, out = new DataView(new ArrayBuffer(44 + n * ch * 2)), w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const data = [...Array(ch).keys()].map((k) => buf.getChannelData(k));
  for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < ch; k++, o += 2) out.setInt16(o, Math.max(-1, Math.min(1, data[k][i])) * 32767, true);
  return new Blob([out.buffer], { type: 'audio/wav' });
}

// Tempofönster för Överraska mig (BPM)
const GROOVE_TEMPI = { lugnt: [56, 84, 'Lugnt'], mellan: [80, 104, 'Mellan'], snabbt: [100, 180, 'Snabbare'] };
function grTempoRange(range, tempo) {
  const w = GROOVE_TEMPI[tempo]; if (!w) return range;
  const lo = Math.max(range[0], w[0]), hi = Math.min(range[1], w[1]);
  if (lo <= hi) return [lo, hi];
  const third = (range[1] - range[0]) / 3, i = { lugnt: 0, mellan: 1, snabbt: 2 }[tempo];
  return [Math.round(range[0] + third * i), Math.round(range[0] + third * (i + 1))];
}
// Skapa ett komp ur genrebanken. Allt väljs ur genrens kurerade mönster, så det blir alltid äkta, aldrig kaos.
// { genre (id eller tomt = valfri), variant, bpm, seed, tempo: 'lugnt' | 'mellan' | 'snabbt' }; old = förra kompet (ett eget inspelat ljud följer med)
function grooveMake({ genre = null, variant = null, bpm = null, seed = null, tempo = null } = {}, old = null) {
  seed = (seed == null ? Math.floor(Math.random() * 2147483647) : +seed) >>> 0;
  // samma antal slumptal dras varje gång, så att en kod med fast genre/tempo ger exakt samma komp
  const R = grRng(seed), pick = (a) => a[Math.floor(R() * a.length)];
  const wpick = (a) => { const tot = a.reduce((x, y) => x + (y.w || 1), 0); let r = R() * tot; for (const x of a) { r -= x.w || 1; if (r < 0) return x; } return a[a.length - 1]; };
  const ids = Object.keys(GROOVE_GENRES), r0 = R();
  let gid = GROOVE_GENRES[genre] ? genre : null;
  if (!gid) { const ok = ids.filter((id) => { const w = GROOVE_TEMPI[tempo], g = GROOVE_GENRES[id].bpm; return !w || (g[0] <= w[1] && g[1] >= w[0]); }); const list = ok.length ? ok : ids; gid = list[Math.floor(r0 * list.length)]; }
  const G = GROOVE_GENRES[gid], vr = wpick(G.variants), V = (variant && G.variants.find((x) => x.id === variant)) || vr;
  const [lo, hi] = grTempoRange(V.bpm || G.bpm, tempo), bpmR = lo + Math.round(R() * (hi - lo)), BPM = bpm ? Math.round(+bpm) : bpmR;
  const swR = R(), swRange = V.swing || G.swing;
  const swing = G.swingAt && !V.swing ? G.swingAt(BPM) + (swR - 0.5) * 0.1 : swRange[0] + swR * (swRange[1] - swRange[0]);
  const human = Math.max(0, (G.human ?? 0.3) + (R() - 0.5) * 0.1);
  const kit = { ...G.kit, ...(V.kit || {}) }, trA = V.tracks, trB = V.B || {};
  const kinds = GROOVE_PAD_ORDER.filter((k) => trA[k] != null || trB[k] != null).slice(0, 8);
  const pads = kinds.map((k, i) => ({ id: 'p' + (i + 1), kind: k, ch: kit[k] || '', vol: (G.vol && G.vol[k]) ?? GROOVE_VOL[k] ?? 0.7 }));
  const smp = old && old.pads && old.pads.find((p) => p.kind === 'sample' && p.rec);
  if (smp && pads.length < 8) pads.push({ ...smp, id: 'p' + (pads.length + 1) });
  const rows = {}, vel = {}, prob = {}, B = {};
  pads.forEach((p) => {
    if (p.kind === 'sample') { rows[p.id] = new Array(16).fill(0); return; }
    const a = grPat(trA[p.kind]); rows[p.id] = grRows(a.vel); vel[p.id] = a.vel; if (a.prob) prob[p.id] = a.prob;
    if (trB[p.kind] != null) B[p.id] = grPat(trB[p.kind]);
  });
  const bl = V.bass || G.bass, bi = Math.floor(R() * bl.length), bass = grSyms(bl[bi]);
  if (G.bassB && !V.bass) B.bass = grSyms(G.bassB[bi % G.bassB.length]);
  const bassCh = pick(G.bassCh), cp = wpick(V.comp || G.comp), kl = V.keys || G.keys, kp = kl ? wpick(kl) : null, keysOn = R() < (kp ? kp.p ?? 1 : 0);
  if (cp.B) B.gtr = grSyms(cp.B);
  const chords = pick(G.progs).slice(), fillEvery = pick(G.fillEvery);
  const code = [gid, V.id, BPM, seed.toString(36)].join('.');
  return {
    v: 2, id: 'b' + Date.now(), name: (V.name === G.name ? G.name : G.name + ' · ' + V.name) + ' ' + BPM, genre: gid, variant: V.id, seed, code,
    bpm: BPM, swing: Math.round(swing * 100) / 100, swingUnit: G.swingUnit || 16, human: Math.round(human * 100) / 100, kit: 'riktig',
    pads, rows, vel, prob, bars: { B }, micro: { ...(G.micro || {}), ...(V.micro || {}) }, loose: { ...(G.loose || {}) }, fills: G.fills.map((f) => ({ ...f })), fillEvery,
    bass, bassCh, bassLen: G.bassLen || 'lang', bassVol: G.bassVol ?? 0.85, bassMax: G.bassMax || 8, bassMute: false,
    gtr: grSyms(cp.pat), gtrTone: cp.inst, gtrVol: cp.vol ?? 0.65, gtrMute: false,
    keys: keysOn ? grSyms(kp.pat) : null, keysInst: keysOn ? kp.inst : null, keysVol: keysOn ? kp.vol ?? 0.4 : 0.4, keysMute: false,
    chords, prog: 0,
  };
}
const grooveCode = (b) => (b && b.code) || '';
function grooveFromCode(code) {
  const [genre, variant, bpm, s] = String(code || '').trim().split('.');
  if (!GROOVE_GENRES[genre] || !s) return null;
  return grooveMake({ genre, variant, bpm: +bpm || null, seed: parseInt(s, 36) });
}
// ändra en rad i rutnätet: de ändrade rutorna får normal styrka, alltid med, och samma ändring görs i variationstakten
function grRowEdit(b, padId, row) {
  const old = (b.rows && b.rows[padId]) || [], chg = row.map((v, k) => v !== (old[k] || 0)), nv = (k) => (row[k] === 2 ? 0.85 : row[k] === 1 ? 0.3 : 0);
  const nb = { ...b, rows: { ...b.rows, [padId]: row } };
  if (b.vel && b.vel[padId]) nb.vel = { ...b.vel, [padId]: b.vel[padId].map((x, k) => (chg[k] ? nv(k) : x)) };
  if (b.prob && b.prob[padId]) nb.prob = { ...b.prob, [padId]: b.prob[padId].map((x, k) => (chg[k] ? 1 : x)) };
  const Bp = b.bars && b.bars.B && b.bars.B[padId];
  if (Bp) nb.bars = { ...b.bars, B: { ...b.bars.B, [padId]: { vel: Bp.vel.map((x, k) => (chg[k] ? nv(k) : x)), prob: Bp.prob && Bp.prob.map((x, k) => (chg[k] ? 1 : x)) } } };
  return nb;
}
// bas, gitarr eller klaviatur ändrad för hand: då spelas samma i alla takter
const grTouch = (b, track) => (b.bars && b.bars.B && b.bars.B[track] ? { ...b, bars: { ...b.bars, B: { ...b.bars.B, [track]: undefined } } } : b);

// Publikt API för Beatstudion (se README, avsnittet Groovemotorn). Alla funktioner som ändrar ett komp ger ett nytt objekt.
const Groove = {
  genres: () => Object.entries(GROOVE_GENRES).map(([id, g]) => ({ id, name: g.name, desc: g.desc, bpm: g.bpm.slice(), swingUnit: g.swingUnit || 16, variants: g.variants.map((v) => ({ id: v.id, name: v.name, bpm: (v.bpm || g.bpm).slice() })) })),
  tempi: () => GROOVE_TEMPI,
  make: (o, old) => grooveMake(o, old),
  surprise: (genre = 'valfri', tempo = null, old = null) => grooveMake({ genre: genre && genre !== 'valfri' ? genre : null, tempo }, old),
  code: (b) => grooveCode(b), fromCode: (c) => grooveFromCode(c), migrate: (b) => grooveMigrate(b), chords: (b) => beatChords(b),
  start: (beat, opts) => grooveStart(beat, opts), stop: (h) => { if (h) h.stop(); },
  set: (b, patch) => ({ ...b, ...patch }),
  tracks: (b) => [
    ...b.pads.map((p) => ({ id: p.id, kind: p.kind, ch: p.ch || '', vol: p.vol, mute: !!p.mute })),
    { id: 'bass', kind: 'bass', mute: !!b.bassMute }, { id: 'gtr', kind: 'gtr', inst: b.gtrTone || 'nylon', mute: !!b.gtrMute },
    ...(b.keys ? [{ id: 'keys', kind: 'keys', inst: b.keysInst, mute: !!b.keysMute }] : []), { id: 'fills', kind: 'fills', mute: !!b.fillsMute },
  ],
  mute: (b, id, on = true) => {
    const f = { bass: 'bassMute', gtr: 'gtrMute', keys: 'keysMute', fills: 'fillsMute' }[id];
    if (f) return { ...b, [f]: on };
    if (id === 'var') return { ...b, varOn: !on };
    return { ...b, pads: b.pads.map((p) => (p.id === id || p.kind === id ? { ...p, mute: on } : p)) };
  },
  setStep: (b, padId, step, v) => {
    const row = ((b.rows && b.rows[padId]) || new Array(16).fill(0)).slice(); row[step] = v >= 0.5 ? 2 : v > 0 ? 1 : 0;
    const nb = grRowEdit(b, padId, row), arr = ((nb.vel && nb.vel[padId]) || row.map((x) => (x === 2 ? 0.85 : x ? 0.3 : 0))).slice(); arr[step] = v;
    return { ...nb, vel: { ...(nb.vel || {}), [padId]: arr } };
  },
  editRow: (b, id, row) => grRowEdit(b, id, row), touch: (b, tk) => grTouch(b, tk),
  save: (b) => { const list = MY_BEATS.some((x) => x.id === b.id) ? MY_BEATS.map((x) => (x.id === b.id ? b : x)) : [...MY_BEATS, b]; saveBeats(list); return list; },
  list: () => MY_BEATS, load: (id) => getBeat(id),
  remove: (id) => { const list = MY_BEATS.filter((x) => x.id !== id); saveBeats(list); return list; },
  render: (b, o) => grooveRender(b, o), wav: (buf) => grooveWav(buf), step: (...a) => grooveStep(...a),
};

/* ---------------------------------------------------------------- låtarnas band (Originalet i låtvyn) */
// En låt kan ha ett band-objekt (se README, "Låtarnas band") som beskriver originalinspelningens komp: genre och variant ur
// genrebanken som grund, och sedan trummor, slagverk, bas, klaviatur, blås och bandets gitarr som liknar originalet.
// Bandet följer låtens form: varje del kan vara lugnare, fullare eller utan vissa instrument, och en fill leder in i nästa del.
const SB_CACHE = new Map();
const SB_DRUMS = ['kick', 'snare', 'rim', 'clap', 'hat', 'ohat', 'ride', 'sweep', 'crash', 'tom'];
const sbIsObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
// del-regel ovanpå låtens band: objekt slås ihop en nivå ner (drums, kit, vol, micro, bass, keys, horns, gtr), off läggs ihop
function sbMerge(a, r) {
  if (!r) return a;
  const o = { ...a };
  for (const [k, v] of Object.entries(r)) {
    if (k === 'off') o.off = [...(a.off || []), ...v];
    else if (k === 'on') o.off = (o.off || []).filter((x) => !v.includes(x));
    else if (sbIsObj(v) && sbIsObj(a[k])) o[k] = { ...a[k], ...v };
    else o[k] = v;
  }
  return o;
}
// reglerna som gäller en del: först de som matchar namnets början ("Vers" gäller "Vers 2"), sedan den exakta förekomsten ("Vers#1")
function sbRule(spec, part, occ) {
  const P = spec.parts || {}, name = String(part || '').toLowerCase(); let rule = null;
  const keys = Object.keys(P).filter((k) => !k.includes('#') && name.startsWith(k.toLowerCase())).sort((a, b) => a.length - b.length);
  keys.forEach((k) => { rule = sbMerge(rule || {}, P[k]); });
  const ex = Object.keys(P).find((k) => k.includes('#') && k.split('#')[0].toLowerCase() === name && +k.split('#')[1] === occ);
  if (ex) rule = sbMerge(rule || {}, P[ex]);
  return rule;
}
// bygg ett komp (groovemotorns format) ur låtens band, med en del-regel ovanpå
function sbBuild(spec0, bpm, rule, part) {
  const spec = sbMerge(spec0, rule), off = new Set(spec.off || []);
  const b = grooveMake({ genre: spec.genre, variant: spec.variant || null, bpm: Math.round(bpm || 90), seed: spec.seed || 1 });
  const kit = { ...(spec.kit || {}) };
  // trummor: varje röst i drums ersätter genrens mönster ('' tar bort rösten); drumsOnly = bara de angivna rösterna
  let pads = spec.drumsOnly ? [] : b.pads.slice();
  const rows = { ...b.rows }, vel = { ...b.vel }, prob = { ...b.prob }, B = { ...b.bars.B };
  let nid = 50;
  const setPad = (kind, pat, extra = {}) => {
    let p = pads.find((x) => x.kind === kind && !x.perc === !extra.perc);
    if (pat === '' || pat == null) { if (p) { pads = pads.filter((x) => x !== p); delete B[p.id]; } return null; }
    if (!p) { p = { id: 'q' + nid++, kind, ch: kit[kind] || '', vol: GROOVE_VOL[kind] ?? 0.6, ...extra }; pads.push(p); }
    const a = grPat(pat); rows[p.id] = grRows(a.vel); vel[p.id] = a.vel; if (a.prob) prob[p.id] = a.prob; else delete prob[p.id];
    delete B[p.id];
    return p;
  };
  Object.entries(spec.drums || {}).forEach(([k, pat]) => setPad(k, pat));
  (spec.perc || []).forEach((x) => { const p = setPad(x.kind, x.pat, { perc: true }); if (p) { if (x.ch != null) p.ch = x.ch; if (x.vol != null) p.vol = x.vol; if (x.patB) B[p.id] = grPat(x.patB); } });
  Object.entries(spec.drumsB || {}).forEach(([k, pat]) => { const p = pads.find((x) => x.kind === k && !x.perc); if (p) B[p.id] = grPat(pat); });
  pads = pads.map((p) => ({ ...p, ch: p.perc ? p.ch : kit[p.kind] != null ? kit[p.kind] : p.ch, vol: (spec.vol && spec.vol[p.kind] != null ? spec.vol[p.kind] : p.vol) }));
  const nb = { ...b, name: 'Originalet', pads, rows, vel, prob, bars: { B }, kit: 'riktig', part };
  if (spec.swing != null) nb.swing = spec.swing;
  if (spec.swingUnit) nb.swingUnit = spec.swingUnit;
  if (spec.human != null) nb.human = spec.human;
  if (spec.micro) nb.micro = { ...b.micro, ...spec.micro };
  // fills: ett tal = var N:e takt, 'del' (standard) = sista takten före en ny del, 0 = inga
  nb.fillEvery = typeof spec.fills === 'number' ? spec.fills : 0; nb.fillMode = typeof spec.fills === 'number' ? 'n' : spec.fills === 0 ? 'av' : 'del';
  if (spec.fillSet) nb.fills = spec.fillSet;
  // bas
  if (spec.bass === null) nb.bassOff = true;
  else if (spec.bass) {
    const x = spec.bass;
    if (x.inst) nb.bassCh = x.inst;
    if (x.pat) { nb.bass = grSyms(x.pat); delete B.bass; }
    if (x.patB) B.bass = grSyms(x.patB);
    if (x.vol != null) nb.bassVol = x.vol; if (x.len) nb.bassLen = x.len; if (x.max) nb.bassMax = x.max;
  }
  // klaviatur, blås och bandets gitarr (gitarren är av om låten inte säger annat: din gitarr är gitarren)
  const comp = (x, tk, ik, vk, keep) => {
    if (x === null) { nb[tk] = null; return; }
    if (!x) { if (!keep) nb[tk] = null; return; }
    if (x.inst) nb[ik] = x.inst;
    if (x.pat) { nb[tk] = grSyms(x.pat); delete B[tk]; }
    if (x.patB) B[tk] = grSyms(x.patB);
    if (x.vol != null) nb[vk] = x.vol;
  };
  comp(spec.keys, 'keys', 'keysInst', 'keysVol', true);
  comp(spec.horns, 'horns', 'hornsInst', 'hornsVol', false);
  comp(spec.gtr && spec.gtr.on !== false ? spec.gtr : null, 'gtr', 'gtrTone', 'gtrVol', false);
  if (!nb.horns) { nb.horns = null; nb.hornsInst = null; }
  // dynamik: e skalar alla röster (basen lite mindre), off tystar instrument eller trumröster
  const e = spec.e != null ? spec.e : typeof partEnergy === 'function' ? partEnergy(part) : 1;
  nb.pads = nb.pads.map((p) => ({ ...p, vol: (p.vol ?? 0.7) * e, mute: off.has(p.kind) || (off.has('drums') && !p.perc) || (off.has('perc') && !!p.perc) }));
  nb.bassVol = (nb.bassVol ?? 0.85) * Math.sqrt(e); nb.keysVol = (nb.keysVol ?? 0.4) * e; nb.gtrVol = (nb.gtrVol ?? 0.6) * e; nb.hornsVol = (nb.hornsVol ?? 0.5) * e;
  nb.bassMute = off.has('bass'); nb.keysMute = off.has('keys'); nb.hornsMute = off.has('horns'); nb.gtrMute = off.has('gtr') || !nb.gtr; nb.fillsMute = off.has('fills') || off.has('drums');
  // utan trumset (bara slagverk eller inget alls) blir det inga fills eller crash
  nb.drumsOff = off.has('drums') || !nb.pads.some((p) => !p.perc && !p.mute);
  if (nb.drumsOff) nb.fillsMute = true;
  return nb;
}
// låtens form som platt lista: del, förekomst (Vers#1, Vers#2 …), takt i delen
function sbMap(song) {
  const k = 'map|' + song.id; if (SB_CACHE.has(k)) return SB_CACHE.get(k);
  const out = [], seen = {};
  (song.form || []).forEach((p, pi) => { const occ = (seen[p.part] = (seen[p.part] || 0) + 1); p.bars.forEach((c, i) => out.push({ part: p.part, pi, occ, i, n: p.bars.length })); });
  SB_CACHE.set(k, out); return out;
}
// komp för en del (sparas, så att det bara byggs en gång per del och tempo)
function songBandBeat(song, spec, part, occ, bpm) {
  const k = song.id + '|' + part + '#' + occ + '|' + Math.round(bpm || song.bpm);
  if (SB_CACHE.has(k) && SB_CACHE.get(k).spec === spec) return SB_CACHE.get(k).b;
  const b = sbBuild(spec, bpm || song.bpm, sbRule(spec, part, occ), part);
  SB_CACHE.set(k, { spec, b }); return b;
}
// ladda allt låtens band behöver innan låten startar (alla delar)
function songBandPrep(song, E = engine) {
  const spec = songBandSpec(song); if (!spec) return false;
  const seen = new Set();
  sbMap(song).forEach((m) => { const key = m.part + '#' + m.occ; if (seen.has(key)) return; seen.add(key); const b = songBandBeat(song, spec, m.part, m.occ, song.bpm); grPrep(b, E); if (b.hornsInst) E.wantInst(b.hornsInst); });
  return true;
}
// en åttondel av låtens band. idx = taktens plats i hela formen, step = åttondel i takten, t = tiden appen räknat ut (med appens gung),
// sd = en åttondels längd. ctx: key (ackordet nu), next (nästa takts ackord), swing (appens gung), loop (en del loopas), bpm
function songBandStep(E, song, idx, step, t, sd, ctx = {}) {
  const spec = songBandSpec(song); if (!spec) return false;
  if ((song.meter || 4) !== 4) return false;
  const map = sbMap(song), m = map[idx] || map[0]; if (!m) return false;
  const b0 = songBandBeat(song, spec, m.part, m.occ, song.bpm), b = ctx.gtr === false && !b0.gtrMute ? { ...b0, gtrMute: true } : b0;
  const t0 = step % 2 ? t - sd * (ctx.swing || 0) : t; // groovemotorn lägger på bandets eget gung
  const end = !ctx.loop && idx === map.length - 1 && spec.end !== 'loop', lastOfPart = m.i === m.n - 1, firstOfPart = m.i === 0;
  // fill sista takten i en del (inte före låtens slut), crash på ettan i nästa del
  const nx = map[idx + 1], nxB = nx && !lastOfPart ? null : nx ? songBandBeat(song, spec, nx.part, nx.occ, song.bpm) : null;
  const fill = b.fillMode === 'del' ? !!(lastOfPart && !end && !b.drumsOff && (ctx.loop || (nxB && !nxB.drumsOff))) : undefined;
  const crash = b.fillMode === 'del' ? !!(firstOfPart && idx > 0 && !b.drumsOff && ctx.sinceStart > 0 && spec.crash !== false) : undefined;
  E.kit = 'riktig'; const st = E.grSt = E.grSt || {};
  if (end) { // slutet: ett gemensamt slutackord på ettan som får klinga
    if (step !== 0) return true;
    const kick = b.pads.find((p) => p.kind === 'kick');
    if (!b.drumsOff && kick && !kick.mute) { E.drum('kick', t0, 0.8 * (kick.vol || 0.8), kick.ch || '', 'riktig', 0.8); E.drum('crash', t0, 0.45, (b.pads.find((p) => p.ch === 'borste') ? 'borste' : ''), 'riktig', 0.6); }
    const eb = { ...b, pads: [], fills: [], bass: grSyms('R'), bassMax: 16, bassLen: 'lang', bars: { B: {} },
      keys: b.keys ? grSyms('D') : null, horns: b.horns ? grSyms('D') : null, gtr: b.gtr ? grSyms('D') : null };
    grooveStep(eb, 0, t0, sd / 2, { key: ctx.key, root: ctx.root, bar: m.i, E, st, fill: false });
    return true;
  }
  for (const k of [0, 1]) grooveStep(b, step * 2 + k, t0 + k * (sd / 2), sd / 2, { key: ctx.key, next: ctx.next, root: ctx.root, bar: m.i, E, st, fill, crash });
  return true;
}
