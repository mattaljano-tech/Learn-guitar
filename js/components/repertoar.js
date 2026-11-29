/* Min repertoar: dina låtar med status (Kan den, Nästan, Övar på, Vill lära mig) och förslag på låtar du har greppen till,
   samt kurvan för ackordbyten per minut. Statusen räknas fram ur sparad data och kan sättas för hand (prog.repSet). */
const REP_ST = [['kan', 'Kan den'], ['nastan', 'Nästan'], ['ovar', 'Övar på'], ['vill', 'Vill lära mig']];
const REP_NAME = Object.fromEntries(REP_ST);
const repDay = (d) => new Date(d + 'T12:00');
const repAgo = (d) => { const n = Math.round((repDay(today()) - repDay(d)) / 864e5); return n <= 0 ? 'idag' : n === 1 ? 'igår' : n + ' dagar sedan'; };
const repShort = (d) => { const x = repDay(d); return x.getDate() + '/' + (x.getMonth() + 1); };

// Allt som är känt om en låt: senast spelad, antal gånger, bästa tempo, senaste "Gick det?" och statusen
function repInfo(n, s, planIdx) {
  const id = s.id, rate = (n.rate || {})[id] || [], tempo = (n.tempo || {})[id] || [], plays = (n.plays || {})[id] || 0;
  const tagDays = Object.entries(n.daily || {}).filter(([, t]) => (t || []).includes('song:' + id)).map(([d]) => d);
  const dates = [...rate.map((r) => r.d), ...tempo.map((e) => e.d), ...tagDays].filter(Boolean).sort();
  const last = dates[dates.length - 1] || '';
  const times = Math.max(plays, tempo.length, rate.length, tagDays.length);
  const bpm = tempo.reduce((m, e) => Math.max(m, e.bpm || 0), 0) || rate.reduce((m, r) => Math.max(m, r.pct ? Math.round((s.bpm * r.pct) / 100) : 0), 0);
  const played = times > 0 || (n.songs || []).includes(id) || ((n.ladder || {})[id] || 0) > 0;
  const lr = rate[rate.length - 1];
  let auto = lr ? (lr.r === 'ja' ? 'kan' : lr.r === 'nastan' ? 'nastan' : 'ovar') : played ? 'ovar' : '';
  const pd = planIdx[id], cur = planDayNow(n);
  if (!auto && pd != null && pd === cur) auto = 'ovar';
  else if (!auto && pd != null && pd > cur && pd <= cur + 4) auto = 'vill';
  // en status satt för hand gäller tills du svarar på "Gick det?" en senare dag
  const man = (n.repSet || {})[id];
  const manOk = man && REP_NAME[man.s] && !(lr && lr.d > (man.d || ''));
  return { s, last, times, bpm, auto, st: manOk ? man.s : auto, man: !!manOk };
}
function repAll(n, songs, known, easy) {
  const planIdx = {}; PLAN.forEach((d, i) => (d.steps || []).forEach((st) => { if (st.k === 'song' && planIdx[st.s] == null) planIdx[st.s] = i + 1; }));
  const out = songs.map((s) => repInfo(n, s, planIdx));
  const LV = ['Superlätt', 'Lätt', 'Medel', 'Nästa steg', 'Utmaning'], lv = (x) => { const i = LV.indexOf(x.s.level); return i < 0 ? 9 : i; };
  const sug = out.filter((x) => !x.st && canPlaySong(x.s, known, easy)).sort((a, b) => lv(a) - lv(b) || a.s.title.localeCompare(b.s.title, 'sv'));
  return { rows: out.filter((x) => x.st), sug };
}
const repCount = (rows) => Object.fromEntries(REP_ST.map(([k]) => [k, rows.filter((x) => x.st === k).length]));

// 1-minutsbytena per dag och par: nya resultat (n.chg) och äldre dagstaggar (chal:A-B:antal)
const chgKey = (p) => String(p).split('-').filter((c) => CHORD_DB[c]).sort().join('-');
const chgName = (k) => k.split('-').map((c) => CHORD_DB[c].name).join(' ⇄ ');
function chgDays(n) {
  const m = {}; // m[par][dag] = bästa
  const put = (p, d, v) => { const k = chgKey(p); if (!k || k.split('-').length < 2 || !(v > 0) || !d) return; (m[k] = m[k] || {})[d] = Math.max(m[k][d] || 0, v); };
  (Array.isArray(n.chg) ? n.chg : []).forEach((e) => e && put(e.p, e.d, +e.n));
  Object.entries(n.daily || {}).forEach(([d, t]) => (t || []).forEach((x) => { const r = /^chal:(.+):(\d+)$/.exec(x); if (r) put(r[1], d, +r[2]); }));
  return m;
}
function chgSeries(m, key) {
  const per = {};
  Object.entries(m).forEach(([k, days]) => { if (key !== 'alla' && k !== key) return; Object.entries(days).forEach(([d, v]) => { per[d] = Math.max(per[d] || 0, v); }); });
  return Object.entries(per).map(([d, v]) => ({ d, v })).sort((a, b) => (a.d < b.d ? -1 : 1));
}
// Kort rad om utvecklingen: senaste veckans bästa mot det bästa innan, per par
function chgTrend(m, key) {
  const cut = dayShift(today(), -7), diffs = []; let lastAny = null;
  Object.entries(m).forEach(([k, days]) => {
    if (key !== 'alla' && k !== key) return;
    const e = Object.entries(days), now = e.filter(([d]) => d > cut).map(([, v]) => v), before = e.filter(([d]) => d <= cut).map(([, v]) => v);
    if (now.length && before.length) diffs.push(Math.max(...now) - Math.max(...before));
    e.forEach(([d, v]) => { if (!lastAny || d > lastAny.d) lastAny = { d, v }; });
  });
  if (!lastAny) return '';
  if (lastAny.d <= cut) return 'Ingen mätning senaste veckan. Senast ' + lastAny.v + ' byten/min den ' + repShort(lastAny.d) + '.';
  if (!diffs.length) return 'Första veckan med mätningar. Fortsätt, så syns utvecklingen här.';
  const avg = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
  return avg > 0 ? '+' + avg + ' byten/min senaste veckan' : avg < 0 ? avg + ' byten/min senaste veckan. Det går upp och ner, det är normalt.' : 'Samma nivå som veckan innan.';
}

function ChgChart({ pts }) {
  const box = useRef(null);
  const [w, setW] = useState(360);
  const [hot, setHot] = useState(-1);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const upd = () => setW(Math.max(220, Math.round(el.getBoundingClientRect().width)));
    upd(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(upd) : null; if (ro) ro.observe(el);
    return () => ro && ro.disconnect();
  }, []);
  useEffect(() => setHot(-1), [pts]);
  const H = w < 520 ? 168 : 196, L = 30, R = 30, T = 18, B = 26;
  const first = pts.length ? pts[0].d : today(), from = first < dayShift(today(), -56) ? dayShift(today(), -56) : first;
  const span = Math.max(6, Math.round((repDay(today()) - repDay(from)) / 864e5));
  const vis = pts.filter((p) => p.d >= from);
  const top = Math.max(10, Math.ceil(Math.max(0, ...vis.map((p) => p.v)) / 5) * 5);
  const x = (d) => L + ((repDay(d) - repDay(from)) / 864e5 / span) * (w - L - R);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const grid = [0, Math.round(top / 2), top];
  const path = vis.map((p, i) => (i ? 'L' : 'M') + x(p.d).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  const lastI = vis.length - 1, show = hot >= 0 ? hot : lastI, sp = vis[show];
  const lab = sp ? (hot >= 0 ? repShort(sp.d) + ': ' : '') + sp.v + ' byten/min' : '';
  const lx = sp ? Math.min(w - 4, Math.max(L, x(sp.d))) : 0;
  return html`<div className="chg-chart" ref=${box}>
    <svg width=${w} height=${H} viewBox=${'0 0 ' + w + ' ' + H} role="img" aria-label=${vis.length ? 'Ackordbyten per minut, ' + vis.length + ' dagar med mätningar, senast ' + vis[lastI].v + ' byten per minut' : 'Inga mätningar än'}
      onMouseLeave=${() => setHot(-1)}>
      ${grid.map((g) => html`<g key=${'g' + g}><line x1=${L} x2=${w - R} y1=${y(g)} y2=${y(g)} className="chg-grid" /><text x=${L - 8} y=${y(g) + 4} textAnchor="end" className="chg-ax">${g}</text></g>`)}
      <text x=${L} y=${H - 6} className="chg-ax">${repShort(from)}</text>
      <text x=${w - R} y=${H - 6} textAnchor="end" className="chg-ax">idag</text>
      ${vis.length > 1 ? html`<path d=${path} className="chg-line" />` : null}
      ${vis.map((p, i) => html`<circle key=${p.d} cx=${x(p.d)} cy=${y(p.v)} r=${i === show ? 5 : 4} className=${'chg-dot' + (i === show ? ' on' : '')} />`)}
      ${vis.map((p, i) => html`<circle key=${'h' + p.d} cx=${x(p.d)} cy=${y(p.v)} r="16" className="chg-hit" onMouseEnter=${() => setHot(i)} onClick=${() => setHot(hot === i ? -1 : i)}><title>${repShort(p.d) + ': ' + p.v + ' byten/min'}</title></circle>`)}
      ${sp ? html`<text x=${lx} y=${Math.max(13, y(sp.v) - 10)} textAnchor=${lx > w - 90 ? 'end' : lx < L + 50 ? 'start' : 'middle'} className="chg-lab">${lab}</text>` : null}
    </svg></div>`;
}

// Kurvan med bästa per par. Tryck på ett par för att se bara det paret.
function ChgCurve({ prog, onGo, limit = 8 }) {
  const m = useMemo(() => chgDays(prog), [prog.chg, prog.daily]);
  // kurvan visar först paret du mätt flest dagar (en lugn linje), "Alla par" visar dagens bästa oavsett par
  const [key, setKey] = useState(null);
  const best = {};
  Object.entries(prog.best || {}).forEach(([k, v]) => { const kk = chgKey(k); if (kk.split('-').length >= 2) best[kk] = Math.max(best[kk] || 0, v); });
  Object.entries(m).forEach(([k, days]) => { best[k] = Math.max(best[k] || 0, ...Object.values(days)); });
  const pairs = Object.entries(best).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const most = Object.entries(m).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length)[0];
  const k2 = key && (key === 'alla' || best[key]) ? key : most ? most[0] : 'alla';
  const pts = chgSeries(m, k2), trend = chgTrend(m, k2);
  if (!pairs.length) return html`<div className="chg"><p className="muted chg-empty">Gör 1-minutsbytet under Öva, Ackordbyten. Varje minut ritas in här, så ser du hur bytena går fortare.</p>
    ${onGo ? html`<button type="button" className="chip" onClick=${onGo}>Till Ackordbyten</button>` : null}</div>`;
  return html`<div className="chg">
    <p className="chg-trend"><b>${trend || 'Bästa: ' + pairs[0][1] + ' byten/min'}</b><span>${k2 === 'alla' ? 'Bästa per dag, alla par' : chgName(k2)}</span></p>
    ${pts.length ? html`<${ChgChart} pts=${pts} />` : html`<p className="muted chg-empty">Rekordet är från innan appen började spara datum. Nästa minut du gör ritas in här.</p>`}
    <ul className="chg-pairs">
      ${pairs.length > 1 ? html`<li><button type="button" aria-pressed=${k2 === 'alla'} onClick=${() => setKey('alla')}><span>Alla par</span><b>${pairs[0][1]}</b></button></li>` : null}
      ${pairs.slice(0, limit).map(([k, v]) => html`<li key=${k}><button type="button" aria-pressed=${k2 === k} onClick=${() => setKey(k)}><span>${chgName(k)}</span><b>${v}</b></button></li>`)}
    </ul>
    <small className="muted">Bästa antal byten på en minut per ackordpar. Tryck på ett par för att se bara det.</small>
  </div>`;
}

function Repertoar({ prog, songs, known, easy, onOpen, onSet, onByten }) {
  const { rows, sug } = useMemo(() => repAll(prog, songs, known, easy), [prog, songs, known, easy]);
  const [edit, setEdit] = useState(null);
  const [allSug, setAllSug] = useState(false);
  const c = repCount(rows);
  const byLast = (a, b) => (b.last || '').localeCompare(a.last || '') || a.s.title.localeCompare(b.s.title, 'sv');
  const meta = (x) => [x.last ? 'senast ' + repAgo(x.last) : null, x.times ? x.times + (x.times === 1 ? ' gång' : ' gånger') : null, x.bpm ? 'bäst ' + x.bpm + ' BPM' : null].filter(Boolean).join(' · ');
  const row = (x) => html`<div key=${x.s.id} className="lib-row rep-row">
    <div className="rep-line">
      <button className="lib-hit" onClick=${() => onOpen(x.s)}><span className="lib-tx"><b>${x.s.title}</b><small>${x.s.artist}</small>${meta(x) ? html`<small className="rep-meta">${meta(x)}</small>` : null}</span></button>
      ${x.st ? html`<button type="button" className=${'rep-st st-' + x.st} aria-expanded=${edit === x.s.id} onClick=${() => setEdit(edit === x.s.id ? null : x.s.id)}
          aria-label=${'Status för ' + x.s.title + ': ' + REP_NAME[x.st] + '. Ändra'}>${REP_NAME[x.st]}</button>`
        : html`<button type="button" className="rep-st st-add" onClick=${() => onSet(x.s.id, 'vill')} aria-label=${'Lägg till ' + x.s.title + ' som Vill lära mig'}>+ Vill lära mig</button>`}
    </div>
    ${edit === x.s.id ? html`<div className="rep-pick" role="group" aria-label=${'Välj status för ' + x.s.title}>
      ${REP_ST.map(([k, l]) => html`<button key=${k} type="button" aria-pressed=${x.st === k} onClick=${() => { onSet(x.s.id, k); setEdit(null); }}>${l}</button>`)}
      ${x.man ? html`<button type="button" className="rep-auto" onClick=${() => { onSet(x.s.id, ''); setEdit(null); }}>${x.auto ? 'Automatiskt' : 'Ta bort'}</button>` : null}
    </div>` : null}
  </div>`;
  const sugShown = allSug ? sug : sug.slice(0, 5);
  return html`<div className="rep">
    <p className="rep-sum">${rows.length ? [c.kan ? [c.kan, c.kan === 1 ? 'låt du kan' : 'låtar du kan'] : null, c.nastan ? [c.nastan, 'nästan'] : null, c.ovar + c.vill ? [c.ovar + c.vill, c.kan || c.nastan ? 'på gång' : c.ovar + c.vill === 1 ? 'låt på gång' : 'låtar på gång'] : null]
        .filter(Boolean).map(([v, t], i) => html`<span key=${t} className="rep-sum-i">${i ? html`<span className="rep-dot">·</span>` : null}<b>${v}</b> ${t}</span>`)
      : 'Här samlas låtarna du spelar. Efter en låt svarar du på "Gick det?", så hamnar den här av sig själv.'}</p>
    ${REP_ST.map(([k, l]) => { const list = rows.filter((x) => x.st === k).sort(byLast); return list.length ? html`<div key=${k}>
      <div className=${'lib-h' + (k === 'kan' ? ' ok' : '')}>${l} (${list.length})</div><div className="lib-sec">${list.map(row)}</div></div>` : null; })}
    ${sug.length ? html`<div><div className="lib-h">Du har greppen till (${sug.length})</div><div className="lib-sec">${sugShown.map(row)}</div>
      ${sug.length > 5 ? html`<button type="button" className="rep-more" onClick=${() => setAllSug(!allSug)}>${allSug ? 'Visa färre' : 'Visa alla ' + sug.length}</button>` : null}</div>` : null}
    <div className="band-div" aria-hidden="true"></div>
    <h3 className="rep-h">Ackordbyten per minut</h3>
    <${ChgCurve} prog=${prog} onGo=${onByten} />
  </div>`;
}

// Sammanfattningen på Framsteg
function RepSummary({ prog, songs, known, easy, onOpen }) {
  const { rows } = useMemo(() => repAll(prog, songs, known, easy), [prog, songs, known, easy]);
  const c = repCount(rows), kan = rows.filter((x) => x.st === 'kan').sort((a, b) => (b.last || '').localeCompare(a.last || ''));
  return html`<div className="rep-mini">
    ${rows.length ? html`<b className="rep-mini-n">${REP_ST.filter(([k]) => c[k]).map(([k, l], i) => html`<span key=${k}>${i ? ' · ' : ''}${c[k]} ${l.toLowerCase()}</span>`)}</b>` : html`<b>Inga låtar än</b>`}
    ${kan.length ? html`<small className="muted">${kan.slice(0, 4).map((x) => x.s.title).join(', ')}${kan.length > 4 ? ' och ' + (kan.length - 4) + ' till' : ''}</small>` : html`<small className="muted">Svara på "Gick det?" efter en låt, så räknas den hit.</small>`}
    <button type="button" className="chip" onClick=${onOpen}>Öppna Min repertoar</button>
  </div>`;
}
