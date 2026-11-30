/* ---------------------------------------------------------------- app */
function App() {
  // gamla sparade flik-id (t.ex. Bibliotek) mappas om till de nya i tabFromStore
  const [tab, setTab] = useState(() => { try { return tabFromStore(sessionStorage.getItem('ng-tab')); } catch (e) { return 'vag'; } });
  useEffect(() => { try { sessionStorage.setItem('ng-tab', tab); } catch (e) {} }, [tab]);
  const [lesson, setLesson] = useState(null); // { day, look } – dagens lektion i helskärm
  const [lessonAway, setLessonAway] = useState(false);
  const lessonLeft = useRef(null);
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
  useEffect(() => { setStyle(songBand(song0)); bandSwing(song0); }, [songId]);
  const [patOv, setPatOv] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-pat') || '{}'); } catch (e) { return {}; } });
  const [altOv, setAltOv] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-alt') || '{}'); } catch (e) { return {}; } });
  const altOn = !!(song0.alt && altOv[song0.id]);
  const pickAlt = (on) => { const nx = { ...altOv, [song0.id]: on }; setAltOv(nx); try { localStorage.setItem('ng-alt', JSON.stringify(nx)); } catch (e) {} };
  // Kompval per låt: Originalet är standard. Dagens pass kan föreslå ett lättare komp eller plock (kompTmp) utan att ändra ditt val.
  const [kompSel, setKompSel] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-komp') || '{}'); } catch (e) { return {}; } });
  const [kompTmp, setKompTmp] = useState(null); // { id, k }
  const kompOf = (id) => kompSel[id] || (kompTmp && kompTmp.id === id ? kompTmp.k : 'orig');
  const komp = kompOf(song0.id);
  const pickKomp = (k) => { const nx = { ...kompSel, [song0.id]: k }; if (k === 'orig' && !(kompTmp && kompTmp.id === song0.id)) delete nx[song0.id]; setKompSel(nx); try { localStorage.setItem('ng-komp', JSON.stringify(nx)); } catch (e) {} };
  const [capoSkip, setCapoSkip] = useState(null); // låten spelas utan capo i dagens pass (appen spelar i greppad tonart)
  const song = useMemo(() => {
    const kp = kompPattern(komp, song0.meter);
    if (kp) return { ...song0, pattern: kp, barPats: undefined, accents: KOMP_PICK[komp] ? [] : [0], feel: song0.feel === 'reggae' ? 'pop' : song0.feel };
    const sg = patOv[song0.id] ? { ...song0, pattern: patOv[song0.id] } : song0;
    return altOn ? { ...sg, barPats: song0.alt.pats, accents: song0.alt.accents } : sg;
  }, [song0, patOv, altOn, komp]);
  const [patEdit, setPatEdit] = useState(false);
  const editPat = (i, down) => { const pt = [...song.pattern]; pt[i] = down ? ({ D: 'X', X: '-', '-': 'D', U: 'D' })[pt[i]] : ({ U: '-', '-': 'U', D: 'U', X: 'U' })[pt[i]]; const nx = { ...patOv, [song0.id]: pt }; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const setPreset = (pt) => { const nx = { ...patOv, [song0.id]: pt }; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const [songView, setSongView] = useState(() => { try { return localStorage.getItem('ng-songview') || 'wave'; } catch (e) { return 'wave'; } });
  const pickView = (v) => { setSongView(v); try { localStorage.setItem('ng-songview', v); } catch (e) {} };
  const resetPat = () => { const nx = { ...patOv }; delete nx[song0.id]; setPatOv(nx); try { localStorage.setItem('ng-pat', JSON.stringify(nx)); } catch (e) {} };
  const capoN = song.capo ? +((/capo\s*(\d+)/i.exec(song.capo) || [])[1] || 0) : 0;
  const [capoOn, setCapoOn] = useState(() => { try { return localStorage.getItem('ng-capo') !== '0'; } catch (e) { return true; } });
  const capoLive = capoOn && capoN > 0 && capoSkip !== song0.id;
  const toggleCapo = () => { const v = !capoOn; setCapoOn(v); try { localStorage.setItem('ng-capo', v ? '1' : '0'); } catch (e) {} setCapoSkip(null); if (playing === 'song') engine.transpose = v && capoN ? capoN : 0; };
  const allBars = useMemo(() => song.form.flatMap((p) => p.bars.map((c, i) => {
    const b = mkBar(c, p.part); if (easy) { b.chord = simpler(b.chord); if (b.chord2) b.chord2 = simpler(b.chord2); if (b.q) b.q = b.q.map(simpler); }
    return song.barPats ? { ...b, pat: song.barPats[i % song.barPats.length] } : b;
  })), [song, easy]);
  const parts = useMemo(() => songParts(song), [song]);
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
  // låtens band (Originalet) har sitt eget gung: appens gitarr får samma, så att den ligger ihop med bandet
  const bandSwingWas = useRef(false);
  const bandSwing = (s) => { engine.songFallback = songStyleOld(s); const sp = songBandSpec(s); if (!sp) { if (bandSwingWas.current) setSwing(0.08); bandSwingWas.current = false; return; }
    const f = s.form[0], b = songBandBeat(s, sp, f.part, 1, s.bpm); bandSwingWas.current = true;
    setSwing((b.swingUnit || 16) === 8 ? Math.min(0.3, Math.round(((b.swing || 0) / 3) * 100) / 100) : 0); };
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
  // ett par för hela Ackordbyten-sidan; 1-minutsbytet kan även öva tre ackord i följd
  const setPairAll = (p) => { setChPair(p); if (p.length === 2) { setFrom(p[0]); setTo(p[1]); setTActive('from'); } };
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
  const [moreOpen, setMoreOpen] = useState(false); // låtvyns ⋯-ark
  // "Kompet i låten": öppen före start, hopfälld medan låten spelar, tills du själv fäller ut eller ihop den (per låt)
  const [kListOpen, setKListOpen] = useState(null);
  useEffect(() => { setKListOpen(null); }, [songId]);
  const kListOn = kListOpen == null ? !playing : kListOpen;
  // Låtvyn: Lyssna (appen spelar allt), Öva delen (loopa en del med tempotrappa) eller Spela hela
  const [songMode, setSongModeS] = useState(() => { try { const v = localStorage.getItem('ng-songmode'); return ['lyssna', 'ova', 'hela'].includes(v) ? v : 'hela'; } catch (e) { return 'hela'; } });
  const setSongMode = (m) => { setSongModeS(m); try { localStorage.setItem('ng-songmode', m); } catch (e) {} };
  const ladderLive = songMode === 'ova' || (songMode === 'hela' && ladderOn); // tempotrappan höjer efter varje varv
  const [bytStep, setBytStep] = useState('se'); // Ackordbyten: se | takt | tid | lyssna
  const [askRate, setAskRate] = useState(null); // { id, bpm, solo } efter en hel genomspelning: "Gick det?"
  const [riffOpen, setRiffOpen] = useState(null); // riff som passet öppnar i Riffskolan
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const [lefty, setLefty] = useState(() => lsGet('ng-lefty', '0') === '1');
  const [views, setViews] = useState(() => { try { return { pa: true, beat: true, hand: true, ...JSON.parse(lsGet('ng-views', '{}')) }; } catch (e) { return { pa: true, beat: true, hand: true }; } });
  const togView = (k) => { const n = { ...views, [k]: !views[k] }; setViews(n); lsSet('ng-views', JSON.stringify(n)); };
  // Låtvyns scen: Hand (3D-handen) eller Ackord (ackordrutan med bollen). Sparas per enhet. Äldre val (bara ackordrutan på) blir Ackord.
  const [svView, setSvViewS] = useState(() => { const v = lsGet('ng-sv-view', ''); if (v === 'hand' || v === 'ackord') return v;
    try { const o = JSON.parse(lsGet('ng-views', '{}')); return o.ruta && o.hand === false ? 'ackord' : 'hand'; } catch (e) { return 'hand'; } });
  const setSvView = (v) => { setSvViewS(v); lsSet('ng-sv-view', v); };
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
      setCodeAsk(d); setCodeMsg('Koden innehåller ' + d.p.xp + ' XP, ' + Math.min(PLAN.length, d.p.planDay || 0) + ' dagar i Låtstegen och ' + (d.custom || []).length + ' egna låtar. Vill du ersätta framstegen på den här enheten?');
    } catch (e) { setCodeAsk(null); setCodeMsg('Koden gick inte att läsa. Kopiera hela koden, den börjar med NG1:'); }
  };
  const applyCode = () => {
    const d = codeAsk; if (!d) return;
    const n = progFrom(d.p); P.current = n; setProg(n); saveProg(n);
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
  S.current = { komp, loop, tjLevel, tjMute, tjChord, tjBpm, tjDrums, origMusic, origGuitar, easy, song, bars, startBar, bpm, style, countIn, autoGuitar, swing, skLevel, skChord, skBpm, skBand, skGuitar, from, to, btBpm, btStyle };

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
    // Låtstegen: dagen är klar när alla steg är gjorda eller överhoppade. Nästa dag öppnas först nästa kalenderdag.
    { const day = planDayNow(n); if (day <= PLAN.length && !planLocked(n)) { const r = dayResult(n, day); if (r.done) {
      n.planDay = day; n.planAt = d; n.planStars = { ...(n.planStars || {}), [day]: r.stars }; total += 50;
      const nx = PLAN[day], chEnd = !nx || nx.ch !== PLAN[day - 1].ch;
      msgs.push({ x: '★'.repeat(r.stars), t: (chEnd ? 'Kapitel ' + (PLAN[day - 1].ch + 1) + ' klart!' : 'Dag ' + PLAN[day - 1].cd + ' klar!') + ' +50', s: nx ? 'Imorgon: ' + nx.t : 'Hela Låtstegen är klar!', big: true }); } } }
    if (total > 0) { n.xp += total; if (!n.days.includes(d)) n.days.push(d); n.dayXp[d] = (n.dayXp[d] || 0) + total; }
    for (const b of BADGES) if (!n.badges.includes(b.id) && b.got(n)) { n.badges.push(b.id); msgs.push({ x: b.ch, t: 'Nytt märke: ' + b.title, s: b.desc, big: true }); }
    const lo = levelOf(old.xp), ln = levelOf(n.xp);
    if (ln > lo) msgs.push({ x: 'Nv ' + ln, t: 'Ny nivå!', s: 'Du är nu ' + titleOf(ln), big: true });
    if ((old.dayXp[d] || 0) < DAILY_GOAL && (n.dayXp[d] || 0) >= DAILY_GOAL) msgs.push({ x: '✓', t: 'Dagens mål klart', s: 'Streak: ' + streakOf(n.days) + ' dagar i rad', big: true });
    if (!silent && xp > 0) toast({ x: '+' + xp, t: why, s: '' });
    msgs.forEach(toast);
    if (msgs.some((m) => m.big)) confetti(msgs.some((m) => /nivå|klar/.test(m.t)) ? 1.6 : 1);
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


  const doneRef = useRef({});
  useEffect(() => {
    if (!playing || pos.bar < 0) return;
    const key = playing + ':' + songId;
    // tempotrappa: +5 % efter varje helt varv tills originaltempot
    const lap = playing === 'song' && pos.bar > 0 && pos.bar % bars.length === 0 && !doneRef.current['lad' + pos.bar];
    if (lap) doneRef.current['lad' + pos.bar] = 1;
    const lapTag = (n) => { if (loop && loop.pi >= 0) addTag(n, 'loop:' + song.id + ':' + loop.pi); };
    // Hela låten spelad i Spela hela: låten stannar och frågar "Gick det?". Tempotrappan väntar på svaret.
    const endAsk = playing === 'song' && !loop && pos.bar === bars.length && !origOn && songMode === 'hela' && !doneRef.current[key];
    if (endAsk) {} else if (lap && ladderLive && !origOn) {
      const cur = ladderPct(song.id);
      if (cur < 100) { const nx = Math.min(100, cur + 5); setBpm(Math.round((song.bpm * nx) / 100)); award(5, 'Tempotrappa: ' + nx + ' % av originaltempot', (n) => { n.ladder = n.ladder || {}; n.ladder[song.id] = nx; lapTag(n); }); }
      else if (loop) award(5, 'Ett varv: ' + loop.part, lapTag);
    } else if (lap && loop) award(5, 'Ett varv: ' + loop.part, lapTag);
    if (playing === 'song' && !loop && pos.bar === bars.length && !doneRef.current[key]) {
      doneRef.current[key] = 1; const solo = !autoGuitar;
      if (!origOn && songMode === 'hela') setAskRate({ id: song.id, bpm, solo });
      award(solo ? 60 : 40, 'Låt genomspelad: ' + song.title, (n) => { n.tempo = n.tempo || {}; n.tempo[song.id] = (n.tempo[song.id] || []).concat([{ d: today(), bpm }]).slice(-30); if (!n.songs.includes(song.id)) n.songs.push(song.id); n.plays = n.plays || {}; n.plays[song.id] = (n.plays[song.id] || 0) + 1; if (solo) { n.solo = true; addTag(n, 'solo'); } addTag(n, 'song:' + song.id); });
      if (endAsk) { stopAll(); setStartBar(0); }
    }
    if (playing === 'skank' && pos.bar === 8 && !doneRef.current[key]) { doneRef.current[key] = 1; award(30, '8 takter skank', (n) => { n.skank8 = true; addTag(n, 'skank'); }); }
    if (playing === 'tjack' && pos.bar === 8 && !doneRef.current[key]) {
      doneRef.current[key] = 1; award(30, 'Nivå ' + tjLevel + ' klar: 8 takter', (n) => { addTag(n, 'tjack'); addTag(n, 'tj:' + tjLevel); });
      if (!tjDone.includes(tjLevel)) { const nd = [...tjDone, tjLevel]; setTjDone(nd); try { localStorage.setItem('ng-tjdone', JSON.stringify(nd)); } catch (e) {} }
    }
    if (playing === 'byten' && pos.bar === 8 && !doneRef.current[key]) { doneRef.current[key] = 1; award(20, '8 takter ackordbyten i ' + btBpm + ' BPM', (n) => addTag(n, 'takt:' + [from, to].sort().join('-') + ':' + btBpm)); }
  }, [pos.bar]);
  useEffect(() => { doneRef.current = {}; }, [playing]);

  // gå till verktyget för ett steg i passet (g = stepGo)
  const goMission = (m) => {
    const g = m.go; if (playing) stopAll();
    if (g.song) { const s = songs.find((x) => x.id === g.song); if (s) {
      const st = g.st; setKompTmp(st && st.komp ? { id: s.id, k: st.komp } : null); setCapoSkip(st && st.nocapo ? s.id : null);
      if (st && st.solo) setAutoGuitar(false);
      pickSong(s, g.mode || 'hela'); } }
    if (g.tj) { setSkMode('tjack'); setTjLevel(g.tj); }
    if (g.takt) setBtBpm(g.takt);
    if (g.riff) setRiffOpen(g.riff);
    if (g.tab === 'spela') setPicking(!g.song);
    if (g.chord) setTableChord(g.chord);
    if (g.pair) setPairAll(g.pair);
    if (g.skank) setSkMode('skank');
    // 1-minutsbytet och lyssnande träning ligger nu på sidan Ackordbyten
    if (g.tab === 'spel' && (g.game === 'chal' || g.game === 'coach')) { setBytStep(g.game === 'chal' ? 'tid' : 'lyssna'); setTab('byten'); }
    else { if (g.game) setGame(g.game); if (g.tab === 'byten' && g.pair) setBytStep(g.takt ? 'takt' : 'tid'); setTab(g.tab); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
  const canPlay = songs.filter((s) => canPlaySong(s, known, easy));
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
    if (S.current.style === 'song') { engine.songFallback = songStyleOld(song); engine.prep(engine.songFallback); if (komp === 'orig') songBandPrep(song, engine); }
    setStartBar(fromBar); S.current.startBar = fromBar;
    engine.start({
      bpm: () => S.current.bpm, swing: () => S.current.swing, countIn: () => S.current.countIn, meter: () => S.current.song.meter || 4,
      onStep: (step, bar, t, sd) => {
        const s = S.current, spb = (s.song.meter || 4) * 2, bl = s.bars, b = bl[(s.startBar + bar) % bl.length], ch = chordAt(b, Math.floor(step * 8 / spb)), v = voicing(ch, s.easy);
        engine.sinceStart = bar; engine.energy = partEnergy(b.part);
        // Originalet: låtens eget band (groovemotorn) följer delarna; övriga komp och låtar utan band spelar stilkompet som förut
        if (s.style === 'song' && s.komp === 'orig') {
          const idx = (s.loop ? s.loop.from : 0) + ((s.startBar + bar) % bl.length), nb = bl[(s.startBar + bar + 1) % bl.length];
          const ok = songBandStep(engine, s.song, idx, step, t, sd, { key: ch, next: nb ? chordAt(nb, 0) : null, root: CHORD_DB[ch].root, swing: s.swing, loop: !!s.loop, sinceStart: bar, gtr: s.autoGuitar });
          if (!ok) engine.band(songStyleOld(s.song), step, t, sd, CHORD_DB[ch].root, ch, s.startBar + bar);
        } else engine.band(s.style, step, t, sd, CHORD_DB[ch].root, ch, s.startBar + bar);
        if (step % 2 === 0) beatVib(t, step === 0);
        if (!s.autoGuitar) return;
        const pat = b.pat || s.song.pattern, s16 = pat.length === spb * 2;
        if (s16) engine.queue.push({ t: t + sd / 2, type: 'half', step });
        (s16 ? [[step * 2, t], [step * 2 + 1, t + sd / 2]] : [[step, t]]).forEach(([k, tk]) => {
          const dir = pat[k];
          if (!dir || dir === '-') return;
          if (dir === 'X') return engine.chuck(v.frets, tk);
          if (PICK_SYM[dir]) return engine.pick(v.frets, tk, dir, { vel: k === 0 ? 0.92 : 0.74 });
          if (s.song.feel === 'reggae') engine.chop(v.frets, tk, { vel: dir === 'D' ? 1 : 0.75 });
          else engine.strum(v.frets, tk, dir, { vel: s.song.accents.includes(k) ? 1.05 : dir === 'U' ? (s16 ? 0.45 : 0.5) : 0.66 });
        });
      },
    });
    engine.transpose = capoLive ? capoN : 0;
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
    if (tab === 'spela') startSong(); else if (tab === 'skank') (skMode === 'tjack' ? startTjack() : startSkank()); else if (tab === 'byten' && bytStep === 'takt') startByten();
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

  // Låtar: Alla låtar eller Min repertoar (sparas per enhet). Status satt för hand sparas i prog.repSet och följer med i synk och flyttkod.
  const [libView, setLibViewS] = useState(() => { try { return localStorage.getItem('ng-lib-view') === 'rep' ? 'rep' : 'all'; } catch (e) { return 'all'; } });
  const setLibView = (v) => { setLibViewS(v); try { localStorage.setItem('ng-lib-view', v); } catch (e) {} };
  const setRep = (id, st) => award(0, null, (n) => { n.repSet = { ...(n.repSet || {}) }; if (st) n.repSet[id] = { s: st, d: today(), t: Date.now() }; else n.repSet[id] = { s: '', d: today(), t: Date.now() }; }, true);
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
    const p = prog, day = planDayNow(p), plan = PLAN[(planLocked(p) ? p.planDay : day) - 1];
    const status = { streak: streakOf(p.days || []), practiced: (p.days || []).includes(today()), level: levelOf(p.xp), goal: tr(plan ? plan.t : 'Spela fritt'), done: planLocked(p) || day > PLAN.length };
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
  const ladderBpm = (s) => Math.round((s.bpm * ladderPct(s.id)) / 100);
  const toggleLadder = () => {
    const on = !ladderOn; setLadderOn(on); try { localStorage.setItem('ng-ladder', on ? '1' : '0'); } catch (e) {}
    setBpm(on ? Math.round((song.bpm * ladderPct(song.id)) / 100) : song.bpm);
  };
  const partLoop = (s, pi) => { const pt = songParts(s)[pi]; return pt ? { pi, from: pt.from, to: pt.from + pt.n - 1, part: pt.name } : null; };
  // byt låt; mode = 'lyssna' | 'ova' | 'hela' (annars behålls läget), pi = vilken del som loopas i Öva delen
  const pickSong = (s, mode, pi) => {
    if (playing) stopAll();
    const m = mode || songMode; if (mode) setSongMode(mode);
    setSongId(s.id); try { localStorage.setItem('ng-last-song', s.id); } catch (e) {} setStartBar(0); setPicking(false);
    if (m === 'ova') { setLoop(partLoop(s, pi != null ? pi : passParts(songParts(s)).b)); setBpm(ladderBpm(s)); }
    else { setLoop(null); setBpm(m === 'lyssna' ? s.bpm : ladderOn ? ladderBpm(s) : s.startBpm || s.bpm); }
    setSelChord([].concat(s.form[0].bars[0])[0]); setStyle(songBand(s)); bandSwing(s);
  };
  // låtvyns segmentval och tidslinjen
  const pickMode = (m) => {
    if (m === songMode) return; if (playing) stopAll(); setSongMode(m); setStartBar(0);
    if (m === 'ova') { setLoop(loop && loop.pi >= 0 ? loop : partLoop(song, passParts(songParts(song)).b)); setBpm(ladderBpm(song)); }
    else { setLoop(null); setBpm(m === 'lyssna' ? song.bpm : ladderOn ? ladderBpm(song) : song.startBpm || song.bpm); if (m === 'lyssna') setAutoGuitar(true); }
  };
  // Öva delen sparas mellan gångerna: loopa en del direkt när appen öppnas
  useEffect(() => { if (songMode === 'ova' && !loop && !origOn) { setLoop(partLoop(song, passParts(parts).b)); setBpm(ladderBpm(song)); } }, []);
  useEffect(() => { setMoreOpen(false); }, [tab, picking]);
  useEffect(() => { if (!moreOpen) return; const h = (e) => { if (e.key === 'Escape') setMoreOpen(false); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [moreOpen]);
  const pickPart = (pi) => {
    if (playing) stopAll(); setStartBar(0);
    if (songMode === 'ova' && loop && loop.pi === pi) return;
    if (songMode !== 'ova') { setSongMode('ova'); setBpm(ladderBpm(song)); }
    setLoop(partLoop(song, pi));
  };
  // "Gick det?" Ja och Nästan klarar steget (Nästan kommer tillbaka som repetition), Inte än sänker tempot och tar dig till Öva delen
  const rateSong = (id, r, info = {}) => {
    const s = songs.find((x) => x.id === id); if (!s) return;
    const pctT = Math.round(((info.bpm || bpm) / s.bpm) * 100);
    // Ja i Spela hela med tempotrappa: nästa gång +5 % (i stället för att höja mitt i låten)
    const ladCur = ladderPct(id), ladUp = r === 'ja' && ladderOn && ladCur < 100 ? Math.min(100, ladCur + 5) : 0;
    award(r === 'ja' ? 20 : r === 'nastan' ? 10 : 5, (r === 'ja' ? 'Det gick: ' : r === 'nastan' ? 'Nästan: ' : 'Inte än: ') + s.title, (n) => {
      n.rate = { ...(n.rate || {}) }; n.rate[id] = [...(n.rate[id] || []), { d: today(), r, pct: pctT, solo: !!info.solo }].slice(-12);
      if (r === 'inte') { n.ladder = { ...(n.ladder || {}) }; n.ladder[id] = Math.max(50, ((n.ladder || {})[id] || 60) - 10); }
      if (r === 'ja' && ladderOn && ladUp) { n.ladder = { ...(n.ladder || {}) }; n.ladder[id] = ladUp; }
    });
    if (ladUp && song.id === id && !origOn) setBpm(Math.round((s.bpm * ladUp) / 100));
    setAskRate(null);
    if (r === 'inte' && song.id === id) { setLoop(partLoop(song, passParts(songParts(song)).b)); setSongMode('ova'); setStartBar(0); setBpm(ladderBpm(song)); }
  };
  const RateBtns = ({ id, info }) => html`<div className="rate-btns" role="group" aria-label="Gick det?">
    <button className="ls-btn" onClick=${() => rateSong(id, 'ja', info)}>Ja</button>
    <button className="ls-btn ghost" onClick=${() => rateSong(id, 'nastan', info)}>Nästan</button>
    <button className="ls-btn ghost" onClick=${() => rateSong(id, 'inte', info)}>Inte än</button></div>`;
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
  /* ---------- låtvyn: lugnt huvud, Lyssna / Öva delen / Spela hela, handen som scen ---------- */
  const playingSong = playing === 'song' && pos.bar >= 0;
  const absBar = (loop ? loop.from : 0) + barIdx;
  const partNow = playingSong && !origOn ? partAt(parts, absBar) : -1;
  const nxt = nextChange(bars, barIdx, playingSong ? pos.step : -1, SPB);
  const linePart = loop ? null : parts[partAt(parts, barIdx)] || null;
  const lineFrom = loop ? 0 : linePart ? linePart.from : 0, lineN = loop ? bars.length : linePart ? linePart.n : bars.length;
  const jumpBar = (i, c0) => { if (c0) setSelChord(c0); setStartBar(i); if (playing === 'song') { engine.stop(); startSong(i); } else if (c0) hear(c0); };
  const closeMore = () => setMoreOpen(false);
  const toByten = (p, st) => { if (playing) stopAll(); setPairAll(p); setBytStep(st); setMoreOpen(false); setTab('byten'); window.scrollTo({ top: 0 }); };
  const svgDots = html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;
  const tempoLine = ladderLive && !origOn ? html`<p className="sv-tempo">Tempotrappa: <b>${ladderPct(song.id)} %</b> av originalet, ${songMode === 'hela' && !loop ? '+5 % när du svarar Ja på Gick det?' : '+5 % efter varje varv'}${loop && loop.pi < 0 ? html` · <button className="ls-link" onClick=${() => { if (playing) stopAll(); setLoop(null); setStartBar(0); }}>Sluta loopa ${loop.part}</button>` : null}</p>` : null;
  const chartView = html`<section className="chart" aria-label="Ackordschema">
        <div className="chart-head"><p className="muted">${pickLoop ? (pickLoop.a == null ? 'Tryck på första takten i loopen.' : 'Tryck på sista takten i loopen.') : 'En ruta är en takt. Tryck för att starta därifrån. Pilarna ← → hoppar en takt.'}</p>
          ${origOn ? null : html`<button className=${'chip' + (pickLoop ? ' on' : '')} onClick=${() => { if (pickLoop) return setPickLoop(null); if (playing) stopAll(); setPickLoop({ a: null }); }}>${pickLoop ? 'Avbryt' : 'Loopa takter'}</button>`}</div>
        ${(() => { let n = 0; return song.form.map((p, pi) => { const from = n, on = loop && loop.pi === pi; return html`<div className=${'part' + (loop && loop.pi >= 0 && !on ? ' dim' : '')} key=${pi}>
          <div className="part-head"><div className="label">${p.part}</div>
            <button className=${'chip loopchip' + (on ? ' on' : '')} onClick=${() => { if (on) { pickMode('hela'); return; } pickPart(pi); setMoreOpen(false); }}>${on ? 'Loopar ×' : 'Loopa'}</button></div>
          <div className="bars">${p.bars.map((c) => { const i = n++, inL = !loop || (i >= loop.from && i <= loop.to), rel = loop ? i - loop.from : i;
            const cur = playingSong && inL && rel === barIdx;
            return html`<button key=${i} className=${'bar' + (cur ? ' cur' : '') + (!playing && inL && rel === startBar ? ' start' : '') + (loop && loop.pi < 0 && !inL ? ' out' : '') + (pickLoop && pickLoop.a === i ? ' pick' : '')}
              onClick=${() => { const c0 = easy ? simpler([].concat(c)[0]) : [].concat(c)[0]; setSelChord(c0);
                if (pickLoop) { if (pickLoop.a == null) { setPickLoop({ a: i }); hear(c0); return; }
                  const f = Math.min(pickLoop.a, i), t2 = Math.max(pickLoop.a, i); setPickLoop(null); setStartBar(0);
                  if (songMode !== 'ova') { setSongMode('ova'); setBpm(ladderBpm(song)); }
                  setLoop({ pi: -1, from: f, to: t2, part: f === t2 ? 'takt ' + (f + 1) : 'takt ' + (f + 1) + '–' + (t2 + 1) }); setMoreOpen(false); return; }
                if (!inL) { if (playing) stopAll(); setLoop(null); setSongMode('hela'); setStartBar(i); hear(c0); return; }
                jumpBar(rel, null); if (playing !== 'song') hear(c0); }}>
              <small>${i + 1}</small>${(() => { const cc = [].concat(c).map((k) => (easy ? simpler(k) : k)).filter((k, j, a) => j === 0 || k !== a[j - 1]);
                return cc.length > 1 ? html`<b className=${'split' + (cc.length > 2 ? ' q' : '')}>${CHORD_DB[cc[0]].name}${cc.slice(1).map((k, j) => html`<i key=${j}>${CHORD_DB[k].name}</i>`)}</b>` : html`<b>${CHORD_DB[cc[0]].name}</b>`; })()}
              ${cur ? html`<span className="prog" style=${{ width: ((pos.step + 1) / SPB * 100) + '%' }}></span>` : null}
            </button>`; })}</div>
        </div>`; }); })()}
      </section>`;
  const MoreSheet = moreOpen ? html`<div className="scrim sheet-scrim" onClick=${(e) => e.target === e.currentTarget && closeMore()}>
    <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="sv-more-h">
      <div className="sheet-top"><div><h3 id="sv-more-h" tabIndex="-1" ref=${(el) => { if (el && !el.dataset.f) { el.dataset.f = '1'; el.focus(); } }}>${song.title}</h3>
        <p className="muted">${[song.artist, song.level, song.bpm + ' BPM', bars.length + ' takter, ca ' + fmtDur(songSecs(bars.length)), song.strumSrc === 'orig' ? 'komp som originalet' : null].filter(Boolean).join(', ')}</p></div>
        <button className="btn" onClick=${closeMore}>Klar</button></div>
      <div className="sheet-sec"><h4>Spela</h4><div className="row">
        ${recBtn}
        ${origOn || KOMP_PICK[komp] ? null : html`<button className=${'focus-btn' + (gameOpen ? ' on' : '')} aria-pressed=${gameOpen} onClick=${() => { if (gameOpen) setGameOpen(false); else { stopAll(); setGameOpen(true); } closeMore(); }}>Rytmbanan</button>`}
        <button className="focus-btn" onClick=${() => { closeMore(); enterFocus(); }}>Helskärm</button>
        <button className="focus-btn" onClick=${() => { if (playing) stopAll(); closeMore(); setPicking(true); }}>Byt låt</button></div>
        <label className="sw-row"><input type="checkbox" checked=${autoGuitar} onChange=${(e) => setAutoGuitar(e.target.checked)} />Appen spelar gitarren (stäng av när du kan)</label>
        <label className="sw-row"><input type="checkbox" checked=${countIn} onChange=${(e) => setCountIn(e.target.checked)} />Räkna in en takt först</label>
        ${origOn || songMode !== 'hela' ? null : html`<label className="sw-row"><input type="checkbox" checked=${ladderOn} onChange=${toggleLadder} />Tempotrappa även när du spelar hela låten</label>`}
      </div>
      <div className="sheet-sec"><h4>Tonart och komp</h4>
        ${(() => { const ct = capoTip(songChords(song)); return ct ? html`<p className="capo-tip">Svåra grepp? Med <b>capo på band ${ct.capo}</b> spelar du ${[...new Set(ct.to)].map((k) => CHORD_DB[k].name).join(', ')} i stället för ${[...new Set(ct.from)].map((k) => CHORD_DB[k].name).join(', ')}.</p>` : null; })()}
        <${SongCheck} song=${song} capoN=${capoN} capoOn=${capoOn && capoSkip !== song0.id} toggleCapo=${toggleCapo} />
        ${song0.alt && !origOn ? html`<div className="seg alt-seg" role="group" aria-label="Vilket komp">
          <button aria-pressed=${!altOn} onClick=${() => pickAlt(false)}>Appens komp</button>
          <button aria-pressed=${altOn} onClick=${() => pickAlt(true)}>${song0.alt.label}</button></div>` : null}
        ${aud ? html`<div className="row" style=${{ gap: 8 }}>
          <button className=${'chip' + (orig ? ' on' : '')} aria-pressed=${orig} onClick=${() => { if (playing) stopAll(); setOrig(!orig); setStartBar(0); }}>Följ din inspelning</button>
          ${origOn ? html`<div className="seg" role="group" aria-label="Vad du hör">
            ${[['both', 'Musik + ackord', true, true], ['music', 'Bara musik', true, false], ['chords', 'Bara ackord', false, true]].map(([id, l, m, gt]) =>
              html`<button key=${id} aria-pressed=${origMusic === m && origGuitar === gt} onClick=${() => { setOrigMusic(m); setOrigGuitar(gt); }}>${l}</button>`)}
          </div>` : null}
          ${origLoad ? html`<span className="muted">${origRate !== 1 ? 'Gör en långsammare version …' : 'Laddar inspelningen …'}</span>` : null}
          ${origOn && startBar > 0 && !playing ? html`<button className="chip" onClick=${() => setStartBar(0)}>Från början</button>` : null}
        </div>` : null}
      </div>
      <div className="sheet-sec"><h4>Visa</h4>
        <div className="row"><button className=${'vb-chip' + (views.beat ? ' on' : '')} aria-pressed=${!!views.beat} onClick=${() => togView('beat')}>Komp</button></div>
      </div>
      <details className="more sheet-sec"><summary>Mixer och känsla</summary>
        <div className="tp-grid">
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
                ${songBandSpec(song0) ? html`<option value="song">Originalet (låtens band)</option>` : null}
                ${STYLES.filter((x) => x.id !== 'click').map((x) => html`<option key=${x.id} value=${x.id}>${x.label}</option>`)}
                ${MY_BEATS.map((b) => html`<option key=${b.id} value=${'beat:' + b.id}>${b.name} (eget)</option>`)}
              </select></label>
            <label className="slider"><span>Gung</span>
              <input type="range" id="swing" min="0" max="0.3" step="0.01" value=${swing} onInput=${(e) => setSwing(+e.target.value)} onChange=${() => {}} />
              <span>${Math.round(swing / 0.3 * 100)}</span></label>
          </div>
        </div>
      </details>
      <details className="more sheet-sec"><summary>Ackordschema</summary>${chartView}</details>
      <details className="more sheet-sec"><summary>Greppen och tips</summary>
        <div style=${{ display: 'grid', gap: 18 }}><p className="tip-line">${song.tip}</p>
        <div className="diagrams">${[...new Set(bars.flatMap(barChords))].map((k) => html`<${Diagram} key=${k} k=${k} easy=${easy} selected=${shownChord === k} onClick=${() => { setSelChord(k); hear(k); }} />`)}</div>
        ${(() => { const seq = bars.flatMap(barChords), pr = new Map();
          for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) { const key = [seq[i - 1], seq[i]].sort().join('|'); if (!pr.has(key)) pr.set(key, [seq[i - 1], seq[i]]); }
          const q = songSeq(song.id);
          return pr.size ? html`<div style=${{ display: 'grid', gap: 8 }}><h4>Öva bytena i låten</h4>
            <div className="pair-chips">${[...pr.values()].map(([a, b2]) => html`<button key=${a + b2} className="vb-chip" onClick=${() => toByten([a, b2], 'se')}>${CHORD_DB[a].name} ⇄ ${CHORD_DB[b2].name}</button>`)}
              ${[...q.three.slice(0, 3), ...q.full.slice(0, 2)].map((sq) => html`<button key=${'s' + sq.join()} className="vb-chip" onClick=${() => toByten(sq, 'tid')}>${sq.map((k) => CHORD_DB[k].name).join(' → ')}</button>`)}</div></div>` : null; })()}
        </div></details>
      ${recs.length ? html`<details className="more sheet-sec"><summary>Dina inspelningar (${recs.length})</summary>
        <p className="muted">De sparas bara på den här enheten.</p>
        <ul className="rec-list">${recs.map((r) => html`<${RecItem} key=${r.id} r=${r} onDel=${delRec} />`)}</ul></details>` : null}
      ${spotifyUrl(song) ? html`<div className="sheet-sec"><h4>Originalet</h4><div className="row">
        <a className="btn" href=${spotifyUrl(song)} target="_blank" rel="noopener" onClick=${NATIVE ? (e) => { e.preventDefault(); window.location.href = spotifyUrl(song); } : null}>Lyssna på Spotify</a>
        <a className="btn" href=${tabUrl(song)} target="_blank" rel="noopener" onClick=${NATIVE ? (e) => { e.preventDefault(); window.location.href = tabUrl(song); } : null}>Tabb och riff på Ultimate Guitar</a></div></div>` : null}
    </section></div>` : null;

  const SpelaTab = html`<div className=${'desk' + (picking ? ' picking' : '')}>
    <nav className="songs lib" aria-label="Låtar">
      <h2 className="page lib-title">Låtar</h2>
      <div className="seg lib-view" role="group" aria-label="Visa">
        <button type="button" aria-pressed=${libView !== 'rep'} onClick=${() => setLibView('all')}>Alla låtar</button>
        <button type="button" aria-pressed=${libView === 'rep'} onClick=${() => setLibView('rep')}>Min repertoar</button></div>
      ${libView === 'rep' ? html`<${Repertoar} prog=${prog} songs=${songs} known=${known} easy=${easy} onOpen=${(s) => { pickSong(s); window.scrollTo({ top: 0 }); }}
        onSet=${setRep} onByten=${() => { if (playing) stopAll(); setBytStep('tid'); setTab('byten'); window.scrollTo({ top: 0 }); }} />` : html`
      <${SongLibrary} songs=${songs} cur=${song} known=${known} easy=${easy} onPick=${(s) => { pickSong(s); window.scrollTo({ top: 0 }); }} onResume=${() => setPicking(false)}
        onDel=${(s) => { const list = custom.filter((c) => c.id !== s.id); setCustom(list); saveCustom(list); if (s.id === song.id) pickSong(INITIAL_SONGS[0]); }} />
      <button className="add" onClick=${() => { setPicking(false); setModal(true); }}>+ Lägg till låt (ackordblad eller ljudfil)</button>`}
    </nav>

    <div className="stage sv">
      <div className="sv-head">
        <button className="sv-back" onClick=${() => { if (playing) stopAll(); setPicking(true); window.scrollTo({ top: 0 }); }} aria-label="Till låtlistan">${BACK_ICON}</button>
        <div className="sv-title"><h2>${song.title}</h2><span>${song.artist}</span></div>
        <button className=${'sv-easy' + (easy ? ' on' : '')} aria-pressed=${easy} onClick=${() => setEasy(!easy)} title="Förenklat: lättare ackord och grepp">Förenklat</button>
        <button className="sv-more" aria-haspopup="dialog" aria-expanded=${moreOpen} onClick=${() => setMoreOpen(true)} aria-label="Mer för låten" title="Mer för låten">${svgDots}</button>
      </div>
      ${origOn ? html`<div className="sv-mode-row">${rateCtl}</div>` : html`<div className="seg sv-mode" role="group" aria-label="Läge">
        ${[['lyssna', 'Lyssna'], ['ova', 'Öva delen'], ['hela', 'Spela hela']].map(([m, l]) => html`<button key=${m} aria-pressed=${songMode === m} onClick=${() => pickMode(m)}>${l}</button>`)}</div>`}
      ${askRate && askRate.id === song.id && !origOn ? html`<div className="rate-card sv-rate" role="region" aria-label="Gick det?">
        <div className="row between"><b>Hela låten spelad. Gick det?</b><button className="ls-link" onClick=${() => setAskRate(null)} aria-label="Stäng">Inte nu</button></div>
        <${RateBtns} id=${song.id} info=${askRate} /></div>` : null}
      ${!origOn && (capoSkip === song0.id && capoN > 0 || (kompTmp && kompTmp.id === song0.id && !kompSel[song0.id])) ? html`<p className="sv-pass">Dagens pass: ${[kompTmp && kompTmp.id === song0.id && !kompSel[song0.id] ? KOMP_NAME[kompTmp.k].toLowerCase() : null, capoSkip === song0.id && capoN > 0 ? 'utan capo, appen spelar i din tonart' : null].filter(Boolean).join(', ')}.
        <button className="ls-link" onClick=${() => { if (playing) stopAll(); setKompTmp(null); setCapoSkip(null); }}>Spela som originalet</button></p>` : null}

      ${focusOn ? html`<div className="focusbar">
        <button className="fb-x" onClick=${exitFocus} aria-label="Avsluta helskärmen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div className="fb-t"><b>${song.title}</b><span>${song.artist}</span></div>
        ${recBtn}
        ${origOn ? rateCtl : html`<${Bpm} value=${bpm} set=${setBpm} />`}
        <button className=${'play' + (playing ? ' stop' : '')} onClick=${toggle}>${playing ? I.stop : I.play}${playing ? 'Stoppa' : 'Spela'}</button>
      </div>` : null}

      <div className=${'practice sv-grid sv-' + svView}>
        <div className="sv-left">
          <div className="seg sv-view" role="group" aria-label="Visa greppen som">
            ${[['hand', 'Hand'], ['ackord', 'Ackord']].map(([v, l]) => html`<button key=${v} type="button" aria-pressed=${svView === v} onClick=${() => setSvView(v)}>${l}</button>`)}</div>
          ${svView === 'hand' ? html`<${Hand3D} cur=${shownChord} next=${handNext} upcoming=${handUpcoming} easy=${easy} minis=${false} playing=${playingSong} stepSec=${30 / (origOn ? song.bpm : bpm)}
            chords=${[...new Set(bars.flatMap(barChords))]}
            pulse=${html`<${HandPulse} bars=${bars} startBar=${startBar} playing=${playing === 'song'} mode="meter" />`} />`
          : html`<${PlayAlong} bars=${bars} startBar=${startBar} playing=${playing === 'song'} easy=${easy} meter=${song.meter || 4} />`}
          ${svView === 'hand' && songCur && CHORD_DB[songCur] ? (() => { const left = playingSong && nxt ? nxt.beats : 0;
            return html`<div className="sv-now" aria-live="off">
            <${Diagram} k=${songCur} easy=${easy} onClick=${() => hear(songCur)} />
            <b className="sv-cur">${CHORD_DB[songCur].name}</b>
            ${nxt ? html`<div className=${'sv-next' + (left === 1 ? ' soon' : left === 2 ? ' near' : '')}>
              <${Diagram} k=${nxt.chord} easy=${easy} onClick=${() => hear(nxt.chord)} />
              <p><small>${playingSong ? 'Nästa' : 'Sedan'}</small><b>${CHORD_DB[nxt.chord].name}</b>${playingSong ? html`<small className="sv-in">${'om ' + nxt.beats + ' slag'}</small>` : null}</p>
            </div>` : null}
          </div>`; })() : null}
        </div>
        <div className="sv-right">
          ${!origOn && !(views.beat && !gameOpen) ? html`<${BarLine} bars=${bars} from=${lineFrom} n=${lineN} cur=${playingSong ? barIdx : -1} start=${startBar} off=${loop ? loop.from : 0} onPick=${jumpBar} />` : null}
          ${gameOpen && !origOn ? html`<${RhythmGame} song=${song} bars=${bars} bpm=${bpm} style=${style} easy=${easy} onBefore=${stopAll} onClose=${() => setGameOpen(false)} award=${award} />` : null}
          ${views.beat && !(gameOpen && !origOn) ? html`<section className="beatcard" aria-label="Komp">
            ${origOn ? html`<${BeatStrip} pattern=${song.pattern} accents=${song.accents} cur=${playing === 'song' ? pos.step : -1} half=${pos.half || 0} count=${playing === 'song' && counting ? 1 : null} />` : html`
            <${KompList} allBars=${allBars} parts=${parts} pattern=${song.pattern} meter=${song.meter || 4} open=${kListOn} onToggle=${() => setKListOpen(!kListOn)}
              sel=${songMode === 'ova' && loop ? loop.pi : -1} now=${partNow} onPick=${(pi) => { setKListOpen(false); pickPart(pi); }} />
            <${KompMap} bars=${bars} from=${lineFrom} n=${lineN} title=${loop ? (loop.pi >= 0 ? loop.part : loop.part.replace(/^takt/, 'Takt')) : linePart ? linePart.name : song.title}
              pattern=${song.pattern} accents=${song.accents} meter=${song.meter || 4} cur=${playing === 'song' ? barIdx : -1} start=${startBar}
              step=${playing === 'song' ? pos.step : -1} half=${pos.half || 0} count=${playing === 'song' && counting ? 1 : null} onPick=${jumpBar}
              legend=${altOn ? (pt) => { const L = song0.alt.legend.find(([, k]) => patKey(song0.alt.pats[k]) === patKey(pt)); return L ? L[0] : null; } : null} />`}
            ${origOn ? null : html`<label className="komp-row"><span>Komp</span><select value=${komp} onChange=${(e) => { if (playing) stopAll(); pickKomp(e.target.value); }} aria-label="Komp">
              ${Object.entries(KOMP_NAME).map(([k, l]) => html`<option key=${k} value=${k}>${l}${k === 'orig' ? (song0.strumSrc === 'orig' ? ' (som skivan)' : '') : ''}</option>`)}</select>
              ${KOMP_PICK[komp] ? html`<small>p = tummen, i m a = pek-, lång- och ringfingret</small>` : null}</label>`}
          </section>` : null}
          ${!origOn ? html`<${PartLine} parts=${parts} now=${partNow} sel=${songMode === 'ova' && loop ? loop.pi : -1} onPick=${pickPart} />` : null}
          ${tempoLine}
        </div>
      </div>
    </div>
  </div>`;

  // ett rent ackord via mikrofonen: full XP första gången, sedan lite per rätt försök
  const chordOk = (k) => {
    const first = !(P.current.chordsOk || []).includes(k);
    award(first ? 25 : 3, first ? CHORD_DB[k].name + ' rätt för första gången!' : '', (n) => {
      n.chordsOk = [...new Set([...(n.chordsOk || []), k])]; addTag(n, 'chord:' + k); seenChord(n, k);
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
        <div className="rule"><h4>Minibarré räcker i reggae</h4><p>Slå på Förenklat i låten eller i Inställningar. Skanket träffar ändå bara de tunnaste strängarna, så pekfingret behöver bara trycka ner två eller tre.</p></div>
      </div>
    </section>
  </div>`;

  const SK_OPTS = [['mute', 'Dämpat'], ['Am', 'Am'], ['Em', 'Em'], ['G', 'G'], ['C', 'C'], ['D', 'D'], ['Dm', 'Dm'], ['Gm', 'Gm'], ['AmEm', 'Am ↔ Em']];
  const skSel = skLevel === 1 ? 'mute' : skLevel === 3 ? 'AmEm' : skChord;
  const pickSk = (v) => { if (v === 'mute') setSkLevel(1); else if (v === 'AmEm') setSkLevel(3); else { setSkLevel(2); setSkChord(v); } };
  const TJ_OPTS = [['mute', 'Dämpat'], ['Em', 'Em'], ['C', 'C'], ['G', 'G'], ['D', 'D'], ['loop', 'Em C G D']];
  const modeSwitch = html`<h2 className="page">Rytm</h2><div className="seg sk-mode" role="group" aria-label="Rytm">
    ${[['skank', 'Skank'], ['tjack', 'Tjack']].map(([id, l]) => html`<button key=${id} aria-pressed=${skMode === id} onClick=${() => { if (playing) stopAll(); setSkMode(id); }}>${l}</button>`)}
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

  // Ackordbyten: ett ställe i stället för fem. Se bytet, öva det i takt, 1 minut på tid och lyssnande träning.
  const BYT_STEPS = [['se', 'Se bytet'], ['takt', 'I takt'], ['tid', '1 minut'], ['lyssna', 'Lyssna']];
  const chalFinish = (cnt, pair) => { const k = pair.join('-'), rec = cnt > (P.current.best[k] || 0) && cnt > 0;
    award(cnt * 2 + (rec ? 20 : 0), rec ? 'Nytt rekord: ' + cnt + ' byten!' : cnt + ' byten på en minut', (n) => { n.best[k] = Math.max(n.best[k] || 0, cnt); chalTag(n, k, cnt); }); };
  const BytenTab = html`<div className="ds-page byt-page">
    <h2 className="page">Ackordbyten</h2>
    <div className="seg byt-steps" role="group" aria-label="Steg">${BYT_STEPS.map(([id, l], i) => html`<button key=${id} aria-pressed=${bytStep === id} onClick=${() => { if (playing) stopAll(); setBytStep(id); }}>${i + 1} · ${l}</button>`)}</div>
    ${bytStep === 'se' || bytStep === 'takt' ? html`<div className="pick">
        <label>Från<select id="from" value=${from} onChange=${(e) => setPairAll([e.target.value, to])}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name} · ${CHORD_DB[k].fullName}</option>`)}</select></label>
        <label>Till<select id="to" value=${to} onChange=${(e) => setPairAll([from, e.target.value])}>${CHORD_KEYS.map((k) => html`<option key=${k} value=${k}>${CHORD_DB[k].name} · ${CHORD_DB[k].fullName}</option>`)}</select></label>
        <div className="row" style=${{ gap: 6 }}>
          ${[['Am', 'C'], ['G', 'Em'], ['Em', 'D'], ['C', 'G'], ['Am', 'E'], ['G', 'D']].map(([a, b]) => html`<button key=${a + b} className=${'chip' + (from === a && to === b ? ' on' : '')} onClick=${() => setPairAll([a, b])}>${a} ↔ ${b}</button>`)}
        </div>
      </div>` : null}
    ${bytStep === 'se' ? html`
      <${ChangeCoach} from=${from} to=${to} easy=${easy} />
      <details className="more">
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
        <p className="muted" style=${{ fontSize: 14, marginTop: 12 }}>Övning: byt tyst tio gånger, utan att slå an. Blunda de sista gångerna. Sedan i takt.</p>
      </details>
      <button className="btn primary" style=${{ justifySelf: 'start' }} onClick=${() => setBytStep('takt')}>Nästa: öva bytet i takt</button>` : null}
    ${bytStep === 'takt' ? html`
      <div className="swap">
        <button aria-pressed=${btShown === 'from'} onClick=${() => { setTActive('from'); hear(from); }}>1 · ${CHORD_DB[from].name}</button>
        <button aria-pressed=${btShown === 'to'} onClick=${() => { setTActive('to'); hear(to); }}>2 · ${CHORD_DB[to].name}</button>
      </div>
      <div className="tp-main">
        ${playBtn('Öva bytet')}
        <${Bpm} value=${btBpm} set=${setBtBpm} min=${40} max=${120} />
        <div className="seg" role="group" aria-label="Komp">${STYLES.map((s) => html`<button key=${s.id} aria-pressed=${btStyle === s.id} onClick=${() => setBtStyle(s.id)}>${s.label}</button>`)}</div>
      </div>
      <${PlayAlong} bars=${[{ chord: from, part: 'Ackordbyte' }, { chord: to, part: 'Ackordbyte' }]} startBar=${0} playing=${playing === 'byten'} easy=${easy} />
      <${Fretboard} k=${btShown === 'from' ? from : to} ghost=${btShown === 'from' ? to : from} easy=${easy}
        title=${CHORD_DB[from].name + ' → ' + CHORD_DB[to].name} />` : null}
    ${bytStep === 'tid' ? html`<${Challenge} easy=${easy} pair=${chPair} setPair=${setPairAll} best=${prog.best} onFinish=${chalFinish} />` : null}
    ${bytStep === 'lyssna' ? html`<${PracticeCoach} easy=${easy} pair=${[from, to]} setPair=${setPairAll}
        onFinish=${(s, pair) => award(Math.min(30, s.changes + s.clean), s.changes + ' byten i lyssnande träning', (n) => addTag(n, 'coach:' + pair.join('-')))} />` : null}
  </div>`;

  const StamTab = html`<div style=${{ display: 'grid', gap: 22 }}>
    <div><h2 className="page">Stämmare</h2><p className="lead">Stämmaren lyssnar på din gitarr genom mikrofonen. Referenstonerna längre ner fungerar alltid.</p></div>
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

  const songTitle = (id) => (INITIAL_SONGS.find((x) => x.id === id) || {}).title || id;
  // vart ett steg i passet tar dig
  const stepGo = (st) => st.k === 'tune' ? { tab: 'stam' } : st.k === 'chord' ? { tab: 'ackord', chord: st.c } : st.k === 'chal' ? { tab: 'byten', pair: st.p }
    : st.k === 'takt' ? { tab: 'byten', pair: st.p, takt: st.bpm } : st.k === 'tj' ? { tab: 'skank', tj: st.lv } : st.k === 'skank' ? { tab: 'skank', skank: true }
    : st.k === 'riff' ? { tab: 'riff', riff: st.r } : st.k === 'part' ? { tab: 'spela', song: st.s, mode: 'ova', st } : st.k === 'song' ? { tab: 'spela', song: st.s, mode: 'hela', st } : { tab: 'spela' };
  /* ---------- Låtstegen: dagens pass, ett steg i taget ---------- */
  const curDay = planDayNow(prog), allDone = curDay > PLAN.length, locked = planLocked(prog);
  // Lås dagens uppvärmning när den först visas, så att greppet inte byts mitt i passet
  useEffect(() => {
    if (allDone || locked || curDay < 2) return;
    const n0 = P.current; if (n0.warmDay === curDay && n0.warmFix && (!n0.warmAt || n0.warmAt === today())) return;
    const w = warmFor(n0, curDay); if (!w) return;
    award(0, '', (n) => { n.warmDay = curDay; n.warmFix = { k: 'warm', id: 'warm', c: w.c, p: w.p, n: w.n }; n.warmAt = today(); }, true);
  }, [curDay, allDone, locked]);
  const FNAME = { 1: 'Pekfingret', 2: 'Långfingret', 3: 'Ringfingret', 4: 'Lillfingret' };
  const SNAME = ['tjocka E', 'A', 'D', 'G', 'B', 'tunna e'];
  const gripLines = (k, ez) => {
    const d = voicing(k, ez), out = [];
    if (d.barre) out.push({ f: d.barre.finger, t: FNAME[d.barre.finger] + ' ligger över strängarna ' + STR_NAME[d.barre.from] + '–' + STR_NAME[d.barre.to] + ' på band ' + d.barre.fret });
    d.frets.forEach((f, i) => { if (f > 0 && d.fingers[i] && !(d.barre && d.fingers[i] === d.barre.finger && f === d.barre.fret)) out.push({ f: d.fingers[i], t: FNAME[d.fingers[i]] + ' på ' + SNAME[i] + '-strängen, band ' + f }); });
    const mute = d.frets.map((f, i) => (f < 0 ? SNAME[i] : null)).filter(Boolean);
    if (mute.length) out.push({ f: 0, t: 'Slå inte an ' + mute.join(' och ') + (mute.length > 1 ? '-strängarna' : '-strängen') });
    return out;
  };
  const lessonDay = lesson ? lesson.day : Math.min(PLAN.length, curDay);
  const lp = PLAN[lessonDay - 1];
  const lItems = lp ? dayItems(prog, lessonDay) : [];
  const lFirst = lItems.findIndex((x) => !x.st);
  const lCur = lesson && lesson.at != null && lItems[lesson.at] && !lItems[lesson.at].st ? lesson.at : lFirst;
  const openLesson = (day, at) => { if (playing) stopAll(); setLessonAway(false); setLesson({ day: day || Math.min(PLAN.length, curDay), at: at == null ? null : at, look: true, wp: 0 }); window.scrollTo({ top: 0 }); };
  // ett steg som görs på en egen sida: dit, med en knapp tillbaka till passet
  const leaveFor = (st) => { lessonLeft.current = st; setLessonAway(lesson.day); setLesson(null); goMission({ go: stepGo(st) }); };
  const awayItem = lessonAway && lessonLeft.current ? dayItems(prog, lessonAway).find((x) => x.id === lessonLeft.current.id) : null;
  const awayDone = !!(awayItem && awayItem.st);
  // hela passet klart: ingen väg tillbaka behövs längre
  const awayAll = !!lessonAway && ((prog.planDay || 0) >= lessonAway || dayItems(prog, lessonAway).every((x) => x.st));
  // Esc stänger dagspasset (dator med tangentbord)
  useEffect(() => { if (!lesson) return; const h = (e) => { if (e.key === 'Escape' && !moreOpen) setLesson(null); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [!!lesson, moreOpen]);
  const prevAway = useRef(false);
  useEffect(() => { if (awayDone && !prevAway.current) { const nx = dayItems(prog, lessonAway).find((x) => !x.st); toast({ x: '✓', t: 'Steget är klart', s: nx ? 'Nästa i passet: ' + itemTitle(nx) : 'Hela passet är klart!' }); } prevAway.current = awayDone; }, [awayDone]);
  const skipItem = (day, it) => award(0, '', (n) => { n.planSkip = { ...(n.planSkip || {}) }; const ids = it.k === 'song' && !stepDone(n, { ...it, k: 'part' }) ? [it.id, 'part:' + it.s] : [it.id]; n.planSkip[day] = [...new Set([...(n.planSkip[day] || []), ...ids])]; }, true);
  // dagen blir klar även när det sista steget kom med synk eller en flyttkod
  useEffect(() => { if (!allDone && !locked && dayResult(prog, curDay).done) award(0, '', null, true); }, [prog]);
  const starsOf = (day) => (prog.planStars || {})[day] || 0;
  const lessonStepView = () => {
    if (lCur < 0) {
      const res = dayResult(prog, lessonDay), stars = prog.planDay >= lessonDay ? starsOf(lessonDay) || res.stars : res.stars, nx = PLAN[lessonDay], c = chapterOf(lessonDay);
      const skipped = res.items.filter((x) => x.st === 'skip');
      return html`<div className="ls-body ls-done">
        <${Stars} n=${stars} size="lg" />
        <h1 className="ls-h1">${nx && nx.ch !== lp.ch ? 'Kapitel ' + (c.ch + 1) + ' klart!' : 'Dag ' + c.cd + ' klar!'}</h1>
        <span className="band-strip ls-band" aria-hidden="true"></span>
        <p className="ls-lead">${lp.t}. ${stars === 3 ? 'Allt gjort, bra jobbat.' : stars === 2 ? 'Bra jobbat. Det du hoppade över kommer tillbaka.' : 'Låten hoppades över, den kommer tillbaka i Ta igen.'}</p>
        ${skipped.length ? html`<div className="ls-tip ls-skipped"><b>Hoppade över</b> ${skipped.map((x) => itemTitle(x) + (x.k === 'chord' || x.k === 'chal' || x.k === 'song' ? '' : '')).join(', ')}. ${skipped.some((x) => x.k === 'chord' || x.k === 'chal') ? 'Greppen och bytena tas med i uppvärmningen de närmaste dagarna.' : ''}</div>` : null}
        <div className="ls-stats"><div><b>${streak}</b><span>${streak === 1 ? 'dag' : 'dagar'} i rad</span></div><div><b>${prog.dayXp[today()] || 0}</b><span>XP idag</span></div><div><b>${Math.min(prog.planDay || 0, PLAN.length)}/${PLAN.length}</b><span>dagar klara</span></div></div>
        ${nx ? html`<div className="ls-next"><small>Imorgon${nx.ch !== lp.ch ? ', kapitel ' + (nx.ch + 1) : ''}</small><b>${nx.t}</b></div>` : null}
        <div className="ls-actions col">
          <button className="ls-btn ghost" onClick=${() => { setLesson(null); goTab('spela'); }}>Spela en låt till</button>
          <button className="ls-btn" onClick=${() => { setLesson(null); setLessonAway(false); goTab('vag'); window.scrollTo({ top: 0 }); }}>Klar för idag</button>
        </div></div>`;
    }
    const st = lItems[lCur], skipLink = html`<button className="ls-link" onClick=${() => { skipItem(lessonDay, st); setLesson({ ...lesson, at: null, look: true, wp: 0 }); }}>Hoppa över</button>`;
    if (st.k === 'chord') {
      const k = st.c, nm = st.easy && k === 'Bm' ? 'litet Bm' : CHORD_DB[k].name, ez = st.easy ? true : st.hard ? false : easy;
      if (lesson.look) return html`<div className="ls-body">
        <div><span className="ls-kicker">Titta</span><h1 className="ls-h1">Så tar du ${nm}</h1>${lp.tip && lItems.filter((x) => x.k === 'chord')[0] === st ? html`<p className="ls-lead">${lp.tip}</p>` : null}</div>
        <div className="ls-dg"><${Diagram} k=${k} easy=${ez} onClick=${() => hear(k)} /></div>
        <ol className="ls-lines">${gripLines(k, ez).map((l, i) => html`<li key=${i}><span style=${{ background: l.f ? FINGERS[l.f].c : 'var(--ember)' }}>${l.f || '×'}</span>${l.t}</li>`)}</ol>
        <div className="ls-actions"><button className="ls-btn ghost" onClick=${() => hear(k)}>${I.vol}Lyssna</button>
          <button className="ls-btn" onClick=${() => setLesson({ ...lesson, look: false })}>Jag är redo</button></div></div>`;
      return html`<div className="ls-body">
        <div><span className="ls-kicker">Spela</span><h1 className="ls-h1">Slå an ${nm}</h1><p className="ls-lead">Låt det klinga. Appen lyssnar och går vidare när alla strängar låter rätt.</p></div>
        <${ChordCheck} key=${'cc' + k} k=${k} easy=${ez} onOk=${(c) => { chordOk(c); setLesson((l) => l && { ...l, look: true }); }} />
        <div className="ls-links"><button className="ls-link" onClick=${() => setLesson({ ...lesson, look: true })}>Visa greppet igen</button>
          <button className="ls-link" onClick=${() => { award(0, '', (n) => { addTag(n, 'chord:' + k); seenChord(n, k); n.chordsOk = [...new Set([...(n.chordsOk || []), k])]; }, true); setLesson({ ...lesson, look: true }); }}>Det låter rätt, gå vidare</button>
          ${skipLink}</div></div>`;
    }
    if (st.k === 'warm') {
      const ph = st.c && !lesson.wp ? 'chord' : st.p ? 'pair' : 'chord';
      const finish = (n) => { addTag(n, 'warm'); n.warmDay = lessonDay; n.warmFix = { k: 'warm', id: 'warm', c: st.c, p: st.p, n: st.n }; delete n.warmAt; };
      if (ph === 'chord') return html`<div className="ls-body">
        <div><span className="ls-kicker">Värm upp${st.p ? ' · 1 av 2' : ''}</span><h1 className="ls-h1">Minns du ${CHORD_DB[st.c].name}?</h1>
          <p className="ls-lead">${(prog.seen || {})[st.c] ? 'Ett grepp du lärt dig tidigare. Det kommer tillbaka med längre och längre mellanrum.' : 'Ett grepp från planen som du inte tagit än.'}</p></div>
        <div className="ls-dg sm"><${Diagram} k=${st.c} easy=${easy} onClick=${() => hear(st.c)} /></div>
        <${ChordCheck} key=${'wc' + st.c} k=${st.c} easy=${easy} onOk=${(c) => { chordOk(c); if (st.p) setLesson((l) => l && { ...l, wp: 1 }); else award(0, '', finish, true); }} />
        <div className="ls-links"><button className="ls-link" onClick=${() => { award(0, '', (n) => { seenChord(n, st.c); if (!st.p) finish(n); }, true); if (st.p) setLesson({ ...lesson, wp: 1 }); }}>Det sitter, gå vidare</button>${skipLink}</div></div>`;
      return html`<div className="ls-body">
        <div><span className="ls-kicker">Värm upp${st.c ? ' · 2 av 2' : ''}</span><h1 className="ls-h1">${CHORD_DB[st.p[0]].name} och ${CHORD_DB[st.p[1]].name}</h1><p className="ls-lead">Ditt svagaste byte. Mål: ${st.n} byten på en minut${bestPair(prog, ...st.p) ? ', ditt rekord är ' + bestPair(prog, ...st.p) : ''}.</p></div>
        <${Challenge} key=${'wx' + st.p.join()} fixed=${true} easy=${easy} pair=${st.p} setPair=${() => {}} best=${prog.best}
          onFinish=${(cnt, pair) => { const kk = pair[0] + '-' + pair[1], rec = cnt > (P.current.best[kk] || 0) && cnt > 0;
            award(cnt * 2 + (rec ? 20 : 0), cnt + ' byten i uppvärmningen' + (rec ? ', nytt rekord!' : ''), (n) => { n.best[kk] = Math.max(n.best[kk] || 0, cnt); chalTag(n, kk, cnt); finish(n); }); }} />
        <div className="ls-links"><span></span>${skipLink}</div></div>`;
    }
    if (st.k === 'chal') return html`<div className="ls-body">
      <div><span className="ls-kicker">Byt i takt</span><h1 className="ls-h1">${CHORD_DB[st.p[0]].name} och ${CHORD_DB[st.p[1]].name}</h1><p className="ls-lead">Mål: minst ${st.n} byten på en minut.</p></div>
      <${ChangeCoach} key=${'bx' + st.p.join()} from=${st.p[0]} to=${st.p[1]} easy=${easy} compact=${true} />
      <${Challenge} key=${'ch' + st.p.join()} fixed=${true} easy=${easy} pair=${st.p} setPair=${() => {}} best=${prog.best}
        onFinish=${(cnt, pair) => { const kk = pair[0] + '-' + pair[1], rec = cnt > (P.current.best[kk] || 0) && cnt > 0;
          award(cnt * 2 + (rec ? 20 : 0), cnt >= st.n ? cnt + ' byten. Målet klart!' : cnt + ' byten. Målet är ' + st.n + ', försök igen!', (n) => { n.best[kk] = Math.max(n.best[kk] || 0, cnt); chalTag(n, kk, cnt); }); }} />
      <div className="ls-links"><span></span>${skipLink}</div></div>`;
    if (st.k === 'tune') return html`<div className="ls-body">
      <div><span className="ls-kicker">Förbered</span><h1 className="ls-h1">Stäm gitarren</h1><p className="ls-lead">Slå an en sträng i taget. Nålen ska stå i mitten.</p></div>
      <${MicTools} easy=${easy} onTuned=${(i) => award(10, 'Sträng ' + STRINGS[i].n + ' stämd', (n) => { if (!n.tuned.includes(i)) n.tuned.push(i); addTag(n, 'tune'); })} onChordOk=${chordOk} />
      <div className="ls-actions"><button className="ls-btn" onClick=${() => award(0, '', (n) => addTag(n, 'tune'), true)}>Gitarren är stämd</button></div></div>`;
    // steg på en egen sida: förklaring, knapp dit och (för låten) Gick det?
    const sObj = st.s ? INITIAL_SONGS.find((x) => x.id === st.s) : null;
    const sCh = sObj ? [...new Set(sObj.form.flatMap((p) => p.bars.flat()))] : [];
    const hard = sCh.filter((k) => simpler(k) !== k && !(prog.chordsOk || []).includes(k));
    const pt = st.s ? partOf(st.s) : null, tl = st.k === 'tj' ? tjInfo(st.lv) : null, rf = st.k === 'riff' ? riffInfo(st.r) : null;
    const what = st.k === 'tj' ? { kick: 'Rytm', h: tl.t, p: tl.d + ' Spela åtta takter i Tjack-vägen.', b: 'Öppna Tjack-vägen' }
      : st.k === 'skank' ? { kick: 'Rytm', h: 'Reggaeskank', p: 'Skanka åtta takter i rad. Vågen visar när du ska slå.', b: 'Öppna Skank-skolan' }
      : st.k === 'riff' ? { kick: 'Riff', h: rf.name, p: rf.tip + ' Lyssna först, spela sedan ton för ton tills du klarat tre varv.', b: 'Öppna riffet' }
      : st.k === 'takt' ? { kick: 'Byt i takt', h: CHORD_DB[st.p[0]].name + ' och ' + CHORD_DB[st.p[1]].name, p: 'Byt på ettan i varje takt, mot metronomen i ' + st.bpm + ' slag per minut. Klart efter åtta takter.', b: 'Starta i ' + st.bpm + ' BPM' }
      : st.k === 'part' ? { kick: 'Öva delen', h: sObj.title, p: 'Loopa ' + (pt ? pt.name.toLowerCase() : 'en del') + ' långsamt. Tempot höjs 5 % efter varje varv. Klart efter ett helt varv.', b: 'Öva ' + (pt ? pt.name.toLowerCase() : 'delen') }
      : st.k === 'song' ? { kick: 'Spela hela', h: sObj.title, p: 'Spela hela låten' + (st.orig ? ' i originaltempo (minst 95 %)' : '') + (st.solo ? ' med Appen spelar gitarren avstängd' : '') + '. Efteråt säger du hur det gick.', b: 'Spela hela låten' }
      : { kick: 'Spela', h: 'Spela själv', p: 'Välj en låt från Låtstegen, stäng av Appen spelar gitarren och spela hela låten.', b: 'Välj en låt' };
    const lastT = st.s ? ((prog.tempo || {})[st.s] || []).slice(-1)[0] : null;
    const played = st.k === 'song' && tagsSince(prog, prog.planAt || '').has('song:' + st.s), r = st.k === 'song' ? lastRate(prog, st.s) : null, notYet = r && r.r === 'inte' && r.d > (prog.planAt || '');
    return html`<div className="ls-body">
      <div><span className="ls-kicker">${what.kick}</span><h1 className="ls-h1">${what.h}</h1><p className="ls-lead">${what.p}</p></div>
      ${st.k === 'part' && lp.tip ? html`<p className="ls-tip">${lp.tip}</p>` : null}
      ${sObj ? html`<div className="ls-chords"><span>Ackord i låten</span><b>${[...new Set(sCh.map((k) => (easy ? simpler(k) : k)))].map((k) => CHORD_DB[k].name).join(' · ')}</b></div>` : null}
      ${sObj && (st.komp || (st.nocapo && sObj.capo)) ? html`<p className="ls-tip">${[st.komp ? 'Kompet i dag: ' + KOMP_NAME[st.komp].toLowerCase() + '. Du kan byta till originalet i låtens komp.' : null, st.nocapo && sObj.capo ? 'Spela utan capo i dag. Appen spelar då i samma tonart som du. Originaltonarten kräver ' + sObj.capo.toLowerCase().replace(' för originaltonarten', '') + '.' : null].filter(Boolean).join(' ')}</p>` : null}
      ${sObj && hard.length && !easy ? html`<div className="ls-easy"><span>${hard.map((k) => CHORD_DB[k].name).join(', ')} har du inte övat än. Med Förenklat blir ${hard.length > 1 ? 'de' : 'det'} ${[...new Set(hard.map((k) => CHORD_DB[simpler(k)].name))].join(', ')}.</span>
        <button className="ls-link" onClick=${() => setEasy(true)}>Slå på Förenklat</button></div>` : null}
      ${st.k === 'song' && played && !notYet ? html`<div className="rate-card"><b>Du har spelat hela låten. Gick det?</b><${RateBtns} id=${st.s} info=${{ bpm: lastT ? lastT.bpm : sObj.bpm, solo: tagsSince(prog, prog.planAt || '').has('solo') }} /></div>` : null}
      ${notYet ? html`<p className="ls-tip">Du sa Inte än. Tempot är sänkt till ${ladderPct(st.s)} %. Öva delen en stund till och spela sedan hela igen, eller gå vidare så kommer låten tillbaka.</p>` : null}
      <div className="ls-actions col"><button className="ls-btn" onClick=${() => leaveFor(st)}>${I.play}${notYet ? 'Öva delen igen' : what.b}</button></div>
      <div className="ls-links"><span></span>${notYet ? html`<button className="ls-link" onClick=${() => { skipItem(lessonDay, st); setLesson({ ...lesson, at: null }); }}>Gå vidare ändå</button>` : skipLink}</div></div>`;
  };
  const LessonView = lesson ? html`<div className="ls" role="dialog" aria-label="Dagens pass">
    <div className="ls-top">
      <button className="ls-x" onClick=${() => setLesson(null)} aria-label="Stäng passet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <div className="ls-prog" role="img" aria-label=${'Steg ' + (lCur < 0 ? lItems.length : lCur + 1) + ' av ' + lItems.length}>${lItems.map((x, i) => html`<i key=${i} className=${x.st === 'skip' ? 'skip' : x.st ? 'done' : i === lCur ? 'cur' : ''}></i>`)}</div>
    </div>
    ${lessonStepView()}
  </div>` : null;
  const AwayBtn = lessonAway && !lesson && !awayAll ? html`<button className=${'ls-back' + (awayDone ? ' ok' : '')} onClick=${() => { lessonLeft.current = null; openLesson(lessonAway); }}>${awayDone ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>` : I.play}${awayDone ? 'Klart! Tillbaka till passet' : 'Tillbaka till passet'}</button>` : null;

  /* ---------- Idag: din nästa låt, dagens pass och Låtstegen ---------- */
  const viewDay = allDone ? PLAN.length : locked ? prog.planDay : curDay;
  const items = allDone ? [] : dayItems(prog, curDay);
  const passCur = items.findIndex((x) => !x.st);
  const chNow = PLAN[viewDay - 1].ch, ladder = ladderOf(songs, prog, locked || allDone ? (PLAN[curDay - 1] || PLAN[viewDay - 1]).ch : chNow);
  const daySong = (d) => { const s = (PLAN[d - 1] || { steps: [] }).steps.find((x) => x.k === 'song'); return s ? songs.find((x) => x.id === s.s) : null; };
  const heroSong = (!allDone && daySong(curDay)) || canPlay[0] || song;
  const again = againList(prog, songs).slice(0, 2);
  const openSong = (s, mode, pi) => { if (playing) stopAll(); setKompTmp(null); setCapoSkip(null); pickSong(s, mode, pi); setTab('spela'); setPicking(false); window.scrollTo({ top: 0 }); };
  const startedBefore = items.some((x) => x.st) && Object.keys(prog.daily || {}).some((d) => d > (prog.planAt || '') && d < today());
  const passMin = items.reduce((a, x) => a + (x.st ? 0 : ITEM_MIN[x.k] || 2), 0);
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
  const HomeTab = () => html`<div className="home today">
    <h1 className="sr-only">Idag</h1>
    <figure className="h2-hand today-hand" key=${heroPair.join('>')} ref=${heroBox}>
      <video className="on" src=${handClip(heroPair[0], heroPair[1])} poster=${NO_POSTER} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true"></video>
      ${heroBack ? html`<video src=${handClip(heroPair[1], heroPair[0])} poster=${NO_POSTER} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true"></video>` : null}
      <figcaption><b>${heroSong.title}</b><span>${locked ? 'Imorgon' : 'Dagens låt'}, ${andList(songChordList(heroSong).map((k) => CHORD_DB[k].name))}</span></figcaption>
    </figure>

    ${allDone ? html`<section className="pass" aria-labelledby="pass-h">
      <h2 id="pass-h" className="pass-h">Alla kapitel klara</h2>
      <p className="pass-day">Du har gått hela Låtstegen, ${PLAN.length} dagar. Ta igen låtar som inte satt, eller välj nya i biblioteket.</p>
      <button className="ls-btn big h2-go" onClick=${() => goTab('spela')}>${I.play}Välj en låt</button></section>`
    : locked ? html`<section className="pass pass-locked" aria-labelledby="pass-h">
      <h2 id="pass-h" className="pass-h">${chapterOf(prog.planDay).cd === chapterOf(prog.planDay).len ? 'Kapitel ' + (chapterOf(prog.planDay).ch + 1) + ' klart' : 'Dagens pass är klart'}<${Stars} n=${starsOf(prog.planDay)} /></h2>
      <p className="pass-day">${PLAN[prog.planDay - 1].t}. ${(prog.planSkip || {})[prog.planDay] && prog.planSkip[prog.planDay].length ? 'Det du hoppade över kommer tillbaka i uppvärmningen.' : 'Allt gjort.'}</p>
      <div className="ls-next"><small>Imorgon · ${dayName(curDay)}</small><b>${PLAN[curDay - 1].t}</b></div>
      <button className="ls-btn ghost big h2-go" onClick=${() => goTab('spela')}>Spela fritt en stund</button></section>`
    : html`<section className="pass" aria-labelledby="pass-h">
      <h2 id="pass-h" className="pass-h">Dagens pass<span>${dayName(curDay)} · ca ${Math.max(2, passMin)} min</span></h2>
      <p className="pass-day"><b>${PLAN[curDay - 1].t}.</b>${startedBefore ? ' Du fortsätter där du var: ' + items.filter((x) => x.st).length + ' av ' + items.length + ' steg är klara sedan förra gången.' : ''}</p>
      <ol className="pass-steps">${passGroups(items).map((g, i) => { const done = !g.left, cur = !done && passCur >= 0 && items[passCur] && g.list.includes(items[passCur]);
        return html`<li key=${g.key}><button className=${done ? (g.skip ? 'skip' : 'done') : cur ? 'cur' : ''} onClick=${() => openLesson(curDay, g.first)}>
        <span className="n">${done && !g.skip ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="Klart"><path d="M5 12l5 5 9-10" /></svg>` : done ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-label="Klart, något hoppades över"><path d="M5 12h14M13 6l6 6-6 6" /></svg>` : i + 1}</span>
        <span className="t"><b>${g.t}</b><small>${g.skip ? 'Något hoppades över · ' : ''}${g.sub}</small></span><span className="m">${done ? '' : g.n > 1 && g.left < g.n ? g.n - g.left + ' av ' + g.n : g.min + ' min'}</span></button></li>`; })}</ol>
      <button className="ls-btn big h2-go" onClick=${() => openLesson(curDay)}>${I.play}${passCur > 0 || items.some((x) => x.st) ? 'Fortsätt passet' : 'Starta passet'}</button>
    </section>`}

    ${again.length ? html`<section className="again" aria-labelledby="again-h"><h2 id="again-h" className="again-h">Ta igen</h2>
      <ul className="rowlist">${again.map((a) => html`<li key=${a.s.id}><button className="rowlist-b" onClick=${() => openSong(a.s, 'ova')}><span><b>${a.s.title}</b><small>${a.why}, för ${a.ago} dagar sedan. Öva delen och spela sedan hela.</small></span>${CHEV_ICON}</button></li>`)}</ul></section>` : null}

    <section className="ladder-sec" aria-labelledby="ladder-h">
      <div className="ladder-head"><h2 id="ladder-h">Låtstegen</h2><span>${ladder[0] && ladder[0].ch ? 'Kapitel ' + (ladder[0].ch + 1) + ', ' + COURSE[ladder[0].ch].t.toLowerCase() + ' · ' : ''}${ladder.filter((x) => x.st === 'klar').length} av ${ladder.length} låtar</span></div>
      <${LadderRow} list=${ladder} onPick=${(x) => openSong(x, 'hela')} />
      <div className="row"><button className="ls-link" onClick=${() => goTab('spela')}>Alla låtar</button><button className="ls-link" onClick=${() => goSub('stat')}>Alla kapitel</button></div>
    </section>
  </div>`;

  /* ---------- Öva och Mer: listor med rader, inga ikonkort ---------- */
  const goSub = (t) => { if (playing) stopAll(); setTab(t); window.scrollTo({ top: 0 }); };
  const OvaTab = () => { const wp = weakPair(prog); return html`<div className="ds-page">
    <h2 className="page">Öva</h2>
    <${RowList} label="Övningar" rows=${[
      ['byten', 'Ackordbyten', wp ? 'Ditt svagaste byte: ' + CHORD_DB[wp.p[0]].name + ' ⇄ ' + CHORD_DB[wp.p[1]].name + ', rekord ' + wp.best + ' per minut' : 'Se bytet, öva i takt, 1 minut på tid', () => { if (wp) setPairAll(wp.p); setBytStep('se'); goSub('byten'); }],
      ['skank', 'Rytm', 'Skank och tjack, med vågen', () => goSub('skank')],
      ['riff', 'Riff', 'Riff ton för ton, appen lyssnar', () => { setRiffOpen(null); goSub('riff'); }],
      ['spel', 'Spel', 'Ackordquiz och fritt spel', () => goSub('spel')],
    ]} />
  </div>`; };
  const MerTab = () => html`<div className="ds-page">
    <h2 className="page">Mer</h2>
    <${RowList} label="Mer" rows=${[
      ['stam', 'Stämmare', 'Mikrofonen lyssnar, referenstoner', () => goSub('stam')],
      ['ackord', 'Ackordtabell', CHORD_KEYS.length + ' grepp med ljud och greppkoll', () => goSub('ackord')],
      ['guide', 'Följder', 'Ackord som passar ihop', () => goSub('guide')],
      ['stat', 'Framsteg', 'Nivå, veckans utmaning, grafer och dagbok', () => goSub('stat')],
      ['set', 'Inställningar', 'Färgtema, språk, ljud, synk och säkerhetskopia', () => { setSkinOpen(true); setCodeMsg(''); setCodeOut(''); setCodeAsk(null); }],
    ]} />
  </div>`;
  const RiffPage = html`<div className="ds-page">
    <${RiffSchool} key=${riffOpen || 'riff'} start=${riffOpen} award=${award} />
    <details className="more"><summary>Fler riff att läsa som tabb</summary>
      <div style=${{ display: 'grid', gap: 14, marginTop: 10 }}>
        <p className="muted">Varje rad är en sträng, tunnaste överst. Siffran är bandet, 0 är öppen sträng.</p>
        ${RIFFS.map(([cat, t, key, tab, tip]) => html`<div key=${t} className="gd-prog">
          <div className="row between"><div><b>${t}</b> <span className="muted">${cat === 'Reggae' ? 'Reggae, ' : ''}${key}</span></div><button className="chip" onClick=${() => playRiff(tab)}>Lyssna</button></div>
          <${RiffTab} tab=${tab} /><p className="muted" style=${{ margin: 0 }}>${tip}</p></div>`)}
      </div></details>
  </div>`;
  const chordCard = (k, i) => CHORD_DB[k] ? html`<${Diagram} key=${k + i} k=${k} easy=${easy} onClick=${() => engine.playChord(voicing(k, easy).frets)} />`
    : html`<div key=${k + i} className="gd-chip">${k}<small>barré, finns ej i tabellen</small></div>`;
  const inKey = (steps) => steps.split(' ').map((d) => GUIDE_KEYS[gKey][GUIDE_IDX[d]]);
  const GuideTab = html`<div style=${{ display: 'grid', gap: 18 }}>
    <div><h2 className="page">Följder</h2><p className="lead">Ackord som passar ihop och färdiga följder. Tryck på ett grepp för att höra det.</p></div>
    <div className="seg" role="group" aria-label="Del">${[['foljder', 'Pop och rock'], ['reggae', 'Reggae']].map(([id, l]) => html`<button key=${id} aria-pressed=${gPart === id} onClick=${() => setGPart(id)}>${l}</button>`)}</div>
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
  </div>`;

  const StatTab = () => {
    const mins = ngSet('ng-minutes', {}), ws = weekStart();
    const weeks = Array.from({ length: 8 }, (_, i) => { const w = new Date(ws); w.setDate(w.getDate() - 7 * (7 - i)); const v = Math.round(weekDays(w).reduce((a, d) => a + (mins[d] || 0), 0)); return { l: w.getDate() + '/' + (w.getMonth() + 1), v, hi: i === 7 }; });
    const days = Array.from({ length: 14 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - (13 - i)); const k = dkey(x); return { l: String(x.getDate()), v: (prog.dayXp || {})[k] || 0, hi: i === 13 }; });
    const tempo = Object.entries(prog.tempo || {}).map(([id, a]) => ({ s: songs.find((x) => x.id === id), a })).filter((x) => x.s && x.a.length).sort((x, y) => y.a.length - x.a.length);
    const log = (prog.log || []).slice().reverse().slice(0, 60), byDay = [];
    log.forEach((e) => { const k = dkey(new Date(e.t)); const g = byDay[byDay.length - 1]; if (g && g.k === k) g.e.push(e); else byDay.push({ k, e: [e] }); });
    const W = weeklyNow(), wv = Math.min(W.goal, W.val(prog));
    const weekMin = weeks[7].v, total = Math.round(Object.values(mins).reduce((a, b) => a + b, 0));
    return html`<div className="ds-page stat-page">
      <div><h2 className="page">Framsteg</h2><p className="lead">${streak} ${streak === 1 ? 'dag' : 'dagar'} i rad, nivå ${lvl} (${titleOf(lvl)}), ${prog.xp} XP. Allt räknas automatiskt.</p></div>
      <section className="card stat-card"><span className="label">Veckans utmaning${prog.weekDone === W.key ? ' · klar!' : ''}</span><b>${W.t}</b>
        <span className="h2-week-bar"><i style=${{ width: (wv / W.goal) * 100 + '%' }}></i></span><small className="muted">${wv} av ${W.goal} · ny utmaning varje måndag, +40 XP när den är klar</small></section>
      <details className="card more stat-card" open=${true}><summary>Nivå ${lvl}, Låtstegens kapitel och märken</summary>
        <div style=${{ display: 'grid', gap: 22, marginTop: 14 }}>${OldVag}</div></details>
      <section className="card stat-card"><span className="label">Övningsminuter per vecka</span><b>${weekMin} min den här veckan · ${total} min totalt</b>
        <${MiniBars} data=${weeks} unit="minuter" /><small className="muted">Räknas när appen spelar eller lyssnar på dig.</small></section>
      <section className="card stat-card"><span className="label">XP per dag, två veckor</span><${MiniBars} data=${days} unit="XP" color="var(--leaf)" /></section>
      <section className="card stat-card"><span className="label">Tempo per låt</span>
        ${tempo.length ? html`<ul className="stat-list">${tempo.map(({ s: x, a }) => html`<li key=${x.id}><span><b>${x.title}</b><small>${a.length} ${a.length === 1 ? 'gång' : 'gånger'} · senast ${a[a.length - 1].bpm} BPM${a.length > 1 ? ' (först ' + a[0].bpm + ')' : ''}</small></span><${Spark} pts=${a.map((e) => e.bpm)} /></li>`)}</ul>`
          : html`<small className="muted">Spela en låt hela vägen så börjar tempot loggas här.</small>`}</section>
      <section className="card stat-card"><span className="label">Min repertoar</span>
        <${RepSummary} prog=${prog} songs=${songs} known=${known} easy=${easy} onOpen=${() => { setLibView('rep'); goTab('spela'); window.scrollTo({ top: 0 }); }} /></section>
      <section className="card stat-card"><span className="label">Ackordbyten per minut</span>
        <${ChgCurve} prog=${prog} limit=${6} onGo=${() => { setBytStep('tid'); setTab('byten'); window.scrollTo({ top: 0 }); }} /></section>
      <section className="card stat-card"><span className="label">Övningsdagbok</span>
        ${byDay.length ? byDay.slice(0, 14).map((g) => html`<div key=${g.k} className="stat-day"><b>${new Date(g.k + 'T12:00').toLocaleDateString(NG_LANG === 'en' ? 'en-GB' : 'sv-SE', { weekday: 'long', day: 'numeric', month: 'short' })}${mins[g.k] ? ' · ' + Math.round(mins[g.k]) + ' min' : ''}</b>
          <ul>${g.e.map((e, i) => html`<li key=${i}><span className="mono">${new Date(e.t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span>${e.w}${e.xp ? html`<i>+${e.xp}</i>` : null}</li>`)}</ul></div>`)
          : html`<small className="muted">Dagboken fylls i av sig själv när du övar.</small>`}</section>
    </div>`;
  };
  const OldVag = html`<div style=${{ display: 'grid', gap: 22 }}>
    <section className="card hero">
      <div className="medal"><small>NIVÅ</small><b>${lvl}</b></div>
      <div style=${{ display: 'grid', gap: 10, minWidth: 0, width: '100%' }}>
        <div className="row between"><h2 className="page">${titleOf(lvl)}</h2>
          <span className="flame mono" style=${{ fontSize: 15, fontWeight: 700 }}>${FlameIcon}${streak} ${streak === 1 ? 'dag' : 'dagar'} i rad</span></div>
        <div><div className="row between" style=${{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}><span>${prog.xp - lo} / ${hi - lo} XP till nivå ${lvl + 1}</span><span className="mono">${prog.xp} XP totalt</span></div>
          <div className="xpbar"><i style=${{ width: pct + '%' }}></i></div></div>
        <div><div className="row between" style=${{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}><span>Dagens mål</span><span className="mono">${Math.min(dayXp, DAILY_GOAL)} / ${DAILY_GOAL} XP</span></div>
          <div className="xpbar goal"><i style=${{ width: Math.min(100, dayXp / DAILY_GOAL * 100) + '%' }}></i></div></div>
      </div>
    </section>

    <section className="card plan" aria-labelledby="course-h">
      <div><div className="label" style=${{ color: 'var(--brass)' }}>Låtstegen · ${allDone ? 'alla kapitel klara' : dayName(curDay)}</div>
        <h2 id="course-h" className="page" style=${{ marginTop: 4 }}>${allDone ? 'Du har gått hela vägen' : PLAN[curDay - 1].t}</h2></div>
      <ol className="course">${COURSE.map((c, ci) => { const from = PLAN.findIndex((d) => d.ch === ci) + 1, n = c.days.length, done = Math.max(0, Math.min(n, (prog.planDay || 0) - from + 1));
        const open = !allDone && PLAN[curDay - 1].ch === ci;
        return html`<li key=${ci} className=${'course-ch' + (open ? ' open' : done === n ? ' klar' : '')}>
          <div className="course-h"><b>Kapitel ${ci + 1}: ${c.t}</b><span>${done} av ${n} dagar</span></div>
          <div className="plan-dots" aria-hidden="true" style=${{ gridTemplateColumns: 'repeat(' + n + ', minmax(0, 1fr))' }}>${c.days.map((_, i) => { const day = from + i; return html`<i key=${i} className=${day <= (prog.planDay || 0) ? 'done' + (((prog.planSkip || {})[day] || []).length ? ' part' : '') : day === curDay && !allDone ? 'cur' : ''}></i>`; })}</div>
          ${open || done ? html`<ol className="course-days">${c.days.map((d, i) => { const day = from + i, ok = day <= (prog.planDay || 0);
            return open || ok ? html`<li key=${i} className=${ok ? 'done' : day === curDay ? 'cur' : ''}><span className="cd">Dag ${i + 1}</span><span className="tx">${d.t}</span>
              ${ok ? (starsOf(day) ? html`<${Stars} n=${starsOf(day)} />` : html`<span className="muted course-old">${dayMoved(prog, day, (d.steps.find((x) => x.k === 'song') || {}).s) ? 'överförd' : 'klar'}</span>`) : day === curDay ? html`<button className="chip" onClick=${() => goTab('vag')}>${locked ? 'Imorgon' : 'Idag'}</button>` : null}</li>` : null; })}</ol>` : null}
        </li>`; })}</ol>
      <p className="muted" style=${{ fontSize: 12 }}>Tre stjärnor: allt gjort. Två: något hoppades över eller låten gick nästan. En: låten hoppades över. En ny dag öppnas varje kalenderdag.</p>
    </section>

    <div className="stats">
      <div className="stat"><b>${Object.values(prog.rate || {}).filter((l) => l.some((r) => r.r === 'ja')).length || prog.songs.length}</b><span>${Object.values(prog.rate || {}).some((l) => l.some((r) => r.r === 'ja')) ? 'låtar som gick' : 'låtar genomspelade'}</span></div>
      <div className="stat"><b>${Math.max(0, ...Object.values(prog.best))}</b><span>bästa byten/minut</span></div>
      <div className="stat"><b>${prog.quizCombo}</b><span>quizrekord i rad</span></div>
      <div className="stat"><b>${prog.badges.length}/${BADGES.length}</b><span>märken</span></div>
    </div>

    <section>
      <div className="section-head"><h3>Märken</h3><p>Samla alla ${BADGES.length}</p></div>
      <div className="badges">${BADGES.map((b) => { const got = prog.badges.includes(b.id);
        return html`<div key=${b.id} className=${'badge-c' + (got ? ' got' : '')}><span className="ring">${b.ch}</span><b>${b.title}</b><span>${b.desc}</span></div>`; })}</div>
    </section>
    <p className="muted" style=${{ fontSize: 12 }}>Dina framsteg sparas på den här enheten. Synk och säkerhetskopia finns under Inställningar.</p>
  </div>`;

  const SpelTab = html`<div className="ds-page">
    <h2 className="page">Spel</h2>
    <div className="seg" role="group" aria-label="Välj spel">
      <button aria-pressed=${game !== 'free'} onClick=${() => setGame('quiz')}>Ackordquiz</button>
      <button aria-pressed=${game === 'free'} onClick=${() => setGame('free')}>Fritt spel</button>
    </div>
    <p className="muted">${game === 'free' ? 'Spela vad du vill. Appen hör ackord och rytm och ger feedback efteråt.' : 'Känn igen greppet på bild eller ljud. Rätt i rad ger combo-bonus.'}</p>
    ${game === 'free' ? html`<${FreePlay} easy=${easy} vol=${levelOf(prog.xp)} onFinish=${(s) => award(Math.min(30, 5 + s.changes), s.chords.length + ' ackord i fritt spel', (n) => addTag(n, 'free'))} />`
      : html`<${Quiz} easy=${easy} record=${prog.quizCombo} onAnswer=${(ok, combo) => {
        if (!ok) return 0; const xp = 5 + Math.min(combo, 10);
        award(xp, '', (n) => { n.quizRight++; n.quizCombo = Math.max(n.quizCombo, combo); }, true); return xp; }} />`}
  </div>`;

  const JamOnly = html`<${Jam} easy=${easy}
    onDone=${(r, secs) => award(secs >= 60 ? 30 : 15, 'Jam: ' + fmtDur(secs) + (r.bpm ? ' · ' + r.bpm + ' BPM' : ''), (n) => { n.jams = (n.jams || 0) + 1; addTag(n, 'jam'); })}
    onSave=${(s) => { const list = [...custom, s]; setCustom(list); saveCustom(list); pickSong(s); setTab('spela'); window.scrollTo({ top: 0 }); toast({ x: '♪', t: 'Sparad som låt', s: s.title + ' ligger nu under Låtar.' }); }} />`;
  const JamTab = html`<div className="jam-modes">
    <div className="seg jam-mode" role="group" aria-label="Jamma eller Beatstudio">${[['jam', 'Jamma'], ['beat', 'Beatstudio']].map(([id, l]) => html`<button key=${id} aria-pressed=${jamMode === id} onClick=${() => { stopAll(); setJamMode(id); }}>${l}</button>`)}</div>
    ${jamMode === 'beat' ? html`<${BeatStudio} toast=${toast} onJam=${() => setJamMode('jam')} />` : JamOnly}
  </div>`;

  // Navigeringen: fyra flikar (+ Mer på dator). Riktiga knappar med aria-current, inte flikar (role=tab).
  const navOn = (id) => tab === id || TAB_PARENT[tab] === id;
  const navBtn = (id, l, cls) => html`<button key=${id} className=${cls} aria-current=${navOn(id) ? 'page' : null} onClick=${() => { goTab(id); window.scrollTo({ top: 0 }); }}>
    <svg className=${cls === 'bn' ? null : 'tab-ic'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=${id === 'mer' ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${NAV_ICON[id]} /></svg>${l}</button>`;
  const parentTab = TAB_PARENT[tab];
  const subBack = parentTab ? html`<button className="sub-back" onClick=${() => { if (playing) stopAll(); setTab(parentTab); window.scrollTo({ top: 0 }); }}>${BACK_ICON}${TAB_NAME[parentTab]}</button>` : null;
  const showBar = (tab === 'spela' && !picking) || (narrowM && (tab === 'skank' || (tab === 'byten' && bytStep === 'takt')));
  const songBar = showBar ? html`<div className=${'mbar' + (tab === 'spela' ? ' song-bar' : '')}>
      ${tab === 'spela' ? songProg : null}
      <button className=${'play' + (playing ? ' stop' : '')} onClick=${toggle}>${playing ? I.stop : I.play}${playing ? 'Stoppa' : tab === 'spela' ? (songMode === 'ova' && loop ? 'Spela ' + loop.part.toLowerCase() : 'Spela') : tab === 'skank' ? (skMode === 'tjack' ? 'Starta tjack' : 'Starta skank') : 'Öva bytet'}</button>
      ${tab === 'spela' ? (origOn ? rateCtl : html`<${Bpm} value=${bpm} set=${setBpm} />`) : tab === 'skank' ? (skMode === 'tjack' ? html`<${Bpm} value=${tjBpm} set=${setTjBpm} min=${40} max=${110} />` : html`<${Bpm} value=${skBpm} set=${setSkBpm} min=${40} max=${110} />`) : html`<${Bpm} value=${btBpm} set=${setBtBpm} min=${40} max=${120} />`}
    </div>` : null;

  return html`<div className=${'app' + (tab === 'spela' ? ' on-spela' : '') + (focusOn && tab === 'spela' ? ' focus' : '') + (lessonAway && !lesson && !awayAll ? ' away' : '')}>
    <header className="top"><div className="wrap top-in">
      <div className="brand"><h1 className="brand-logo"><img className="logo-l" src="icons/logo.png" alt="Nylon Gitarr" width="856" height="240" /><img className="logo-d" src="icons/logo-dark.png" alt="" aria-hidden="true" width="856" height="240" /></h1></div>
      <nav className="tabs" aria-label="Huvudmeny">${[...NAV_MAIN, ['mer', 'Mer']].map(([id, l]) => navBtn(id, l, id === 'mer' ? 'nav-mer' : ''))}</nav>
      <div className="quick">
        <button className=${'chip streak' + (streak ? ' hot' : '')} onClick=${() => goTab('stat')} aria-label=${streak + (streak === 1 ? ' dag' : ' dagar') + ' i rad. Visa framsteg'} title="Framsteg">${FlameIcon}<span>${streak}</span></button>
        <button className=${'chip ico-chip' + (tab === 'stam' ? ' on' : '')} onClick=${() => goTab('stam')} aria-label="Stämmare" title="Stämmare">${TUNER_ICON}</button>
        ${muted ? html`<button className="chip warn" onClick=${() => { engine.setMuted(false); setMuted(false); }} aria-label="Slå på ljud">${I.mute}</button>` : null}
        <button className=${'chip ico-chip mob-only' + (tab === 'mer' || parentTab === 'mer' ? ' on' : '')} onClick=${() => { goTab('mer'); window.scrollTo({ top: 0 }); }} aria-label="Mer: ackordtabell, framsteg och inställningar" title="Mer"><svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
      </div>
    </div></header>
    <main className=${'wrap' + (tab === 'spela' ? ' main-song' : '')}>
      ${subBack}
      ${tab === 'vag' ? HomeTab() : tab === 'jam' ? JamTab : tab === 'ova' ? OvaTab() : tab === 'mer' ? MerTab() : tab === 'spel' ? SpelTab : tab === 'spela' ? SpelaTab : tab === 'ackord' ? AckordTab : tab === 'guide' ? GuideTab : tab === 'skank' ? SkankTab : tab === 'byten' ? BytenTab : tab === 'stat' ? StatTab() : tab === 'riff' ? RiffPage : StamTab}
      ${['skank', 'byten'].includes(tab) ? html`<p className="muted desk-only" style=${{ fontSize: 12 }}>Tryck <span className="kbd">mellanslag</span> för att starta och stoppa.</p>` : null}
      ${songBar}
    </main>
    <nav className="bottomnav" aria-label="Huvudmeny">${NAV_MAIN.map(([id, l]) => navBtn(id, l, 'bn'))}</nav>
    ${MoreSheet}
    ${LessonView}
    ${AwayBtn}
    ${playing && tab !== 'spela' ? html`<button className="fab" onClick=${toggle} aria-label="Stoppa">${I.stop}<span>Stoppa</span></button>` : null}
    <div className="toasts" aria-live="polite">${toasts.map((t) => html`<div key=${t.id} className=${'toast' + (t.big ? ' big' : '')}><span className="x">${t.x}</span><div><b>${t.t}</b>${t.s ? html`<span>${t.s}</span>` : null}</div></div>`)}</div>
    ${skinOpen ? html`<div className="scrim" onClick=${(e) => e.target === e.currentTarget && setSkinOpen(false)}>
      <div className="modal settings"><div className="row between"><h3 style=${{ fontSize: 20 }}>Inställningar</h3><button className="btn" onClick=${() => setSkinOpen(false)}>Klar</button></div>
        <button className="set-row skin-tog" aria-expanded=${skinList} onClick=${() => setSkinList(!skinList)}>
          <div><b>Färgtema</b><small>${(SKINS.find((k) => k.id === skin) || SKINS[0]).name}</small></div>
          <span className="st-r"><span className="sw">${(SKINS.find((k) => k.id === skin) || SKINS[0]).sw.map((c) => html`<i key=${c} style=${{ background: c }}></i>`)}</span><span className="chev" aria-hidden="true">${skinList ? '▴' : '▾'}</span></span></button>
        ${skinList ? html`<div className="skins">${SKINS.map((k) => html`<button key=${k.id} className="skin" aria-pressed=${skin === k.id} style=${{ background: k.bg, color: k.fg }} onClick=${() => setSkinState(k.id)}>
          <span className="sw">${k.sw.map((c) => html`<i key=${c} style=${{ background: c }}></i>`)}</span><b>${k.name}</b><small>${k.sub}</small></button>`)}</div>` : null}
        <div className="set-row"><div><b>Språk</b><small>Appen laddas om när du byter</small></div>
          <div className="seg" role="group" aria-label="Språk">${[['sv', 'Svenska'], ['en', 'English']].map(([l, n]) => html`<button key=${l} lang=${l} aria-pressed=${NG_LANG === l} onClick=${() => { if (NG_LANG !== l) ngSetLang(l); }}>${n}</button>`)}</div></div>
        <div className="set-row"><div><b>Förenklat</b><small>Av: låtarnas riktiga ackord. På: svåra ackord byts mot lättare (till exempel Em7 till Em, Cadd9 till C) och lättare grepp</small></div>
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
        <details className="set-sec snd-src"><summary><b>Ljudkällor</b></summary><small>Instrumenten är riktiga inspelningar med fria licenser:
          elbas, funkbas och kontrabas Karoryfer Samples (Swagbass, Growlybass, Meatbass, CC0) · flygel Salamander Grand Piano v3 av Alexander Holm (CC BY 3.0) ·
          elpiano jRhodes3d av Jeffrey Learman (CC BY 4.0, github.com/sfzinstruments/jlearman.jRhodes3d) · orgel och clavinet FluidR3_GM av Frank Wen (CC BY 3.0) ·
          trumpet, trombon och tenorsax Versilian Studios (VSCO 2 CE och VCSL, CC0) · nylongitarr, elgitarr, harmonium, fiol och cello tonejs-instruments av Nicholaus P. Brosowsky (CC BY 3.0) ·
          orgel renderad med setBfree (Robin Gareus m.fl.; programmet GPL-2, tonerna fria) · Wurli Wurlitzer EP200 av Greg Sullivan (CC BY 3.0) · upright Yamaha upright ur VCSL, Versilian Studios (CC0) ·
          barytonsax Karoryfer Bear Sax (CC0) · tenorsax MTG Solo Saxophones av kinwie, inspelningar MTG/UPF via Freesound (CC BY 4.0) ·
          trummor Karoryfer Big Rusty Drums (CC0) och Virtuosity Drums av Versilian Studios (CC0) · slagverk Virtuosity Drums (CC0) och Dim Cabasa av kinwie, spelad av Dimas Syah (CC BY 4.0) ·
          reservtrummor Pearl Master Studio av enoe (CC BY 3.0), AVL Drumkits av Glen MacArthur (CC BY-SA 3.0) och OLPC Berklee Sound Library (CC BY 3.0). Mer i README och LICENSER.md.</small></details>
      </div></div>` : null}
    ${modal ? html`<${NewSong} easy=${easy} onClose=${() => setModal(false)} onSave=${(s) => { const list = [...custom, s]; setCustom(list); saveCustom(list); setModal(false); pickSong(s); }} />` : null}
  </div>`;
}

/* Uppstart */
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
