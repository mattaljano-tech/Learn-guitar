const QUIZ_POOL = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'E7', 'A7', 'Cmaj7', 'Fmaj7'];
const makeQ = (prev) => { let ans; do ans = QUIZ_POOL[Math.floor(Math.random() * QUIZ_POOL.length)]; while (ans === prev);
  return { ans, opts: shuffle([ans, ...shuffle(QUIZ_POOL.filter((k) => k !== ans)).slice(0, 3)]) }; };

function Quiz({ easy, onAnswer, record }) {
  const [mode, setMode] = useState('se');
  const [q, setQ] = useState(() => makeQ());
  const [picked, setPicked] = useState(null);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState({ r: 0, t: 0 });
  const [gain, setGain] = useState(null);
  const playQ = () => engine.playChord(voicing(q.ans, easy).frets);
  useEffect(() => { if (mode === 'hor') playQ(); }, [q, mode]);
  const answer = (k) => {
    if (picked) return; setPicked(k);
    const ok = k === q.ans, c = ok ? combo + 1 : 0;
    setCombo(c); setScore((s) => ({ r: s.r + (ok ? 1 : 0), t: s.t + 1 }));
    if (mode === 'se') playQ();
    const xp = onAnswer(ok, c); setGain(ok ? { xp, id: Math.random() } : null);
    setTimeout(() => { setPicked(null); setQ((old) => makeQ(old.ans)); }, ok ? 1000 : 2000);
  };
  return html`<section className="card" style=${{ display: 'grid', gap: 18 }}>
    <div className="row between">
      <div className="seg" role="group" aria-label="Quizläge">
        <button aria-pressed=${mode === 'se'} onClick=${() => setMode('se')}>Se greppet</button>
        <button aria-pressed=${mode === 'hor'} onClick=${() => setMode('hor')}>Hör ackordet</button>
      </div>
      <div className="row" style=${{ gap: 16 }}>
        <span className="combo">Combo ×${combo}</span>
        <span className="muted mono" style=${{ fontSize: 13 }}>${score.r}/${score.t} rätt · rekord ${record}</span>
      </div>
    </div>
    <div className="quiz">
      <div style=${{ display: 'grid', justifyItems: 'center' }}>
        ${mode === 'se' ? html`<div style=${{ width: '100%', maxWidth: 220 }}><${Diagram} k=${q.ans} easy=${easy} hide=${!picked} onClick=${playQ} /></div>`
          : html`<button className="listen" onClick=${playQ}>${I.play}Spela igen</button>`}
      </div>
      <div style=${{ display: 'grid', gap: 12 }}>
        <p className="lead">${mode === 'se' ? 'Vilket ackord visar greppet?' : 'Vilket ackord hör du? Lyssna på om det låter glatt (dur) eller vemodigt (moll).'}</p>
        <div className="opts">${q.opts.map((k) => html`<button key=${k} className=${'opt' + (picked && k === q.ans ? ' ok' : picked === k ? ' bad' : '')} onClick=${() => answer(k)}>${CHORD_DB[k].name}</button>`)}</div>
        <div style=${{ minHeight: 22 }}>${gain ? html`<span key=${gain.id} className="floatxp">+${gain.xp} XP</span>`
          : picked && picked !== q.ans ? html`<span className="muted">Det var ${CHORD_DB[q.ans].fullName}. ${CHORD_DB[q.ans].description}</span>` : null}</div>
      </div>
    </div>
  </section>`;
}

// Nivå 2 och 3 i Ackordbyte: tre ackord i följd, och hela följden i en låtdel
const SEQ3 = [['G', 'D', 'Am'], ['G', 'D', 'C'], ['Em', 'C', 'G'], ['C', 'G', 'Am'], ['Am', 'F', 'C'], ['G', 'Em', 'C'], ['A', 'D', 'E'], ['D', 'A', 'Bm']];
const SEQ4 = [['G', 'D', 'Em', 'C'], ['C', 'G', 'Am', 'F'], ['Em', 'C', 'G', 'D'], ['Am', 'F', 'C', 'G'], ['G', 'Em', 'C', 'D'], ['G', 'D', 'Am', 'G', 'D', 'C']];
function songSeq(id) {
  const so = INITIAL_SONGS.find((x) => x.id === id); if (!so) return { three: [], full: [] };
  const coll = (l) => l.filter((k, i) => i === 0 || k !== l[i - 1]);
  const full = [], three = [], seen = new Set();
  so.form.forEach((p) => { let q = coll(p.bars.flatMap((b) => [].concat(b).filter((k, i, a) => i === 0 || k !== a[i - 1])));
    // en del som upprepar sig (G D Am G D Am …) kortas till ett varv
    for (let L = 2; L <= q.length / 2; L++) { if (q.length % L === 0 && q.every((k, i) => k === q[i % L])) { q = q.slice(0, L); break; } }
    if (q.length > 1 && q[q.length - 1] === q[0]) q = q.slice(0, -1);
    const k = q.join('-'); if (q.length >= 3 && q.length <= 8 && !seen.has(k)) { seen.add(k); full.push(q); }
    for (let i = 0; i + 3 <= q.length; i++) { const t = q.slice(i, i + 3), tk = [0, 1, 2].map((r) => [...t.slice(r), ...t.slice(0, r)].join('-')).sort()[0]; if (new Set(t).size === 3 && !seen.has('3:' + tk)) { seen.add('3:' + tk); three.push(t); } } });
  return { three: three.slice(0, 6), full: full.slice(0, 4) };
}
const PAIRS = [['Am', 'Em'], ['Em', 'C'], ['Em', 'G'], ['Am', 'C'], ['C', 'G'], ['G', 'D'], ['D', 'A'], ['Am', 'E'], ['C', 'Fmaj7'], ['Em7', 'Cadd9'], ['Dsus4', 'A7sus4'], ['F', 'C'], ['Dm', 'E']];
function Challenge({ easy, pair, setPair, best, onFinish, fixed = false }) {
  const N = pair.length, nextK = (i) => pair[(i + 1) % N], keyOf = pair.join('-');
  const [chLvl, setLvlS] = useState(() => (pair.length > 3 ? 3 : pair.length === 3 ? 2 : 1));
  const [songPick, setSongPick] = useState('knockin');
  useEffect(() => { setLvlS((v) => (N === 2 ? 1 : N > 3 ? 3 : v === 3 ? 3 : 2)); }, [N]);
  const setLvl = (v) => { setLvlS(v); const l = v === 1 ? PAIRS[0] : v === 2 ? SEQ3[0] : SEQ4[0]; setPair(l); };
  const [phase, setPhase] = useState('idle');
  const [cd, setCd] = useState(3);
  const [left, setLeft] = useState(60);
  const [count, setCount] = useState(0);
  const [result, setResult] = useState(null);
  const cRef = useRef(0);
  const [input, setInputS] = useState(() => { try { return localStorage.getItem('ng-chal-input') || 'tap'; } catch (e) { return 'tap'; } });
  const setInput = (v) => { setInputS(v); try { localStorage.setItem('ng-chal-input', v); } catch (e) {} };
  const [micErr, setMicErr] = useState(false);
  const micR = useRef(null), rafR = useRef(0), lvl = useRef(null), heard = useRef(null);
  const stopMic = () => { cancelAnimationFrame(rafR.current); if (micR.current) micR.current.stop(); micR.current = null; };
  useEffect(() => stopMic, []);
  // mikrofonläge: räkna ett byte varje gång appen hör nästa ackord i paret
  const listen = async () => {
    const m = new Mic(); await m.start({ aec: false }); micR.current = m;
    const cal = micCal(); let last = 0, chk = 0, streak = 0;
    const loop = (t) => {
      rafR.current = requestAnimationFrame(loop); m.read(); const r = m.rms();
      if (lvl.current) lvl.current.style.width = Math.min(100, r * 600) + '%';
      if (t - chk < 70) return; chk = t;
      if (r < cal.gate * 2) { streak = 0; return; }
      const { ch, tot } = m.chroma(); if (tot <= 0) return;
      const want = pair[(cRef.current + 1) % N], other = pair[cRef.current % N];
      const share = (k) => { const ps = chordPcs(k, easy); let v = 0; ch.forEach((x, pc) => { if (ps.has(pc)) v += x; }); return v / tot; };
      const a = share(want), b = share(other), need = 0.25 + chordPcs(want, easy).size * 0.07;
      // nästa ackord måste dominera två mätningar i rad
      streak = a >= need && a > b + 0.05 ? streak + 1 : 0;
      if (streak >= 2 && t - last > 300) { streak = 0; last = t; cRef.current++; setCount(cRef.current); }
    };
    rafR.current = requestAnimationFrame(loop);
  };
  const prevBest = best[keyOf] || (N === 2 ? best[pair[1] + '-' + pair[0]] : 0) || 0;
  const start = async () => {
    setMicErr(false);
    if (input === 'mic') { try { await listen(); } catch (e) { setMicErr(true); return; } }
    engine.now(); setCount(0); cRef.current = 0; setResult(null); setPhase('count'); setCd(3); engine.click(engine.now(), true);
    let c = 3; const iv = setInterval(() => {
      c--; if (c > 0) { setCd(c); engine.click(engine.now(), true); return; }
      clearInterval(iv); setPhase('run'); if (input !== 'mic') engine.playChord(voicing(pair[0], easy).frets);
      const end = performance.now() + 60000;
      const t = setInterval(() => {
        const l = Math.max(0, (end - performance.now()) / 1000); setLeft(l);
        if (l <= 0) { clearInterval(t); stopMic(); setPhase('done'); const n = cRef.current; setResult({ n, rec: n > prevBest, prev: prevBest }); onFinish(n, pair); engine.click(engine.now(), true); }
      }, 100);
    }, 1000);
  };
  const tap = () => {
    if (phase !== 'run' || input === 'mic') return;
    cRef.current++; setCount(cRef.current);
    engine.strum(voicing(pair[cRef.current % N], easy).frets, engine.now(), 'D', { vel: 0.75, stagger: 0.012 });
  };
  useEffect(() => {
    const h = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && phase === 'run') { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  const curIdx = count % N;
  const songSeqs = useMemo(() => songSeq(songPick), [songPick]);
  return html`<section className="card" style=${{ display: 'grid', gap: 18 }}>
    ${!fixed && (phase === 'idle' || phase === 'done') ? html`<div className="seg chal-lvl" role="group" aria-label="Nivå">
      ${[[1, '1 · Två ackord'], [2, '2 · Tre i följd'], [3, '3 · Hela följden']].map(([v, l]) => html`<button key=${v} aria-pressed=${chLvl === v} onClick=${() => setLvl(v)}>${l}</button>`)}</div>
    <p className="muted chal-lvl-tip">${chLvl === 1 ? 'Byt fram och tillbaka mellan två ackord.' : chLvl === 2 ? 'Tre ackord i rad, som de kommer i låten. Efter det sista börjar du om.' : 'Hela ackordföljden i en låtdel, i ordning, om och om igen.'}</p>
    <div className="row" style=${{ gap: 6 }}>
      ${(chLvl === 1 ? PAIRS : chLvl === 2 ? SEQ3 : SEQ4).map((p) => html`<button key=${p.join()} className=${'chip' + (p.join('-') === keyOf ? ' on' : '')} onClick=${() => setPair(p)}>${p.map((k) => CHORD_DB[k].name).join(chLvl === 1 ? ' ↔ ' : ' → ')}</button>`)}
    </div>
    ${chLvl === 1 ? html`<div className="row chal-own" style=${{ gap: 8, alignItems: 'center' }}><span className="label">Eget byte</span>
      <select aria-label="Första ackordet" value=${pair[0]} onChange=${(e) => setPair([e.target.value, pair[1] === e.target.value ? pair[0] : pair[1]])}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name}</option>`)}</select>
      <span>↔</span>
      <select aria-label="Andra ackordet" value=${pair[1]} onChange=${(e) => setPair([pair[0] === e.target.value ? pair[1] : pair[0], e.target.value])}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name}</option>`)}</select></div>`
    : html`<div className="row chal-own" style=${{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="label">Från en låt</span>
      <select aria-label="Låt" value=${songPick} onChange=${(e) => { setSongPick(e.target.value); const q = songSeq(e.target.value); const l = chLvl === 2 ? q.three[0] : q.full[0]; if (l) setPair(l); }}>${INITIAL_SONGS.map((x) => html`<option key=${x.id} value=${x.id}>${x.title}</option>`)}</select>
      ${(chLvl === 2 ? songSeqs.three : songSeqs.full).map((p) => html`<button key=${p.join()} className=${'chip' + (p.join('-') === keyOf ? ' on' : '')} onClick=${() => setPair(p)}>${p.map((k) => CHORD_DB[k].name).join(' → ')}</button>`)}</div>`}` : null}
    ${phase === 'idle' || phase === 'done' ? html`<div className="row between"><span className="label">Räkna bytena</span>
      <div className="seg" role="group" aria-label="Räkna bytena">
        <button aria-pressed=${input === 'tap'} onClick=${() => setInput('tap')}>Jag trycker</button>
        <button aria-pressed=${input === 'mic'} onClick=${() => setInput('mic')}>Mikrofonen lyssnar</button>
      </div></div>` : null}
    ${micErr ? MIC_BLOCKED : null}
    <div className="chal">
      <div className=${'pair' + (N > 2 ? ' seq' : '')}>${pair.map((k, i) => html`${i ? html`<span key=${'a' + i} style=${{ padding: 0 }}>${N === 2 ? '↔' : '→'}</span>` : null}<span key=${'c' + i} className=${phase === 'run' && curIdx === i ? 'on' : ''}>${CHORD_DB[k].name}</span>`)}</div>
      ${phase === 'idle' ? html`<p className="lead">${N === 2 ? 'Byt fram och tillbaka mellan greppen i en minut.' : 'Spela ackorden i ordning i en minut och börja om efter det sista.'} Slå an ackordet och tryck på knappen (eller mellanslag) varje gång du har bytt. Ditt rekord: <strong>${prevBest}</strong> byten.</p>
        <button className="play" onClick=${start}>${I.play}Starta minuten</button>` : null}
      ${phase === 'count' ? html`<div className="count" style=${{ color: 'var(--brass)' }}>${cd}</div><p className="muted">Lägg fingrarna på ${CHORD_DB[pair[0]].name}</p>` : null}
      ${phase === 'run' ? html`<div className="timer"><div className="xpbar"><i style=${{ width: (left / 60 * 100) + '%' }}></i></div><p className="mono muted" style=${{ marginTop: 6 }}>${Math.ceil(left)} s kvar</p></div>
        <div className="count">${count}</div>
        ${input === 'mic' ? html`<div className="chal-mic"><b>Byt till ${CHORD_DB[nextK(count)].name} och slå an</b><div className="gh-lvl cc-lvl" style=${{ width: '100%' }}><i ref=${lvl}></i></div><small className="muted">Appen räknar bytet när den hör rätt ackord</small></div>`
          : html`<button className="tapbtn" onClick=${tap}>Bytt! → ${CHORD_DB[nextK(count)].name}</button>`}` : null}
      ${phase === 'done' && result ? html`<div className="count">${result.n}</div>
        <p className="chal-rec">Rekord ${pair.map((k) => CHORD_DB[k].name).join(N === 2 ? ' ↔ ' : ' → ')}: <b>${Math.max(result.n, result.prev)}</b></p>
        <p className="lead">${result.rec ? (result.prev ? 'Nytt rekord! Förra bästa var ' + result.prev + '.' : 'Första gången med det här bytet, så det här är ditt rekord nu.') : 'Fortsätt nöta, så kommer det.'} Gör utmaningen en gång om dagen för samma par och se siffran växa.</p>
        <button className="play" onClick=${start}>${I.play}En gång till</button>` : null}
    </div>
    <div className="diagrams" style=${{ maxWidth: 320, margin: '0 auto', width: '100%', gridTemplateColumns: 'repeat(' + Math.min(N, 4) + ', minmax(0,1fr))', maxWidth: N > 2 ? 520 : 320 }}>
      ${pair.map((k, i) => html`<${Diagram} key=${k + i} k=${k} easy=${easy} selected=${phase === 'run' && curIdx === i} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`)}
    </div>
  </section>`;
}

/* Fri träning: appen lyssnar medan du byter i din egen takt och ger feedback efteråt */
const fmtSec = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
function summarizePractice(recs, pair) {
  const times = recs.filter((r) => r.ms > 0 && r.ms < 8000); // längre uppehåll räknas som paus
  const mean = (l) => l.reduce((s, r) => s + r.ms, 0) / l.length;
  const dirs = [[pair[0], pair[1]], [pair[1], pair[0]]].map(([from, to]) => {
    const l = times.filter((r) => r.from === from && r.to === to);
    return { from, to, n: l.length, avg: l.length ? mean(l) : 0 };
  }).filter((d) => d.n > 0);
  const judged = recs.filter((r) => r.ok !== null), clean = judged.filter((r) => r.ok).length;
  const tipCount = {};
  judged.forEach((r) => r.tips.forEach((t) => { tipCount[t] = (tipCount[t] || 0) + 1; }));
  const tips = Object.entries(tipCount).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([text, n]) => ({ text, n }));
  const slow = dirs.length === 2 && Math.abs(dirs[0].avg - dirs[1].avg) > 150 ? (dirs[0].avg > dirs[1].avg ? dirs[0] : dirs[1]) : null;
  return { hits: recs.length, changes: times.length, avg: times.length ? mean(times) : 0, best: times.length ? Math.min(...times.map((r) => r.ms)) : 0, dirs, judged: judged.length, clean, tips, slow };
}
function PracticeCoach({ easy, pair, setPair, onFinish }) {
  const [phase, setPhase] = useState('idle');
  const [live, setLive] = useState({ n: 0, ms: 0, ok: null, msg: '' });
  const [sum, setSum] = useState(null);
  const [micErr, setMicErr] = useState(false);
  const micR = useRef(null), rafR = useRef(0), lvl = useRef(null), stateR = useRef(null);
  const stopMic = () => { cancelAnimationFrame(rafR.current); if (micR.current) micR.current.stop(); micR.current = null; };
  useEffect(() => stopMic, []);
  const judgeJob = (S) => {
    const j = S.job; if (!j) return; S.job = null;
    if (j.frames < 3) return; // för kort anslag för att bedöma
    const out = judgeChord(j.k, easy, j.acc);
    j.rec.ok = out.ok; j.rec.tips = out.tips;
    setLive((l) => ({ ...l, ok: out.ok, msg: out.ok ? 'Rent ackord!' : out.tips[0] }));
  };
  const start = async () => {
    setMicErr(false); setSum(null); setLive({ n: 0, ms: 0, ok: null, msg: '' });
    const m = new Mic();
    try { await m.start({ aec: false }); } catch (e) { setMicErr(true); return; }
    micR.current = m; setPhase('run');
    const cal = micCal(), S = { n: 0, lastHit: 0, chk: 0, streak: 0, job: null, recs: [] };
    stateR.current = S;
    const share = (ch, tot, k) => { const ps = chordPcs(k, easy); let v = 0; ch.forEach((x, pc) => { if (ps.has(pc)) v += x; }); return v / tot; };
    const loop = (t) => {
      rafR.current = requestAnimationFrame(loop); m.read(); const r = m.rms();
      if (lvl.current) lvl.current.style.width = Math.min(100, r * 600) + '%';
      if (S.job) {
        const age = t - S.job.t;
        if (age > 120 && age < 800) { m.notes(S.job.acc); S.job.frames++; }
        if (age >= 800) judgeJob(S);
      }
      if (t - S.chk < 70) return; S.chk = t;
      if (r < cal.gate * 2) { S.streak = 0; return; }
      const { ch, tot } = m.chroma(); if (tot <= 0) return;
      const want = pair[S.n % 2], other = pair[(S.n + 1) % 2];
      const a = share(ch, tot, want), b = share(ch, tot, other), need = 0.25 + chordPcs(want, easy).size * 0.07;
      S.streak = a >= need && a > b + 0.05 ? S.streak + 1 : 0;
      if (S.streak >= 2 && t - S.lastHit > 300) {
        judgeJob(S);
        const ms = S.lastHit ? t - S.lastHit : 0, rec = { from: other, to: want, ms, ok: null, tips: [] };
        S.recs.push(rec); S.job = { t, k: want, acc: new Array(128).fill(0), frames: 0, rec };
        S.lastHit = t; S.streak = 0; S.n++;
        setLive((l) => ({ ...l, n: S.n, ms, ok: null, msg: '' }));
      }
    };
    rafR.current = requestAnimationFrame(loop);
  };
  const finish = () => {
    const S = stateR.current; judgeJob(S); stopMic();
    const out = summarizePractice(S.recs, pair), key = 'ng-coach-' + pair.join('-');
    try { out.prev = Number(localStorage.getItem(key)) || 0; if (out.avg) localStorage.setItem(key, String(Math.round(out.avg))); } catch (e) { out.prev = 0; }
    setSum(out); setPhase('done');
    if (out.changes > 0) onFinish(out, pair);
  };
  const next = pair[live.n % 2];
  return html`<section className="card" style=${{ display: 'grid', gap: 18 }}>
    ${phase !== 'run' ? html`<div className="row" style=${{ gap: 6 }}>
      ${PAIRS.map((p) => html`<button key=${p.join()} className=${'chip' + (p[0] === pair[0] && p[1] === pair[1] ? ' on' : '')} onClick=${() => setPair(p)}>${p[0]} ↔ ${p[1]}</button>`)}
    </div>` : null}
    ${micErr ? MIC_BLOCKED : null}
    <div className="chal">
      <div className="pair"><span className=${phase === 'run' && next === pair[0] ? 'on' : ''}>${CHORD_DB[pair[0]].name}</span><span style=${{ padding: 0 }}>↔</span><span className=${phase === 'run' && next === pair[1] ? 'on' : ''}>${CHORD_DB[pair[1]].name}</span></div>
      ${phase === 'idle' ? html`<p className="lead">Byt mellan ackorden i din egen takt, utan klocka. Appen lyssnar, mäter hur lång tid bytena tar och hör vilka strängar som inte klingar.</p>
        <button className="play" onClick=${start}>${I.play}Börja lyssna</button>` : null}
      ${phase === 'run' ? html`<div className="count">${live.n}</div>
        <div className="chal-mic"><b>Slå an ${CHORD_DB[next].name}</b><div className="gh-lvl cc-lvl" style=${{ width: '100%' }}><i ref=${lvl}></i></div>
          <small className="muted" aria-live="polite" style=${{ minHeight: 40 }}>${live.ms ? 'Bytet tog ' + fmtSec(live.ms) + '. ' : ''}${live.msg || (live.n ? '' : 'Vänta tills appen hör ackordet innan du byter.')}</small></div>
        <button className="chip warn" onClick=${finish}>Klar, visa feedback</button>` : null}
      ${phase === 'done' && sum ? html`<div style=${{ display: 'grid', gap: 10, width: '100%', textAlign: 'left' }}>
        ${sum.hits === 0 ? html`<p className="lead">Appen hörde inga ackord. Kontrollera att mikrofonen får lyssna och kalibrera den under Stämmare.</p>` : html`
          <div className="coach"><span className="big">${sum.changes}</span><div><b>byten</b><br />${sum.changes ? 'Snitt ' + fmtSec(sum.avg) + ', snabbast ' + fmtSec(sum.best) + '.' : 'Spela minst två ackord för att mäta ett byte.'}${sum.prev && sum.avg ? (sum.avg < sum.prev ? ' Snabbare än förra gången (' + fmtSec(sum.prev) + ').' : ' Förra gången: ' + fmtSec(sum.prev) + '.') : ''}</div></div>
          ${sum.judged ? html`<div className="coach"><span className="big">${sum.clean}/${sum.judged}</span><div><b>rena ackord</b>${sum.tips.map((t) => html`<br key=${t.text} />`)}${sum.tips.map((t) => html`<span key=${'t' + t.text} style=${{ display: 'block' }}>${t.text} (${t.n} ggr)</span>`)}</div></div>` : null}
          ${sum.slow ? html`<p className="lead">Öva extra på <strong>${CHORD_DB[sum.slow.from].name} → ${CHORD_DB[sum.slow.to].name}</strong>. Det bytet tar längst, ${fmtSec(sum.slow.avg)} i snitt.</p>` : null}`}
        <button className="play" style=${{ justifySelf: 'center' }} onClick=${start}>${I.play}Träna igen</button></div>` : null}
    </div>
    <div className="diagrams" style=${{ maxWidth: 320, margin: '0 auto', width: '100%', gridTemplateColumns: '1fr 1fr' }}>
      ${pair.map((k, i) => html`<${Diagram} key=${k + i} k=${k} easy=${easy} selected=${phase === 'run' && next === k} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`)}
    </div>
  </section>`;
}

