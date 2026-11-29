/* ---------------------------------------------------------------- ackordblad: tolka inklistrad text */
const SECTION_SV = [[/^(pre[- ]?chorus|förrefräng|brygga)/i, 'Förrefräng'], [/^(chorus|refräng|refrain|ref)/i, 'Refräng'], [/^(verse|vers)/i, 'Vers'], [/^(bridge|stick)/i, 'Stick'],
  [/^intro/i, 'Intro'], [/^(outro|avslut|ending)/i, 'Avslut'], [/^(instrumental|interlude|mellanspel)/i, 'Mellanspel'], [/^solo/i, 'Solo'], [/^(hook)/i, 'Refräng']];
const CHORD_RE = /^([A-G])(#|b)?((?:maj|min|m|M|dim|aug|sus|add|°|\+|-)?[0-9]*(?:sus[24]?|add[0-9]+|maj[0-9]*|[0-9]+)*)(\/[A-G](#|b)?)?$/;
const FLAT2SHARP = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', 'A#': 'Bb' };
function chordKey(raw) {
  const m = CHORD_RE.exec(raw.replace(/[()*]/g, '')); if (!m) return null;
  let root = m[1] + (m[2] || ''); root = FLAT2SHARP[root] || root;
  let suf = (m[3] || '').replace(/^min/, 'm').replace(/^-/, 'm').replace(/^M7|^Δ/, 'maj7');
  const names = {}; for (const k of CHORD_KEYS) { const n = CHORD_DB[k].name; if (!(n in names) || k === n) names[n] = k; }
  const tries = [suf, suf.replace(/add[0-9]+|6|9|11|13/g, ''), suf.replace(/^(m?)maj7.*/, '$1').replace(/^(m?)7.*/, '$17'), suf.replace(/^(m?)7.*/, '$1'),
    suf.replace(/sus[24]?/, ''), suf.startsWith('m') && !suf.startsWith('maj') ? 'm' : ''];
  for (let i = 0; i < tries.length; i++) { const k = names[root + tries[i]]; if (k) return { key: k, simplified: i > 0 || !!m[4], orig: raw }; }
  return { key: null, orig: raw };
}
const isChordTok = (t) => CHORD_RE.test(t.replace(/[()*]/g, '')) || /^(N\.?C\.?)$/i.test(t);
function parseSheet(text, perBar = 1) {
  const parts = []; let cur = null, capo = 0; const unknown = new Set(), simplified = {};
  const push = (name) => { cur = { part: name, bars: [] }; parts.push(cur); };
  const addChords = (list, repeat = 1) => {
    if (!cur) push('Vers');
    const keys = list.map((t) => { const r = chordKey(t); if (!r || !r.key) { if (!/^N\.?C/i.test(t)) unknown.add(t); return null; } if (r.simplified) simplified[t] = CHORD_DB[r.key].name; return r.key; }).filter(Boolean);
    for (let n = 0; n < repeat; n++) {
      if (perBar === 2) for (let i = 0; i < keys.length; i += 2) cur.bars.push(keys[i + 1] && keys[i + 1] !== keys[i] ? [keys[i], keys[i + 1]] : keys[i]);
      else keys.forEach((k) => cur.bars.push(k));
    }
  };
  for (let line of text.replace(/\r/g, '').split('\n')) {
    const cm = /capo\s*[:\-]?\s*(\d+)/i.exec(line); if (cm) { capo = +cm[1]; continue; }
    const t = line.trim(); if (!t) continue;
    const head = /^\[([^\]]+)\]$/.exec(t) || /^([A-Za-zÅÄÖåäö\- ]+?)\s*[0-9]*\s*:$/.exec(t) || /^(intro|verse|vers|chorus|refräng|bridge|stick|outro|pre[- ]?chorus|instrumental|solo|interlude)\s*[0-9]*$/i.exec(t);
    if (head && !isChordTok(head[1].trim())) { const nm = head[1].trim(); const sv = SECTION_SV.find(([re]) => re.test(nm)); push(sv ? sv[1] : nm.charAt(0).toUpperCase() + nm.slice(1)); continue; }
    // ChordPro: [Am]text[C]text
    const inl = [...t.matchAll(/\[([^\]]+)\]/g)].map((x) => x[1]).filter(isChordTok);
    if (inl.length && t.replace(/\[[^\]]+\]/g, '').trim().length > 0) { addChords(inl); continue; }
    const rep = /(?:^|\s)[x×](\d)\s*$|\((?:x|×)?(\d)x?\)\s*$/i.exec(t); const times = rep ? +(rep[1] || rep[2]) : 1;
    const body = rep ? t.slice(0, rep.index) : t;
    // takter med |
    if (body.includes('|')) {
      const segs = body.split('|').map((x) => x.trim().split(/\s+/).filter(Boolean)).filter((x) => x.length);
      if (segs.length && segs.every((sg) => sg.every((tok) => isChordTok(tok) || /^[-\/.%]+$/.test(tok)))) {
        if (!cur) push('Vers');
        for (let n = 0; n < times; n++) segs.forEach((sg) => { const ks = sg.filter(isChordTok).map((x) => { const r = chordKey(x); if (!r || !r.key) { unknown.add(x); return null; } if (r.simplified) simplified[x] = CHORD_DB[r.key].name; return r.key; }).filter(Boolean); if (ks.length) cur.bars.push(ks.length > 1 && ks[1] !== ks[0] ? [ks[0], ks[1]] : ks[0]); });
        continue;
      }
    }
    const toks = body.split(/\s+/).filter((x) => x && !/^[-–|.,]+$/.test(x));
    if (toks.length && toks.filter(isChordTok).length / toks.length >= 0.75) addChords(toks.filter(isChordTok), times);
  }
  return { parts: parts.filter((p) => p.bars.length), capo, unknown: [...unknown], simplified };
}

// ---------------------------------------------------------------- Fas 5: låtar från ljudfiler (t.ex. Suno)
// Samma analys som Jamma, men på en hel ljudfil: anslag (tempo och komp) och ackord bildruta för bildruta.
function fftMag(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) {
      const k = i + j, l = k + len / 2, tr = re[l] * cr - im[l] * ci, ti = re[l] * ci + im[l] * cr;
      re[l] = re[k] - tr; im[l] = im[k] - ti; re[k] += tr; im[k] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
async function analyzeAudioFile(file, easy, onProg, wantEv) {
  engine.init();
  const ab = await file.arrayBuffer(), buf = await engine.ctx.decodeAudioData(ab.slice(0));
  const sr0 = buf.sampleRate, chs = buf.numberOfChannels, L0 = buf.length, D = 2, sr = sr0 / D, L = Math.floor(L0 / D), x = new Float32Array(L);
  const c0 = buf.getChannelData(0), c1 = chs > 1 ? buf.getChannelData(1) : c0;
  for (let i = 0; i < L; i++) { const j = i * D; x[i] = (c0[j] + c1[j] + c0[j + 1] + c1[j + 1]) * 0.25; }
  const N = 4096, H = 1024, win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const binHz = sr / N, lo = Math.ceil(70 / binHz), hi = Math.floor(1000 / binHz), fhi = Math.floor(5000 / binHz), pcOf = [];
  for (let k = 0; k <= fhi; k++) pcOf[k] = k ? ((Math.round(12 * Math.log2((k * binHz) / 440)) + 69) % 12 + 12) % 12 : 0;
  const frames = Math.max(0, Math.floor((L - N) / H)), flux = new Float32Array(frames), chords = new Array(frames), re = new Float32Array(N), im = new Float32Array(N);
  let prev = new Float32Array(fhi + 1), rmsMax = 0; const rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const o = f * H; let e = 0;
    for (let i = 0; i < N; i++) { const v = x[o + i]; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    rms[f] = Math.sqrt(e / N); if (rms[f] > rmsMax) rmsMax = rms[f];
    fftMag(re, im);
    const ch = new Array(12).fill(0); let fl = 0;
    for (let k = 1; k <= fhi; k++) { const m = Math.hypot(re[k], im[k]), lm = Math.log1p(m * 10); const d = lm - prev[k]; if (d > 0) fl += d; prev[k] = lm; if (k >= lo && k <= hi) ch[pcOf[k]] += m; }
    flux[f] = fl; chords[f] = ch;
    if (f % 200 === 0) { onProg && onProg(f / frames); await new Promise((r) => setTimeout(r, 0)); }
  }
  // anslag: toppar i spektralflödet över ett glidande medelvärde
  const dt = H / sr, onsets = [], W = Math.round(0.5 / dt); let fmax = 0; for (let f = 0; f < frames; f++) if (flux[f] > fmax) fmax = flux[f];
  for (let f = 1; f < frames - 1; f++) {
    let s = 0, c = 0; for (let j = Math.max(0, f - W); j < Math.min(frames, f + W); j++) { s += flux[j]; c++; }
    const thr = (s / c) * 1.35 + fmax * 0.02;
    if (flux[f] > thr && flux[f] >= flux[f - 1] && flux[f] > flux[f + 1] && (!onsets.length || f * dt - onsets[onsets.length - 1].t > 0.09)) {
      const sN = Math.min(1, flux[f] / (fmax * 0.6)); onsets.push({ t: f * dt + N / 2 / sr, s: sN, h: Math.max(0.3, sN) });
    }
  }
  // ackord: gissning per bildruta, utjämnad, ihopslagen till delar på minst 0,4 s
  const raw = chords.map((ch, f) => (rms[f] > rmsMax * 0.05 ? guessChord(ch, easy) : null)), segs = []; let cur = null, t0 = 0;
  for (let f = 0; f < frames; f++) {
    const cnt = {}; for (let j = Math.max(0, f - 4); j <= Math.min(frames - 1, f + 4); j++) if (raw[j]) cnt[raw[j]] = (cnt[raw[j]] || 0) + 1;
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0], k = top && top[1] >= 4 ? top[0] : cur;
    if (k !== cur) { if (cur && f * dt - t0 >= 0.4) segs.push({ k: cur, t0, t1: f * dt }); cur = k; t0 = f * dt; }
  }
  if (cur) segs.push({ k: cur, t0, t1: frames * dt });
  if (wantEv) {
    // upp eller ner: samma mått som i det levande jammet, mätt på originalljudet runt varje anslag
    const xm = new Float32Array(L0); for (let i = 0; i < L0; i++) xm[i] = (c0[i] + c1[i]) * 0.5;
    const w = Math.max(1, Math.round(sr0 * 0.002));
    for (const o of onsets) {
      // finjustera anslaget till där energin stiger brantast
      const a = Math.max(w, Math.round((o.t - 0.07) * sr0)), b = Math.min(L0 - w, Math.round((o.t + 0.05) * sr0));
      let bi = Math.round(o.t * sr0), bv = -1, pe = 0;
      for (let i = a; i < b; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += xm[j] * xm[j]; if (e - pe > bv) { bv = e - pe; bi = i; } pe = e; }
      o.t = bi / sr0;
      const sg = segs.find((g) => o.t >= g.t0 && o.t < g.t1);
      const p0 = Math.round(0.15 * sr0), s0 = bi - p0, s1 = bi + Math.round(0.2 * sr0);
      o.f = null; if (s0 >= 0 && s1 <= L0) { try { o.f = strumFeat(xm.subarray(s0, s1), sr0, p0 - Math.round(0.03 * sr0), p0 + Math.round(0.05 * sr0), chordHz(sg && sg.k, easy)); } catch (e) { o.f = null; } }
    }
  }
  onProg && onProg(1);
  const r = analyzeJam(onsets, segs);
  if (wantEv) {
    r.ev = { on: onsets.map((o) => [Math.round(o.t * 1000) / 1000, o.d || '']), segs: segs.map((g) => [Math.round(g.t0 * 1000) / 1000, Math.round(g.t1 * 1000) / 1000, g.k]) };
    try { r.parts = analyzeSections(onsets, segs).map((p) => ({ from: p.from, to: p.to, bpm: p.bpm, name: p.name, pattern: p.pattern, loop: p.loop })); } catch (e) { r.parts = []; }
  }
  return { ...r, dur: buf.duration };
}
// Capo-förslag: hitta ett capoläge där låtens svåra grepp blir öppna grepp
const OPEN_EASY = new Set(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'E7', 'A7', 'D7', 'G7', 'C7', 'B7', 'Am7', 'Em7', 'Dm7', 'Fmaj7', 'Cmaj7', 'Gmaj7', 'Dmaj7', 'Asus2', 'Asus4', 'Dsus2', 'Dsus4', 'Esus4', 'Cadd9', 'Em7', 'A7sus4']);
const NOTE_S = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FLAT_OF = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' };
const shiftChord = (k, semi) => {
  const m = /^([A-G][#b]?)(.*)$/.exec(k); if (!m) return null;
  const pc = PC_OF[m[1]]; if (pc == null) return null;
  const nr = NOTE_S[((pc + semi) % 12 + 12) % 12], cand = [nr + m[2], (FLAT_OF[nr] || nr) + m[2]];
  return cand.find((c) => CHORD_DB[c]) || cand[0];
};
function capoTip(chords) {
  const hard = chords.filter((k) => !OPEN_EASY.has(k)); if (!hard.length) return null;
  let best = null;
  for (let c = 1; c <= 7; c++) {
    const sh = chords.map((k) => shiftChord(k, -c)); if (sh.some((k) => !k || !CHORD_DB[k])) continue;
    const h = sh.filter((k) => !OPEN_EASY.has(k)).length;
    if (h < hard.length && (!best || h < best.h || (h === best.h && c < best.c))) best = { c, h, sh };
  }
  return best ? { capo: best.c, from: chords, to: best.sh, left: best.h } : null;
}

function NewSong({ onClose, onSave, easy }) {
  const [tab, setTab] = useState('paste');
  const [name, setName] = useState('');
  const [artist, setArtist] = useState('');
  const [text, setText] = useState('');
  const [perBar, setPerBar] = useState(1);
  const [bpm, setBpm] = useState(80);
  const [chords, setChords] = useState(['Em', 'G', 'D', 'C']);
  const [feel, setFeel] = useState('acoustic');
  const parsed = useMemo(() => (text.trim() ? parseSheet(text, perBar) : null), [text, perBar]);
  const nBars = parsed ? parsed.parts.reduce((a, p) => a + p.bars.length, 0) : 0;
  const [imp, setImp] = useState(null), [impBusy, setImpBusy] = useState(0), [impErr, setImpErr] = useState('');
  const pickFile = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    setImp(null); setImpErr(''); setImpBusy(0.01);
    if (!name.trim()) setName(f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim());
    try {
      const r = await analyzeAudioFile(f, easy, (p) => setImpBusy(Math.max(0.01, p)));
      setImpBusy(0);
      if (!r.bpm || !r.bars.length) { setImpErr('Appen hittade inte tempo och ackord i filen. Prova en låt med tydlig gitarr eller piano och trummor.'); return; }
      setImp(r); setBpm(Math.max(40, Math.min(200, Math.round(r.bpm)))); setFeel(r.feel === 'reggae' ? 'reggae' : 'acoustic');
    } catch (err) { setImpBusy(0); setImpErr('Filen gick inte att läsa. Välj en mp3, m4a eller wav.'); }
  };
  const canSave = name.trim() && (tab === 'pick' || (tab === 'file' ? !!imp : nBars > 0));
  const submit = (e) => {
    e.preventDefault(); if (!canSave) return;
    const form = tab === 'paste' ? parsed.parts : tab === 'file' ? [{ part: 'Låt', bars: imp.bars }] : [{ part: 'Runda', bars: chords }];
    const simp = parsed && Object.keys(parsed.simplified).length ? ' Förenklade ackord: ' + Object.entries(parsed.simplified).map(([a, b]) => a + ' → ' + b).join(', ') + '.' : '';
    onSave({ id: 'custom-' + Date.now(), custom: true, title: name.trim(), artist: artist.trim() || (tab === 'paste' ? 'Inklistrat ackordblad' : tab === 'file' ? 'Från ljudfil' : 'Egen ackordföljd'), level: 'Egen', bpm, feel,
      capo: tab === 'paste' && parsed.capo ? 'Capo ' + parsed.capo : undefined,
      pattern: tab === 'file' && imp.pattern ? imp.pattern : feel === 'reggae' ? P_SKANK : P_FOLK, accents: feel === 'reggae' ? [] : tab === 'file' && imp.pattern ? (imp.meter === 3 ? [0] : [0, imp.pattern.length / 2]) : [0, 6], ...(tab === 'file' && imp.meter === 3 && imp.pattern ? { meter: 3 } : {}),
      tip: tab === 'file' ? 'Ackorden och kompet är uträknade ur ljudfilen, så jämför gärna med originalet och rätta det som låter fel.' : 'Börja med tempotrappan och låt appen höja tempot när bytena sitter.' + simp, form });
  };
  return html`<div className="scrim" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <form className="modal ns" onSubmit=${submit}>
      <div className="row between"><h3 style=${{ fontSize: 20 }}>Lägg till låt</h3><button type="button" className="btn" onClick=${onClose}>Stäng</button></div>
      <div className="seg" role="group" aria-label="Sätt">
        <button type="button" aria-pressed=${tab === 'paste'} onClick=${() => setTab('paste')}>Klistra in ackordblad</button>
        <button type="button" aria-pressed=${tab === 'pick'} onClick=${() => setTab('pick')}>Välj ackord själv</button>
        <button type="button" aria-pressed=${tab === 'file'} onClick=${() => setTab('file')}>Från ljudfil</button>
      </div>
      <div className="ns-row">
        <label className="ns-f"><span className="label">Låt</span><input type="text" id="songname" required placeholder="Till exempel Often" value=${name} onInput=${(e) => setName(e.target.value)} onChange=${() => {}} /></label>
        <label className="ns-f"><span className="label">Artist</span><input type="text" id="songartist" placeholder="Till exempel Ellen Krauss" value=${artist} onInput=${(e) => setArtist(e.target.value)} onChange=${() => {}} /></label>
      </div>
      ${tab === 'file' ? html`
        <p className="muted" style=${{ fontSize: 13 }}>Välj en ljudfil, till exempel en låt du gjort i Suno. Appen räknar ut tempo, komp och ackord takt för takt, på samma sätt som i Jamma.</p>
        <label className="btn" style=${{ cursor: 'pointer', justifySelf: 'start' }}>Välj ljudfil<input type="file" accept="audio/*,.mp3,.m4a,.wav" onChange=${pickFile} style=${{ display: 'none' }} /></label>
        ${impBusy ? html`<div className="h2-week-bar"><i style=${{ width: impBusy * 100 + '%' }}></i></div><small className="muted">Lyssnar igenom låten …</small>` : null}
        ${impErr ? html`<p className="gh-err" style=${{ color: 'var(--text)' }}>${impErr}</p>` : null}
        ${imp ? html`<div className="ns-prev"><div className="ns-part"><span className="label">${imp.bars.length} takter · ${Math.round(imp.bpm)} BPM · ${imp.name}</span>
          <div className="ns-bars">${imp.bars.slice(0, 64).map((b, j) => html`<span key=${j}>${[].concat(b).map((k) => CHORD_DB[k].name).join(' | ')}</span>`)}</div></div>
          <small className="muted">Ackord i låten: ${imp.chords.slice(0, 8).map((k) => CHORD_DB[k].name).join(', ')}</small></div>` : null}`
      : tab === 'paste' ? html`
        <p className="muted" style=${{ fontSize: 13 }}>Kopiera ett ackordblad (till exempel från Ultimate Guitar) och klistra in här. Appen plockar ut ackorden, delarna och capo. Texten sparas inte.</p>
        <textarea id="sheet" rows="7" placeholder=${'[Verse]\nAm   C   F\n…\n[Chorus]\nC   G   Am   F'} value=${text} onInput=${(e) => setText(e.target.value)} onChange=${() => {}}></textarea>
        <div className="row between"><span className="label">Ackord per takt</span>
          <div className="seg" role="group" aria-label="Ackord per takt">
            <button type="button" aria-pressed=${perBar === 1} onClick=${() => setPerBar(1)}>Ett</button>
            <button type="button" aria-pressed=${perBar === 2} onClick=${() => setPerBar(2)}>Två</button>
          </div></div>
        ${parsed ? html`<div className="ns-prev">
          ${parsed.parts.length ? parsed.parts.map((pt, i) => html`<div key=${i} className="ns-part"><span className="label">${pt.part}</span>
            <div className="ns-bars">${pt.bars.map((b, j) => html`<span key=${j}>${[].concat(b).map((k) => CHORD_DB[k].name).join(' | ')}</span>`)}</div></div>`)
            : html`<p className="muted">Hittade inga ackord än. Ackorden ska stå på egna rader eller inom [ ] i texten.</p>`}
          <p className="muted" style=${{ fontSize: 12 }}>${nBars} takter${parsed.capo ? ' · capo ' + parsed.capo : ''}${Object.keys(parsed.simplified).length ? ' · förenklat: ' + Object.entries(parsed.simplified).map(([a, b]) => a + '→' + b).join(', ') : ''}</p>
          ${parsed.unknown.length ? html`<p className="gh-err" style=${{ color: 'var(--text)' }}>Saknar grepp för ${parsed.unknown.join(', ')}. De hoppas över. Prova en capo-version av ackordbladet.</p>` : null}
        </div>` : null}` : html`
        <div className="row between"><span className="label">Takter (${chords.length})</span>
          <div className="row" style=${{ gap: 6 }}>
            <button type="button" className="chip" disabled=${chords.length <= 2} onClick=${() => setChords(chords.slice(0, -1))}>− Takt</button>
            <button type="button" className="chip" disabled=${chords.length >= 16} onClick=${() => setChords([...chords, chords[chords.length - 1]])}>+ Takt</button>
          </div></div>
        <div className="slots">${chords.map((c, i) => html`<select key=${i} id=${'slot' + i} value=${c} onChange=${(e) => { const u = [...chords]; u[i] = e.target.value; setChords(u); }}>
          ${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name}</option>`)}</select>`)}</div>`}
      <div className="row between"><span className="label">Tempo</span><${Bpm} value=${bpm} set=${setBpm} /></div>
      <div className="seg" role="group" aria-label="Spelsätt">
        <button type="button" aria-pressed=${feel === 'acoustic'} onClick=${() => setFeel('acoustic')}>Akustiskt komp</button>
        <button type="button" aria-pressed=${feel === 'reggae'} onClick=${() => setFeel('reggae')}>Reggae-skank</button>
      </div>
      <button type="submit" className="btn primary" disabled=${!canSave}>Spara och öppna</button>
    </form>
  </div>`;
}

