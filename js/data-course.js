/* ---------------------------------------------------------------- gamification */
// En titel per nivå hela vägen till nivå 24 (ca 18 000 XP), så att titeln inte står still efter några veckor
const TITLES = ['Nybörjare', 'Strängletare', 'Lägereldsspelare', 'Ackordsamlare', 'Groovebyggare', 'Låtbyggare', 'Kompkung', 'Fingerplockare', 'Nylonpoet', 'Tempohållare',
  'Bytesmästare', 'Riffsnickare', 'Barrébrytare', 'Kvällsspelare', 'Gatumusikant', 'Scenvan', 'Låtskattare', 'Repertoarbyggare', 'Studiomusiker', 'Turnéspelare',
  'Studiomästare', 'Gitarrhjälte', 'Mästerspelare', 'Legend'];
const titleOf = (lvl) => TITLES[Math.min(lvl - 1, TITLES.length - 1)];
const clip = (t) => (t.length > 18 ? t.slice(0, 17) + '…' : t);
const GROOVES = Array.from({ length: 12 }, (_, i) => 60 + i * 4);
const RAYS = Array.from({ length: 13 }, (_, i) => i * 0.2417);
const VinylDeck = ({ vol, tracks = null }) => html`<svg className="vinyl-deck" viewBox="0 0 380 330" role="img" aria-label=${'Skivspelare, nivå ' + vol}>
  <rect className="vd-plate" x="12" y="12" width="500" height="400" rx="10" fill="var(--vd-plate)" stroke="var(--vd-line)" strokeWidth="2" />
  ${RAYS.map((a) => html`<path key=${a} d=${'M300 80 L' + (300 + 460 * Math.cos(a)).toFixed(0) + ' ' + (80 + 460 * Math.sin(a)).toFixed(0) + ' L' + (300 + 460 * Math.cos(a + 0.12)).toFixed(0) + ' ' + (80 + 460 * Math.sin(a + 0.12)).toFixed(0) + ' Z'} fill="var(--vd-rays)" opacity=".09" />`)}
  <circle cx="300" cy="80" r="142" fill="var(--vd-rim)" />
  <circle cx="300" cy="80" r="139" fill="none" stroke="var(--vd-dots)" strokeWidth="3" strokeDasharray="2 5" />
  <g transform="translate(300 80) scale(1.204) translate(-129 -129)">
    <g className="vd-spin">
      <circle cx="129" cy="129" r="108" fill="var(--vd-disc)" />
      ${GROOVES.map((r) => html`<circle key=${r} cx="129" cy="129" r=${r} fill="none" stroke="var(--vd-groove)" strokeWidth="0.7" />`)}
      <path d="M129 129 L225 80 A108 108 0 0 1 235 112 Z" fill="#fff" opacity=".07" />
      <path d="M129 129 L33 178 A108 108 0 0 1 23 146 Z" fill="#fff" opacity=".07" />
      <circle cx="129" cy="129" r="54" fill="var(--vd-label)" />
      <circle cx="129" cy="129" r="51.5" fill="none" stroke="var(--vd-ring)" strokeWidth="4" />
      <circle cx="129" cy="129" r="48" fill="none" stroke="var(--vd-ring-2)" strokeWidth="2" />
      ${tracks ? html`<text x="129" y="98" textAnchor="middle" fontSize="8" fontWeight="600" letterSpacing="1" fill="var(--vd-ink)">NYLONGITARR</text>` : null}
      <text x="129" y=${tracks ? 118 : 112} textAnchor="middle" fontSize=${tracks ? 21 : 26} fontWeight="700" fill="var(--vd-ink)" style=${{ fontFamily: 'var(--f-display)' }}>Vol. ${vol}</text>
      ${tracks ? (tracks.length ? tracks : ['Inga låtar än']).map((t, i) => html`<text key=${t} x="129" y=${147 + i * 11} textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--vd-ink)">${tracks.length ? (i + 1) + '. ' : ''}${clip(t)}</text>`) : null}
      <circle cx="129" cy="129" r="4" fill="var(--vd-hole)" />
    </g>
  </g>
  <rect x="28" y="28" width="30" height="18" rx="3" fill="var(--vd-label)" />
  <text x="43" y="41" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--vd-ink)">33</text>
  <circle cx="84" cy="37" r="11" fill="var(--vd-ink)" />
  <path d="M84 37 L84 29" stroke="var(--vd-label)" strokeWidth="2.5" strokeLinecap="round" />
  <path d="M132 34 L146 20" stroke="var(--vd-ink)" strokeWidth="9" strokeLinecap="round" />
  <circle cx="132" cy="34" r="17" fill="var(--vd-ink)" />
  <circle cx="132" cy="34" r="11" fill="none" stroke="var(--vd-label)" strokeWidth="1.5" />
  <path d="M132 34 L150 92 L196 122" fill="none" stroke="var(--vd-arm)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  <path d="M196 122 L207 131" stroke="var(--vd-head)" strokeWidth="9" strokeLinecap="round" />
  <circle cx="132" cy="34" r="5" fill="var(--vd-label)" />
</svg>`;
const levelOf = (xp) => { let l = 1; while (xp >= 30 * l * (l + 1)) l++; return l; };
const lvlFloor = (l) => 30 * (l - 1) * l;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const DAILY_GOAL = 60;
// Dagens övningar loggas som taggar per dag (stämt, ackord rätt, byten, skank, låt)
const addTag = (n, t) => { n.daily = n.daily || {}; const d = today(); n.daily[d] = [...new Set([...(n.daily[d] || []), t])]; };
// 1-minutsbytet: dagens tagg som förut, och dessutom varje resultat med tid (n.chg) så att Min repertoar kan rita kurvan.
// Äldre resultat finns bara som taggar (chal:A-B:antal per dag) och läses in därifrån.
const chalTag = (n, k, cnt) => { addTag(n, 'chal:' + k + ':' + cnt); if (cnt > 0) n.chg = [...(Array.isArray(n.chg) ? n.chg : []), { t: Date.now(), d: today(), p: k, n: cnt }].slice(-600); };
/* Låtstegen: en enda väg i kapitel. Kapitel 1 tar dig från två ackord till hela låtar på 14 dagar,
   kapitel 2–4 fortsätter med plock, tempo och barré. Varje dag slutar med en låt.
   Stegtyper: tune, chord {c, easy}, chal {p, n}, tj {lv} (Tjack-vägen), skank, riff {r}, takt {p, bpm} (byten mot metronom),
   song {s, komp, nocapo, easy, orig, solo} (blir "Öva delen" + "Spela hela" i passet), solo. */
const COURSE = [
  { t: 'Från två ackord till hela låtar', days: [
    { t: 'Två fingrar räcker', tip: 'Em och Am är samma form, flyttad en sträng. I dag slår du bara nedåt.', steps: [{ k: 'tune' }, { k: 'chord', c: 'Em' }, { k: 'chord', c: 'Am' }, { k: 'tj', lv: 1 }, { k: 'chal', p: ['Am', 'Em'], n: 8 }, { k: 'song', s: 'get-up-stand-up', komp: 'ner', nocapo: true }] },
    { t: 'E-dur och G-dur', tip: 'E är Em med ett finger till. G är dagens stora grepp, så ta det lugnt.', steps: [{ k: 'chord', c: 'E' }, { k: 'chal', p: ['Em', 'E'], n: 10 }, { k: 'chord', c: 'G' }, { k: 'chal', p: ['Em', 'G'], n: 8 }, { k: 'tj', lv: 2 }, { k: 'song', s: 'om-stromstedt', komp: 'nu', nocapo: true }] },
    { t: 'C-dur och What\'s Up', tip: 'Från Am till C flyttar bara ringfingret. Luft-kompet är samma rörelse som ner och upp, men handen missar strängarna med flit.', steps: [{ k: 'chord', c: 'C' }, { k: 'chal', p: ['Am', 'C'], n: 10 }, { k: 'chal', p: ['G', 'C'], n: 8 }, { k: 'tj', lv: 3 }, { k: 'song', s: 'whats-up', nocapo: true }] },
    { t: 'A och D: Mad World', tip: 'A är tre fingrar i rad, D är en liten triangel. Båda tar bara de fyra eller fem tunnaste strängarna.', steps: [{ k: 'tune' }, { k: 'chord', c: 'A' }, { k: 'chord', c: 'D' }, { k: 'chal', p: ['A', 'D'], n: 8 }, { k: 'chal', p: ['G', 'D'], n: 10 }, { k: 'song', s: 'mad-world', nocapo: true }] },
    { t: 'Första reggaeskanket', tip: 'Nu när kompet sitter: i reggae slår du bara på &, korta slag som tystnar direkt.', steps: [{ k: 'chal', p: ['A', 'E'], n: 10 }, { k: 'chal', p: ['D', 'E'], n: 10 }, { k: 'skank' }, { k: 'song', s: 'three-little-birds' }] },
    { t: 'Dm och ditt första riff', tip: 'Dm är en upp-och-ner-triangel. Riffet tar du på den tjockaste strängen, en ton i taget.', steps: [{ k: 'chord', c: 'Dm' }, { k: 'chal', p: ['Am', 'Dm'], n: 10 }, { k: 'riff', r: 'forsta' }, { k: 'song', s: 'lat-du-henne' }] },
    { t: 'F utan barré', tip: 'Fmaj7 är F utan barré. Med Förenklat på blir varje F i en låt ett Fmaj7.', steps: [{ k: 'chord', c: 'Fmaj7' }, { k: 'chal', p: ['C', 'Fmaj7'], n: 8 }, { k: 'chal', p: ['Am', 'Fmaj7'], n: 8 }, { k: 'song', s: 'save-tonight', easy: true }] },
    { t: 'Byten i lugnt tempo', tip: 'En lång låt i lugnt tempo. Öva en del i taget, tempot höjs när det sitter.', steps: [{ k: 'chal', p: ['G', 'D'], n: 12 }, { k: 'chal', p: ['C', 'D'], n: 10 }, { k: 'song', s: 'knockin' }] },
    { t: 'Rockgreppen, del 1', tip: 'Ring- och lillfingret ligger kvar på B- och e-strängen i alla tre greppen. De kallas ankarfingrar.', steps: [{ k: 'chord', c: 'Em7' }, { k: 'chord', c: 'G_rock' }, { k: 'chord', c: 'Cadd9' }, { k: 'chal', p: ['Em7', 'G_rock'], n: 12 }, { k: 'song', s: 'good-riddance' }] },
    { t: 'Rockgreppen, del 2', tip: 'Samma ankarfingrar. Bara pek- och långfingret flyttar.', steps: [{ k: 'chord', c: 'Dsus4' }, { k: 'chord', c: 'A7sus4' }, { k: 'chal', p: ['Cadd9', 'Dsus4'], n: 12 }, { k: 'chal', p: ['Dsus4', 'A7sus4'], n: 12 }, { k: 'song', s: 'wonderwall' }] },
    { t: 'Basgång med D/F#', tip: 'D/F# är ett D med tummen eller långfingret på F# i basen. Basen går G, F#, E.', steps: [{ k: 'chord', c: 'D/F#' }, { k: 'chal', p: ['G', 'D/F#'], n: 10 }, { k: 'chal', p: ['D/F#', 'Em'], n: 10 }, { k: 'song', s: 'zombie' }] },
    { t: 'Litet barré: F', tip: 'Pekfingret trycker ner både B- och e-strängen på band 1. Let It Be har F i varje varv.', steps: [{ k: 'chord', c: 'F' }, { k: 'chal', p: ['F', 'C'], n: 8 }, { k: 'chal', p: ['F', 'G'], n: 8 }, { k: 'song', s: 'let-it-be' }] },
    { t: 'Riff och byten', tip: 'Ökenrock är ett riff på den tjockaste strängen. Stand By Me har få byten, så du hinner med i högre tempo.', steps: [{ k: 'riff', r: 'okenrock' }, { k: 'chal', p: ['G', 'Em'], n: 15 }, { k: 'song', s: 'stand-by-me' }] },
    { t: 'Spela själv', tip: 'Välj en låt från Låtstegen och stäng av Appen spelar gitarren. Nu är det bara du och bandet.', steps: [{ k: 'tune' }, { k: 'solo' }] },
  ] },
  { t: 'Fingrar och plock', days: [
    { t: 'Tummen på basen', tip: 'Tummen (p) tar basen. Pek-, lång- och ringfingret (i, m, a) nyper G-, B- och e-strängen samtidigt. Plockläget i låten visar var.', steps: [{ k: 'riff', r: 'am-plock' }, { k: 'song', s: 'under-loven', komp: 'nyp' }] },
    { t: 'p, i, m, a uppåt', tip: 'Ett finger per sträng: tummen, sedan i, m och a uppåt. Håll greppet hela takten.', steps: [{ k: 'riff', r: 'em-plock' }, { k: 'chal', p: ['Am', 'C'], n: 15 }, { k: 'song', s: 'jolene', komp: 'arp' }] },
    { t: 'Plocka genom bytena', tip: 'Byt grepp medan a-fingret tar sista tonen, då hörs inget glapp.', steps: [{ k: 'riff', r: 'c-plock' }, { k: 'song', s: 'jet-plane', komp: 'arp' }] },
    { t: 'Växelbas', tip: 'Tummen växlar mellan två bassträngar på slag 1 och 3, fingrarna plockar mellan.', steps: [{ k: 'riff', r: 'g-plock' }, { k: 'song', s: 'wonderful-tonight', komp: 'travis' }] },
    { t: 'Plock i tretakt', tip: 'Tre slag per takt: tummen på ettan, sedan i, m, a och tillbaka.', steps: [{ k: 'chal', p: ['F', 'G'], n: 12 }, { k: 'song', s: 'ff-home', komp: 'arp' }] },
    { t: 'Plocka July', tip: 'Originalet plockas. Am och C delar takten, så tummen byter sträng mitt i.', steps: [{ k: 'riff', r: 'd-plock' }, { k: 'song', s: 'july', komp: 'arp' }] },
    { t: 'Kapitlets låt: Fast Car', tip: 'Cmaj7 är C utan pekfingret. Låten har en riffslinga som växelbasen passar till.', steps: [{ k: 'chord', c: 'Cmaj7' }, { k: 'chal', p: ['Cmaj7', 'G'], n: 12 }, { k: 'song', s: 'fast-car', komp: 'travis' }] },
  ] },
  { t: 'Tempo och byten', days: [
    { t: 'Byten mot metronomen', tip: 'Byt på ettan. Börja på 60 slag per minut och höj först när bytet är tyst och rent.', steps: [{ k: 'takt', p: ['G', 'C'], bpm: 60 }, { k: 'takt', p: ['Em', 'D'], bpm: 60 }, { k: 'chord', c: 'D7' }, { k: 'song', s: 'brown-eyed-girl' }] },
    { t: '80 slag per minut', tip: 'Samma byten, högre tempo. Börja greppet i luften innan ettan kommer.', steps: [{ k: 'takt', p: ['G', 'D'], bpm: 80 }, { k: 'takt', p: ['C', 'G'], bpm: 80 }, { k: 'song', s: 'wagon-wheel' }] },
    { t: 'Snabba låtar, lugna byten', tip: 'Bad Moon Rising går fort men byter sällan. Håll handen i rörelse hela tiden.', steps: [{ k: 'takt', p: ['D', 'A'], bpm: 80 }, { k: 'song', s: 'bad-moon' }] },
    { t: 'Fler ackord per varv', tip: 'Fem ackord i samma låt. Öva det svåraste bytet först.', steps: [{ k: 'chal', p: ['G', 'Em'], n: 20 }, { k: 'chal', p: ['C', 'D'], n: 20 }, { k: 'song', s: 'free-world' }] },
    { t: '100 slag per minut', tip: 'Nu i originaltempo. Steget är klart när du spelat hela låten i minst 95 % av tempot.', steps: [{ k: 'takt', p: ['G', 'C'], bpm: 100 }, { k: 'takt', p: ['D', 'G'], bpm: 100 }, { k: 'song', s: 'ring-of-fire', orig: true }] },
    { t: 'Hela låten själv', tip: 'Stäng av Appen spelar gitarren. Bas och trummor hjälper dig att hålla takten.', steps: [{ k: 'chal', p: ['Em', 'C'], n: 20 }, { k: 'song', s: 'im-yours', solo: true }] },
    { t: 'Kapitlets låt: Country Roads', tip: 'En lång låt med F i refrängen. Spela den hela vägen i originaltempo.', steps: [{ k: 'takt', p: ['C', 'F'], bpm: 80 }, { k: 'song', s: 'country-roads', orig: true }] },
  ] },
  { t: 'Barré och riff', days: [
    { t: 'Litet Bm', tip: 'Bm på fyra strängar, utan barré. Med Förenklat på spelas varje Bm så här.', steps: [{ k: 'chord', c: 'Bm', easy: true }, { k: 'chal', p: ['D', 'Bm'], n: 8 }, { k: 'chal', p: ['Bm', 'G'], n: 8 }, { k: 'song', s: 'with-or-without', easy: true }] },
    { t: 'Bluesriffet', tip: 'Två riff som hör ihop: först huvudriffet, sedan nedgången tillbaka till E.', steps: [{ k: 'riff', r: 'blues-huvud' }, { k: 'riff', r: 'blues-ned' }, { k: 'song', s: 'someone-like-you', easy: true }] },
    { t: 'Helt Bm', tip: 'Pekfingret över fem strängar på band 2. Rulla det lite mot tummen så låter alla strängar.', steps: [{ k: 'chord', c: 'Bm', hard: true }, { k: 'chal', p: ['Bm', 'G'], n: 10 }, { k: 'song', s: 'hello-adele' }] },
    { t: 'Riff mellan ackorden', tip: 'Promenaden går från G till C på bassträngarna. Garagerocken spelas hårt och rakt.', steps: [{ k: 'riff', r: 'promenad' }, { k: 'riff', r: 'garage' }, { k: 'song', s: 'viva-la-vida' }] },
    { t: 'Helt F-barré', tip: 'Pekfingret som en klämma över alla sex strängar. Prova F-barré i låtar där det står F.', steps: [{ k: 'chord', c: 'F_barre', hard: true }, { k: 'chal', p: ['F_barre', 'C'], n: 8 }, { k: 'song', s: 'losing-religion' }] },
    { t: 'Bb och spansk känsla', tip: 'Bb är A-formen med barré på band 1. Det spanska riffet klingar extra fint på nylon.', steps: [{ k: 'chord', c: 'Bb' }, { k: 'chal', p: ['F', 'Bb'], n: 8 }, { k: 'riff', r: 'spansk' }, { k: 'song', s: 'summer-69' }] },
    { t: 'Kapitlets låt: Hotel California', tip: 'Åtta ackord per varv, plockat. E7 är E utan ringfingret.', steps: [{ k: 'chord', c: 'E7' }, { k: 'chal', p: ['Am', 'E7'], n: 12 }, { k: 'song', s: 'hotel-california', komp: 'arp' }] },
  ] },
];
// Alla dagar i följd (dag 1–35). ch = kapitlets index, cd = dagen i kapitlet.
const PLAN = COURSE.flatMap((c, ci) => c.days.map((d, i) => ({ ...d, ch: ci, cd: i + 1 })));
const chapterOf = (day) => { const d = PLAN[Math.max(0, Math.min(PLAN.length, day) - 1)]; return { ch: d.ch, cd: d.cd, len: COURSE[d.ch].days.length, t: COURSE[d.ch].t }; };
const dayName = (day) => { const c = chapterOf(day); return c.ch === 0 ? 'Dag ' + c.cd + ' av ' + c.len : 'Kapitel ' + (c.ch + 1) + ' · dag ' + c.cd + ' av ' + c.len; };
const stepId = (st) => st.k + (st.c ? ':' + st.c : st.s ? ':' + st.s : st.p ? ':' + st.p.join('-') : st.lv ? ':' + st.lv : st.r ? ':' + st.r : '');
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const dayShift = (d, k) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
// Dagen som pågår (1-baserad), PLAN.length + 1 när allt är klart
const planDayNow = (n) => Math.min(PLAN.length + 1, (n.planDay || 0) + 1);
// Dagens pass är klart och nästa dag öppnas först nästa kalenderdag
// En överförd dag (från gamla planen) vars låt du aldrig spelat: räknas som passerad men inte som klar
const songPlayed = (n, id) => (n.songs || []).includes(id) || ((n.rate || {})[id] || []).length > 0;
const dayMoved = (n, day, songId) => day <= (n.planMoved || 0) && !(n.planStars || {})[day] && !(songId && songPlayed(n, songId));
const planLocked = (n) => (n.planDay || 0) > 0 && !!n.planAt && n.planAt >= today();
// Allt du gjort sedan förra dagen i planen blev klar (steg sparas över dagar, inte bara samma kalenderdag)
const tagsSince = (n, after) => { const out = new Set(); Object.entries(n.daily || {}).forEach(([d, t]) => { if (!after || d > after) (t || []).forEach((x) => out.add(x)); }); return out; };
const RATE_OK = { ja: 1, nastan: 1 };
const lastRate = (n, id) => { const l = (n.rate || {})[id] || []; return l[l.length - 1] || null; };
function stepDone(n, st, day) {
  if (day != null && ((n.planSkip || {})[day] || []).includes(st.id || stepId(st))) return 'skip';
  if (day != null && day <= (n.planDay || 0)) return 'ok';
  const at = n.planAt || '', tags = tagsSince(n, at), has = (t) => tags.has(t);
  const ok = (() => {
    if (st.k === 'tune') return has('tune');
    if (st.k === 'warm') return has('warm');
    if (st.k === 'chord') return has('chord:' + st.c);
    if (st.k === 'chal') { const k1 = st.p.join('-'), k2 = [...st.p].reverse().join('-'); return [...tags].some((t) => { const m = /^chal:(.+):(\d+)$/.exec(t); return m && (m[1] === k1 || m[1] === k2) && +m[2] >= st.n; }); }
    if (st.k === 'takt') { const k = [...st.p].sort().join('-'); return [...tags].some((t) => { const m = /^takt:(.+):(\d+)$/.exec(t); return m && m[1] === k && +m[2] >= st.bpm; }); }
    if (st.k === 'tj') return has('tj:' + st.lv);
    if (st.k === 'skank') return has('skank');
    if (st.k === 'riff') return has('riff:' + st.r);
    if (st.k === 'solo') return has('solo');
    if (st.k === 'song') return ((n.rate || {})[st.s] || []).some((r) => r.d > at && RATE_OK[r.r] && (!st.orig || r.pct >= 95) && (!st.solo || r.solo));
    if (st.k === 'part') return [...tags].some((t) => t.startsWith('loop:' + st.s + ':')) || stepDone(n, { ...st, k: 'song' });
    return false;
  })();
  return ok ? 'ok' : false;
}
// Repetition med glesare mellanrum: ett grepp kommer tillbaka efter 1, 2, 4, 8 och sedan 16 dagar
const SEEN_GAPS = [1, 2, 4, 8, 16];
const seenChord = (n, k) => { n.seen = n.seen || {}; const s = n.seen[k], d = today(); n.seen[k] = { d, n: s ? (s.d !== d ? Math.min(SEEN_GAPS.length - 1, s.n + 1) : s.n) : 0 }; };
const planChordsBefore = (day) => PLAN.slice(0, Math.max(0, day - 1)).flatMap((d) => d.steps.filter((s) => s.k === 'chord').map((s) => s.c));
// Dagens uppvärmning: ett gammalt grepp som är dags att repetera och ditt svagaste byte (eller ett du hoppade över)
function warmFor(n, day) {
  const td = today(), pd = PLAN[day - 1], todayNew = pd ? pd.steps.filter((s) => s.k === 'chord').map((s) => s.c) : [];
  const before = planChordsBefore(day), ok = new Set(n.chordsOk || []);
  let chord = null, over = -1;
  [...new Set([...before, ...ok])].filter((k) => CHORD_DB[k] && !todayNew.includes(k)).forEach((k) => {
    const s = (n.seen || {})[k];
    const o = s ? dayDiff(s.d, td) - SEEN_GAPS[Math.min(s.n, SEEN_GAPS.length - 1)] : ok.has(k) ? 20 : 40; // aldrig repeterat (eller hoppat över) går först
    if (o >= 0 && o > over) { over = o; chord = k; }
  });
  let pair = null;
  for (let d = 1; d < day && !pair; d++) (PLAN[d - 1].steps || []).forEach((s) => { if (!pair && s.k === 'chal' && ((n.planSkip || {})[d] || []).includes(stepId(s)) && bestPair(n, ...s.p) < s.n) pair = { p: s.p, n: s.n }; });
  if (!pair && typeof weakPair === 'function') { const wp = weakPair(n); if (wp) pair = { p: wp.p, n: Math.max(8, wp.best + 2) }; }
  if (!chord && !pair) return null;
  return { k: 'warm', id: 'warm', c: chord, p: pair ? pair.p : null, n: pair ? pair.n : 0 };
}
// Dagens pass: uppvärmning, dagens steg och låten i två delar (öva en del, spela hela och säg hur det gick)
function dayItems(n, day) {
  const pd = PLAN[day - 1]; if (!pd) return [];
  const out = [];
  // uppvärmningen väljs en gång per dag i planen och kalenderdag (warmAt), och ligger kvar när den är gjord
  const w = day > 1 ? (n.warmDay === day && n.warmFix && (!n.warmAt || n.warmAt === today()) ? n.warmFix : warmFor(n, day)) : null;
  if (w) out.push(w);
  pd.steps.forEach((st) => {
    if (st.k === 'song') out.push({ ...st, k: 'part', id: 'part:' + st.s }, { ...st, id: stepId(st) });
    else out.push({ ...st, id: stepId(st) });
  });
  return out.map((st) => ({ ...st, st: stepDone(n, st, day) }));
}
function dayResult(n, day) {
  const items = dayItems(n, day), skipped = items.filter((x) => x.st === 'skip').map((x) => x.id);
  const song = items.find((x) => x.k === 'song'), r0 = song ? lastRate(n, song.s) : null, r = r0 && r0.d > (n.planAt || '') ? r0 : null;
  const stars = song && song.st === 'skip' ? 1 : skipped.length || (r && r.r === 'nastan') ? 2 : 3;
  return { done: items.length > 0 && items.every((x) => x.st), skipped, stars, items };
}
const streakOf = (days) => {
  const set = new Set(days); let n = 0; const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!set.has(k)) break; n++; d.setDate(d.getDate() - 1); }
  return n;
};
const bestPair = (p, a, b) => Math.max(p.best[a + '-' + b] || 0, p.best[b + '-' + a] || 0);
// v: 3 = planen i kapitel (Låtstegen). Äldre sparad data flyttas i progFrom.
const EMPTY = { v: 3, xp: 0, days: [], dayXp: {}, missions: [], badges: [], best: {}, songs: [], tuned: [], quizCombo: 0, quizRight: 0, skank8: false, solo: false, ghBest: {}, ghStars: {},
  planDay: 0, planAt: '', planMoved: 0, planSkip: {}, planStars: {}, rate: {}, seen: {}, repSet: {}, chg: [] };
/* Flytta gammal data (tvåveckorsplanen, v2) till Låtstegen (v3) utan att något går förlorat:
   - klara dagar behålls som klara dagar (planDay), utan stjärnor eftersom de inte mättes ärligt.
     De är överförda (planMoved): du fortsätter på rätt dag, men nya låtar i de dagarna som du aldrig spelat visas inte som klara
   - det du gjort sedan din senaste övningsdag räknas in i dagen som pågår, så du fortsätter där du var
   - grepp du kan men inte repeterat än kommer tillbaka i uppvärmningen
   - genomspelade låtar (songs), XP, märken, rekord och dagbok rörs inte */
function progFrom(raw) {
  const p = { ...EMPTY, ...(raw || {}) };
  ['dayXp', 'best', 'planSkip', 'planStars', 'rate', 'seen', 'repSet'].forEach((k) => { p[k] = { ...(p[k] || {}) }; });
  // Min repertoar: manuell status per låt (repSet) och 1-minutsbytenas historik (chg) saknas i äldre data och får tomma standardvärden
  p.chg = Array.isArray(p.chg) ? p.chg.filter((e) => e && e.p && e.n > 0) : [];
  if ((raw && raw.v) >= 3) return p;
  const old = Math.max(0, Math.min(PLAN.length, +(raw && raw.planDay) || 0));
  p.planDay = old; p.planMoved = old;
  // fönstret börjar dagen före senaste övningsdagen före idag, så att både den och dagens övning räknas
  const td = today(), act = [...new Set([...(p.days || []), ...Object.keys(p.daily || {})])].sort(), prev = act.filter((d) => d < td), last = prev[prev.length - 1] || act[act.length - 1];
  p.planAt = old > 0 && last ? dayShift(last, -1) : '';
  for (let d = 1; d <= old; d++) if (p.planStars[d] == null) p.planStars[d] = 0;
  p.v = 3;
  return p;
}
// Flyttad data sparas direkt, så att fönstret för dagen som pågår inte flyttar sig nästa gång appen öppnas
function loadProg() {
  try { const raw = JSON.parse(localStorage.getItem('ng-progress') || '{}'), p = progFrom(raw); if (Object.keys(raw).length && !(raw.v >= 3)) saveProg(p); return p; } catch (e) { return progFrom({}); }
}
function saveProg(p) { try { localStorage.setItem('ng-progress', JSON.stringify(p)); } catch (e) {} }

const BADGES = [
  { id: 'first', ch: '1', title: 'Första steget', desc: 'Ta ditt första grepp rätt', got: (p) => (p.chordsOk || []).length >= 1 || (p.planDay || 0) >= 1 },
  { id: 'tuned', ch: 'Hz', title: 'Rent stämd', desc: 'Lyssna på alla sex strängar', got: (p) => p.tuned.length >= 6 },
  { id: 'quiz10', ch: '10', title: 'Pricksäker', desc: '10 rätt i rad i quizet', got: (p) => p.quizCombo >= 10 },
  { id: 'fast', ch: '30', title: 'Snabbfingrar', desc: '30 byten på en minut', got: (p) => Object.values(p.best).some((v) => v >= 30) },
  { id: 'song1', ch: '♪', title: 'Första låten', desc: 'Spela en låt hela vägen', got: (p) => p.songs.length >= 1 },
  { id: 'song3', ch: '♫', title: 'Låtsamlare', desc: 'Spela tre olika låtar', got: (p) => p.songs.length >= 3 },
  { id: 'reggae5', ch: 'JA', title: 'Reggaeresenär', desc: 'Spela tre reggaelåtar som inte är Bob Marley', got: (p) => ['tide-is-high', 'red-red-wine', 'what-i-got', 'many-rivers', 'i-can-see-clearly', 'rivers-of-babylon'].filter((x) => p.songs.includes(x)).length >= 3 },
  { id: 'plan1', ch: 'D1', title: 'Igång!', desc: 'Klara dag 1 i Låtstegen', got: (p) => (p.planDay || 0) >= 1 },
  { id: 'plan14', ch: '14', title: 'Två veckor', desc: 'Klara kapitel 1 i Låtstegen', got: (p) => (p.planDay || 0) >= 14 },
  { id: 'kap2', ch: 'K2', title: 'Fingerplock', desc: 'Klara kapitel 2: Fingrar och plock', got: (p) => (p.planDay || 0) >= 21 },
  { id: 'kap3', ch: 'K3', title: 'Taktfast', desc: 'Klara kapitel 3: Tempo och byten', got: (p) => (p.planDay || 0) >= 28 },
  { id: 'kap4', ch: 'K4', title: 'Barrébrytare', desc: 'Klara kapitel 4: Barré och riff', got: (p) => (p.planDay || 0) >= 35 },
  { id: 'rock', ch: 'W', title: 'Ankarmästare', desc: 'Spela Wonderwall hela vägen', got: (p) => p.songs.includes('wonderwall') },
  { id: 'all', ch: 'Alla', title: 'Hela repertoaren', desc: 'Spela alla färdiga låtar i appen', got: (p) => INITIAL_SONGS.every((x) => p.songs.includes(x.id)) },
  { id: 'skank', ch: '&', title: 'Off-beat', desc: 'Skanka åtta takter', got: (p) => p.skank8 },
  { id: 'streak3', ch: '3', title: 'Eldsjäl', desc: 'Öva tre dagar i rad', got: (p) => streakOf(p.days) >= 3 },
  { id: 'streak7', ch: '7', title: 'Veckovana', desc: 'Öva sju dagar i rad', got: (p) => streakOf(p.days) >= 7 },
  { id: 'solo', ch: '★', title: 'Egna händer', desc: 'Spela en låt utan appens gitarr', got: (p) => p.solo },
];
const FlameIcon = html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z"/></svg>`;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
