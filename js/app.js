/* ---------------------------------------------------------------- app */
function App() {
  const [tab, setTab] = useState(() => { try { return sessionStorage.getItem('ng-tab') || 'vag'; } catch (e) { return 'vag'; } });
  useEffect(() => { try { sessionStorage.setItem('ng-tab', tab); } catch (e) {} }, [tab]);
  const [lesson, setLesson] = useState(null); // { day, look } – dagens lektion i helskärm
  const [lessonAway, setLessonAway] = useState(false);
  const lessonLeft = useRef(null), lessonTried = useRef('');
  const [prog, setProg] = useState(loadProg);
  const P = useRef(prog);
  const [toasts, setToasts] = useState([]);
  const [focusOn, setFocusOn] = useState(false);
  const [game, setGame] = useState('quiz');
  const [gKey, setGKey] = useState('G');
  const [gPart, setGPart] = useState('foljder');
  const [chPair, setChPair] = useState(['Am', 'Em']);
  const [easy, setEasyS] = useState(() => { try { return localStorage.getItem('ng-easy') === '1'; } catch (e) { return false; } });
  const setEasy = (v) => { setEasyS(v); try { localStorage.setItem('ng-easy', v ? '1' : '0'); } catch (e) {} };
  const [muted, setMuted] = useState(false);
  const [custom, setCustom] = useState(loadCustom);
  const songs = useMemo(() => [...INITIAL_SONGS, ...custom], [custom]);
  const [songId, setSongId] = useState(() => { try { return localStorage.getItem('ng-last-song') || 'three-little-birds'; } catch (e) { return 'three-little-birds'; } });
  const song0 = songs.find((s) => s.id === songId) || songs[0];
  useEffect(() => { setStyle(songBand(song0)); }, [songId]);
  const [patOv, setPatOv] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-pat') || '{}'); } catch (e) { return {}; } });
  const [altOv, setAltOv] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-alt') || '{}'); } catch (e) { return {}; } });
  const altOn = !!(song0.alt && altOv[song0.id]);
  const pickAlt = (on) => { const nx = { ...altOv, [song0.id]: on }; setAltOv(nx); try { localStorage.setItem('ng-alt', JSON.stringify(nx)); } catch (e) {} };
  const song = useMemo(() => {
    const sg = patOv[song0.id] ? { ...song0, pattern: patOv[song0.id] } : song0;
    return altOn ? { ...sg, barPats: song0.alt.pats, accents: song0.alt.accents } : sg;
  }, [song0, patOv, altOn]);
  const [patEdit, setPatEdit] = useState(false);
  const editPat = (i, down) => { const pt = [...song.pattern]; pt[i] = down ? ({ D: 'X', X: '-', '-': 'D', U: 'D' })[pt[i]] : ({ U: '-', '-': 'U', D: 'U', X: 'U' })[pt[i]]; const nx = { ...patOv, [song0.id]: pt }; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const setPreset = (pt) => { const nx = { ...patOv, [song0.id]: pt }; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const [songView, setSongView] = useState(() => { try { return localStorage.getItem('ng-songview') || 'wave'; } catch (e) { return 'wave'; } });
  const pickView = (v) => { setSongView(v); try { localStorage.setItem('ng-songview', v); } catch (e) {} };
  const resetPat = () => { const nx = { ...patOv }; delete nx[song0.id]; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const capoN = song.capo ? +((/capo\s*(\d+)/i.exec(song.capo) || [])[1] || 0) : 0;
  const [capoOn, setCapoOn] = useState(() => { try { return localStorage.getItem('ng-capo') !== '0'; } catch (e) { return true; } });
  const toggleCapo = () => { const v = !capoOn; setCapoOn(v); try { localStorage.setItem('ng-capo', v ? '1' : '0'); } catch (e) {} if (playing === 'song') engine.transpose = v && capoN ? capoN : 0; };
  const allBars = useMemo(() => song.form.flatMap((p) => p.bars.map((c, i) => {
    const b = mkBar(c, p.part); if (easy) { b.chord = simpler(b.chord); if (b.chord2) b.chord2 = simpler(b.chord2); if (b.q) b.q = b.q.map(simpler); }
    return song.barPats ? { ...b, pat: song.barPats[i % song.barPats.length] } : b;
  })), [song, easy]);
  const [loop, setLoop] = useState(null); // { pi, from, to, part } – loopa en del av låten (pi -1 = egna takter)
  const [pickLoop, setPickLoop] = useState(null); // null eller { a } medan du väljer takter att loopa
  const [orig, setOrig] = useState(true);
  const [origMusic, setOrigMusic] = useState(true);   // höra inspelningen
  const [origGuitar, setOrigGuitar] = useState(false); // appens gitarr spelar ackorden i takt med inspelningen
  useEffect(() => { if (AUDIO_SYNC && AUDIO_SYNC.g) AUDIO_SYNC.g.gain.setTargetAtTime(origMusic ? 0.55 : 0, engine.ctx.currentTime, 0.03); }, [origMusic]);
  const [origLoad, setOrigLoad] = useState(false);
  const [origRate, setOrigRate] = useState(1);
  const aud = useMemo(() => (song.audio ? audioBars(song.audio) : null), [song]);
  const origOn = !!(aud && orig);
  const bars = useMemo(() => (origOn ? aud.bars : loop ? allBars.slice(loop.from, loop.to + 1) : allBars), [allBars, loop, origOn, aud]);
  const [selChord, setSelChord] = useState(bars[0].chord);
  const [startBar, setStartBar] = useState(0);

  const [playing, setPlaying] = useState(null);
  const [pos, setPos] = useState({ step: -1, bar: -1 });
  const [bpm, setBpm] = useState(song.bpm);
  const [ladderOn, setLadderOn] = useState(() => { try { return localStorage.getItem('ng-ladder') === '1'; } catch (e) { return false; } });
  const [style, setStyle] = useState('reggae');
  const [jamMode, setJamMode] = useState('jam');
  const [countIn, setCountIn] = useState(true);
  const [autoGuitar, setAutoGuitar] = useState(true);
  const [swing, setSwing] = useState(0.08);
  const [mix, setMixState] = useState({ ...engine.mix });

  const [skLevel, setSkLevel] = useState(2);
  const [skChord, setSkChord] = useState('Am');
  const [skBpm, setSkBpm] = useState(65);
  const [skMode, setSkMode] = useState('skank'); // 'skank' | 'tjack'
  const [tjChord, setTjChord] = useState('Em');
  const [tjLevel, setTjLevel] = useState(() => { const d = tjDoneLoad(); const n = TJ_LEVELS.find((l) => !d.includes(l.id)); return n ? n.id : 5; });
  const [tjDone, setTjDone] = useState(tjDoneLoad);
  const [tjMute, setTjMute] = useState(false);
  const [waveFull, setWaveFull] = useState(false);
  const [tjBpm, setTjBpm] = useState(60);
  const [tjDrums, setTjDrums] = useState(true);
  const [skBand, setSkBand] = useState(true);
  const [skGuitar, setSkGuitar] = useState(true);

  const [from, setFrom] = useState('Am');
  const [to, setTo] = useState('C');
  const [tActive, setTActive] = useState('from');
  const [btBpm, setBtBpm] = useState(60);
  const [btStyle, setBtStyle] = useState('click');

  const [tString, setTString] = useState(null);
  const [tLoop, setTLoop] = useState(false);
  const [filter, setFilter] = useState('all');
  const [tableChord, setTableChord] = useState('C');
  const [modal, setModal] = useState(false);
  const [picking, setPicking] = useState(false);
  const [skin, setSkinState] = useState(() => { try { const v0 = localStorage.getItem('ng-skin2'), v = SKIN_MIG[v0] || v0; return v === 'auto' || SKIN_IDS.includes(v) ? v : 'ceder'; } catch (e) { return 'ceder'; } });
  const [sysDark, setSysDark] = useState(() => { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } });
  useEffect(() => { let mq; try { mq = matchMedia('(prefers-color-scheme: dark)'); } catch (e) { return; } const h = (e) => setSysDark(e.matches); mq.addEventListener ? mq.addEventListener('change', h) : mq.addListener(h); return () => (mq.removeEventListener ? mq.removeEventListener('change', h) : mq.removeListener(h)); }, []);
  const [skinOpen, setSkinOpen] = useState(false); const [skinList, setSkinList] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  // 3D-handen är öppen som standard; om användaren fäller ihop den kommer appen ihåg det
  const [fold, setFold] = useState(() => { try { return { hand: localStorage.getItem('ng-hand-open') !== '0' }; } catch (e) { return { hand: true }; } });
  const togFold = (k) => setFold((f) => { const n = { ...f, [k]: !f[k] }; if (k === 'hand') { try { localStorage.setItem('ng-hand-open', n.hand ? '1' : '0'); } catch (e) {} } return n; });
  // på mobilen ligger tunga delar hopfällda under en rubrik; på datorn visas allt som vanligt
  const Fold = (k, title, body) => !narrowM ? body() : html`<section key=${'f' + k} className="fold-sec">
    <button className="fold-btn" aria-expanded=${!!fold[k]} onClick=${() => togFold(k)}>${title}<span aria-hidden="true">${fold[k] ? '−' : '+'}</span></button>
    ${fold[k] ? body() : null}</section>`;
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const [lefty, setLefty] = useState(() => lsGet('ng-lefty', '0') === '1');
  const [views, setViews] = useState(() => { try { return { pa: true, beat: true, hand: true, ...JSON.parse(lsGet('ng-views', '{}')) }; } catch (e) { return { pa: true, beat: true, hand: true }; } });
  const togView = (k) => { const n = { ...views, [k]: !views[k] }; setViews(n); lsSet('ng-views', JSON.stringify(n)); };
  const [marker, setMarker] = useState(() => (lsGet('ng-marker', 'top') === 'top' ? 'top' : 'meter')); // top | meter
  const pickMarker = (m) => { setMarker(m); lsSet('ng-marker', m); };
  const [vibe, setVibe] = useState(() => lsGet('ng-vibe', '1') !== '0');
  const [realSnd, setRealSnd] = useState(() => engine.useSamples);
  useEffect(() => { document.documentElement.classList.toggle('lefty', lefty); lsSet('ng-lefty', lefty ? '1' : '0'); }, [lefty]);
  useEffect(() => { lsSet('ng-vibe', vibe ? '1' : '0'); }, [vibe]);
  // flytta framsteg mellan enheter med en kod (ingen server)
  const [codeOut, setCodeOut] = useState('');
  const [codeIn, setCodeIn] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const [codeAsk, setCodeAsk] = useState(null);
  const makeCode = () => {
    const data = { v: 1, p: P.current, custom, pat: patOv, cal: lsGet('ng-mic-cal', null), skin, lefty };
    const code = 'NG1:' + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    setCodeOut(code);
    try { navigator.clipboard.writeText(code).then(() => setCodeMsg('Koden är kopierad. Klistra in den i appen på din andra enhet.'), () => setCodeMsg('Markera koden nedan och kopiera den.')); } catch (e) { setCodeMsg('Markera koden nedan och kopiera den.'); }
  };
  const readCode = () => {
    try {
      const t = codeIn.trim(); if (!t.startsWith('NG1:')) throw new Error('fel');
      const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))); if (!d.p || typeof d.p.xp !== 'number') throw new Error('fel');
      setCodeAsk(d); setCodeMsg('Koden innehåller ' + d.p.xp + ' XP, ' + (d.p.missions || []).length + ' uppdrag och ' + (d.custom || []).length + ' egna låtar. Vill du ersätta framstegen på den här enheten?');
    } catch (e) { setCodeAsk(null); setCodeMsg('Koden gick inte att läsa. Kopiera hela koden, den börjar med NG1:'); }
  };
  const applyCode = () => {
    const d = codeAsk; if (!d) return;
    const n = { ...EMPTY, ...d.p }; P.current = n; setProg(n); saveProg(n);
    if (d.custom) { setCustom(d.custom); saveCustom(d.custom); }
    if (d.pat) { setPatOv(d.pat); lsSet('ng-pat', JSON.stringify(d.pat)); }
    if (d.cal) lsSet('ng-mic-cal', d.cal);
    if (d.skin) setSkinState(d.skin === 'auto' || SKIN_IDS.includes(SKIN_MIG[d.skin] || d.skin) ? SKIN_MIG[d.skin] || d.skin : 'ceder');
    if (typeof d.lefty === 'boolean') setLefty(d.lefty);
    setCodeAsk(null); setCodeIn(''); setCodeMsg('Klart! Dina framsteg är flyttade hit.');
  };
  useEffect(() => { document.documentElement.setAttribute('data-skin', skin === 'auto' ? (sysDark ? 'valnot' : 'ceder') : skin); try { localStorage.setItem('ng-skin2', skin); } catch (e) {} }, [skin, sysDark]);
  const narrowM = useNarrow('(max-width: 760px)');

  const S = useRef({});
  S.current = { tjLevel, tjMute, tjChord, tjBpm, tjDrums, origMusic, origGuitar, easy, song, bars, startBar, bpm, style, countIn, autoGuitar, swing, skLevel, skChord, skBpm, skBand, skGuitar, from, to, btBpm, btStyle };

  useEffect(() => {
    engine.onVisual = (ev) => {
      if (ev.type === 'step') setPos({ step: ev.step, bar: ev.bar, half: 0 });
      else if (ev.type === 'half') setPos((p) => (p.step === ev.step ? { ...p, half: 1 } : p));
      else window.dispatchEvent(new CustomEvent('ng-pluck', { detail: ev.strings }));
    };
  }, []);

  /* ---------- belöningar ---------- */
  const toast = (t) => { const id = Math.random(); setToasts((x) => [...x.slice(-2), { ...t, id }]); setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 3400); };
  const award = (xp, why, mutate, silent = false) => {
    const old = P.current, n = JSON.parse(JSON.stringify(old)), d = today();
    if (mutate) mutate(n);
    if (why) { n.log = (n.log || []).concat([{ t: Date.now(), w: why, xp }]).slice(-400); }
    let total = xp; const msgs = [];
    for (const m of MISSIONS) if (m.auto && !n.missions.includes(m.id) && m.auto(n)) { n.missions.push(m.id); total += m.xp; msgs.push({ x: '+' + m.xp, t: 'Uppdrag klart', s: m.title, big: true }); }
    { const day = (n.planDay || 0) + 1; if (day <= PLAN.length && PLAN[day - 1].steps.every((st) => stepDone(n, st))) { n.planDay = day; total += 50; msgs.push({ x: 'Dag ' + day, t: 'Dagens pass klart! +50', s: day < PLAN.length ? 'Dag ' + (day + 1) + ': ' + PLAN[day].t : 'Hela tvåveckorsplanen är klar!', big: true }); } }
    if (total > 0) { n.xp += total; if (!n.days.includes(d)) n.days.push(d); n.dayXp[d] = (n.dayXp[d] || 0) + total; }
    for (const b of BADGES) if (!n.badges.includes(b.id) && b.got(n)) { n.badges.push(b.id); msgs.push({ x: b.ch, t: 'Nytt märke: ' + b.title, s: b.desc, big: true }); }
    const lo = levelOf(old.xp), ln = levelOf(n.xp);
    if (ln > lo) msgs.push({ x: 'Nv ' + ln, t: 'Ny nivå!', s: 'Du är nu ' + TITLES[Math.min(ln - 1, TITLES.length - 1)], big: true });
    if ((old.dayXp[d] || 0) < DAILY_GOAL && (n.dayXp[d] || 0) >= DAILY_GOAL) msgs.push({ x: '✓', t: 'Dagens mål klart', s: 'Streak: ' + streakOf(n.days) + ' dagar i rad', big: true });
    if (!silent && xp > 0) toast({ x: '+' + xp, t: why, s: '' });
    msgs.forEach(toast);
    if (msgs.some((m) => m.big)) confetti(msgs.some((m) => /nivå|Dagens pass/.test(m.t)) ? 1.6 : 1);
    else if (/^Låt genomspelad/.test(why)) confetti(0.8);
    if (msgs.some((m) => m.big)) { const c = engine.now(); [0, 4, 7, 12].forEach((s, i) => engine.note(329.63 * Math.pow(2, s / 12), c + i * 0.07, { vel: 0.5, dur: 0.5 })); }
    P.current = n; setProg(n); saveProg(n);
  };
  /* ---------- skärmen vaken medan något spelas ---------- */
  const wakeRef = useRef(null);
  useEffect(() => {
    const grab = async () => { try { if (navigator.wakeLock && !wakeRef.current && document.visibilityState === 'visible') { wakeRef.current = await navigator.wakeLock.request('screen'); wakeRef.current.addEventListener('release', () => { wakeRef.current = null; }); } } catch (e) {} };
    if (playing || focusOn) { grab(); document.addEventListener('visibilitychange', grab); }
    else if (wakeRef.current) { try { wakeRef.current.release(); } catch (e) {} wakeRef.current = null; }
    return () => document.removeEventListener('visibilitychange', grab);
  }, [playing, focusOn]);

  /* ---------- spela in dig själv ---------- */
  const [recArm, setRecArm] = useState(false);
  const [recOn, setRecOn] = useState(0);
  const [recTick, setRecTick] = useState(0);
  const [recs, setRecs] = useState([]);
  const recRef = useRef(null);
  const loadRecs = (id) => RecDB.list(id).then((l) => setRecs((l || []).sort((a, b) => b.at - a.at))).catch(() => setRecs([]));
  useEffect(() => { loadRecs(song.id); }, [song.id]);
  useEffect(() => { if (!recOn) return; const iv = setInterval(() => setRecTick((x) => x + 1), 500); return () => clearInterval(iv); }, [recOn]);
  const startRec = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      const mr = new MediaRecorder(st, mime ? { mimeType: mime } : undefined), chunks = [], t0 = Date.now();
      const sid = song.id, stitle = song.title, b0 = origOn ? song.bpm : bpm;
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        st.getTracks().forEach((t) => t.stop());
        const dur = (Date.now() - t0) / 1000; if (dur < 2 || !chunks.length) return;
        try {
          await RecDB.put({ id: String(t0), song: sid, title: stitle, at: t0, dur, bpm: b0, blob: new Blob(chunks, { type: mr.mimeType || 'audio/webm' }) });
          const all = (await RecDB.list(sid)) || []; for (const old of recVictims(all, 20)) await RecDB.del(old.id);
          try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
          toast({ x: '●', t: 'Inspelningen sparad', s: stitle + ' · ' + fmtDur(dur) + '. Lyssna under låten.' });
        } catch (e) { toast({ x: '!', t: 'Kunde inte spara inspelningen', s: '' }); }
        loadRecs(sid);
      };
      mr.start(1000); recRef.current = { mr }; setRecOn(t0);
    } catch (e) { setRecArm(false); toast({ x: '!', t: 'Mikrofonen gick inte att starta', s: 'Tillåt mikrofonen och försök igen.' }); }
  };
  const stopRec = () => { const r = recRef.current; recRef.current = null; setRecOn(0); if (r && r.mr.state !== 'inactive') r.mr.stop(); };
  useEffect(() => {
    if (playing === 'song' && recArm && !recRef.current) startRec();
    if ((playing !== 'song' || !recArm) && recRef.current) { stopRec(); if (playing !== 'song') setRecArm(false); }
  }, [playing, recArm]);
  const delRec = (id) => RecDB.del(id).then(() => loadRecs(song.id));
  const recBtn = html`<button className=${'rec-btn' + (recArm ? ' on' : '') + (recOn ? ' live' : '')} aria-pressed=${recArm} onClick=${() => { if (recArm) { setRecArm(false); return; } setRecArm(true); if (playing !== 'song') { if (playing) stopAll(); startSong(); } }}
    title=${recArm ? 'Sluta spela in' : 'Starta låten och spela in dig själv'}><i></i>${recOn ? 'Spelar in ' + fmtDur((Date.now() - recOn) / 1000) + ' · Stopp' : recArm ? 'Startar …' : 'Spela in'}</button>`;

  /* ---------- övningsläge: bara ackord, slag och hand, i helskärm ---------- */
  const enterFocus = () => {
    setFocusOn(true);
    try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) {}
    window.scrollTo({ top: 0 });
  };
  const exitFocus = () => { setFocusOn(false); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} };
  useEffect(() => {
    const h = () => { if (!document.fullscreenElement) setFocusOn(false); };
    document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  useEffect(() => { if (!focusOn) return; const h = (e) => { if (e.key === 'Escape') exitFocus(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [focusOn]);
  useEffect(() => { if (tab !== 'spela' && focusOn) exitFocus(); }, [tab]);

  const completeManual = (m) => award(m.xp, 'Uppdrag klart: ' + m.title, (n) => { if (!n.missions.includes(m.id)) n.missions.push(m.id); });

  const doneRef = useRef({});
  useEffect(() => {
    if (!playing || pos.bar < 0) return;
    const key = playing + ':' + songId;
    // tempotrappa: +5 % efter varje helt varv tills originaltempot
    if (ladderOn && playing === 'song' && pos.bar > 0 && pos.bar % bars.length === 0 && !doneRef.current['lad' + pos.bar]) {
      doneRef.current['lad' + pos.bar] = 1; const cur = ladderPct(song.id);
      if (cur < 100) { const nx = Math.min(100, cur + 5); setBpm(Math.round((song.bpm * nx) / 100)); award(5, 'Tempotrappa: ' + nx + ' % av originaltempot', (n) => { n.ladder = n.ladder || {}; n.ladder[song.id] = nx; }); }
    }
    if (playing === 'song' && !loop && pos.bar === bars.length && !doneRef.current[key]) {
      doneRef.current[key] = 1; const solo = !autoGuitar;
      award(solo ? 60 : 40, 'Låt genomspelad: ' + song.title, (n) => { n.tempo = n.tempo || {}; n.tempo[song.id] = (n.tempo[song.id] || []).concat([{ d: today(), bpm }]).slice(-30); if (!n.songs.includes(song.id)) n.songs.push(song.id); n.plays = n.plays || {}; n.plays[song.id] = (n.plays[song.id] || 0) + 1; if (solo) { n.solo = true; addTag(n, 'solo'); } addTag(n, 'song:' + song.id); });
    }
    if (playing === 'skank' && pos.bar === 8 && !doneRef.current[key]) { doneRef.current[key] = 1; award(30, '8 takter skank', (n) => { n.skank8 = true; addTag(n, 'skank'); }); }
    if (playing === 'tjack' && pos.bar === 8 && !doneRef.current[key]) {
      doneRef.current[key] = 1; award(30, 'Nivå ' + tjLevel + ' klar: 8 takter', (n) => { addTag(n, 'tjack'); });
      if (!tjDone.includes(tjLevel)) { const nd = [...tjDone, tjLevel]; setTjDone(nd); try { localStorage.setItem('ng-tjdone', JSON.stringify(nd)); } catch (e) {} }
    }
    if (playing === 'byten' && pos.bar === 8 && !doneRef.current[key]) { doneRef.current[key] = 1; award(20, '8 takter ackordbyten'); }
  }, [pos.bar]);
  useEffect(() => { doneRef.current = {}; }, [playing]);

  const goMission = (m) => {
    const g = m.go; if (playing) stopAll();
    if (g.song) { const s = songs.find((x) => x.id === g.song); if (s) pickSong(s); }
    if (g.chord) setTableChord(g.chord);
    if (g.game) setGame(g.game);
    if (g.pair) setChPair(g.pair);
    if (g.skank) setSkMode('skank');
    setTab(g.tab); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const barIdx = playing === 'song' && pos.bar >= 0 ? (startBar + pos.bar) % bars.length : startBar;
  // hur långt man kommit i låten: en stapel som fylls och tid kvar
  const songSecs = (nb) => (nb * (song.meter || 4) * 60) / Math.max(30, bpm || song.bpm || 80);
  const songProg = playing === 'song' && !loop && pos.bar >= 0 && bars.length > 1 ? (() => {
    const spb = (song.meter || 4) * 2, done = Math.min(bars.length, barIdx + (Math.max(0, pos.step) + 1) / spb), pct = (done / bars.length) * 100;
    return html`<div className="song-prog" role="progressbar" aria-label="Hur långt du kommit i låten" aria-valuemin="0" aria-valuemax=${bars.length} aria-valuenow=${barIdx + 1}>
      <div className="sp-txt"><span>Takt ${barIdx + 1} av ${bars.length}</span><span>${fmtDur(Math.max(0, songSecs(bars.length - done)))} kvar</span></div>
      <div className="sp-bar"><i style=${{ width: pct + '%' }}></i></div></div>`; })() : null;
  const counting = playing && pos.bar < 0 && pos.step >= 0;
  const songChords = (s) => [...new Set(s.form.flatMap((p) => p.bars.flat()))];
  const known = new Set(prog.chordsOk || []);
  const canPlay = known.size >= 2 ? songs.filter((s) => songChords(s).every((k) => known.has(k))) : [];
  const SPB = (song.meter || 4) * 2;
  const songChordAt = (k) => { const b = bars[(startBar + Math.floor(k / 8)) % bars.length]; return b ? chordAt(b, k % 8) : null; };
  const songCur = chordAt(bars[barIdx] || bars[0], playing === 'song' && pos.step >= 0 && pos.bar >= 0 ? Math.floor(pos.step * 8 / SPB) : 0);

  const stopAll = () => {
    if (AUDIO_SYNC) {
      const k = audioClock(), A = AUDIO_SYNC; AUDIO_SYNC = null;
      try { A.src.onended = null; A.src.stop(); } catch (e) {}
      if (k && k.bar >= 0) setStartBar(A.from + k.bar);
    }
    if (playing === 'song' && pos.bar >= 0 && !origOn) setStartBar(barIdx);
    engine.stop(); engine.transpose = 0; setPlaying(null); setPos({ step: -1, bar: -1 });
  };

  const startOriginal = async (fromBar) => {
    engine.init(); engine.stop();
    const a = song.audio, c = engine.ctx, id = song.id;
    let buf = AUDIO_BUF[a.src];
    if (!buf) {
      setOrigLoad(true);
      try {
        const r = await fetch(a.src); if (!r.ok) throw new Error('http');
        const data = await r.arrayBuffer();
        buf = AUDIO_BUF[a.src] = await new Promise((ok, no) => c.decodeAudioData(data, ok, no));
      } catch (e) { buf = null; }
      setOrigLoad(false);
      if (!buf) { toast({ x: '!', t: 'Kunde inte ladda inspelningen', s: 'Kolla att du har nät och försök igen.' }); return; }
      if (S.current.song.id !== id) return;
    }
    const rate = origRate;
    if (rate !== 1) {
      const key = a.src + '@' + rate;
      if (!AUDIO_BUF[key]) { setOrigLoad(true); await new Promise((r) => setTimeout(r, 40)); AUDIO_BUF[key] = await stretchBuffer(buf, rate, c); setOrigLoad(false); if (S.current.song.id !== id) return; }
      buf = AUDIO_BUF[key];
    }
    const BE = rate === 1 ? a.beats : a.beats.map((x) => x / rate), IBI = aud.ibi / rate;
    engine.transpose = capoN || 0; // inspelningen ligger i originaltonarten
    const first = BE[aud.starts[fromBar]], lead = 4 * IBI, now = c.currentTime + 0.12;
    const base = now - (first - lead), off = first - lead;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; g.gain.value = S.current.origMusic ? 0.55 : 0; src.connect(g); g.connect(engine.master);
    if (off >= 0) src.start(now, off); else src.start(now - off, 0);
    for (let i = 0; i < 4; i++) engine.click(base + first - (4 - i) * IBI, i === 0);
    // ackord per slag och plats i takten, så att appens gitarr kan följa inspelningen
    const B = BE, chOf = [], posOf = [];
    for (let i = 0, ci = 0, bi = 0; i < B.length; i++) {
      while (ci + 1 < a.chords.length && a.chords[ci + 1][0] <= i) ci++;
      while (bi + 1 < aud.starts.length && aud.starts[bi + 1] <= i) bi++;
      chOf.push(a.chords[ci][1]); posOf.push(Math.min(3, i - aud.starts[bi]));
    }
    let nextBeat = aud.starts[fromBar];
    const sched = setInterval(() => {
      const A = AUDIO_SYNC; if (!A || A.src !== src) return clearInterval(sched);
      const horizon = c.currentTime + 0.15, cur = S.current;
      while (nextBeat < B.length && base + B[nextBeat] < horizon) {
        const j = nextBeat++, t0 = base + B[j], nx = j + 1 < B.length ? B[j + 1] - B[j] : IBI;
        if (!cur.origGuitar || t0 < c.currentTime - 0.02) continue;
        const v = voicing(chOf[j], cur.easy), pat = cur.song.pattern, per = pat.length / 4, st = posOf[j] * per;
        // bas: grundton på 1 och 3, kvint på 2 och 4, som i inspelningen (bara när musiken är av)
        if (!cur.origMusic) { const r = CHORD_DB[chOf[j]].root; engine.bass(posOf[j] % 2 ? r * 1.4983 : r, t0, nx * 0.85, 0.9); }
        Array.from({ length: per }, (_, i) => [st + i, t0 + nx * i / per]).forEach(([k, t]) => {
          const dir = pat[k]; if (!dir || dir === '-') return;
          if (dir === 'X') return engine.chuck(v.frets, t); // dämpat tjack: handkanten landar på strängarna
          engine.strum(v.frets, t, dir, { vel: cur.song.accents.includes(k) ? 1 : 0.62 });
        });
      }
    }, 25);
    AUDIO_SYNC = { src, g, base, beats: BE, starts: aud.starts, ibi: IBI, from: fromBar };
    src.onended = () => {
      if (!AUDIO_SYNC || AUDIO_SYNC.src !== src) return;
      award(40, 'Låt genomspelad: ' + song.title, (n) => { if (!n.songs.includes(song.id)) n.songs.push(song.id); n.plays = n.plays || {}; n.plays[song.id] = (n.plays[song.id] || 0) + 1; addTag(n, 'song:' + song.id); });
      AUDIO_SYNC = null; engine.stop(); setPlaying(null); setPos({ step: -1, bar: -1 }); setStartBar(0);
    };
    setStartBar(fromBar); S.current.startBar = fromBar;
    setPlaying('song');
  };
  const startSong = (fromBar = startBar) => {
    if (origOn) return startOriginal(fromBar >= aud.bars.length ? 0 : fromBar);
    engine.prep(S.current.style);
    setStartBar(fromBar); S.current.startBar = fromBar;
    engine.start({
      bpm: () => S.current.bpm, swing: () => S.current.swing, countIn: () => S.current.countIn, meter: () => S.current.song.meter || 4,
      onStep: (step, bar, t, sd) => {
        const s = S.current, spb = (s.song.meter || 4) * 2, bl = s.bars, b = bl[(s.startBar + bar) % bl.length], ch = chordAt(b, Math.floor(step * 8 / spb)), v = voicing(ch, s.easy);
        engine.sinceStart = bar; engine.energy = partEnergy(b.part);
        engine.band(s.style, step, t, sd, CHORD_DB[ch].root, ch, s.startBar + bar);
        if (step % 2 === 0) beatVib(t, step === 0);
        if (!s.autoGuitar) return;
        const pat = b.pat || s.song.pattern, s16 = pat.length === spb * 2;
        if (s16) engine.queue.push({ t: t + sd / 2, type: 'half', step });
        (s16 ? [[step * 2, t], [step * 2 + 1, t + sd / 2]] : [[step, t]]).forEach(([k, tk]) => {
          const dir = pat[k];
          if (!dir || dir === '-') return;
          if (dir === 'X') return engine.chuck(v.frets, tk);
          if (s.song.feel === 'reggae') engine.chop(v.frets, tk, { vel: dir === 'D' ? 1 : 0.75 });
          else engine.strum(v.frets, tk, dir, { vel: s.song.accents.includes(k) ? 1.05 : dir === 'U' ? (s16 ? 0.45 : 0.5) : 0.66 });
        });
      },
    });
    engine.transpose = capoOn && capoN ? capoN : 0;
    setPlaying('song');
  };

  const startSkank = () => {
    engine.start({
      bpm: () => S.current.skBpm, swing: () => 0.06, countIn: () => true,
      onStep: (step, bar, t, sd) => {
        const s = S.current, key = s.skLevel === 3 ? (bar % 2 === 0 ? 'Am' : 'Em') : s.skChord, v = voicing(key, s.easy);
        if (s.skBand) engine.band('reggae', step, t, sd, CHORD_DB[key].root);
        if (step % 2 === 0) { if (!s.skBand) engine.thumb(v.frets, t); }
        else if (s.skGuitar) { if (s.skLevel === 1) engine.scratch(t); else engine.chop(v.frets, t); }
      },
    });
    setPlaying('skank');
  };

  const TJ_LOOP = ['Em', 'C', 'G', 'D'];
  const tjLv = TJ_LEVELS.find((l) => l.id === tjLevel) || TJ_LEVELS[0];
  const tjChordAt = (k) => (tjMute ? null : tjLv.loop ? tjLv.loop[Math.floor(k / 8) % tjLv.loop.length] : tjChord);
  const startTjack = () => {
    engine.start({
      bpm: () => S.current.tjBpm, swing: () => 0, countIn: () => true,
      onStep: (step, bar, t, sd) => {
        const s = S.current, lv = TJ_LEVELS.find((l) => l.id === s.tjLevel) || TJ_LEVELS[0], d = lv.pat[step];
        const key = lv.loop ? lv.loop[bar % lv.loop.length] : s.tjChord, v = voicing(key, s.easy);
        if (s.tjDrums) { if (step === 0 || step === 4) engine.kick(t, 0.8); if (step === 2 || step === 6) engine.rim(t, 0.5); if (step % 2 === 0) engine.hat(t, 0.25); }
        if (s.tjMute) { if (d === 'X') engine.scratch(t); else if (d !== '-') engine.noiseHit(t, { freq: 1500, q: 1, vel: 0.14, decay: 0.012, dest: engine.bus.g }); return; }
        if (d === 'D') engine.strum(v.frets, t, 'D', { vel: 0.9 });
        else if (d === 'U') engine.strum(v.frets, t, 'U', { vel: 0.55, strings: [2, 3, 4, 5] });
        else if (d === 'X') engine.chuck(v.frets, t);
      },
    });
    setPlaying('tjack');
  };

  const startByten = () => {
    engine.start({
      bpm: () => S.current.btBpm, swing: () => 0, countIn: () => true,
      onStep: (step, bar, t, sd) => {
        const s = S.current, key = bar % 2 === 0 ? s.from : s.to, v = voicing(key, s.easy);
        engine.band(s.btStyle, step, t, sd, CHORD_DB[key].root);
        if (step === 0) engine.strum(v.frets, t, 'D', { vel: 1 });
        if (step === 4) engine.strum(v.frets, t, 'D', { vel: 0.6 });
      },
    });
    setPlaying('byten');
  };

  const toggle = () => {
    if (playing) return stopAll();
    if (tab === 'spela') startSong(); else if (tab === 'skank') (skMode === 'tjack' ? startTjack() : startSkank()); else if (tab === 'byten') startByten();
  };

  useEffect(() => {
    const h = (e) => {
      const tg = e.target.tagName; if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tg)) return;
      if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && tab === 'spela' && !e.altKey && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const n = bars.length, cur0 = playing === 'song' && pos.bar >= 0 ? barIdx : startBar, to = Math.max(0, Math.min(n - 1, cur0 + (e.code === 'ArrowRight' ? 1 : -1)));
        const bb = bars[to]; if (bb) setSelChord(chordAt(bb, 0));
        if (playing === 'song') { stopAll(); setTimeout(() => startSong(to), 0); } else setStartBar(to);
        return;
      }
      if (tab === 'spela' && (e.code === 'PageDown' || e.code === 'PageUp' || e.key === 'MediaTrackNext' || e.key === 'MediaTrackPrevious')) {
        e.preventDefault(); const i = songs.findIndex((x) => x.id === song.id), d = e.code === 'PageDown' || e.key === 'MediaTrackNext' ? 1 : -1;
        stopAll(); pickSong(songs[(i + d + songs.length) % songs.length]); return;
      }
      if (e.key === 'MediaPlayPause' || (e.code === 'Enter' && tg !== 'BUTTON' && tg !== 'A')) { e.preventDefault(); toggle(); return; }
      if (e.code !== 'Space' || tg === 'BUTTON') return;
      e.preventDefault(); toggle();
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  useEffect(() => {
    if (tab !== 'stam' || !tLoop || tString === null) return;
    const s = STRINGS[tString];
    const iv = setInterval(() => engine.note(s.freq, engine.now(), { vel: 1, wound: s.wound }), 2400);
    return () => clearInterval(iv);
  }, [tab, tLoop, tString]);

  const goTab = (t) => { if (playing) stopAll(); setTab(t); if (t === 'spela') setPicking(true); };
  useEffect(() => { const W = weeklyNow(); if (prog.weekDone !== W.key && W.val(prog) >= W.goal) award(40, 'Veckans utmaning klar: ' + W.t, (n) => { n.weekDone = W.key; }); }, [prog]);
  // Synk: när appen öppnas, när den visas igen och strax efter att framstegen ändrats
  useEffect(() => {
    if (!syncId()) return;
    const go = () => syncNow({ withRec: (() => { try { return localStorage.getItem('ngx-sync-rec') === '1'; } catch (e) { return false; } })() }).then((r) => { if (r && r.changed) { setProg(loadProg()); P.current = loadProg(); } });
    const t = setTimeout(go, 4000), vis = () => { if (!document.hidden) go(); };
    document.addEventListener('visibilitychange', vis); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
  }, [prog.xp]);
  // Android: widget, påminnelser, Stoppa i notisen, volymknappen och Jamma-widgeten
  const toggleRef = useRef(null), stopRef = useRef(null); toggleRef.current = toggle; stopRef.current = () => { stopAll(); engine.stop(); };
  useEffect(() => {
    const p = prog, day = Math.min(PLAN.length, (p.planDay || 0) + 1), plan = PLAN[day - 1];
    const status = { streak: streakOf(p.days || []), practiced: (p.days || []).includes(today()), level: levelOf(p.xp), goal: tr(plan ? plan.t : 'Spela fritt'), done: (p.planDay || 0) >= day };
    const run = () => ngSyncNative(status); const t = setTimeout(run, 800);
    window.addEventListener('ng-resync', run); return () => { clearTimeout(t); window.removeEventListener('ng-resync', run); };
  }, [prog]);
  useEffect(() => {
    const stop = () => stopRef.current && stopRef.current(); window.addEventListener('ng-stop-all', stop);
    if (!NATIVE) return () => window.removeEventListener('ng-stop-all', stop);
    const P = NP(), subs = [];
    const jamNow = () => { engine.stop(); setTab('jam'); setJamMode('jam'); window.__ngAutoJam = true; setTimeout(() => window.dispatchEvent(new Event('ng-jam-now')), 350); };
    const check = async () => {
      try { const r = P.NgNative && (await P.NgNative.getAction()); if (r && r.action === 'jam') jamNow(); else if (r && r.action === 'jamlist') { engine.stop(); setTab('jam'); setJamMode('jam'); } } catch (e) {}
      try { const n = await ngImportJams(); if (n) toast({ x: '🎙', t: n === 1 ? 'Ett jam från widgeten är sparat' : n + ' jam från widgeten är sparade', s: 'Du hittar dem under Dina jamminspelningar i Jamma.' }); } catch (e) {}
    };
    check();
    try { if (P.NgNative) P.NgNative.addListener('action', check).then((h) => subs.push(h)); } catch (e) {}
    // volymknapparna fångas bara när inställningen är på, annars styr de ljudvolymen som vanligt
    let volH = null;
    const volSync = () => { try { if (volH) { volH.remove(); volH = null; } if (P.VolumeButtons && ngSet('ng-volbtn', false)) P.VolumeButtons.addListener('volumeButtonPressed', (e) => { if (e && e.direction === 'up' && toggleRef.current) toggleRef.current(); }).then((h) => { volH = h; }); } catch (e) {} };
    volSync(); window.addEventListener('ng-volbtn', volSync);
    subs.push({ remove: () => { window.removeEventListener('ng-volbtn', volSync); if (volH) volH.remove(); } });
    const vis = () => { if (!document.hidden) check(); }; document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('ng-stop-all', stop); document.removeEventListener('visibilitychange', vis); subs.forEach((h) => { try { h.remove(); } catch (e) {} }); };
  }, []);
  const ladderPct = (id) => ((P.current.ladder || {})[id] || 60);
  const toggleLadder = () => {
    const on = !ladderOn; setLadderOn(on); try { localStorage.setItem('ng-ladder', on ? '1' : '0'); } catch (e) {}
    setBpm(on ? Math.round((song.bpm * ladderPct(song.id)) / 100) : song.bpm);
  };
  const pickSong = (s) => {
    if (playing) stopAll();
    setSongId(s.id); try { localStorage.setItem('ng-last-song', s.id); } catch (e) {} setBpm(ladderOn ? Math.round((s.bpm * ladderPct(s.id)) / 100) : s.startBpm || s.bpm); setStartBar(0); setPicking(false); setLoop(null);
    setSelChord([].concat(s.form[0].bars[0])[0]); setStyle(songBand(s));
  };
  const setMix = (k, v) => { engine.setMix(k, v); setMixState((m) => ({ ...m, [k]: v })); };
  const [extras, setExtras] = useState(engine.extras);
  const [mine, setMine] = useState(engine.mine);
  const hear = (k) => engine.playChord(voicing(k, easy).frets);

  const shownChord = playing === 'song' && pos.bar >= 0 ? chordAt(bars[barIdx], pos.step) : selChord;
  const handUpcoming = (() => { const c0 = shownChord, n = bars.length; if (!n) return null;
    const start = playing === 'song' && pos.bar >= 0 ? barIdx : startBar, st0 = playing === 'song' && pos.bar >= 0 ? pos.step : -1;
    for (let i = 0; i <= n; i++) { const b = bars[(start + i) % n]; for (let st = i === 0 ? st0 + 1 : 0; st < 8; st++) { const c = chordAt(b, st); if (c !== c0) return c; } }
    return null; })();
  const handNext = playing === 'song' && pos.bar >= 0 ? (pos.step < SPB - 1 ? chordAt(bars[barIdx], Math.floor((pos.step + 1) * 8 / SPB)) : chordAt(bars[(barIdx + 1) % bars.length], 0)) : null;
  const nextChord = bars[(barIdx + 1) % bars.length].chord;
  const skShown = skLevel === 3 ? (playing === 'skank' && pos.bar >= 0 && pos.bar % 2 === 1 ? 'Em' : 'Am') : skChord;
  const btShown = playing === 'byten' && pos.bar >= 0 ? (pos.bar % 2 === 0 ? 'from' : 'to') : tActive;


  const pickRate = (r) => { if (playing) stopAll(); setOrigRate(r); };
  const rateCtl = html`<div className="seg rate-seg" role="group" aria-label="Tempo på inspelningen">${[1, 0.9, 0.8, 0.7].map((r) => html`<button key=${r} aria-pressed=${origRate === r} onClick=${() => pickRate(r)}>${Math.round(r * 100)}%</button>`)}</div>`;
  const playBtn = (label) => html`<button className=${'play inline-play' + (playing ? ' stop' : '')} onClick=${toggle}>
    ${playing ? I.stop : I.play}${playing ? 'Stoppa' : label}</button>`;

  /* ---------- tabs ---------- */
  const SpelaTab = html`<div className=${'desk' + (picking ? ' picking' : '')}>
    <nav className="songs lib" aria-label="Låtar">
      <div className="sheet-head"><h3>Låtar</h3><button className="btn" onClick=${() => setPicking(false)}>Till låten</button></div>
      <${SongLibrary} songs=${songs} cur=${song} known=${known} easy=${easy} onPick=${pickSong} onResume=${() => setPicking(false)}
        onDel=${(s) => { const list = custom.filter((c) => c.id !== s.id); setCustom(list); saveCustom(list); if (s.id === song.id) pickSong(INITIAL_SONGS[0]); }} />
      <button className="add" onClick=${() => { setPicking(false); setModal(true); }}>+ Lägg till låt (ackordblad eller ljudfil)</button>
    </nav>

    <div className="stage">
      <div className="songhead">
      <div className="now">
        <div style=${{ minWidth: 0 }}>
          <div className="label">${song.feel === 'reggae' ? 'Reggae · skank på &' : 'Akustiskt komp'}</div>
          <h2>${song.title}</h2>
          <div className="meta">${song.artist}${spotifyUrl(song) ? html` <a className="spot-link ico" href=${spotifyUrl(song)} target="_blank" rel="noopener" onClick=${NATIVE ? (e) => { e.preventDefault(); window.location.href = spotifyUrl(song); } : null} title="Lyssna på originalet på Spotify" aria-label="Lyssna på Spotify"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1db954"/><path d="M6.5 9.2c3.8-1.1 8-.8 11.2 1M7.2 12.3c3.1-.9 6.4-.6 9.2.9M7.8 15.2c2.5-.7 5-.5 7.2.7" fill="none" stroke="#000" strokeWidth="1.6" strokeLinecap="round"/></svg></a> <a className="spot-link tab-link ico" href=${tabUrl(song)} target="_blank" rel="noopener" onClick=${NATIVE ? (e) => { e.preventDefault(); window.location.href = tabUrl(song); } : null} title="Originalets tabb med riff och solon på Ultimate Guitar" aria-label="Tabb och riff"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffc600"/><path d="M5 8h14M5 12h14M5 16h14" stroke="#000" strokeWidth="1.3"/><circle cx="9" cy="8" r="2" fill="#000"/><circle cx="15" cy="12" r="2" fill="#000"/></svg></a>` : null}</div>
          <button className="pick-song" onClick=${() => { if (playing) stopAll(); setPicking(true); }} aria-label=${'Byt låt, ' + songs.length + ' låtar'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>Byt låt</button>
          <p className="song-facts">${[song.level, song.bpm + ' BPM', bars.length + ' takter · ca ' + fmtDur(songSecs(bars.length)), song.strumSrc === 'orig' ? 'Komp som originalet' : 'Vanligt komp', song.capo || null].filter(Boolean).join(' · ')}</p>
          ${(() => { const ct = capoTip(songChords(song)); return ct ? html`<p className="capo-tip">Svåra grepp? Med <b>capo på band ${ct.capo}</b> spelar du ${[...new Set(ct.to)].map((k) => CHORD_DB[k].name).join(', ')} i stället för ${[...new Set(ct.from)].map((k) => CHORD_DB[k].name).join(', ')}.</p>` : null; })()}
          <div className="song-tools">
          ${recBtn}
          <button className=${'focus-btn' + (gameOpen ? ' on' : '')} aria-expanded=${gameOpen} onClick=${() => { if (gameOpen) setGameOpen(false); else { stopAll(); setGameOpen(true); } }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M15.5 12h.01M18 13.5h.01"/></svg>Rytmspel</button>
          <button className="focus-btn" onClick=${enterFocus} title="Helskärm med bara ackord, slag och hand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>Övning</button>
          ${narrowM ? html`<button className=${'focus-btn' + (easy ? ' on' : '')} onClick=${() => setEasy(!easy)} title="Förenklade ackord: lättare ackord och nybörjargrepp">${I.spark}Förenklat</button>` : null}
          <button className=${'focus-btn' + (viewOpen ? ' on' : '')} aria-expanded=${viewOpen} onClick=${() => setViewOpen(!viewOpen)} title="Tempotrappa, visning och rapportera fel"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>Mer</button>
          </div>
        </div>
        <div className="tp-main now-ctl">
          ${playBtn(origOn ? 'Spela med inspelningen' : 'Starta kompet')}
          ${origOn ? rateCtl : html`<${Bpm} value=${bpm} set=${setBpm} />`}
        </div>
      </div>

      ${viewOpen ? html`<section className="viewbar song-more" aria-label="Fler val för låten">
        <${SongCheck} song=${song} capoN=${capoN} capoOn=${capoOn} toggleCapo=${toggleCapo} />
        ${origOn ? null : html`<div className="ladder-row"><button className=${'vb-chip' + (ladderOn ? ' on' : '')} aria-pressed=${ladderOn} onClick=${toggleLadder}>${ladderOn ? 'Tempotrappa på' : 'Tempotrappa'}</button><span className="muted">${ladderOn ? '+5 % efter varje varv, upp till ' + song.bpm + ' BPM' : 'Originaltempo ' + song.bpm + ' BPM'}</span></div>`}
        <div className="vb-group"><span className="vb-lab">Visa</span>
          ${[['pa', 'Ackord'], ['beat', 'Komp'], ['hand', 'Hand']].map(([k, l]) => html`<button key=${k} className=${'vb-chip' + (views[k] ? ' on' : '')} aria-pressed=${views[k]} onClick=${() => togView(k)}>${l}</button>`)}</div>
        <div className="vb-group"><span className="vb-lab">Takt</span>
          ${[['top', 'Boll i ackord'], ['meter', 'Mätare vid handen']].map(([k, l]) => html`<button key=${k} className=${'vb-chip' + (marker === k ? ' on' : '')} aria-pressed=${marker === k} onClick=${() => pickMarker(k)}>${l}</button>`)}</div>
      </section>` : null}
      </div>

      ${focusOn ? html`<div className="focusbar">
        <button className="fb-x" onClick=${exitFocus} aria-label="Avsluta övningsläget"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div className="fb-t"><b>${song.title}</b><span>${song.artist}</span></div>
        ${recBtn}
        ${origOn ? rateCtl : html`<${Bpm} value=${bpm} set=${setBpm} />`}
        <button className=${'play' + (playing ? ' stop' : '')} onClick=${toggle}>${playing ? I.stop : I.play}${playing ? 'Stoppa' : 'Spela'}</button>
      </div>` : null}

      <div className=${'practice' + (views.hand && (views.pa || views.beat) ? ' split' : '')}>
      <div className="pr-main">
      ${views.pa ? html`<${PlayAlong} bars=${bars} startBar=${startBar} playing=${playing === 'song'} easy=${easy} noBall=${marker !== 'top' && views.hand} />` : null}
      ${songProg ? html`<div className="song-prog-wrap">${songProg}</div>` : null}

      ${gameOpen && !origOn ? html`<${RhythmGame} song=${song} bars=${bars} bpm=${bpm} style=${style} easy=${easy} onBefore=${stopAll} onClose=${() => setGameOpen(false)} award=${award} />` : null}
      ${views.beat && !(gameOpen && !origOn) ? html`<section className="card beatcard" aria-label="Slagkomp">
        ${song0.alt && !origOn ? html`<div className="seg alt-seg" role="group" aria-label="Vilket komp">
          <button aria-pressed=${!altOn} onClick=${() => pickAlt(false)}>Appens komp</button>
          <button aria-pressed=${altOn} onClick=${() => pickAlt(true)}>${song0.alt.label}</button></div>` : null}
        ${altOn && !origOn ? html`<p className="alt-now"><b>${CHORD_DB[chordAt(bars[barIdx] || bars[0], 0)].name}</b> ${(() => { const b = bars[barIdx] || bars[0], L = song0.alt.legend.find(([, k]) => String(song0.alt.pats[k]) === String(b.pat)); return L ? '· ' + L[0] : ''; })()}</p>` : null}
        <${BeatStrip} pattern=${(!origOn && bars[barIdx] && bars[barIdx].pat) || song.pattern} accents=${song.accents} cur=${playing === 'song' ? pos.step : -1} half=${pos.half || 0} count=${playing === 'song' && counting ? 1 : null} />
        ${altOn && !origOn ? html`<details className="alt-more"><summary>Alla mönster i varianten</summary>
          ${song0.alt.legend.map(([l, k]) => html`<div key=${k} className="alt-row"><span>${l}</span><${BeatStrip} pattern=${song0.alt.pats[k]} accents=${song0.alt.accents} cur=${-1} /></div>`)}
          <p className="muted" style=${{ fontSize: 14, margin: '8px 0 0' }}>${song0.alt.note}</p></details>` : null}
      </section>` : null}
      </div>

      ${views.hand ? Fold('hand', '3D-hand och ackordbyte', () => html`<${Hand3D} cur=${shownChord} next=${handNext} upcoming=${handUpcoming} easy=${easy} minis=${!views.pa} playing=${playing === 'song' && pos.bar >= 0} stepSec=${30 / (origOn ? song.bpm : bpm)}
        chords=${[...new Set(bars.flatMap(barChords))]}
        pulse=${marker === 'top' && views.pa ? null : html`<${HandPulse} bars=${bars} startBar=${startBar} playing=${playing === 'song'} mode="meter" />`} />`) : null}
      </div>

      <section className="card transport" aria-label="Kompband">
        ${aud ? html`<div className="row" style=${{ gap: 8 }}>
          <button className=${'chip' + (orig ? ' on' : '')} onClick=${() => { if (playing) stopAll(); setOrig(!orig); setStartBar(0); }}>🎧 Följ din inspelning ${orig ? 'på' : 'av'}</button>
          ${origOn ? html`<div className="seg" role="group" aria-label="Vad du hör">
            ${[['both', 'Musik + ackord', true, true], ['music', 'Bara musik', true, false], ['chords', 'Bara ackord', false, true]].map(([id, l, m, gt]) =>
              html`<button key=${id} aria-pressed=${origMusic === m && origGuitar === gt} onClick=${() => { setOrigMusic(m); setOrigGuitar(gt); }}>${l}</button>`)}
          </div>` : null}
          ${origLoad ? html`<span className="muted" style=${{ fontSize: 12 }}>${origRate !== 1 ? 'Gör en långsammare version …' : 'Laddar inspelningen …'}</span>`
            : origOn ? html`<span className="muted" style=${{ fontSize: 12 }}>Ackorden följer din låt. Sänk tempot med procentknapparna, tonhöjden är densamma.</span>` : null}
          ${origOn && startBar > 0 && !playing ? html`<button className="chip" onClick=${() => setStartBar(0)}>Från början</button>` : null}
        </div>` : null}
        ${loop && !origOn ? html`<div className="row" style=${{ gap: 8 }}><button className="chip on" onClick=${() => { if (playing) stopAll(); setLoop(null); setStartBar(0); }}>Loopar ${loop.part.toLowerCase()} ×</button></div>` : null}
        ${capoN ? html`<div className="row" style=${{ gap: 8 }}><button className=${'chip' + (capoOn ? ' on' : '')} onClick=${toggleCapo} title=${'Sätt capo på band ' + capoN + ' så låter det som originalet'}>Originaltonart · capo ${capoN} ${capoOn ? 'på' : 'av'}</button></div>` : null}
        <${narrowM ? 'details' : 'div'} className="tp-grid more">
          ${narrowM ? html`<summary>Mixer och känsla</summary>` : null}
          <div className="mixer">
            <div className="label">Mixer</div>
            <label className="jam-check"><input type="checkbox" checked=${mine} onChange=${(e) => { engine.setMine(e.target.checked); setMine(e.target.checked); }} /> Din gitarr (dina inspelade slag)</label>
            <label className="jam-check"><input type="checkbox" checked=${extras} onChange=${(e) => { engine.setExtras(e.target.checked); setExtras(e.target.checked); engine.prep(style); }} /> Fler instrument (piano, harmonium, stråkar)</label>
            ${[['g', 'Gitarr'], ['b', 'Bas'], ['d', 'Trummor']].map(([k, l]) => html`<label key=${k} className="slider">
              <span>${l}</span><input type="range" id=${'mix-' + k} min="0" max="1" step="0.01" value=${mix[k]} onInput=${(e) => setMix(k, +e.target.value)} onChange=${() => {}} />
              <span>${Math.round(mix[k] * 100)}</span></label>`)}
          </div>
          <div className="mixer">
            <div className="label">Känsla</div>
            <label className="slider"><span>Komp</span>
              <select className="bs-select" aria-label="Kompband" value=${style} onChange=${(e) => { const v = e.target.value; setStyle(v); if (v.startsWith('beat:')) loadBeatSamples(MY_BEATS.find((b) => 'beat:' + b.id === v)); }}>
                ${STYLES.filter((x) => x.id !== 'click').map((x) => html`<option key=${x.id} value=${x.id}>${x.label}</option>`)}
                ${MY_BEATS.map((b) => html`<option key=${b.id} value=${'beat:' + b.id}>${b.name} (eget)</option>`)}
              </select></label>
            <label className="slider"><span>Gung</span>
              <input type="range" id="swing" min="0" max="0.3" step="0.01" value=${swing} onInput=${(e) => setSwing(+e.target.value)} onChange=${() => {}} />
              <span>${Math.round(swing / 0.3 * 100)}</span></label>
            <div className="checks" style=${{ marginTop: 4 }}>
              <label><input type="checkbox" id="countin" checked=${countIn} onChange=${(e) => setCountIn(e.target.checked)} />Räkna in en takt först</label>
              <label><input type="checkbox" id="autog" checked=${autoGuitar} onChange=${(e) => setAutoGuitar(e.target.checked)} />Appen spelar gitarren (stäng av när du kan)</label>
            </div>
          </div>
        </${narrowM ? 'details' : 'div'}>
      </section>

      ${Fold('chart', 'Ackordschema', () => html`<section className="card chart" aria-label="Ackordschema">
        <div className="section-head chart-head" style=${{ margin: 0 }}><h3>Ackordschema</h3>
          <p>${pickLoop ? (pickLoop.a == null ? 'Tryck på första takten i loopen.' : 'Tryck på sista takten i loopen.') : 'En ruta är en takt. Klicka för att starta därifrån. Pilarna ← → hoppar en takt.'}</p>
          ${origOn ? null : html`<button className=${'chip' + (pickLoop ? ' on' : '')} onClick=${() => { if (pickLoop) return setPickLoop(null); if (playing) stopAll(); setPickLoop({ a: null }); }}>${pickLoop ? 'Avbryt' : 'Loopa takter'}</button>`}</div>
        ${(() => { let n = 0; return song.form.map((p, pi) => { const from = n, on = loop && loop.pi === pi; return html`<div className=${'part' + (loop && loop.pi >= 0 && !on ? ' dim' : '')} key=${pi}>
          <div className="part-head"><div className="label">${p.part}</div>
            <button className=${'chip loopchip' + (on ? ' on' : '')} onClick=${() => { if (playing) stopAll(); setStartBar(0); setLoop(on ? null : { pi, from, to: from + p.bars.length - 1, part: p.part }); }}>${on ? 'Loopar ×' : 'Loopa'}</button></div>
          <div className="bars">${p.bars.map((c) => { const i = n++, inL = !loop || (i >= loop.from && i <= loop.to), rel = loop ? i - loop.from : i;
            const cur = playing === 'song' && pos.bar >= 0 && inL && rel === barIdx;
            return html`<button key=${i} className=${'bar' + (cur ? ' cur' : '') + (!playing && inL && rel === startBar ? ' start' : '') + (loop && loop.pi < 0 && !inL ? ' out' : '') + (pickLoop && pickLoop.a === i ? ' pick' : '')}
              onClick=${() => { const c0 = easy ? simpler([].concat(c)[0]) : [].concat(c)[0]; setSelChord(c0);
                if (pickLoop) { if (pickLoop.a == null) { setPickLoop({ a: i }); hear(c0); return; }
                  const f = Math.min(pickLoop.a, i), t2 = Math.max(pickLoop.a, i); setPickLoop(null); setStartBar(0);
                  setLoop({ pi: -1, from: f, to: t2, part: f === t2 ? 'takt ' + (f + 1) : 'takt ' + (f + 1) + '–' + (t2 + 1) }); return; }
                if (!inL) { if (playing) stopAll(); setLoop(null); setStartBar(i); hear(c0); return; }
                setStartBar(rel); if (playing === 'song') { engine.stop(); startSong(rel); } else hear(c0); }}>
              <small>${i + 1}</small>${(() => { const cc = [].concat(c).map((k) => (easy ? simpler(k) : k)).filter((k, j, a) => j === 0 || k !== a[j - 1]);
                return cc.length > 1 ? html`<b className=${'split' + (cc.length > 2 ? ' q' : '')}>${CHORD_DB[cc[0]].name}${cc.slice(1).map((k, j) => html`<i key=${j}>${CHORD_DB[k].name}</i>`)}</b>` : html`<b>${CHORD_DB[cc[0]].name}</b>`; })()}
              ${cur ? html`<span className="prog" style=${{ width: ((pos.step + 1) / SPB * 100) + '%' }}></span>` : null}
            </button>`; })}</div>
        </div>`; }); })()}
      </section>`)}

      ${recs.length ? html`<section className="card recs" aria-label="Dina inspelningar">
        <div className="section-head" style=${{ margin: 0 }}><h3>Dina inspelningar</h3><p>Lyssna på hur du låter. De ${Math.min(20, recs.length) === 1 ? 'sparas' : 'sparas'} bara på den här enheten.</p></div>
        <ul className="rec-list">${recs.map((r) => html`<${RecItem} key=${r.id} r=${r} onDel=${delRec} />`)}</ul>
      </section>` : null}

      ${Fold('grips', 'Greppen och tips', () => html`<div style=${{ display: 'grid', gap: 18 }}><div className="tip"><span className="mark">Tips</span><p>${song.tip}</p></div>

      <section className="song-chords">
        <div className="section-head"><h3>Greppen i låten</h3><p>Klicka för att lyssna och se greppet på greppbrädan.</p></div>
        <div className="diagrams">${[...new Set(bars.flatMap(barChords))].map((k) => html`<${Diagram} key=${k} k=${k} easy=${easy} selected=${shownChord === k}
          onClick=${() => { setSelChord(k); hear(k); }} />`)}</div>
      </section>
      ${(() => { const seq = bars.flatMap(barChords).map((k) => (easy ? simpler(k) : k)), pr = new Map();
        for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) { const key = [seq[i - 1], seq[i]].sort().join('|'); if (!pr.has(key)) pr.set(key, [seq[i - 1], seq[i]]); }
        return pr.size ? html`<section className="song-chords">
          <div className="section-head"><h3>Öva bytena i låten</h3><p>Tryck på ett byte så öppnas Ackordbyten med just de två ackorden. Följderna övar du i Ackordbyte på tid.</p></div>
          <div className="pair-chips">${(() => { const q = songSeq(song.id); return [...q.three.slice(0, 3), ...q.full.slice(0, 2)].map((sq) => html`<button key=${'s' + sq.join()} className="vb-chip on" onClick=${() => { if (playing) stopAll(); setChPair(sq); setGame('chal'); setTab('spel'); window.scrollTo({ top: 0 }); }}>${sq.map((k) => CHORD_DB[k].name).join(' → ')}</button>`); })()}</div>
          <div className="pair-chips">${[...pr.values()].map(([a, b2]) => html`<button key=${a + b2} className="vb-chip" onClick=${() => { if (playing) stopAll(); setFrom(a); setTo(b2); setTab('byten'); window.scrollTo({ top: 0 }); }}>${CHORD_DB[a].name} ⇄ ${CHORD_DB[b2].name}</button>`)}</div>
        </section>` : null; })()}</div>`)}
    </div>
  </div>`;

  // ett rent ackord via mikrofonen: full XP första gången, sedan lite per rätt försök
  const chordOk = (k) => {
    const first = !(P.current.chordsOk || []).includes(k);
    award(first ? 25 : 3, first ? CHORD_DB[k].name + ' rätt för första gången!' : '', (n) => {
      const map = { Em: 'em', Am: 'am' }; if (map[k] && !n.missions.includes(map[k])) { n.missions.push(map[k]); n.xp += 50; }
      n.chordsOk = [...new Set([...(n.chordsOk || []), k])]; addTag(n, 'chord:' + k);
      if (n.chordsOk.includes('C') && n.chordsOk.includes('G') && !n.missions.includes('cg')) { n.missions.push('cg'); n.xp += 60; }
    }, !first);
  };
  const AckordTab = html`<div style=${{ display: 'grid', gap: 22 }}>
    <div className="row between">
      <div><h2 className="page">Ackordtabell</h2><p className="lead">${CHORD_KEYS.length} grepp, varav ${BARRE_N} barréackord. Klicka på ett ackord för att höra det och se det stort.</p></div>
      <div className="seg" role="group" aria-label="Filter">
        ${[['all', 'Alla ' + CHORD_KEYS.length], ['open', 'Öppna ' + (CHORD_KEYS.length - BARRE_N)], ['barre', 'Barré ' + BARRE_N]].map(([id, l]) => html`<button key=${id} aria-pressed=${filter === id} onClick=${() => setFilter(id)}>${l}</button>`)}
      </div>
    </div>
    <${Fretboard} k=${tableChord} easy=${easy} />
    <section className="card" style=${{ display: 'grid', gap: 10 }}>
      <div className="section-head" style=${{ margin: 0 }}><h3>Gör jag rätt?</h3><p>Appen lyssnar på ditt ${CHORD_DB[tableChord].name} och säger vilka strängar som låter rätt</p></div>
      <${ChordCheck} k=${tableChord} easy=${easy} onOk=${chordOk} />
    </section>
    <section className="card" style=${{ display: 'grid', gap: 12 }}>
      <div className="section-head" style=${{ margin: 0 }}><h3>Vägen till F</h3><p>Det svåraste nybörjarackordet, i tre steg</p></div>
      <div className="fpath">${[['Fmaj7', 'Steg 1 · Fmaj7', 'Ingen barré. Trappan 3-2-1 på de fyra tunnaste strängarna.'], ['F', 'Steg 2 · Litet barré', 'Pekfingret trycker ner både B- och e-strängen på band 1.'], ['F_barre', 'Steg 3 · Helt barré', 'Pekfingret över alla sex strängar. Rulla det lite mot tummen.']].map(([k, t, d], i) => {
        const ok = (prog.chordsOk || []).includes(k); return html`<button key=${k} className=${'fstep' + (tableChord === k ? ' sel' : '') + (ok ? ' ok' : '')} onClick=${() => { setTableChord(k); hear(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <span className="ck">${ok ? '✓' : i + 1}</span><b>${t}</b><span>${d}</span></button>`; })}</div>
      <p className="muted" style=${{ fontSize: 12 }}>Välj ett steg, ta greppet och låt appen lyssna under Gör jag rätt? När du får Rätt! bockas steget av. Gå vidare när det klingar rent tre gånger i rad.</p>
    </section>
    ${TABLE.filter((s) => filter === 'all' || (filter === 'barre') === s.id.startsWith('barre')).map((s) => html`<section key=${s.id}>
      <div className="section-head"><h3>${s.title}</h3><p>${s.sub}</p></div>
      <div className="diagrams">${s.chords.map((k) => html`<${Diagram} key=${k} k=${k} easy=${easy} selected=${tableChord === k} onClick=${() => { setTableChord(k); hear(k); }} />`)}</div>
    </section>`)}
    <section className="card">
      <div className="section-head"><h3>Tre knep för barré på nylongitarr</h3></div>
      <div className="rules">
        <div className="rule"><h4>Rulla pekfingret lite</h4><p>Vrid pekfingret en aning mot tummen så att den hårdare, benigare sidan trycker mot strängarna.</p></div>
        <div className="rule"><h4>Tummen mitt bakom halsen</h4><p>Vid barré sitter tummen som ett mothåll mitt på halsens baksida, rakt bakom pekfingret.</p></div>
        <div className="rule"><h4>Minibarré räcker i reggae</h4><p>Slå på Nybörjargrepp uppe i hörnet. Skanket träffar ändå bara de tunnaste strängarna, så pekfingret behöver bara trycka ner två eller tre.</p></div>
      </div>
    </section>
  </div>`;

  const SK_OPTS = [['mute', 'Dämpat'], ['Am', 'Am'], ['Em', 'Em'], ['G', 'G'], ['C', 'C'], ['D', 'D'], ['Dm', 'Dm'], ['Gm', 'Gm'], ['AmEm', 'Am ↔ Em']];
  const skSel = skLevel === 1 ? 'mute' : skLevel === 3 ? 'AmEm' : skChord;
  const pickSk = (v) => { if (v === 'mute') setSkLevel(1); else if (v === 'AmEm') setSkLevel(3); else { setSkLevel(2); setSkChord(v); } };
  const TJ_OPTS = [['mute', 'Dämpat'], ['Em', 'Em'], ['C', 'C'], ['G', 'G'], ['D', 'D'], ['loop', 'Em C G D']];
  const modeSwitch = html`<div className="seg sk-mode" role="group" aria-label="Övning">
    ${[['skank', 'Reggae-skank'], ['tjack', 'Tjack (pop)']].map(([id, l]) => html`<button key=${id} aria-pressed=${skMode === id} onClick=${() => { if (playing) stopAll(); setSkMode(id); }}>${l}</button>`)}
  </div>`;
  const tjRec = (TJ_LEVELS.find((l) => !tjDone.includes(l.id)) || {}).id;
  const pickTj = (id) => { if (playing) stopAll(); setTjLevel(id); };
  const TjackTab = html`<div style=${{ display: 'grid', gap: 16 }}>
    ${modeSwitch}
    <section className="card sk-intro">
      <div className="label" style=${{ color: '#ff9a4a' }}>Tjack-vägen · nivå ${tjLv.id}</div>
      <h2 className="page" style=${{ marginTop: 4 }}>${tjLv.t}</h2>
      <p className="lead" style=${{ marginTop: 6 }}>${tjLv.d}</p>
    </section>
    <${RhythmCard} pattern=${tjLv.pat} step=${playing === 'tjack' ? pos.step : -1} counting=${playing === 'tjack' && pos.bar < 0}
      chord=${tjChordAt(Math.max(0, pos.bar) * 8)} easy=${easy} note="Tjack = handkanten landar på strängarna så att det blir ett kort, dovt slag." />
    <section className="card sk-ctl" style=${{ borderTop: 0, paddingTop: 16 }}>
      ${playBtn('Starta')}
      <div className="sk-opt"><span className="sk-lab">Tempo</span>
        <div className="seg" role="group" aria-label="Tempo">
          ${[[50, 'Långsamt'], [65, 'Lagom'], [81, 'Som Ça reste là']].map(([v, l]) => html`<button key=${v} aria-pressed=${tjBpm === v} onClick=${() => setTjBpm(v)}>${l}</button>`)}
        </div></div>
      ${tjLv.loop ? null : html`<div className="sk-opt"><span className="sk-lab">Grepp</span>
        <div className="seg sk-grip" role="group" aria-label="Grepp">
          ${['Em', 'C', 'G', 'D', 'Am'].map((c) => html`<button key=${c} aria-pressed=${!tjMute && tjChord === c} onClick=${() => { setTjMute(false); setTjChord(c); }}>${c}</button>`)}
          <button aria-pressed=${tjMute} onClick=${() => setTjMute(true)}>Dämpat</button>
        </div></div>`}
      <div className="row" style=${{ gap: 8 }}>
        <button className=${'chip' + (tjDrums ? ' on' : '')} onClick=${() => setTjDrums(!tjDrums)}>Trummor ${tjDrums ? 'på' : 'av'}</button>
        ${tjLv.loop ? html`<button className=${'chip' + (tjMute ? ' on' : '')} onClick=${() => setTjMute(!tjMute)}>Dämpat ${tjMute ? 'på' : 'av'}</button>` : null}
      </div>
      <p className="muted sk-tip">Klara 8 takter så bockas nivån av.</p>
    </section>
    <section className="card" style=${{ display: 'grid', gap: 10 }}>
      <div className="sk-lab">Nivåer</div>
      <div className="tjl-list">
        ${TJ_LEVELS.map((l) => html`<button key=${l.id} className=${'tjl' + (tjDone.includes(l.id) ? ' done' : '') + (l.id === tjRec ? ' rec' : '')} aria-pressed=${l.id === tjLevel} onClick=${() => pickTj(l.id)}>
          <span className="mini-pat" aria-hidden="true">${l.pat.map((d, i) => html`<i key=${i} className=${d === 'X' ? 'x' : d === '-' ? 'r' : ''}>${d === 'D' ? '↓' : d === 'U' ? '↑' : d === 'X' ? '×' : '·'}</i>`)}</span>
          <span><b>${l.id} · ${l.t}</b><small>${tjDone.includes(l.id) ? 'Klar' : l.id === tjRec ? 'Rekommenderad nästa' : 'Prova när du vill'}</small></span>
        </button>`)}
        <button className="tjl" onClick=${() => { const so = songs.find((x) => x.id === 'ca-reste-la'); if (so) { goTab('spela'); pickSong(so); } }}>
          <span style=${{ width: 112, display: 'grid', placeItems: 'center', fontSize: 22 }} aria-hidden="true">${I.play}</span>
          <span><b>6 · Ça reste là, hela låten</b><small>Målet: spela med din inspelning</small></span>
        </button>
      </div>
    </section>
    <details className="card more sk-more"><summary>Så gör du tjacket</summary>
      <div className="tj-how">
        <p><b>1. Bara tjacket.</b> Lägg vänsterhanden löst över strängarna. Slå ner och låt handkanten, lillfingersidan, landa på strängarna nära stallet. Det ska låta kort och torrt.</p>
        <p><b>2. Med ackord.</b> Håll Em. Slå ner på 1 så att det klingar, och låt handkanten landa på 2. Upp på &.</p>
        <p><b>3. Handen stannar aldrig.</b> Den går ner på varje siffra och upp på varje &, även när den inte nuddar strängarna.</p>
        <div className="row"><button className="btn" onClick=${() => { engine.init(); engine.chuck(voicing('Em', easy).frets, engine.now()); }}>Hör ett tjack</button>
          <button className="btn" onClick=${() => { engine.init(); engine.strum(voicing('Em', easy).frets, engine.now(), 'D'); }}>Hör ett vanligt slag</button></div>
      </div>
    </details>
  </div>`;
  const SkankTab = skMode === 'tjack' ? TjackTab : html`<div style=${{ display: 'grid', gap: 16 }}>
    ${modeSwitch}
    <section className="card sk-intro">
      <div className="label" style=${{ color: 'var(--leaf)' }}>Skank-skolan</div>
      <h2 className="page" style=${{ marginTop: 4 }}>Slå bara på &</h2>
      <p className="lead" style=${{ marginTop: 6 }}>Räkna <b>1 & 2 & 3 & 4 &</b>. På siffrorna vilar du. På varje <b>&</b> slår du ett kort ackord neråt.</p>
    </section>

    <${RhythmCard} pattern=${P_SKANK} step=${playing === 'skank' ? pos.step : -1} counting=${playing === 'skank' && pos.bar < 0}
      chord=${skLevel === 1 ? null : skShown} easy=${easy} note="Vila på siffrorna, slå ett kort ackord neråt på varje &." />
    <section className="card">
      <div className="sk-ctl" style=${{ borderTop: 0, paddingTop: 0 }}>
        ${playBtn('Starta')}
        <div className="sk-opt"><span className="sk-lab">Tempo</span>
          <div className="seg" role="group" aria-label="Tempo">
            ${[[50, 'Långsamt'], [65, 'Lagom'], [76, 'Original']].map(([v, l]) => html`<button key=${v} aria-pressed=${skBpm === v} onClick=${() => setSkBpm(v)}>${l}</button>`)}
          </div></div>
        <div className="sk-opt"><span className="sk-lab">Grepp</span>
          <div className="seg sk-grip" role="group" aria-label="Grepp">
            ${SK_OPTS.map(([v, l]) => html`<button key=${v} aria-pressed=${skSel === v} onClick=${() => pickSk(v)}>${l}</button>`)}
          </div></div>
        <p className="muted sk-tip">${skLevel === 1 ? 'Börja här: bara rytmen, inget grepp. Säg högt: luft, SLÅ, luft, SLÅ.' : skLevel === 3 ? 'Appen byter mellan Am och Em varje takt.' : 'Välj Dämpat om det känns svårt. Ta Am ↔ Em när det sitter.'}</p>
        <details className="more"><summary>Fler inställningar</summary>
          <div style=${{ display: 'grid', gap: 12, marginTop: 10 }}>
            <${Bpm} value=${skBpm} set=${setSkBpm} min=${40} max=${110} />
            <div className="row">
              <button className=${'chip' + (skBand ? ' on' : '')} onClick=${() => setSkBand(!skBand)}>Bas och trummor ${skBand ? 'på' : 'av'}</button>
              <button className=${'chip' + (skGuitar ? ' on' : '')} onClick=${() => setSkGuitar(!skGuitar)}>Appens skank ${skGuitar ? 'på' : 'av'}</button>
            </div>
          </div>
        </details>
      </div>
    </section>

    <details className="card more sk-more"><summary>Så gör du, steg för steg</summary>
      <div style=${{ display: 'grid', gap: 14, marginTop: 12 }}>
        <${SkankStrip} chordKey=${skLevel === 1 ? 'Am' : skShown} easy=${easy} />
        <div className="row">
          <button className="btn" onClick=${() => hear(skShown)}>Hör långt ackord</button>
          <button className="btn primary" onClick=${() => engine.chop(voicing(skShown, easy).frets, engine.now())}>Hör en skank</button>
        </div>
        <${Fretboard} k=${skShown} easy=${easy} />
        <div className="vidlink">Vill du se en riktig gitarrist göra det?
          <a href="https://www.youtube.com/results?search_query=reggae+skank+guitar+lesson+beginner" target="_blank" rel="noopener">Videolektioner på YouTube ↗</a></div>
      </div>
    </details>
    <details className="card more sk-more"><summary>Testa din timing</summary>
      <div style=${{ marginTop: 12 }}>
        <${RhythmMeter} active=${playing === 'skank'} onHit=${(g, streak) => {
          if (g === 'p') award(2, '', null, true);
          if (streak > 0 && streak % 16 === 0) award(20, streak + ' träffar i rad!');
        }} />
      </div>
    </details>
  </div>`;

  const BytenTab = html`<div style=${{ display: 'grid', gap: 22 }}>
    <section className="card" style=${{ display: 'grid', gap: 16 }}>
      <div>
        <h2 className="page">Ackordbyten</h2>
        <p className="lead" style=${{ marginTop: 4 }}>Välj två grepp. Först ser du hur fingrarna ska röra sig, sedan övar du bytet i takt.</p>
      </div>
      <div className="pick">
        <label>Från<select id="from" value=${from} onChange=${(e) => { setFrom(e.target.value); setTActive('from'); }}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name} · ${CHORD_DB[k].fullName}</option>`)}</select></label>
        <label>Till<select id="to" value=${to} onChange=${(e) => { setTo(e.target.value); setTActive('to'); }}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name} · ${CHORD_DB[k].fullName}</option>`)}</select></label>
        <div className="row" style=${{ gap: 6 }}>
          ${[['Am', 'C'], ['G', 'Em'], ['Em', 'D'], ['C', 'G'], ['Am', 'E'], ['G', 'D']].map(([a, b]) => html`<button key=${a + b} className="chip" onClick=${() => { setFrom(a); setTo(b); setTActive('from'); }}>${a} ↔ ${b}</button>`)}
        </div>
      </div>
    </section>
    <${ChangeCoach} from=${from} to=${to} easy=${easy} />
    <details className="card more">
      <summary>Sju knep för snabba byten</summary>
      <ol className="knep">
        <li><b>Titta framåt.</b> Tänk på nästa grepp redan medan du spelar det här. Bytet börjar i huvudet.</li>
        <li><b>Ankarfingrar ligger kvar.</b> Ett finger som sitter rätt i båda greppen ska aldrig lyftas. Det håller handen på plats.</li>
        <li><b>Glid i stället för att lyfta.</b> Ska ett finger stanna på samma sträng, släpp trycket och dra det längs strängen.</li>
        <li><b>Flytta formen, inte fingrarna.</b> Lyft alla fingrar samtidigt och håll formen i luften. Landa alla på en gång.</li>
        <li><b>Lyft lagom.</b> Någon centimeter räcker. Ju närmare strängarna fingrarna är, desto kortare väg.</li>
        <li><b>Basen först.</b> Fingret på den tjockaste strängen du slår an ska vara först på plats, för den hörs först.</li>
        <li><b>Byt lite tidigt.</b> Släpp greppet på sista slaget i takten. Då låter de öppna strängarna en kort stund, men du landar i tid på ettan. Det låter mycket bättre än ett sent byte.</li>
      </ol>
      <p className="muted" style=${{ fontSize: 14, marginTop: 12 }}>Övning: byt tyst tio gånger, utan att slå an. Blunda de sista gångerna. Sedan i takt nedan.</p>
    </details>
    <section className="card" style=${{ display: 'grid', gap: 16 }}>
      <div className="section-head" style=${{ marginBottom: 0 }}><h3>Öva i takt</h3><p>Tränaren växlar ackord varje takt</p></div>
      <div className="swap">
        <button aria-pressed=${btShown === 'from'} onClick=${() => { setTActive('from'); hear(from); }}>1 · ${CHORD_DB[from].name}</button>
        <button aria-pressed=${btShown === 'to'} onClick=${() => { setTActive('to'); hear(to); }}>2 · ${CHORD_DB[to].name}</button>
      </div>
      <div className="tp-main">
        ${playBtn('Öva bytet')}
        <${Bpm} value=${btBpm} set=${setBtBpm} min=${40} max=${120} />
        <div className="seg" role="group" aria-label="Komp">${STYLES.map((s) => html`<button key=${s.id} aria-pressed=${btStyle === s.id} onClick=${() => setBtStyle(s.id)}>${s.label}</button>`)}</div>
      </div>
    </section>
    <${PlayAlong} bars=${[{ chord: from, part: 'Ackordbyte' }, { chord: to, part: 'Ackordbyte' }]} startBar=${0} playing=${playing === 'byten'} easy=${easy} />
    <${Fretboard} k=${btShown === 'from' ? from : to} ghost=${btShown === 'from' ? to : from} easy=${easy}
      title=${CHORD_DB[from].name + ' → ' + CHORD_DB[to].name} />
  </div>`;

  const StamTab = html`<div style=${{ display: 'grid', gap: 22 }}>
    <div><h2 className="page">Stämning och lyssna</h2><p className="lead">Stämmaren och greppkollen lyssnar på din gitarr genom mikrofonen. Referenstonerna längre ner fungerar alltid.</p></div>
    <${MicCalib} />
    <${MicTools} easy=${easy}
      onTuned=${(i) => award(10, 'Sträng ' + STRINGS[i].n + ' stämd', (n) => { if (!n.tuned.includes(i)) n.tuned.push(i); addTag(n, 'tune'); })}
      onChordOk=${chordOk} />
    <div className="row between">
      <div><h3 style=${{ fontSize: 18 }}>Referenstoner</h3><p className="muted" style=${{ fontSize: 14 }}>Klicka på en sträng och vrid stämskruven tills din sträng låter likadant.</p></div>
      <div className="checks"><label><input type="checkbox" id="tloop" checked=${tLoop} onChange=${(e) => setTLoop(e.target.checked)} />Upprepa vald sträng (händerna fria)</label></div>
    </div>
    <div className="tuner">
      ${STRINGS.map((s, i) => html`<button key=${i} className=${'tstr' + (tString === i ? ' sel' : '')} onClick=${() => { setTString(i); engine.note(s.freq, engine.now(), { vel: 1, wound: s.wound }); window.dispatchEvent(new CustomEvent('ng-pluck', { detail: [i] }));
          award(P.current.tuned.includes(i) ? 0 : 5, 'Sträng ' + s.n + ' kollad', (n) => { if (!n.tuned.includes(i)) n.tuned.push(i); if (n.tuned.length >= 6) addTag(n, 'tune'); }, true); }}>
        <span className="kind">Sträng ${s.n} · ${s.wound ? 'omspunnen' : 'klar nylon'}</span>
        <span className="nt">${s.note}<span className="mono" style=${{ fontSize: 14, color: 'var(--muted)', marginLeft: 6 }}>${['E2', 'A2', 'D3', 'G3', 'B3', 'E4'][i]}</span></span>
        <span className="hz">${s.freq.toFixed(2)} Hz</span>
        <span className="wire" style=${{ background: s.wound ? 'repeating-linear-gradient(90deg,#b9ad97 0 2px,#6d6252 2px 3px)' : '#d6ecf6', height: s.th + 1, opacity: s.wound ? 1 : 0.7 }}></span>
      </button>`)}
    </div>
    <section className="card">
      <div className="section-head"><h3>När du stämmer en nylongitarr</h3></div>
      <div className="rules">
        <div className="rule"><h4>Omspunna basen</h4><p>Strängarna 6, 5 och 4 är de silverfärgade, metallomspunna bassträngarna.</p></div>
        <div className="rule"><h4>Klar nylon</h4><p>Strängarna 3, 2 och 1 är de genomskinliga diskantsträngarna.</p></div>
        <div className="rule"><h4>Stäm nerifrån</h4><p>Börja under tonen och vrid upp till rätt ton. Då håller nylonsträngarna stämningen längre.</p></div>
      </div>
    </section>
  </div>`;

  const lvl = levelOf(prog.xp), lo = lvlFloor(lvl), hi = lvlFloor(lvl + 1), pct = ((prog.xp - lo) / (hi - lo)) * 100;
  const streak = streakOf(prog.days), dayXp = prog.dayXp[today()] || 0;
  const curMission = MISSIONS.find((m) => !prog.missions.includes(m.id));
  const curIdx = curMission ? MISSIONS.indexOf(curMission) : MISSIONS.length;

  const songTitle = (id) => (INITIAL_SONGS.find((x) => x.id === id) || {}).title || id;
  const stepLabel = (st) => st.k === 'tune' ? 'Stäm gitarren' : st.k === 'chord' ? 'Lär dig ' + CHORD_DB[st.c].name + ' tills greppkollen säger Rätt!'
    : st.k === 'chal' ? '1-minutsbyte ' + CHORD_DB[st.p[0]].name + ' ↔ ' + CHORD_DB[st.p[1]].name + ': minst ' + st.n + ' byten'
    : st.k === 'skank' ? 'Skanka 8 takter i Skank-skolan' : st.k === 'song' ? 'Spela ' + songTitle(st.s) + ' (hela låten)'
    : st.k === 'solo' ? 'Spela en hel låt med "Appen spelar gitarren" avstängd' : 'Spela en låt';
  const stepGo = (st) => st.k === 'tune' ? { tab: 'stam' } : st.k === 'chord' ? { tab: 'ackord', chord: st.c } : st.k === 'chal' ? { tab: 'spel', game: 'chal', pair: st.p }
    : st.k === 'skank' ? { tab: 'skank', skank: true } : st.k === 'song' ? { tab: 'spela', song: st.s } : { tab: 'spela' };
  const planDone = (prog.planDay || 0), planDay = Math.min(PLAN.length, planDone + 1), pd = PLAN[planDay - 1];
  /* ---------- dagens lektion: ett steg i taget ---------- */
  const FNAME = { 1: 'Pekfingret', 2: 'Långfingret', 3: 'Ringfingret', 4: 'Lillfingret' };
  const SNAME = ['tjocka E', 'A', 'D', 'G', 'B', 'tunna e'];
  const gripLines = (k) => {
    const d = voicing(k, easy), out = [];
    if (d.barre) out.push({ f: d.barre.finger, t: FNAME[d.barre.finger] + ' ligger över strängarna ' + STR_NAME[d.barre.from] + '–' + STR_NAME[d.barre.to] + ' på band ' + d.barre.fret });
    d.frets.forEach((f, i) => { if (f > 0 && d.fingers[i] && !(d.barre && d.fingers[i] === d.barre.finger && f === d.barre.fret)) out.push({ f: d.fingers[i], t: FNAME[d.fingers[i]] + ' på ' + SNAME[i] + '-strängen, band ' + f }); });
    const mute = d.frets.map((f, i) => (f < 0 ? SNAME[i] : null)).filter(Boolean);
    if (mute.length) out.push({ f: 0, t: 'Slå inte an ' + mute.join(' och ') + (mute.length > 1 ? '-strängarna' : '-strängen') });
    return out;
  };
  const lessonDay = lesson ? lesson.day : Math.min(PLAN.length, (prog.planDay || 0) + 1);
  const lp = PLAN[lessonDay - 1];
  const lSteps = lp ? lp.steps : [];
  const lDone = lSteps.map((st) => stepDone(prog, st));
  const lCur = lDone.indexOf(false);
  const openLesson = (day) => { if (playing) stopAll(); setLessonAway(false); setLesson({ day: day || Math.min(PLAN.length, (prog.planDay || 0) + 1), look: true }); window.scrollTo({ top: 0 }); };
  // tillbaka till lektionen av sig själv när steget man gick iväg för är klart (t.ex. hela låten spelad)
  useEffect(() => {
    const st = lessonLeft.current; if (!lessonAway || !st || !stepDone(prog, st)) return;
    const t = setTimeout(() => { lessonLeft.current = null; openLesson(lessonAway); }, 2200); return () => clearTimeout(t);
  }, [prog, lessonAway]);
  const leaveFor = (st) => { lessonLeft.current = st; lessonTried.current = lesson.day + ':' + lSteps.indexOf(st); setLessonAway(lesson.day); setLesson(null); goMission({ go: stepGo(st) }); };
  const lessonStepView = () => {
    if (lCur < 0) {
      const next = PLAN[lessonDay] ? PLAN[lessonDay].t : null;
      return html`<div className="ls-body ls-done">
        <svg className="ls-stars" viewBox="0 0 220 80" role="img" aria-label="Tre stjärnor"><path d="M40 8 l9 19 21 3 -15 15 4 21 -19 -10 -19 10 4 -21 -15 -15 21 -3 z" /><path d="M110 0 l11 23 25 4 -18 18 4 25 -22 -12 -22 12 4 -25 -18 -18 25 -4 z" /><path d="M180 8 l9 19 21 3 -15 15 4 21 -19 -10 -19 10 4 -21 -15 -15 21 -3 z" /></svg>
        <h1 className="ls-h1">Dag ${lessonDay} klar!</h1>
        <span className="band-strip ls-band" aria-hidden="true"></span>
        <p className="ls-lead">${lp.t}. Bra jobbat.</p>
        <div className="ls-stats"><div><b>${streak}</b><span>${streak === 1 ? 'dag' : 'dagar'} i rad</span></div><div><b>${prog.dayXp[today()] || 0}</b><span>XP idag</span></div><div><b>${lessonDay}/14</b><span>dagar klara</span></div></div>
        ${next ? html`<div className="ls-next"><small>Imorgon</small><b>${next}</b></div>` : null}
        <div className="ls-actions col">
          <button className="ls-btn ghost" onClick=${() => { setLesson(null); goTab('spela'); }}>Spela en låt till</button>
          <button className="ls-btn" onClick=${() => setLesson(null)}>Klar för idag</button>
        </div></div>`;
    }
    const st = lSteps[lCur];
    if (st.k === 'chord') {
      const k = st.c, nm = CHORD_DB[k].name;
      if (lesson.look) return html`<div className="ls-body">
        <div><span className="ls-kicker">Titta</span><h1 className="ls-h1">Så tar du ${nm}</h1></div>
        <div className="ls-dg"><${Diagram} k=${k} easy=${easy} onClick=${() => hear(k)} /></div>
        <ol className="ls-lines">${gripLines(k).map((l, i) => html`<li key=${i}><span style=${{ background: l.f ? FINGERS[l.f].c : 'var(--ember)' }}>${l.f || '×'}</span>${l.t}</li>`)}</ol>
        <div className="ls-actions"><button className="ls-btn ghost" onClick=${() => hear(k)}>${I.vol}Lyssna</button>
          <button className="ls-btn" onClick=${() => setLesson({ ...lesson, look: false })}>Jag är redo</button></div></div>`;
      return html`<div className="ls-body">
        <div><span className="ls-kicker">Spela</span><h1 className="ls-h1">Slå an ${nm}</h1><p className="ls-lead">Låt det klinga. Appen lyssnar och går vidare när alla strängar låter rätt.</p></div>
        <${ChordCheck} key=${'cc' + k} k=${k} easy=${easy} onOk=${(c) => { chordOk(c); setLesson((l) => l && { ...l, look: true }); }} />
        <div className="ls-links"><button className="ls-link" onClick=${() => setLesson({ ...lesson, look: true })}>Visa greppet igen</button>
          <button className="ls-link" onClick=${() => { award(0, '', (n) => addTag(n, 'chord:' + k), true); setLesson({ ...lesson, look: true }); }}>Hoppa över</button></div></div>`;
    }
    if (st.k === 'chal') return html`<div className="ls-body">
      <div><span className="ls-kicker">Byt i takt</span><h1 className="ls-h1">${CHORD_DB[st.p[0]].name} och ${CHORD_DB[st.p[1]].name}</h1><p className="ls-lead">Mål: minst ${st.n} byten på en minut.</p></div>
      <${ChangeCoach} key=${'bx' + st.p.join()} from=${st.p[0]} to=${st.p[1]} easy=${easy} compact=${true} />
      <${Challenge} key=${'ch' + st.p.join()} fixed=${true} easy=${easy} pair=${st.p} setPair=${() => {}} best=${prog.best}
        onFinish=${(cnt, pair) => { const kk = pair[0] + '-' + pair[1], rec = cnt > (P.current.best[kk] || 0) && cnt > 0;
          award(cnt * 2 + (rec ? 20 : 0), cnt >= st.n ? cnt + ' byten. Målet klart!' : cnt + ' byten. Målet är ' + st.n + ', försök igen!', (n) => { n.best[kk] = Math.max(n.best[kk] || 0, cnt); addTag(n, 'chal:' + kk + ':' + cnt); }); }} />
      <div className="ls-links"><span></span><button className="ls-link" onClick=${() => award(0, '', (n) => addTag(n, 'chal:' + st.p.join('-') + ':' + st.n), true)}>Hoppa över</button></div></div>`;
    if (st.k === 'tune') return html`<div className="ls-body">
      <div><span className="ls-kicker">Förbered</span><h1 className="ls-h1">Stäm gitarren</h1><p className="ls-lead">Slå an en sträng i taget. Nålen ska stå i mitten.</p></div>
      <${MicTools} easy=${easy} onTuned=${(i) => award(10, 'Sträng ' + STRINGS[i].n + ' stämd', (n) => { if (!n.tuned.includes(i)) n.tuned.push(i); addTag(n, 'tune'); })} onChordOk=${chordOk} />
      <div className="ls-actions"><button className="ls-btn" onClick=${() => award(0, '', (n) => addTag(n, 'tune'), true)}>Gitarren är stämd</button></div></div>`;
    const what = st.k === 'skank' ? { h: 'Reggae-skank', p: 'Skanka 8 takter i rad. Vågen visar när du ska slå.', b: 'Öppna skank-övningen' }
      : st.k === 'song' ? { h: songTitle(st.s), p: 'Spela hela låten med kompet.', b: 'Spela ' + songTitle(st.s) }
      : st.k === 'solo' ? { h: 'Spela själv', p: 'Stäng av "Appen spelar gitarren" och spela en hel låt.', b: 'Välj en låt' }
      : { h: 'Spela en låt', p: 'Välj en låt och spela med kompet.', b: 'Välj en låt' };
    const sObj = st.k === 'song' ? INITIAL_SONGS.find((x) => x.id === st.s) : null;
    const sCh = sObj ? [...new Set(sObj.form.flatMap((p) => p.bars.flat()))] : [];
    const okSet = new Set(prog.chordsOk || []), newCh = sCh.filter((k) => !okSet.has(k) && !okSet.has(simpler(k)) && !(easy && okSet.has(simpler(k))));
    const hard = sCh.filter((k) => simpler(k) !== k);
    const tried = lessonAway === false && lessonTried.current === lessonDay + ':' + lCur;
    return html`<div className="ls-body">
      <div><span className="ls-kicker">Spela</span><h1 className="ls-h1">${what.h}</h1><p className="ls-lead">${what.p}</p></div>
      ${sObj ? html`<div className="ls-chords"><span>Ackord i låten</span><b>${[...new Set(sCh.map((k) => (easy ? simpler(k) : k)))].map((k) => CHORD_DB[k].name).join(' · ')}</b></div>` : null}
      ${sObj && hard.length && !easy ? html`<div className="ls-easy"><span>${hard.map((k) => CHORD_DB[k].name).join(', ')} har du inte övat än. Med förenklade ackord blir de ${[...new Set(hard.map((k) => CHORD_DB[simpler(k)].name))].join(', ')}.</span>
        <button className="ls-link" onClick=${() => setEasy(true)}>Slå på förenklade ackord</button></div>` : null}
      <p className="ls-tip">${st.k === 'song' ? 'Steget är klart när du har spelat hela låten. Då kommer du tillbaka hit av dig själv.' : 'När du är klar kommer du tillbaka hit av dig själv.'}</p>
      <div className="ls-actions col"><button className="ls-btn" onClick=${() => leaveFor(st)}>${I.play}${tried ? 'Spela igen' : what.b}</button>
        ${st.k === 'song' || st.k === 'skank' ? html`<button className="ls-btn ghost" onClick=${() => award(0, '', (n) => addTag(n, st.k === 'song' ? 'song:' + st.s : 'skank'), true)}>${st.k === 'song' ? 'Jag har spelat låten, gå vidare' : 'Klart, gå vidare'}</button>` : null}</div></div>`;
  };
  const LessonView = lesson ? html`<div className="ls" role="dialog" aria-label="Dagens lektion">
    <div className="ls-top">
      <button className="ls-x" onClick=${() => setLesson(null)} aria-label="Avsluta lektionen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <div className="ls-prog" role="img" aria-label=${'Steg ' + (lCur < 0 ? lSteps.length : lCur + 1) + ' av ' + lSteps.length}>${lSteps.map((_, i) => html`<i key=${i} className=${lDone[i] ? 'done' : i === lCur ? 'cur' : ''}></i>`)}</div>
    </div>
    ${lessonStepView()}
  </div>` : null;

  const doneCount = lDone.filter(Boolean).length;
  const stepShort = (st) => st.k === 'tune' ? 'Stäm gitarren' : st.k === 'chord' ? 'Lär dig ' + CHORD_DB[st.c].name
    : st.k === 'chal' ? 'Byt mellan ' + CHORD_DB[st.p[0]].name + ' och ' + CHORD_DB[st.p[1]].name : st.k === 'skank' ? 'Reggae-skank'
    : st.k === 'song' ? songTitle(st.s) : st.k === 'solo' ? 'Spela en hel låt själv' : st.n + ' stjärnor i ' + (st.s === 'any' ? 'valfri låt' : songTitle(st.s));
  const topSongs = [...prog.songs].reverse().sort((a, b) => ((prog.plays || {})[b] || 0) - ((prog.plays || {})[a] || 0)).slice(0, 3).map(songTitle);
  const launchTimers = useRef([]);
  useEffect(() => () => launchTimers.current.forEach(clearTimeout), []);
  // Kort övergång: rummet zoomar mot gitarren och lektionen glider upp (ingen video längre)
  const launchLesson = () => {
    const root = document.documentElement, sc = document.querySelector('.home .scene');
    let calm = false; try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (calm || !sc) { openLesson(); return; }
    sc.classList.add('zoom');
    launchTimers.current.push(setTimeout(() => { root.classList.add('ls-rise'); openLesson(); }, 380));
    launchTimers.current.push(setTimeout(() => { root.classList.remove('ls-rise'); sc.classList.remove('zoom'); }, 1200));
  };
  const allDone = (prog.planDay || 0) >= PLAN.length;
  const daySong = [...lSteps].reverse().find((st) => st.k === 'song');
  const jamSongs = (canPlay.length ? canPlay : songs.filter((x) => x.level === 'Superlätt' || x.level === 'Lätt')).slice(0, narrowM ? 3 : 6);
  const homeHead = allDone ? 'Nu är det bara att spela' : lCur < 0 ? 'Dagens lektion är klar!' : doneCount ? 'Du är igång. Kör vidare!' : streak ? streak + (streak === 1 ? ' dag i rad. Håll elden vid liv!' : ' dagar i rad. Håll elden vid liv!') : 'Ta fram gitarren';
  const playSong = (x) => { pickSong(x); goTab('spela'); window.scrollTo({ top: 0 }); };
  // Idag-sidans hjälte: 3D-handen gör ett ackordbyte ur dagens låt, om och om igen
  const heroSong = (daySong && songs.find((x) => x.id === daySong.s)) || jamSongs[0];
  const heroPair = (() => { const ch = heroSong ? songChords(heroSong) : [];
    for (let i = 0; i + 1 < ch.length; i++) if (HAND_SET.has(ch[i] + '>' + ch[i + 1])) return [ch[i], ch[i + 1]];
    for (const a of ch) for (const b of ch) if (a !== b && HAND_SET.has(a + '>' + b)) return [a, b];
    return ['G', 'C']; })();
  // Två färdigladdade klipp som turas om (fram och tillbaka), så att videon aldrig blir svart vid bytet.
  // poster = genomskinlig bild, annars visar Android en grå play-knapp innan klippet har laddats.
  const NO_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const heroBack = HAND_SET.has(heroPair[1] + '>' + heroPair[0]);
  const heroBox = (fig) => { if (!fig || fig.dataset.ok) return; fig.dataset.ok = '1';
    const vs = [...fig.querySelectorAll('video')]; vs.forEach((v) => { v.muted = true; v.defaultMuted = true; });
    const play = (v) => { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); };
    const show = (k) => vs.forEach((v, j) => v.classList.toggle('on', j === k));
    show(0);
    let calm = false; try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (calm) return;
    if (vs.length === 1) { vs[0].loop = true; play(vs[0]); return; }
    vs.forEach((v, j) => v.addEventListener('ended', () => setTimeout(() => {
      if (!fig.isConnected) return; const n = 1 - j; play(vs[n]); show(n);
      // spola tillbaka det dolda klippet direkt, så att det är färdigt till nästa byte
      setTimeout(() => { try { v.currentTime = 0; } catch (e) {} }, 120); }, 450)));
    play(vs[0]); };
  const HomeTab = () => html`<div className="home home2">
    <div className="h2-greet">
      <div><span className="ls-kicker">${allDone ? 'Alla 14 dagar klara' : 'Dag ' + lessonDay + ' av ' + PLAN.length}</span>
        <h1 className="home-h1">${homeHead}</h1></div>
      <p className="h2-line"><span className=${streak ? 'hot' : ''}>${FlameIcon}${streak} ${streak === 1 ? 'dag i rad' : 'dagar i rad'}</span><span>Nivå ${lvl} · ${TITLES[Math.min(lvl - 1, TITLES.length - 1)]}</span><span>${prog.songs.length} ${prog.songs.length === 1 ? 'låt' : 'låtar'}</span></p>
    </div>

    <div className="h2-main">
    <section className="h2-hero">
      <figure className="h2-hand" key=${heroPair.join('>')} ref=${heroBox}>
        <video className="on" src=${handClip(heroPair[0], heroPair[1])} poster=${NO_POSTER} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true"></video>
        ${heroBack ? html`<video src=${handClip(heroPair[1], heroPair[0])} poster=${NO_POSTER} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true"></video>` : null}
        <figcaption><b>${CHORD_DB[heroPair[0]].name} <span aria-hidden="true">→</span> ${CHORD_DB[heroPair[1]].name}</b><span>${heroSong ? 'Bytet ur ' + heroSong.title : 'Så ser bytet ut'}</span></figcaption>
      </figure>
      <div className="h2-mission">
        ${allDone ? html`<span className="h2-kick">Fritt spel</span><h2>Välj en låt och kör</h2>
          <p className="h2-sub">Du har gått igenom hela planen. Nu bygger du repertoar.</p>
          <button className="ls-btn big h2-go" onClick=${() => goTab('spela')}>${I.play}Till låtarna</button>`
        : html`<span className="h2-kick">Dagens mål · ${lp.t}</span>
          <h2>${daySong ? html`Spela <em>${songTitle(daySong.s)}</em>` : lp.t}</h2>
          <div className="h2-prog" aria-label=${doneCount + ' av ' + lSteps.length + ' steg klara'}>${lSteps.map((st, i) => html`<i key=${i} className=${lDone[i] ? 'done' : i === lCur ? 'cur' : ''}></i>`)}</div>
          <ol className=${'h2-steps' + (stepsOpen ? '' : ' one')}>${lSteps.map((st, i) => html`<li key=${i} className=${i === (lCur < 0 ? lSteps.length - 1 : lCur) ? 'h2-now' : ''}><button className=${lDone[i] ? 'done' : i === lCur ? 'cur' : ''} onClick=${() => goMission({ go: stepGo(st) })}>
            <span className="n">${lDone[i] ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>` : i + 1}</span>
            <span className="t">${stepShort(st)}</span>${st.k === 'song' ? html`<span className="star">Målet</span>` : null}</button></li>`)}</ol>
          <button className="h2-more" onClick=${() => setStepsOpen(!stepsOpen)}>${stepsOpen ? 'Visa bara nästa steg' : 'Steg ' + (lCur < 0 ? lSteps.length : lCur + 1) + ' av ' + lSteps.length + ' · Visa alla steg'}</button>
          <button className="ls-btn big h2-go" onClick=${launchLesson}>${I.play}${lCur < 0 ? 'Kör lektionen igen' : doneCount ? 'Fortsätt där du var' : 'Kör igång'}</button>
`}
      </div>
    </section>

    ${(() => { const W = weeklyNow(), v = Math.min(W.goal, W.val(prog)), wp = weakPair(prog), done = prog.weekDone === W.key; return html`<section className="h2-extra">
      <button className="h2-week" onClick=${() => goTab('stat')}>
        <span className="h2-week-k">Veckans utmaning${done ? ' · klar!' : ''}</span><b>${W.t}</b>
        <span className="h2-week-bar"><i style=${{ width: (v / W.goal) * 100 + '%' }}></i></span><small>${v} / ${W.goal}</small></button>
      ${wp ? html`<button className="h2-week" onClick=${() => goMission({ go: stepGo({ k: 'chal', p: wp.p, n: wp.n }) })}>
        <span className="h2-week-k">Öva extra på</span><b>${CHORD_DB[wp.p[0]].name} ↔ ${CHORD_DB[wp.p[1]].name}</b><small>Ditt rekord: ${wp.best} byten/min · försök nå ${wp.n}</small></button>` : null}
    </section>`; })()}

    <section className="h2-jam">
      <div className="h2-jam-head"><h3>${canPlay.length ? 'Låtar du kan spela nu' : 'Jamma direkt'}</h3><button className="ls-link" onClick=${() => goTab('spela')}>Alla låtar</button></div>
      <div className="h2-jam-grid">${jamSongs.map((x) => html`<button key=${x.id} className="h2-song" onClick=${() => playSong(x)}>
        <span className="pl">${I.play}</span>
        <span className="tx"><b>${x.title}</b><i>${x.artist}</i><span className="ch">${songChords(x).map((k) => CHORD_DB[k].name).join(' · ')}</span></span></button>`)}</div>
    </section>
    </div>

    <div className="band-div" aria-hidden="true"></div>
    <details className="card more home-more"><summary>Dina framsteg, uppdrag och märken</summary>
      <div style=${{ display: 'grid', gap: 22, marginTop: 14 }}>${OldVag}</div>
    </details>
  </div>`;

  const BIB = [['ackordbyte', 'Ackordbyte', 'En minut, valfria ackord. Slå ditt rekord', 'var(--brass)', 'Spela'], ['spela', 'Låtar', 'Alla låtar och dina egna', 'var(--ember)', 'Spela'], ['skank', 'Rytm', 'Skank och tjack med vågen', 'var(--leaf)', 'Spela'], ['spel', 'Spel', 'Quiz och 1‑minutsutmaningen', 'var(--ember)', 'Spela'],
    ['ackord', 'Ackord', 'Alla grepp med ljud', 'var(--sky)', 'Lär dig'], ['byten', 'Ackordbyten', 'Öva två ackord', 'var(--leaf)', 'Lär dig'], ['riff', 'Riffskolan', 'Lär dig riff ton för ton', 'var(--brass)', 'Lär dig'], ['guide', 'Följder och riff', 'Ackord som passar ihop', 'var(--sky)', 'Lär dig'],
    ['stat', 'Framsteg', 'Grafer, veckans utmaning och dagbok', 'var(--ember)', 'Verktyg'], ['stam', 'Stämmare', 'Lyssnar på gitarren', 'var(--brass)', 'Verktyg']];
  const chordCard = (k, i) => CHORD_DB[k] ? html`<${Diagram} key=${k + i} k=${k} easy=${easy} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`
    : html`<div key=${k + i} className="gd-chip">${k}<small>barré, finns ej i tabellen</small></div>`;
  const inKey = (steps) => steps.split(' ').map((d) => GUIDE_KEYS[gKey][GUIDE_IDX[d]]);
  const GuideTab = html`<div style=${{ display: 'grid', gap: 18 }}>
    <div><h2 className="page">Följder och riff</h2><p className="lead">Ackord som passar ihop, färdiga följder och riff att spela en sträng i taget. Tryck på ett grepp för att höra det.</p></div>
    <div className="seg" role="group" aria-label="Del">${[['foljder', 'Följder'], ['reggae', 'Reggae'], ['riff', 'Riff']].map(([id, l]) => html`<button key=${id} aria-pressed=${gPart === id} onClick=${() => setGPart(id)}>${l}</button>`)}</div>
    ${gPart === 'foljder' ? html`
      <section className="card" style=${{ display: 'grid', gap: 12 }}>
        <div className="row between"><h3 style=${{ margin: 0 }}>Välj tonart</h3>
          <div className="row" style=${{ gap: 6 }}>${Object.keys(GUIDE_KEYS).map((k) => html`<button key=${k} className=${'chip' + (k === gKey ? ' on' : '')} onClick=${() => setGKey(k)}>${k}</button>`)}</div></div>
        <p className="muted" style=${{ margin: 0 }}>Alla sex ackord hör ihop. Börja med G eller C, där finns alla greppen utan barré.</p>
        <div className="diagrams gd-six">${GUIDE_KEYS[gKey].map((k, i) => html`<div key=${k} className="gd-deg"><small>${GUIDE_DEG[i][0]} · ${GUIDE_DEG[i][1]}</small>${chordCard(k, i)}</div>`)}</div>
      </section>
      <section className="card" style=${{ display: 'grid', gap: 14 }}>
        <h3 style=${{ margin: 0 }}>Färdiga följder i ${gKey}</h3>
        ${GUIDE_PROGS.map(([t, st]) => { const list = inKey(st); return html`<div key=${t} className="gd-prog">
          <div className="row between"><div><b>${t}</b> <span className="muted">${st.split(' ').join('–')}</span></div><button className="chip" onClick=${() => playProg(list, easy)}>Lyssna</button></div>
          <div className="diagrams" style=${{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>${list.map(chordCard)}</div></div>`; })}
      </section>
      <section className="card" style=${{ display: 'grid', gap: 10 }}>
        <h3 style=${{ margin: 0 }}>Vart går jag härnäst?</h3>
        ${GUIDE_NEXT.map(([d, to]) => html`<div key=${d} className="gd-next"><b>${GUIDE_KEYS[gKey][GUIDE_IDX[d]]}</b><span>→</span>${inKey(to).map((k, i) => html`<button key=${i} className="chip" onClick=${() => CHORD_DB[k] && engine.playChord(voicing(k, easy).frets)}>${k}</button>`)}</div>`)}
        <p className="muted" style=${{ margin: 0 }}>Först i raden låter mest naturligt. Byt gärna V mot V7 inför steget hem.</p>
      </section>` : null}
    ${gPart === 'reggae' ? html`
      <section className="card" style=${{ display: 'grid', gap: 12 }}>
        <h3 style=${{ margin: 0 }}>Reggaerytmen</h3>
        <div className="gd-beats">${['Tyst', 'Slag', 'Tyst', 'Slag'].map((l, i) => html`<div key=${i} className=${l === 'Slag' ? 'on' : ''}><b>${i + 1}</b>${l}</div>`)}</div>
        <p className="muted" style=${{ margin: 0 }}>Ett kort slag nedåt på de tre tunnaste strängarna på 2 och 4. Släpp greppet lite direkt efter, så blir det tjack.</p>
      </section>
      <section className="card" style=${{ display: 'grid', gap: 14 }}>
        <h3 style=${{ margin: 0 }}>Reggaeföljder</h3>
        ${REGGAE_PROGS.map(([t, st]) => { const list = st.split(' '); return html`<div key=${t} className="gd-prog">
          <div className="row between"><b>${t}</b><button className="chip" onClick=${() => playProg(list, easy, true)}>Lyssna</button></div>
          <div className="diagrams" style=${{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>${list.map(chordCard)}</div></div>`; })}
      </section>` : null}
    ${gPart === 'riff' || gPart === 'reggae' ? html`
      <section className="card" style=${{ display: 'grid', gap: 14 }}>
        <div><h3 style=${{ margin: 0 }}>${gPart === 'reggae' ? 'Reggaeriff' : 'Sköna riff'}</h3><p className="muted" style=${{ margin: '4px 0 0' }}>Varje rad är en sträng, tunnaste överst. Siffran är bandet, 0 är öppen sträng.</p></div>
        <button className="btn primary" style=${{ justifySelf: 'start' }} onClick=${() => goTab('riff')}>Öva riffen i Riffskolan</button>
        ${RIFFS.filter((r) => (gPart === 'reggae') === (r[0] === 'Reggae')).map(([cat, t, key, tab, tip]) => html`<div key=${t} className="gd-prog">
          <div className="row between"><div><b>${t}</b> <span className="muted">${key}</span></div><button className="chip" onClick=${() => playRiff(tab)}>Lyssna</button></div>
          <${RiffTab} tab=${tab} /><p className="muted" style=${{ margin: 0 }}>${tip}</p></div>`)}
      </section>` : null}
  </div>`;

  const StatTab = () => {
    const mins = ngSet('ng-minutes', {}), ws = weekStart();
    const weeks = Array.from({ length: 8 }, (_, i) => { const w = new Date(ws); w.setDate(w.getDate() - 7 * (7 - i)); const v = Math.round(weekDays(w).reduce((a, d) => a + (mins[d] || 0), 0)); return { l: w.getDate() + '/' + (w.getMonth() + 1), v, hi: i === 7 }; });
    const days = Array.from({ length: 14 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - (13 - i)); const k = dkey(x); return { l: String(x.getDate()), v: (prog.dayXp || {})[k] || 0, hi: i === 13 }; });
    const tempo = Object.entries(prog.tempo || {}).map(([id, a]) => ({ s: songs.find((x) => x.id === id), a })).filter((x) => x.s && x.a.length).sort((x, y) => y.a.length - x.a.length);
    const pairs = Object.entries(prog.best || {}).filter(([k]) => k.split('-').every((c) => CHORD_DB[c])).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const log = (prog.log || []).slice().reverse().slice(0, 60), byDay = [];
    log.forEach((e) => { const k = dkey(new Date(e.t)); const g = byDay[byDay.length - 1]; if (g && g.k === k) g.e.push(e); else byDay.push({ k, e: [e] }); });
    const W = weeklyNow(), wv = Math.min(W.goal, W.val(prog));
    const weekMin = weeks[7].v, total = Math.round(Object.values(mins).reduce((a, b) => a + b, 0));
    return html`<div className="ds-page stat-page">
      <div><h2 className="page">Framsteg</h2><p className="lead">Hur mycket du övar, hur tempot växer och vad du gjort. Allt räknas automatiskt.</p></div>
      <section className="card stat-card"><span className="label">Veckans utmaning${prog.weekDone === W.key ? ' · klar!' : ''}</span><b>${W.t}</b>
        <span className="h2-week-bar"><i style=${{ width: (wv / W.goal) * 100 + '%' }}></i></span><small className="muted">${wv} av ${W.goal} · ny utmaning varje måndag, +40 XP när den är klar</small></section>
      <section className="card stat-card"><span className="label">Övningsminuter per vecka</span><b>${weekMin} min den här veckan · ${total} min totalt</b>
        <${MiniBars} data=${weeks} unit="minuter" /><small className="muted">Räknas när appen spelar eller lyssnar på dig.</small></section>
      <section className="card stat-card"><span className="label">XP per dag, två veckor</span><${MiniBars} data=${days} unit="XP" color="var(--leaf)" /></section>
      <section className="card stat-card"><span className="label">Tempo per låt</span>
        ${tempo.length ? html`<ul className="stat-list">${tempo.map(({ s: x, a }) => html`<li key=${x.id}><span><b>${x.title}</b><small>${a.length} ${a.length === 1 ? 'gång' : 'gånger'} · senast ${a[a.length - 1].bpm} BPM${a.length > 1 ? ' (först ' + a[0].bpm + ')' : ''}</small></span><${Spark} pts=${a.map((e) => e.bpm)} /></li>`)}</ul>`
          : html`<small className="muted">Spela en låt hela vägen så börjar tempot loggas här.</small>`}</section>
      <section className="card stat-card"><span className="label">Bästa ackordbyten per minut</span>
        ${pairs.length ? html`<ul className="stat-list">${pairs.map(([k, v]) => html`<li key=${k}><span><b>${k.split('-').map((c) => CHORD_DB[c].name).join(' ↔ ')}</b></span><b className="mono">${v}</b></li>`)}</ul>`
          : html`<small className="muted">Gör 1‑minutsutmaningen under Spel så syns dina rekord här.</small>`}</section>
      <section className="card stat-card"><span className="label">Övningsdagbok</span>
        ${byDay.length ? byDay.slice(0, 14).map((g) => html`<div key=${g.k} className="stat-day"><b>${new Date(g.k + 'T12:00').toLocaleDateString(NG_LANG === 'en' ? 'en-GB' : 'sv-SE', { weekday: 'long', day: 'numeric', month: 'short' })}${mins[g.k] ? ' · ' + Math.round(mins[g.k]) + ' min' : ''}</b>
          <ul>${g.e.map((e, i) => html`<li key=${i}><span className="mono">${new Date(e.t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span>${e.w}${e.xp ? html`<i>+${e.xp}</i>` : null}</li>`)}</ul></div>`)
          : html`<small className="muted">Dagboken fylls i av sig själv när du övar.</small>`}</section>
    </div>`;
  };
  const BibTab = () => html`<div className="ds-page">
    <div><h2 className="page">Bibliotek</h2><p className="lead">Allt i appen på ett ställe. Spela, lär dig nya grepp eller stäm gitarren.</p></div>
    ${['Spela', 'Lär dig', 'Verktyg'].map((g) => html`<section key=${g} className="bib-group"><h3 className="ds-eyebrow">${g}</h3>
      <div className="bib">${BIB.filter((x) => x[4] === g).map(([id, t, d, c]) => html`<button key=${id} className="bib-c" style=${{ '--c': c }} onClick=${() => { if (id === 'ackordbyte') { setGame('chal'); goTab('spel'); } else goTab(id); }}>
        <span className="bib-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${id === 'ackordbyte' ? 'M12 7v5l3 2M12 3a9 9 0 1 0 .01 0' : TabIcon[id]} /></svg></span>
        <span className="bib-tx"><b>${t}</b><span>${d}</span></span>
        <svg className="bib-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>`)}</div></section>`)}
  </div>`;

  const OldVag = html`<div style=${{ display: 'grid', gap: 22 }}>
    <section className="card hero">
      <div className="medal"><small>NIVÅ</small><b>${lvl}</b></div>
      <div style=${{ display: 'grid', gap: 10, minWidth: 0, width: '100%' }}>
        <div className="row between"><h2 className="page">${TITLES[Math.min(lvl - 1, TITLES.length - 1)]}</h2>
          <span className="flame mono" style=${{ fontSize: 15, fontWeight: 700 }}>${FlameIcon}${streak} ${streak === 1 ? 'dag' : 'dagar'} i rad</span></div>
        <div><div className="row between" style=${{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}><span>${prog.xp - lo} / ${hi - lo} XP till nivå ${lvl + 1}</span><span className="mono">${prog.xp} XP totalt</span></div>
          <div className="xpbar"><i style=${{ width: pct + '%' }}></i></div></div>
        <div><div className="row between" style=${{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}><span>Dagens mål</span><span className="mono">${Math.min(dayXp, DAILY_GOAL)} / ${DAILY_GOAL} XP</span></div>
          <div className="xpbar goal"><i style=${{ width: Math.min(100, dayXp / DAILY_GOAL * 100) + '%' }}></i></div></div>
      </div>
    </section>

    <section className="card plan">
      <div className="row between" style=${{ alignItems: 'flex-start' }}>
        <div style=${{ minWidth: 0 }}><div className="label" style=${{ color: 'var(--brass)' }}>Din tvåveckorsplan · ${planDone >= PLAN.length ? 'klar!' : 'dag ' + planDay + ' av ' + PLAN.length}</div>
          <h2 className="page" style=${{ marginTop: 4 }}>${planDone >= PLAN.length ? 'Du har klarat alla 14 dagarna' : pd.t}</h2></div>
        ${planDone < PLAN.length ? html`<span className="xp" style=${{ fontSize: 15 }}>+50 XP</span>` : null}
      </div>
      <div className="plan-dots" aria-label=${planDone + ' av 14 dagar klara'}>${PLAN.map((_, i) => html`<i key=${i} className=${i < planDone ? 'done' : i === planDay - 1 && planDone < PLAN.length ? 'cur' : ''}></i>`)}</div>
      ${planDone < PLAN.length ? html`<ol className="plan-steps">${pd.steps.map((st, i) => { const ok = stepDone(prog, st); return html`<li key=${i} className=${ok ? 'done' : ''}>
        <span className="ck">${ok ? '✓' : i + 1}</span><span className="tx">${stepLabel(st)}</span>
        ${ok ? null : html`<div className="row" style=${{ gap: 4, flexWrap: 'nowrap' }}>${st.k === 'chord' ? html`<button className="chip" title="Bocka av utan mikrofon" onClick=${() => award(0, '', (n) => addTag(n, 'chord:' + st.c), true)}>Klar</button>` : null}<button className="chip" onClick=${() => goMission({ go: stepGo(st) })}>Kör</button></div>`}</li>`; })}</ol>
        <p className="muted" style=${{ fontSize: 12 }}>Stegen bockas av automatiskt när du gör dem. Missar du en dag fortsätter du där du var. Målet: hela låtar efter 14 dagar.</p>`
        : html`<p className="lead">Nu kan du lägga in egna låtar under Låtar och köra dem med tempotrappan tills du spelar i originaltempo.</p>`}
    </section>

    ${curMission ? html`<section className="card mission-now" style=${{ display: 'grid', gap: 12 }}>
      <div className="label" style=${{ color: 'var(--brass)' }}>Nästa uppdrag · ${curIdx + 1} av ${MISSIONS.length}</div>
      <div className="row between" style=${{ alignItems: 'flex-start' }}>
        <div style=${{ minWidth: 0, maxWidth: '60ch' }}><h2 className="page">${curMission.title}</h2><p className="lead" style=${{ marginTop: 4 }}>${curMission.desc}</p></div>
        <span className="xp" style=${{ fontSize: 16 }}>+${curMission.xp} XP</span>
      </div>
      <div className="row">
        <button className="play" onClick=${() => goMission(curMission)}>${I.play}Kör uppdraget</button>
        ${!curMission.auto ? html`<button className="btn" onClick=${() => completeManual(curMission)}>Jag kan det nu ✓</button>` : null}
      </div>
    </section>` : html`<section className="card mission-now"><h2 className="page">Alla uppdrag klara!</h2><p className="lead">Fortsätt samla XP i Spel och höj ditt rekord i 1‑minutsutmaningen.</p></section>`}

    <div className="stats">
      <div className="stat"><b>${prog.songs.length}</b><span>låtar genomspelade</span></div>
      <div className="stat"><b>${Math.max(0, ...Object.values(prog.best))}</b><span>bästa byten/minut</span></div>
      <div className="stat"><b>${prog.quizCombo}</b><span>quizrekord i rad</span></div>
      <div className="stat"><b>${prog.badges.length}/${BADGES.length}</b><span>märken</span></div>
    </div>

    <section className="card">
      <div className="section-head"><h3>Din väg</h3><p>Från första ackordet till att skanka hela låtar själv</p></div>
      <ol className="path">${MISSIONS.map((m, i) => { const done = prog.missions.includes(m.id), cur = curMission && m.id === curMission.id;
        return html`<li key=${m.id} className=${'step' + (done ? ' done' : cur ? ' cur' : i > curIdx ? ' locked' : '')}>
          <span className="node">${done ? '✓' : i + 1}</span>
          <div style=${{ minWidth: 0 }}><b>${m.title}</b><p>${m.desc}</p></div>
          ${done ? html`<span className="xp" style=${{ color: 'var(--leaf)' }}>Klar</span>` : html`<button className="chip" onClick=${() => goMission(m)}>+${m.xp}</button>`}
        </li>`; })}</ol>
    </section>

    <section>
      <div className="section-head"><h3>Märken</h3><p>Samla alla ${BADGES.length}</p></div>
      <div className="badges">${BADGES.map((b) => { const got = prog.badges.includes(b.id);
        return html`<div key=${b.id} className=${'badge-c' + (got ? ' got' : '')}><span className="ring">${b.ch}</span><b>${b.title}</b><span>${b.desc}</span></div>`; })}</div>
    </section>
    <p className="muted" style=${{ fontSize: 12 }}>Dina framsteg sparas i den här webbläsaren på den här enheten. Version 41.</p>
  </div>`;

  const SpelTab = html`<div style=${{ display: 'grid', gap: 18 }}>
    <div><h2 className="page">Spel</h2><p className="lead">Korta utmaningar som tränar öra, grepp och byten. Välj ett spel.</p></div>
    <div className="games" role="group" aria-label="Välj spel">
      <button className="game" aria-pressed=${game === 'quiz'} onClick=${() => setGame('quiz')}><b>Ackordquiz</b><span>Känn igen greppet på bild eller ljud. Rätt i rad ger combo-bonus.</span></button>
      <button className="game" aria-pressed=${game === 'chal'} onClick=${() => setGame('chal')}><b>Ackordbyte</b><span>Hur många byten hinner du på en minut? Välj vilka två ackord som helst och slå ditt rekord.</span></button>
      <button className="game" aria-pressed=${game === 'coach'} onClick=${() => setGame('coach')}><b>Lyssnande träning</b><span>Byt i din egen takt. Appen lyssnar och säger vad du ska öva på.</span></button>
      <button className="game" aria-pressed=${game === 'free'} onClick=${() => setGame('free')}><b>Fritt spel</b><span>Spela vad du vill. Appen hör ackord och rytm och ger feedback efteråt.</span></button>
    </div>
    ${game === 'quiz' ? html`<${Quiz} easy=${easy} record=${prog.quizCombo} onAnswer=${(ok, combo) => {
        if (!ok) return 0; const xp = 5 + Math.min(combo, 10);
        award(xp, '', (n) => { n.quizRight++; n.quizCombo = Math.max(n.quizCombo, combo); }, true); return xp; }} />`
      : game === 'free' ? html`<${FreePlay} easy=${easy} vol=${levelOf(prog.xp)} onFinish=${(s) => award(Math.min(30, 5 + s.changes), s.chords.length + ' ackord i fritt spel', (n) => addTag(n, 'free'))} />`
      : game === 'coach' ? html`<${PracticeCoach} easy=${easy} pair=${chPair} setPair=${setChPair}
        onFinish=${(s, pair) => award(Math.min(30, s.changes + s.clean), s.changes + ' byten i lyssnande träning', (n) => addTag(n, 'coach:' + pair.join('-')))} />`
      : html`<${Challenge} easy=${easy} pair=${chPair} setPair=${setChPair} best=${prog.best}
        onFinish=${(cnt, pair) => { const k = pair.join('-'), rec = cnt > (P.current.best[k] || 0) && cnt > 0;
          award(cnt * 2 + (rec ? 20 : 0), rec ? 'Nytt rekord: ' + cnt + ' byten!' : cnt + ' byten på en minut', (n) => { n.best[k] = Math.max(n.best[k] || 0, cnt); addTag(n, 'chal:' + k + ':' + cnt); }); }} />`}
  </div>`;

  const JamOnly = html`<${Jam} easy=${easy}
    onDone=${(r, secs) => award(secs >= 60 ? 30 : 15, 'Jam: ' + fmtDur(secs) + (r.bpm ? ' · ' + r.bpm + ' BPM' : ''), (n) => { n.jams = (n.jams || 0) + 1; addTag(n, 'jam'); })}
    onSave=${(s) => { const list = [...custom, s]; setCustom(list); saveCustom(list); pickSong(s); setTab('spela'); window.scrollTo({ top: 0 }); toast({ x: '♪', t: 'Sparad som låt', s: s.title + ' ligger nu under Låtar.' }); }} />`;
  const JamTab = html`<div className="jam-modes">
    <div className="seg jam-mode" role="group" aria-label="Jamma eller Beatstudio">${[['jam', 'Jamma'], ['beat', 'Beatstudio']].map(([id, l]) => html`<button key=${id} aria-pressed=${jamMode === id} onClick=${() => { stopAll(); setJamMode(id); }}>${l}</button>`)}</div>
    ${jamMode === 'beat' ? html`<${BeatStudio} toast=${toast} onJam=${() => setJamMode('jam')} />` : JamOnly}
  </div>`;

  const NAV = [['vag', 'Idag', 'Idag'], ['spela', 'Låtar', 'Låtar'], ['jam', 'Jamma', 'Jamma'], ['skank', 'Rytm', 'Rytm'], ['bib', 'Bibliotek', 'Bibliotek']];
  const navOn = (id) => tab === id || (id === 'bib' && ['ackord', 'byten', 'spel', 'stam', 'guide', 'stat', 'riff'].includes(tab));
  const TabIcon = {
    bib: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', stat: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    jam: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
    vag: 'M5 19c3-1 3-6 7-7s4-6 7-7', spela: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
    spel: 'M6 9h12a3 3 0 0 1 3 3v2a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-2a3 3 0 0 1 3-3zM8 11v3M6.5 12.5h3M16 12h.01', skank: 'M4 12h3l2-6 4 12 2-6h5',
    ackord: 'M6 4v16M10 4v16M14 4v16M18 4v16M4 8h16M4 13h16', riff: 'M3 17l4-9 4 6 4-8 4 7 2-3', guide: 'M4 17h4l3-10 3 10h6M4 7h3M17 7h3', byten: 'M4 8h13l-3-3M20 16H7l3 3', stam: 'M12 3v10M8 7l4-4 4 4M5 20a7 7 0 0 1 14 0',
  };

  return html`<div className=${'app' + (tab === 'spela' ? ' on-spela' : '') + (focusOn && tab === 'spela' ? ' focus' : '')}>
    <header className="top"><div className="wrap top-in">
      <div className="brand"><h1 className="brand-logo"><img className="logo-l" src="icons/logo.png" alt="Nylon Gitarr" width="856" height="240" /><img className="logo-d" src="icons/logo-dark.png" alt="" aria-hidden="true" width="856" height="240" /></h1></div>
      <nav className="tabs" role="tablist">
        ${NAV.map(([id, l]) => html`<button key=${id} role="tab" aria-selected=${navOn(id)} onClick=${() => goTab(id)}>
          <svg className="tab-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${TabIcon[id]} /></svg>${l}</button>`)}
      </nav>
      <div className="quick">
        <button className="lvl" onClick=${() => goTab('vag')} title="Din nivå och dagens streak">
          <span className="num">${lvl}</span><span className="mini"><i style=${{ width: pct + '%' }}></i></span>
          <span className="flame mono">${FlameIcon}${streak}</span>
        </button>
        <button className=${'chip desk-only-i' + (easy ? ' on' : '')} onClick=${() => setEasy(!easy)} title="Förenklade ackord: lättare ackord och nybörjargrepp">${I.spark}<span className="hide-s">Förenklade ackord ${easy ? 'på' : 'av'}</span><span className="show-s">Förenklat</span></button>
        <button className="chip lang-chip" onClick=${() => ngSetLang(NG_LANG === 'en' ? 'sv' : 'en')} aria-label=${NG_LANG === 'en' ? 'Svenska' : 'English'} title=${NG_LANG === 'en' ? 'Byt till svenska' : 'Switch to English'}><span className=${NG_LANG === 'sv' ? 'on' : ''}>SV</span><span className=${NG_LANG === 'en' ? 'on' : ''}>EN</span></button>
        <button className="chip" onClick=${() => { setSkinOpen(true); setCodeMsg(''); setCodeOut(''); setCodeAsk(null); }} aria-label="Inställningar" title="Inställningar"><svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
        <button className=${'chip' + (muted ? ' warn' : ' desk-only-i')} onClick=${() => { engine.setMuted(!muted); setMuted(!muted); }} aria-label=${muted ? 'Slå på ljud' : 'Stäng av ljud'}>${muted ? I.mute : I.vol}</button>
      </div>
    </div></header>
    <main className="wrap">
      ${tab === 'vag' ? HomeTab() : tab === 'jam' ? JamTab : tab === 'bib' ? BibTab() : tab === 'spel' ? SpelTab : tab === 'spela' ? SpelaTab : tab === 'ackord' ? AckordTab : tab === 'guide' ? GuideTab : tab === 'skank' ? SkankTab : tab === 'byten' ? BytenTab : tab === 'stat' ? StatTab() : tab === 'riff' ? html`<${RiffSchool} award=${award} />` : StamTab}
      ${['spela', 'skank', 'byten'].includes(tab) ? html`<p className="muted desk-only" style=${{ fontSize: 12 }}>Tryck <span className="kbd">mellanslag</span> för att starta och stoppa.</p>` : null}
    </main>
    ${['spela', 'skank', 'byten'].includes(tab) ? html`<div className="mbar">
      <button className=${'play' + (playing ? ' stop' : '')} onClick=${toggle}>${playing ? I.stop : I.play}${playing ? 'Stoppa' : tab === 'spela' ? 'Spela låten' : tab === 'skank' ? (skMode === 'tjack' ? 'Starta tjack' : 'Starta skank') : 'Öva bytet'}</button>
      ${tab === 'spela' ? (origOn ? rateCtl : html`<${Bpm} value=${bpm} set=${setBpm} />`) : tab === 'skank' ? (skMode === 'tjack' ? html`<${Bpm} value=${tjBpm} set=${setTjBpm} min=${40} max=${110} />` : html`<${Bpm} value=${skBpm} set=${setSkBpm} min=${40} max=${110} />`) : html`<${Bpm} value=${btBpm} set=${setBtBpm} min=${40} max=${120} />`}
    </div>` : null}
    <nav className="bottomnav" aria-label="Meny">
      ${NAV.map(([id, , s]) => html`<button key=${id} aria-current=${navOn(id) ? 'page' : null} onClick=${() => { goTab(id); window.scrollTo({ top: 0 }); }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${TabIcon[id]} /></svg>${s}</button>`)}
    </nav>
    ${LessonView}
    ${lessonAway && !lesson ? html`<button className="ls-back" onClick=${() => openLesson(lessonAway)}>${I.play}Tillbaka till lektionen</button>` : null}
    ${playing ? html`<button className="fab" onClick=${toggle} aria-label="Stoppa">${I.stop}<span>Stoppa</span></button>` : null}
    <div className="toasts" aria-live="polite">${toasts.map((t) => html`<div key=${t.id} className=${'toast' + (t.big ? ' big' : '')}><span className="x">${t.x}</span><div><b>${t.t}</b>${t.s ? html`<span>${t.s}</span>` : null}</div></div>`)}</div>
    ${skinOpen ? html`<div className="scrim" onClick=${(e) => e.target === e.currentTarget && setSkinOpen(false)}>
      <div className="modal settings"><div className="row between"><h3 style=${{ fontSize: 20 }}>Inställningar</h3><button className="btn" onClick=${() => setSkinOpen(false)}>Klar</button></div>
        <button className="set-row skin-tog" aria-expanded=${skinList} onClick=${() => setSkinList(!skinList)}>
          <div><b>Färgtema</b><small>${(SKINS.find((k) => k.id === skin) || SKINS[0]).name}</small></div>
          <span className="st-r"><span className="sw">${(SKINS.find((k) => k.id === skin) || SKINS[0]).sw.map((c) => html`<i key=${c} style=${{ background: c }}></i>`)}</span><span className="chev" aria-hidden="true">${skinList ? '▴' : '▾'}</span></span></button>
        ${skinList ? html`<div className="skins">${SKINS.map((k) => html`<button key=${k.id} className="skin" aria-pressed=${skin === k.id} style=${{ background: k.bg, color: k.fg }} onClick=${() => setSkinState(k.id)}>
          <span className="sw">${k.sw.map((c) => html`<i key=${c} style=${{ background: c }}></i>`)}</span><b>${k.name}</b><small>${k.sub}</small></button>`)}</div>` : null}
        <div className="set-row"><div><b>Förenklade ackord</b><small>Av: låtarnas riktiga ackord. På: svåra ackord byts mot lättare (till exempel Em7 till Em, Cadd9 till C) och greppen blir nybörjargrepp</small></div>
          <button className=${'chip' + (easy ? ' on' : '')} onClick=${() => setEasy(!easy)}>${easy ? 'På' : 'Av'}</button></div>
        <div className="set-row"><div><b>Ljud</b><small>Stäng av allt ljud i appen</small></div>
          <button className=${'chip' + (muted ? ' warn' : ' on')} onClick=${() => { engine.setMuted(!muted); setMuted(!muted); }}>${muted ? 'Av' : 'På'}</button></div>
        <div className="set-row"><div><b>Vänsterhänt</b><small>Spegelvänder greppbrädor, greppbilder och 3D-handen</small></div>
          <button className=${'chip' + (lefty ? ' on' : '')} onClick=${() => setLefty(!lefty)}>${lefty ? 'På' : 'Av'}</button></div>
        <div className="set-row"><div><b>Gitarrljud</b><small>Inspelade toner från en riktig nylongitarr, eller den gamla syntetiska. Inspelningar: tonejs-instruments (CC-BY 3.0).</small></div>
          <div className="seg" role="group" aria-label="Gitarrljud">${[[true, 'Riktig'], [false, 'Syntetisk']].map(([v, l]) => html`<button key=${l} aria-pressed=${realSnd === v} onClick=${() => { engine.setSound(v); setRealSnd(v); engine.init(); engine.playChord(voicing('C', easy).frets); }}>${l}</button>`)}</div></div>
        <div className="set-row"><div><b>Vibration</b><small>Telefonen vibrerar vid ackordbyten</small></div>
          <button className=${'chip' + (vibe ? ' on' : '')} onClick=${() => { setVibe(!vibe); if (!vibe) setTimeout(() => vib(30), 50); }}>${vibe ? 'På' : 'Av'}</button></div>
        <${SyncSettings} />
        <${PhoneSettings} />
        <${LatencySettings} />
        <${ReportSettings} />
        <${DataSettings} />
        <div className="set-sec"><b>Flytta framsteg</b><small>XP, märken, rekord, egna låtar och kalibrering följer med. Gör så här: kopiera koden på enheten du övat på och klistra in den på den andra.</small>
          <div className="row"><button className="btn primary" onClick=${makeCode}>Kopiera min kod</button></div>
          ${codeOut ? html`<textarea id="codeout" readOnly rows="3" value=${codeOut} onFocus=${(e) => e.target.select()}></textarea>` : null}
          <textarea id="codein" rows="2" placeholder="Klistra in en kod från din andra enhet (börjar med NG1:)" value=${codeIn} onInput=${(e) => { setCodeIn(e.target.value); setCodeAsk(null); }} onChange=${() => {}}></textarea>
          <div className="row">${codeAsk ? html`<button className="btn primary" onClick=${applyCode}>Ja, ersätt mina framsteg</button><button className="btn" onClick=${() => { setCodeAsk(null); setCodeMsg(''); }}>Avbryt</button>` : html`<button className="btn" disabled=${!codeIn.trim()} onClick=${readCode}>Hämta framsteg</button>`}</div>
          ${codeMsg ? html`<p className="muted" style=${{ fontSize: 13 }}>${codeMsg}</p>` : null}
        </div>
      </div></div>` : null}
    ${modal ? html`<${NewSong} easy=${easy} onClose=${() => setModal(false)} onSave=${(s) => { const list = [...custom, s]; setCustom(list); saveCustom(list); setModal(false); pickSong(s); }} />` : null}
  </div>`;
}

/* Uppstart */
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
