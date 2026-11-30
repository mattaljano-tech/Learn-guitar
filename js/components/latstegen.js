/* ---------------------------------------------------------------- Låtstegen
   Navigeringen (fyra flikar plus Mer), Idag-passet, låtvyns delar och kompval. Bygger på planen (PLAN, dayItems, stepDone);
   ingen egen progressionsmotor. */

// Huvudflikarna. Undervyer hör till en förälder: den fliken markeras och vyn får en tillbaka-knapp.
const NAV_MAIN = [['vag', 'Idag'], ['spela', 'Låtar'], ['ova', 'Öva'], ['jam', 'Jamma']];
const TAB_PARENT = { byten: 'ova', skank: 'ova', riff: 'ova', spel: 'ova', ackord: 'mer', guide: 'mer', stam: 'mer', stat: 'mer' };
const TAB_NAME = { ova: 'Öva', mer: 'Mer' };
// Gamla sparade flik-id (sessionStorage ng-tab) som inte finns längre
const TAB_MIG = { bib: 'ova' };
const TAB_IDS = ['vag', 'spela', 'ova', 'jam', 'mer', ...Object.keys(TAB_PARENT)];
const tabFromStore = (v) => { const t = TAB_MIG[v] || v; return TAB_IDS.includes(t) ? t : 'vag'; };
const NAV_ICON = {
  vag: 'M5 19c3-1 3-6 7-7s4-6 7-7', spela: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  ova: 'M4 12h3l2-6 4 12 2-6h5', jam: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  mer: 'M5 12h.01M12 12h.01M19 12h.01',
};
const TUNER_ICON = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 3v7a3 3 0 0 0 6 0V3M12 13v8" /></svg>`;
const BACK_ICON = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>`;
const CHEV_ICON = html`<svg className="row-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>`;

// En lista med rader (ingen kortgrid): Öva- och Mer-sidorna
function RowList({ rows, label }) {
  return html`<ul className="rowlist" aria-label=${label}>${rows.map(([id, t, d, go]) => html`<li key=${id}>
    <button className="rowlist-b" onClick=${go}><span><b>${t}</b>${d ? html`<small>${d}</small>` : null}</span>${CHEV_ICON}</button></li>`)}</ul>`;
}

/* Låtstegen: planens låtar i den ordning planen tar upp dem, med de nya greppen för den dagen. day = dag i planen (1-baserad). */
const LADDER = (() => {
  const out = [];
  PLAN.forEach((d, i) => d.steps.forEach((st) => { if (st.k === 'song' && !out.some((x) => x.id === st.s)) out.push({ id: st.s, day: i + 1, ch: d.ch, nya: d.steps.filter((x) => x.k === 'chord').map((x) => x.c) }); }));
  return out;
})();
// Status följer planen: dagar som är klara (med stjärnor), dagen som pågår och de som kommer
function ladderOf(songs, prog, ch) {
  const cur = planDayNow(prog), list = LADDER.filter((x) => ch == null || x.ch === ch).map((x) => ({ ...x, s: songs.find((o) => o.id === x.id) })).filter((x) => x.s);
  return list.map((x) => {
    const klar = x.day <= (prog.planDay || 0), skip = ((prog.planSkip || {})[x.day] || []).includes('song:' + x.id), r = lastRate(prog, x.id);
    const moved = klar && dayMoved(prog, x.day, x.id);
    return { ...x, st: moved ? 'flytt' : klar ? 'klar' : x.day === cur ? 'nu' : 'nasta', stars: klar ? (prog.planStars || {})[x.day] || 0 : 0, skip, rate: r ? r.r : null };
  });
}
const LADDER_ST = { klar: 'Klar', nu: 'Nu', nasta: 'Sedan', flytt: 'Ej spelad än' };
const STAR = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>`;
// Tre stjärnor där de tända visar hur dagen gick (3 = allt gjort, 2 = något överhoppat eller "nästan", 1 = låten överhoppad)
const Stars = ({ n, size = 'sm' }) => html`<span className=${'stars ' + size} role="img" aria-label=${n + ' av 3 stjärnor'}>${[1, 2, 3].map((i) => html`<i key=${i} className=${i <= n ? 'on' : ''}>${STAR}</i>`)}</span>`;
function LadderRow({ list, onPick }) {
  const ref = useRef(null);
  // den aktuella låten syns utan att man behöver scrolla i sidled
  useEffect(() => { const box = ref.current, el = box && box.querySelector('[data-nu]'); if (el) box.scrollLeft = Math.max(0, el.offsetLeft - box.offsetLeft - 16); }, [list.length]);
  return html`<ol className="ladder" ref=${ref}>${list.map((x) => html`<li key=${x.id} data-nu=${x.st === 'nu' ? '' : null}>
    <button className=${'ladder-b ' + x.st} onClick=${() => onPick(x.s)} aria-current=${x.st === 'nu' ? 'step' : null}>
      <span className="ladder-st">${x.st === 'klar' ? (x.stars ? html`<${Stars} n=${x.stars} />` : html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>`) : null}${x.st === 'klar' && x.skip ? 'Hoppad' : x.st === 'klar' && x.stars ? '' : LADDER_ST[x.st]}</span>
      <b>${x.s.title}</b>
      <span className="ladder-ch">${x.nya.length && (x.st === 'nu' || x.st === 'nasta') ? html`Nytt: <em>${x.nya.map((k) => CHORD_DB[k].name).join(', ')}</em>` : songChordNames(x.s)}</span>
    </button></li>`)}</ol>`;
}
// Låtar att ta igen: där du sa "Nästan" eller "Inte än", eller hoppade över låten, minst två dagar sedan
function againList(prog, songs) {
  const td = today();
  return LADDER.filter((x) => x.day <= (prog.planDay || 0)).map((x) => {
    const r = lastRate(prog, x.id), skip = ((prog.planSkip || {})[x.day] || []).includes('song:' + x.id), s = songs.find((o) => o.id === x.id);
    const why = r && r.r !== 'ja' ? (r.r === 'nastan' ? 'Du sa Nästan' : 'Du sa Inte än') : !r && skip ? 'Du hoppade över den' : null;
    const at = r ? r.d : prog.planAt || td;
    return s && why && dayDiff(at, td) >= 2 ? { s, why, ago: dayDiff(at, td) } : null;
  }).filter(Boolean).sort((a, b) => b.ago - a.ago);
}
const songChordList = (s) => [...new Set(s.form.flatMap((p) => p.bars.flat()))];
const songChordNames = (s, max = 4) => { const l = songChordList(s).map((k) => CHORD_DB[k].name); return l.slice(0, max).join(' ') + (l.length > max ? ' …' : ''); };
const andList = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' och ' + l[l.length - 1] : l.join(''));

/* Låtens delar (Intro, Vers, Refräng …) med första takten och antal takter */
const songParts = (song) => { let n = 0; return song.form.map((p, pi) => { const o = { pi, name: p.part, from: n, n: p.bars.length }; n += p.bars.length; return o; }); };
const partAt = (parts, bar) => parts.findIndex((p) => bar >= p.from && bar < p.from + p.n);
// I passet: en lugnare del för kompet och refrängen (annars den längsta delen) att spela
function passParts(parts) {
  const R = parts.findIndex((p) => /^refr|^sista refr|chorus/i.test(p.name));
  const b = R >= 0 ? R : parts.reduce((m, p, i) => (p.n > parts[m].n ? i : m), 0);
  const v = parts.findIndex((p, i) => i !== b && /^vers/i.test(p.name));
  const a = v >= 0 ? v : parts.findIndex((p, i) => i !== b && !/intro|outro|slut|avslut/i.test(p.name));
  return { a: a >= 0 ? a : b, b };
}

/* Dagens pass: rubrik, rad under och ungefärlig tid för varje steg */
const cName = (k) => (CHORD_DB[k] ? CHORD_DB[k].name : k);
const songName = (id) => (INITIAL_SONGS.find((x) => x.id === id) || {}).title || id;
const tjInfo = (lv) => TJ_LEVELS.find((l) => l.id === lv) || TJ_LEVELS[0];
const riffInfo = (id) => RIFF_LIB.find((r) => r.id === id) || { name: id, tip: '' };
const partOf = (id) => { const s = INITIAL_SONGS.find((x) => x.id === id); if (!s) return null; const ps = songParts(s); return ps[passParts(ps).b]; };
const ITEM_MIN = { warm: 2, tune: 1, chord: 2, chal: 2, takt: 2, tj: 2, skank: 2, riff: 3, part: 4, song: 4, solo: 5 };
function itemTitle(st) {
  if (st.k === 'warm') return 'Värm upp';
  if (st.k === 'tune') return 'Stäm gitarren';
  if (st.k === 'chord') return 'Nytt grepp: ' + (st.easy && st.c === 'Bm' ? 'litet Bm' : cName(st.c));
  if (st.k === 'chal') return 'Byt ' + cName(st.p[0]) + ' ⇄ ' + cName(st.p[1]);
  if (st.k === 'takt') return 'Byt i takt: ' + cName(st.p[0]) + ' ⇄ ' + cName(st.p[1]);
  if (st.k === 'tj') return 'Rytm: ' + tjInfo(st.lv).t.toLowerCase();
  if (st.k === 'skank') return 'Reggaeskank';
  if (st.k === 'riff') return 'Riff: ' + riffInfo(st.r).name;
  if (st.k === 'part') { const pt = partOf(st.s); return 'Öva delen: ' + (pt ? pt.name.toLowerCase() : 'refrängen'); }
  if (st.k === 'song') return 'Spela hela låten';
  if (st.k === 'solo') return 'Spela en låt själv';
  return '';
}
function itemSub(st) {
  if (st.k === 'warm') return [st.c ? 'gammalt grepp: ' + cName(st.c) : null, st.p ? cName(st.p[0]) + ' ⇄ ' + cName(st.p[1]) + ', mål ' + st.n : null].filter(Boolean).join(' · ');
  if (st.k === 'tune') return 'Stämmaren lyssnar på en sträng i taget';
  if (st.k === 'chord') return 'Titta, ta greppet, appen lyssnar';
  if (st.k === 'chal') return 'Minst ' + st.n + ' byten på en minut';
  if (st.k === 'takt') return 'Mot metronomen i ' + st.bpm + ' slag per minut';
  if (st.k === 'tj') return 'Åtta takter i Tjack-vägen';
  if (st.k === 'skank') return 'Åtta takter i Skank-skolan';
  if (st.k === 'riff') return 'Ton för ton, appen lyssnar';
  if (st.k === 'part') return songName(st.s) + (st.komp ? ', ' + KOMP_NAME[st.komp].toLowerCase() : '') + (st.nocapo ? ', utan capo' : '');
  if (st.k === 'song') return songName(st.s) + (st.orig ? ' i originaltempo' : '') + (st.solo ? ' utan appens gitarr' : '') + ', och säg hur det gick';
  if (st.k === 'solo') return 'Valfri låt, utan appens gitarr';
  return '';
}

/* Idag visar passet i tre rader: värm upp, dagens nya (grepp, byten, rytm, riff) och låten */
function passGroups(items) {
  const g = [
    { key: 'warm', list: items.filter((x) => x.k === 'warm' || x.k === 'tune') },
    { key: 'new', list: items.filter((x) => !['warm', 'tune', 'part', 'song', 'solo'].includes(x.k)) },
    { key: 'song', list: items.filter((x) => x.k === 'part' || x.k === 'song' || x.k === 'solo') },
  ].filter((x) => x.list.length);
  return g.map((x) => {
    const L = x.list, ch = L.filter((s) => s.k === 'chord').map((s) => (s.easy && s.c === 'Bm' ? 'litet Bm' : cName(s.c)));
    const left = L.filter((s) => !s.st), skip = L.some((s) => s.st === 'skip'), song = L.find((s) => s.s);
    const t = x.key === 'warm' ? (L.some((s) => s.k === 'warm') ? 'Värm upp' : 'Stäm gitarren')
      : x.key === 'song' ? (song ? 'Låten: ' + songName(song.s) : 'Spela en låt själv')
      : ch.length ? 'Nytt: ' + andList(ch) : L.some((s) => s.k === 'riff') ? 'Riff: ' + andList(L.filter((s) => s.k === 'riff').map((s) => riffInfo(s.r).name))
      : L.some((s) => s.k === 'takt') ? 'Byten mot metronomen' : L.some((s) => s.k === 'skank') ? 'Byten och reggaeskank' : 'Byten';
    const sub = x.key === 'warm' ? [L.some((s) => s.k === 'tune') && L.some((s) => s.k === 'warm') ? 'stäm' : null, ...L.filter((s) => s.k === 'warm').map(itemSub)].filter(Boolean).join(' · ') || itemSub(L[0])
      : x.key === 'song' ? (song ? [L.some((s) => s.k === 'part') ? 'Öva ' + ((partOf(song.s) || {}).name || 'delen').toLowerCase() : null, 'spela hela', 'säg hur det gick'].filter(Boolean).join(', ') + (song.komp ? ' · ' + KOMP_NAME[song.komp].toLowerCase() : '') + (song.nocapo ? ' · utan capo' : '') + (song.orig ? ' · originaltempo' : '') + (song.solo ? ' · utan appens gitarr' : '') : itemSub(L[0]))
      : L.length === 1 ? itemSub(L[0]) : L.filter((s) => s.k !== 'chord').map((s) => itemTitle(s).replace(/^Rytm: /, 'rytm: ').replace(/^Byt /, 'byt ').replace(/^Riff: /, 'riff: ').replace(/^Byt i takt: /, 'i takt: ')).join(' · ');
    return { ...x, t, sub, left: left.length, n: L.length, skip, min: left.reduce((a, s) => a + (ITEM_MIN[s.k] || 2), 0), first: items.indexOf(left[0] || L[0]) };
  });
}

/* Kompet i låtvyn: originalet (standard), lätta komp för de första dagarna och plockmönster för nylon.
   Plocksymboler: p = tummen på basen, q = tummen på nästa bassträng, i/m/a = G-, B- och e-strängen,
   n = tummen och a samtidigt, f = i, m och a samtidigt (nyp). */
const KOMP_NAME = { orig: 'Originalet', ner: 'Bara ner', nu: 'Ner och upp', nyp: 'Tumme och nyp', arp: 'Plock p-i-m-a', travis: 'Växelbas' };
const KOMP_PRE = {
  ner: { 4: ['D', '-', 'D', '-', 'D', '-', 'D', '-'], 3: ['D', '-', 'D', '-', 'D', '-'] },
  nu: { 4: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'], 3: ['D', 'U', 'D', 'U', 'D', 'U'] },
  nyp: { 4: ['p', '-', 'f', '-', 'q', '-', 'f', '-'], 3: ['p', '-', 'f', '-', 'f', '-'] },
  arp: { 4: ['p', 'i', 'm', 'a', 'q', 'i', 'm', 'a'], 3: ['p', 'i', 'm', 'a', 'm', 'i'] },
  travis: { 4: ['n', 'm', 'q', 'i', 'p', 'm', 'q', 'i'], 3: ['n', 'm', 'q', 'i', 'q', 'm'] },
};
const KOMP_PICK = { nyp: 1, arp: 1, travis: 1 };
const kompPattern = (k, meter) => (KOMP_PRE[k] ? KOMP_PRE[k][meter === 3 ? 3 : 4] : null);

/* Tidslinjen över låtens delar: tryck på en del för att loopa den */
function PartLine({ parts, now, sel, onPick }) {
  const total = parts.reduce((s, p) => s + p.n, 0) || 1;
  return html`<div className="partline" role="group" aria-label="Låtens delar, tryck för att loopa">
    ${parts.map((p) => html`<button key=${p.pi} className=${'pl-part' + (p.pi === now ? ' now' : '')} aria-pressed=${p.pi === sel}
      style=${{ flexGrow: p.n, flexBasis: Math.max(44, (p.n / total) * 100) + 'px' }} onClick=${() => onPick(p.pi)} title=${p.name + ', ' + p.n + ' takter'}>
      <i aria-hidden="true"></i><span>${p.name}${p.pi === sel ? html` <span aria-hidden="true">⟲</span>` : null}</span></button>`)}
  </div>`;
}

/* Nästa ackordbyte: vilket ackord och om hur många slag (åttondelar räknas till hela slag) */
function nextChange(bars, bar, step, spb) {
  const n = bars.length; if (!n) return null;
  const at = (k) => { const b = bars[(bar + Math.floor(k / spb)) % n]; return b ? chordAt(b, Math.floor((k % spb) * 8 / spb)) : null; };
  const cur = at(Math.max(0, step));
  for (let k = Math.max(0, step) + 1; k <= Math.max(0, step) + n * spb; k++) { const c = at(k); if (c && c !== cur) return { chord: c, beats: Math.max(1, Math.ceil((k - Math.max(0, step)) / 2)) }; }
  return null;
}

/* Ackordlinjen: takterna i delen som spelas (eller loopen), en rad i taget. Tryck på en takt för att börja där. */
function BarLine({ bars, from, n, cur, start, off = 0, onPick }) {
  const list = bars.slice(from, from + n);
  return html`<ol className="barline" aria-label="Ackorden takt för takt">${list.map((b, j) => { const i = from + j, cc = barChords(b);
    return html`<li key=${i}><button className=${'bl-bar' + (i === cur ? ' cur' : '') + (cur < 0 && i === start ? ' start' : '')} aria-current=${i === cur ? 'true' : null} onClick=${() => onPick(i, cc[0])}>
      <b>${cc.map((k) => CHORD_DB[k].name).join(' ')}</b><small>${i + 1 + off}</small></button></li>`; })}</ol>`;
}

/* ---------------------------------------------------------------- kompkartan
   Hela delens komp på en gång: varje rad är ett slagmönster med takternas ackord ovanför, nuvarande takt och slag markerade.
   Takter med samma mönster blir en rad med ×N. Går mönstret över flera takter (Wonderwall, La Bamba) blir det en rad per takt
   i mönstret, med de takter som använder den. Visningen följer bara låtens eget gitarrkomp (bars[i].pat eller song.pattern):
   bandets variationstakter och fills (groove-engine.js) påverkar aldrig det du ser. */
const patKey = (p) => p.join('');
// raderna i kartan: [{ pat, at: [takter i delen], reps }], cycle = hur många takter mönstret går över (1 = samma varje takt)
function kompRows(pats) {
  const n = pats.length; if (!n) return { rows: [], cycle: 1 };
  for (let L = 1; L <= Math.min(8, Math.floor(n / 2)); L++) {
    if (!pats.every((p, i) => patKey(p) === patKey(pats[i % L]))) continue;
    if (L === 1) return { rows: [{ pat: pats[0], at: pats.map((p, i) => i), reps: n }], cycle: 1 };
    // takter i mönstret som är lika slås ihop (Lärarens variant: takt 1 och 2 är samma)
    const rows = [];
    for (let j = 0; j < L; j++) { const at = pats.map((p, i) => i).filter((i) => i % L === j), r = rows.find((x) => patKey(x.pat) === patKey(pats[j]));
      if (r) { r.at = [...r.at, ...at].sort((x, y) => x - y); r.pos.push(j + 1); } else rows.push({ pat: pats[j], at, pos: [j + 1] }); }
    return { rows, cycle: L, reps: Math.ceil(n / L) };
  }
  // inget mönster som upprepas: en rad per följd av lika takter
  const rows = []; pats.forEach((p, i) => { const r = rows[rows.length - 1]; if (r && patKey(r.pat) === patKey(p)) { r.at.push(i); r.reps++; } else rows.push({ pat: p, at: [i], reps: 1 }); });
  return { rows, cycle: 1 };
}
// en delens mönster i kort form (för listan): rader i kortformen, en per takt i mönstret
const kompCycle = (pats) => { const k = kompRows(pats); return k.cycle > 1 ? pats.slice(0, k.cycle) : k.rows.map((r) => r.pat); };
const KOMP_SYM = { D: '↓', U: '↑', X: '×', '-': '·', p: 'p', q: 'p', i: 'i', m: 'm', a: 'a', n: 'p+a', f: 'nyp' };
const KOMP_WORD = { D: 'ner', U: 'upp', X: 'tjack', '-': 'paus', p: 'tumme', q: 'tumme', i: 'i', m: 'm', a: 'a', n: 'tumme och a', f: 'nyp' };
// ett mönster som slag: ['↓·', '↓↑', '·↑', '↓↑'] (ett slag utan anslag blir –)
function patBeats(pat, meter = 4) {
  const per = Math.max(1, Math.round(pat.length / meter)), out = [];
  for (let i = 0; i < pat.length; i += per) { const g = pat.slice(i, i + per); out.push(g.every((d) => d === '-') ? '–' : g.map((d) => KOMP_SYM[d] || '·').join(g.some((d) => (KOMP_SYM[d] || '').length > 1) ? ' ' : '')); }
  return out;
}
const patWords = (pat) => pat.map((d) => KOMP_WORD[d] || 'paus').join(', ');
function KompMini({ pats, meter }) {
  return html`<span className="km-mini" aria-label=${pats.map(patWords).join('; sedan ')}>${pats.map((p, k) => html`<span key=${k} className="km-mini-bar" aria-hidden="true">${patBeats(p, meter).map((b, j) => html`<i key=${j} className=${b === '–' ? 'r' : null}>${b}</i>`)}</span>`)}</span>`;
}

/* Kartan i låtvyn: delens takter (eller loopen). cur/start = takt i bars, step/half = slaget som spelas nu. */
function KompMap({ bars, from, n, title, pattern, accents, meter, cur, start, step, half, count, legend, onPick }) {
  const pats = Array.from({ length: n }, (x, j) => (bars[from + j] && bars[from + j].pat) || pattern);
  const { rows, cycle, reps } = kompRows(pats);
  const curJ = cur >= from && cur < from + n ? cur - from : -1, startJ = curJ < 0 && start >= from && start < from + n ? start - from : -1;
  const actJ = curJ >= 0 ? curJ : startJ, nextJ = curJ >= 0 && curJ + 1 < n ? curJ + 1 : -1;
  const name = (j) => barChords(bars[from + j]).map((k) => CHORD_DB[k].name).join(' ');
  return html`<div className="kmap">
    <p className="km-head"><b>${title}</b><span className="km-where">${curJ >= 0 ? 'Takt ' + (curJ + 1) + ' av ' + n : n + (n === 1 ? ' takt' : ' takter')}</span>
      ${cycle > 1 ? html`<span className="km-cyc"><span>mönstret går över</span> <span>${cycle + ' takter'}</span><b className="km-x">${'×' + reps}</b></span>` : null}</p>
    <div className="km-rows">${rows.map((r, ri) => { const on = r.at.includes(actJ), lab = legend ? legend(r.pat) : null;
      return html`<div key=${ri} className=${'km-row' + (on ? ' on' : '')}>
        <div className="km-bars">
          ${lab || cycle > 1 ? html`<span className="km-pos">${lab || 'Takt ' + r.pos.join(' och ')}</span>` : null}
          ${r.at.map((j) => html`<button key=${j} type="button" className=${'km-bar' + (j === curJ ? ' cur' : '') + (j === startJ ? ' start' : '') + (j === nextJ ? ' next' : '')}
            aria-current=${j === curJ ? 'true' : null} title=${'Takt ' + (j + 1) + ', börja här'} onClick=${() => onPick(from + j, barChords(bars[from + j])[0])}>${name(j)}</button>`)}
          ${cycle === 1 && r.reps > 1 ? html`<b className="km-x">${'×' + r.reps}</b>` : null}
        </div>
        <${BeatStrip} pattern=${r.pat} accents=${accents} cur=${on && curJ >= 0 ? step : -1} half=${half} count=${on ? count : null} />
      </div>`; })}</div>
  </div>`;
}

/* "Kompet i låten": låtens olika mönster och var de används. Tryck på en rad = loopa den delen (Öva delen). */
function KompList({ allBars, parts, pattern, meter, open, onToggle, sel, now, onPick }) {
  const seen = new Map(), rows = [];
  parts.forEach((p) => {
    if (rows.some((r) => r.name === p.name)) return;
    const cyc = kompCycle(allBars.slice(p.from, p.from + p.n).map((b) => b.pat || pattern)), key = cyc.map(patKey).join('|');
    const e = partEnergy(p.name), same = seen.get(key);
    if (!seen.has(key)) seen.set(key, p.name);
    rows.push({ name: p.name, pi: p.pi, cyc, same, feel: e > 1 ? 'kraftigare' : e < 0.88 ? 'mjukare' : null });
  });
  const kinds = seen.size;
  return html`<div className=${'klist' + (open ? ' open' : '')}>
    <button type="button" className="kl-sum" aria-expanded=${open} onClick=${onToggle}>
      <span className="kl-t">Kompet i låten</span>
      <span className="kl-n">${kinds === 1 ? 'samma komp i hela låten' : html`${kinds} <span>olika mönster</span>`}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
    ${open ? html`<ul className="kl-rows" aria-label="Tryck på en del för att loopa den">${rows.map((r) => html`<li key=${r.pi}>
      <button type="button" className=${'kl-row' + (parts.some((p) => p.name === r.name && p.pi === now) ? ' now' : '')} aria-pressed=${parts.some((p) => p.name === r.name && p.pi === sel)} onClick=${() => onPick(r.pi)}>
        <span className="kl-name">${r.name}</span>
        <span className="kl-pat">${r.same ? html`<span className="kl-same"><span>samma som</span> <span>${r.same}</span></span>` : html`<${KompMini} pats=${r.cyc} meter=${meter} />`}
          ${r.feel ? html`<span className="kl-feel">${r.same ? ', ' : ' · '}<span>${r.feel}</span></span>` : null}</span>
      </button></li>`)}</ul>` : null}
  </div>`;
}
