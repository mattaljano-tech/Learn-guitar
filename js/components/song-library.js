// Låtbiblioteket: sök, filter och "vad kan jag spela nu?". Ersätter den gamla rutnätslistan.
const LIB_CHIPS = [['alla', 'Alla'], ['kan', 'Kan spela'], ['sv', 'Svenska'], ['klass', 'Klassiker'], ['nya', '90-tal och framåt'], ['reggae', 'Reggae'], ['komp', 'Samma komp'], ['bas', 'Nybörjare'], ['egna', 'Egna']];
const LIB_COL = { 'Svenska favoriter': '#4b6478', 'Gamla sköna klassiker': '#9a3f2a', 'Från 90-talet och framåt': '#b5652e', 'Mer reggae': '#2e7d5b', Egna: '#6b4fa0' };
const libInit = (t) => { const w = String(t).replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/); return (((w[0] || '')[0] || '') + ((w[1] || '')[0] || (w[0] || '')[1] || '')).toUpperCase(); };
// "Kan spela": samma räkning överallt (Idag, biblioteket). Ett ackord räknas som känt om du tagit det rätt,
// eller om dess förenklade grepp är känt. Med Förenklat på räknas låtens förenklade ackord.
const songMissing = (s, known, easy) => [...new Set(s.form.flatMap((p) => p.bars.flat()).map((k) => (easy ? simpler(k) : k)))].filter((k) => !known.has(k) && !known.has(simpler(k)));
// Låtens komp som nyckel: samma slagmönster (och takt) ger samma grupp under "Samma komp"
const songKomp = (s) => { const pats = s.barPats && s.barPats.length ? kompCycle(s.barPats) : [s.pattern || []]; return { pats, key: (s.meter || 4) + ':' + pats.map((p) => p.join('')).join('|') }; };
const canPlaySong = (s, known, easy) => known.size >= 2 && !songMissing(s, known, easy).length;
function SongLibrary({ songs, cur, known, easy, onPick, onResume, onDel }) {
  const [q, setQ] = useState('');
  const [chip, setChipS] = useState(() => { try { return localStorage.getItem('ng-lib-chip') || 'alla'; } catch (e) { return 'alla'; } });
  const setChip = (c) => { setChipS(c); try { localStorage.setItem('ng-lib-chip', c); } catch (e) {} };
  const chordsOf = (s) => [...new Set(s.form.flatMap((p) => p.bars.flat()).map((k) => (easy ? simpler(k) : k)))];
  const info = useMemo(() => songs.map((s) => ({ s, ch: chordsOf(s), miss: songMissing(s, known, easy), tier: TIER_OF(s), komp: songKomp(s) })), [songs, known, easy]);
  const learned = known.size >= 2;
  const inChip = (x) => chip === 'alla' ? true : chip === 'kan' ? learned && !x.miss.length : chip === 'sv' ? x.tier === 'Svenska favoriter' : chip === 'klass' ? x.tier === 'Gamla sköna klassiker'
    : chip === 'nya' ? x.tier === 'Från 90-talet och framåt' : chip === 'reggae' ? x.s.feel === 'reggae' : chip === 'bas' ? ['Kom igång', 'Nästa steg', 'Utmaning'].includes(x.tier) : chip === 'egna' ? !!x.s.custom : true;
  const nq = q.trim().toLowerCase();
  const hit = (x) => !nq || (x.s.title + ' ' + x.s.artist).toLowerCase().includes(nq);
  const byTitle = (a, b) => a.s.title.localeCompare(b.s.title, 'sv');
  const LV = ['Superlätt', 'Lätt', 'Medel', 'Nästa steg', 'Utmaning'], lvI = (x) => { const i = LV.indexOf(x.s.level); return i < 0 ? 9 : i; };
  const byLevel = (a, b) => lvI(a) - lvI(b) || byTitle(a, b);
  const row = (x) => { const s = x.s, col = LIB_COL[x.tier] || '#7a5a2e';
    return html`<div key=${s.id} className=${'lib-row' + (s.id === cur.id ? ' sel' : '')}>
      <button className="lib-hit" onClick=${() => onPick(s)}>
        <span className="lib-cv" style=${{ background: col }} aria-hidden="true">${libInit(s.title)}</span>
        <span className="lib-tx"><b>${s.title}</b><small>${s.artist} · ${s.level}${s.meter === 3 ? ' · 3/4' : ''}${chip === 'komp' ? ' · ' + s.bpm + ' BPM' : ''}</small></span>
        ${learned && !x.miss.length ? html`<span className="lib-ok">Kan spela ✓</span>` : learned && x.miss.length === 1 ? html`<span className="lib-new">+ ${CHORD_DB[x.miss[0]].name}</span>`
          : html`<span className="lib-ch">${x.ch.slice(0, 4).map((k) => CHORD_DB[k].name).join(' ')}${x.ch.length > 4 ? ' …' : ''}</span>`}
      </button>
      ${s.custom ? html`<button className="del" title="Ta bort låten" aria-label=${'Ta bort ' + s.title} onClick=${() => onDel(s)}>×</button>` : null}
    </div>`; };
  const list = info.filter((x) => inChip(x) && hit(x));
  const flat = nq || (chip !== 'alla' && chip !== 'komp');
  // Samma komp: låtarna i grupper efter slagmönster, den valda låtens komp först, sedan de största grupperna; lugnast tempo först i varje grupp
  const kompGroups = chip !== 'komp' ? [] : (() => {
    const m = new Map(); info.forEach((x) => { if (!m.has(x.komp.key)) m.set(x.komp.key, []); m.get(x.komp.key).push(x); });
    const curKey = songKomp(cur).key, gs = [...m.values()].filter((g) => g.length > 1 || g[0].komp.key === curKey);
    return gs.sort((a, b) => (b[0].komp.key === curKey) - (a[0].komp.key === curKey) || b.length - a.length)
      .map((g) => ({ cur: g[0].komp.key === curKey, x0: g[0], list: g.filter(hit).sort((a, b) => a.s.bpm - b.s.bpm || byTitle(a, b)) }));
  })();
  const canNow = info.filter((x) => learned && !x.miss.length).sort(byTitle), oneMore = info.filter((x) => learned && x.miss.length === 1).sort(byTitle);
  const tiers = [...new Set(info.map((x) => x.tier))];
  return html`<div className="lib">
    <label className="lib-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input type="search" placeholder="Sök låt eller artist" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Sök låt eller artist" />
      ${q ? html`<button type="button" className="lib-clr" onClick=${() => setQ('')} aria-label="Rensa sökningen">×</button>` : null}</label>
    <div className="lib-chips" role="group" aria-label="Filter">${LIB_CHIPS.filter(([k]) => k !== 'kan' || learned).filter(([k]) => k !== 'egna' || info.some((x) => x.s.custom)).map(([k, l]) => html`<button key=${k} type="button" aria-pressed=${chip === k} onClick=${() => setChip(k)}>${l}${k === 'alla' ? ' ' + songs.length : ''}</button>`)}</div>
    ${!flat ? html`<button type="button" className="lib-resume" onClick=${onResume}><span className="lib-cv" style=${{ background: 'var(--ember)', color: 'var(--ember-ink)' }} aria-hidden="true">▶</span><span className="lib-tx"><b>Fortsätt: ${cur.title}</b><small>${cur.artist}</small></span></button>` : null}
    ${chip === 'komp' ? html`<p className="muted lib-komp-note">Låtar med samma slagmönster. Välj en låt först, så hamnar dess komp överst. Lugnast tempo först.</p>
      ${kompGroups.filter((g) => g.list.length).map((g) => html`<div key=${g.x0.komp.key}><div className="lib-h lib-komp-h"><span>${g.cur ? 'Samma komp som ' + cur.title : g.list.length + ' låtar'}${g.cur ? ' (' + g.list.length + ')' : ''}</span><${KompMini} pats=${g.x0.komp.pats} meter=${g.x0.s.meter || 4} /></div><div className="lib-sec">${g.list.map(row)}</div></div>`)}`
    : flat ? html`<div className="lib-sec">${list.length ? list.sort(byTitle).map(row) : html`<p className="muted lib-empty">Ingen låt matchar${nq ? ' "' + q.trim() + '"' : ''}.</p>`}</div>` : html`
      ${canNow.length ? html`<div className="lib-h ok">Kan spela nu (${canNow.length})</div><div className="lib-sec">${canNow.map(row)}</div>` : null}
      ${oneMore.length ? html`<div className="lib-h">Ett nytt ackord bort (${oneMore.length})</div><div className="lib-sec">${oneMore.map(row)}</div>` : null}
      ${tiers.map((t) => html`<div key=${t}><div className="lib-h">${t} (${info.filter((x) => x.tier === t).length})</div><div className="lib-sec">${info.filter((x) => x.tier === t).sort(byLevel).map(row)}</div></div>`)}`}
  </div>`;
}

