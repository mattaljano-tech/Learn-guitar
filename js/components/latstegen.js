/* ---------------------------------------------------------------- Låtstegen
   Navigeringen (fyra flikar plus Mer), Idag-passet och låtvyns delar. Bygger på planen (PLAN), stepDone och weakPair;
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

/* Låtstegen: planens låtar i den ordning planen tar upp dem, med de nya greppen för den dagen */
const LADDER = (() => {
  const out = [];
  PLAN.forEach((d, i) => d.steps.forEach((st) => { if (st.k === 'song' && !out.some((x) => x.id === st.s)) out.push({ id: st.s, day: i, nya: d.steps.filter((x) => x.k === 'chord').map((x) => x.c) }); }));
  return out;
})();
function ladderOf(songs, prog) {
  const done = new Set(prog.songs || []);
  const list = LADDER.map((x) => ({ ...x, s: songs.find((o) => o.id === x.id) })).filter((x) => x.s);
  const nu = list.findIndex((x) => !done.has(x.id));
  return list.map((x, i) => ({ ...x, st: done.has(x.id) ? 'klar' : i === nu ? 'nu' : 'nasta' }));
}
const LADDER_ST = { klar: 'Klar', nu: 'Nu', nasta: 'Sedan' };
function LadderRow({ list, onPick }) {
  const ref = useRef(null);
  // den aktuella låten syns utan att man behöver scrolla i sidled
  useEffect(() => { const box = ref.current, el = box && box.querySelector('[data-nu]'); if (el) box.scrollLeft = Math.max(0, el.offsetLeft - box.offsetLeft - 16); }, [list.length]);
  return html`<ol className="ladder" ref=${ref}>${list.map((x) => html`<li key=${x.id} data-nu=${x.st === 'nu' ? '' : null}>
    <button className=${'ladder-b ' + x.st} onClick=${() => onPick(x.s)} aria-current=${x.st === 'nu' ? 'step' : null}>
      <span className="ladder-st">${x.st === 'klar' ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>` : null}${LADDER_ST[x.st]}</span>
      <b>${x.s.title}</b>
      <span className="ladder-ch">${x.nya.length && x.st !== 'klar' ? html`Nytt: <em>${x.nya.map((k) => CHORD_DB[k].name).join(', ')}</em>` : songChordNames(x.s)}</span>
    </button></li>`)}</ol>`;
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

/* Dagspasset, ca 10 minuter: värm upp med det svagaste bytet, kompet i låten långsamt, spela en del */
function dayPass(song, prog) {
  const parts = songParts(song), { a, b } = passParts(parts), tags = (prog.daily || {})[today()] || [];
  const lad = LADDER.find((x) => x.id === song.id);
  const chals = lad ? PLAN[lad.day].steps.filter((st) => st.k === 'chal') : [];
  // svagast = längst kvar till målet, bland planens byten för låten; annars ditt svagaste byte hittills; annars låtens första byte
  let pair = chals.filter((st) => !stepDone(prog, st)).sort((x, y) => (bestPair(prog, ...x.p) - x.n) - (bestPair(prog, ...y.p) - y.n))[0] || null;
  if (!pair) { const wp = weakPair(prog); if (wp) pair = { p: wp.p, n: wp.n }; }
  if (!pair) { const seq = song.form.flatMap((p) => p.bars.flat()); for (let i = 1; i < seq.length && !pair; i++) if (seq[i] !== seq[i - 1]) pair = { p: [seq[i - 1], seq[i]], n: 8 }; }
  if (!pair) pair = { p: ['Am', 'Em'], n: 8 };
  const loopDone = (pi) => tags.includes('loop:' + song.id + ':' + pi);
  return [
    { k: 'byte', p: pair.p, n: pair.n, best: bestPair(prog, ...pair.p), min: 2, done: stepDone(prog, { k: 'chal', p: pair.p, n: pair.n }) },
    { k: 'rytm', pi: a, part: parts[a].name, min: 3, done: loopDone(a) },
    a !== b ? { k: 'del', pi: b, part: parts[b].name, min: 5, done: loopDone(b) } : { k: 'hela', min: 5, done: tags.includes('song:' + song.id) },
  ];
}
const passTitle = (st) => st.k === 'byte' ? 'Värm upp: ' + CHORD_DB[st.p[0]].name + ' ⇄ ' + CHORD_DB[st.p[1]].name
  : st.k === 'rytm' ? 'Rytm: kompet i ' + st.part.toLowerCase() : st.k === 'del' ? 'Spela ' + st.part.toLowerCase() : 'Spela hela låten';
const passSub = (st, song) => st.k === 'byte' ? '1-minutsbytet, mål ' + st.n + (st.best ? ', rekord ' + st.best : '')
  : st.k === 'rytm' ? 'Långsamt, tempot höjs när det sitter' : song.title;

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
