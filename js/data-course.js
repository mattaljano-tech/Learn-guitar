/* ---------------------------------------------------------------- gamification */
const TITLES = ['Nybörjare', 'Strängletare', 'Lägereldsspelare', 'Ackordsamlare', 'Groovebyggare', 'Skankare', 'Riddim-kapten', 'Studiomästare'];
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
// Tvåveckorsplanen: från första ackordet till hela låtar. Varje dag 3–4 steg.
const PLAN = [
  { t: 'Första ackorden', steps: [{ k: 'tune' }, { k: 'chord', c: 'Em' }, { k: 'chord', c: 'Am' }, { k: 'chal', p: ['Am', 'Em'], n: 8 }, { k: 'song', s: 'get-up-stand-up' }] },
  { t: 'C-dur och Eleanor Rigby', steps: [{ k: 'tune' }, { k: 'chord', c: 'C' }, { k: 'chal', p: ['Em', 'C'], n: 8 }, { k: 'song', s: 'eleanor-rigby' }] },
  { t: 'G-dur och What\'s Up', steps: [{ k: 'chord', c: 'G' }, { k: 'chal', p: ['G', 'Am'], n: 8 }, { k: 'chal', p: ['C', 'G'], n: 8 }, { k: 'song', s: 'whats-up' }, { k: 'skank' }] },
  { t: 'D-dur och Dylan', steps: [{ k: 'chord', c: 'D' }, { k: 'chal', p: ['G', 'D'], n: 10 }, { k: 'chal', p: ['D', 'Am'], n: 8 }, { k: 'chal', p: ['C', 'D'], n: 8 }, { k: 'song', s: 'knockin' }] },
  { t: 'Fyra ackord i följd', steps: [{ k: 'tune' }, { k: 'chord', c: 'D/F#' }, { k: 'chal', p: ['G', 'D/F#'], n: 10 }, { k: 'chal', p: ['D/F#', 'Em'], n: 10 }, { k: 'song', s: 'zombie' }, { k: 'song', s: 'ca-reste-la' }] },
  { t: 'F utan barré', steps: [{ k: 'chord', c: 'Fmaj7' }, { k: 'chord', c: 'G/B' }, { k: 'chal', p: ['C', 'Fmaj7'], n: 8 }, { k: 'chal', p: ['Am', 'Fmaj7'], n: 8 }, { k: 'song', s: 'no-woman-no-cry' }] },
  { t: 'Lugnt akustiskt', steps: [{ k: 'chord', c: 'Dm' }, { k: 'chal', p: ['Am', 'Dm'], n: 10 }, { k: 'chal', p: ['Fmaj7', 'G'], n: 10 }, { k: 'song', s: 'july' }, { k: 'skank' }] },
  { t: 'A och E', steps: [{ k: 'tune' }, { k: 'chord', c: 'A' }, { k: 'chord', c: 'E' }, { k: 'chal', p: ['A', 'D'], n: 8 }, { k: 'chal', p: ['A', 'E'], n: 8 }, { k: 'song', s: 'three-little-birds' }] },
  { t: 'Snabbare byten', steps: [{ k: 'chal', p: ['G', 'Em'], n: 15 }, { k: 'chal', p: ['C', 'D'], n: 15 }, { k: 'song', s: 'stand-by-me' }] },
  { t: 'Rockgreppen', steps: [{ k: 'chord', c: 'Em7' }, { k: 'chord', c: 'G_rock' }, { k: 'chord', c: 'Dsus4' }, { k: 'chord', c: 'A7sus4' }, { k: 'chord', c: 'Cadd9' }, { k: 'chal', p: ['Em7', 'G_rock'], n: 12 }, { k: 'song', s: 'wonderwall' }] },
  { t: 'Byten mitt i takten', steps: [{ k: 'tune' }, { k: 'chal', p: ['G', 'Em'], n: 15 }, { k: 'chal', p: ['C', 'D'], n: 15 }, { k: 'song', s: 'redemption-song' }] },
  { t: 'Litet barré', steps: [{ k: 'chord', c: 'F' }, { k: 'chal', p: ['F', 'C'], n: 8 }, { k: 'chal', p: ['F', 'G'], n: 8 }, { k: 'song', s: 'red-red-wine' }, { k: 'song', s: 'jag-ar-storre-nu' }] },
  { t: 'Wonderwall på riktigt', steps: [{ k: 'chal', p: ['Cadd9', 'Dsus4'], n: 15 }, { k: 'chal', p: ['Dsus4', 'A7sus4'], n: 15 }, { k: 'song', s: 'wonderwall' }] },
  { t: 'Spela själv', steps: [{ k: 'tune' }, { k: 'solo' }] },
];
function stepDone(n, st) {
  const tags = (n.daily || {})[today()] || [];
  if (st.k === 'tune') return tags.includes('tune');
  if (st.k === 'chord') return tags.includes('chord:' + st.c);
  if (st.k === 'chal') { const k1 = st.p.join('-'), k2 = [...st.p].reverse().join('-'); return tags.some((t) => { const m = /^chal:(.+):(\d+)$/.exec(t); return m && (m[1] === k1 || m[1] === k2) && +m[2] >= st.n; }); }
  if (st.k === 'skank') return tags.includes('skank');
  if (st.k === 'song') return tags.includes('song:' + st.s);
  if (st.k === 'solo') return tags.includes('solo');
  return false;
}
const streakOf = (days) => {
  const set = new Set(days); let n = 0; const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!set.has(k)) break; n++; d.setDate(d.getDate() - 1); }
  return n;
};
const bestPair = (p, a, b) => Math.max(p.best[a + '-' + b] || 0, p.best[b + '-' + a] || 0);
const EMPTY = { xp: 0, days: [], dayXp: {}, missions: [], badges: [], best: {}, songs: [], tuned: [], quizCombo: 0, quizRight: 0, skank8: false, solo: false, ghBest: {}, ghStars: {} };
function loadProg() { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem('ng-progress') || '{}') }; } catch (e) { return { ...EMPTY }; } }
function saveProg(p) { try { localStorage.setItem('ng-progress', JSON.stringify(p)); } catch (e) {} }

const MISSIONS = [
  { id: 'tune', title: 'Stäm gitarren', desc: 'Lyssna på alla sex strängarna i Stämmaren.', xp: 40, auto: (p) => p.tuned.length >= 6, go: { tab: 'stam' } },
  { id: 'em', title: 'Ditt första ackord: Em', desc: 'Två fingrar, alla sex strängar. Låt appen lyssna under Gör jag rätt?, eller klarmarkera själv.', xp: 50, go: { tab: 'ackord', chord: 'Em' } },
  { id: 'am', title: 'Lär dig Am', desc: 'Samma form som Em fast en sträng ner och ett finger till.', xp: 50, go: { tab: 'ackord', chord: 'Am' } },
  { id: 'ch-am-em', title: '1-minutsbyte Am ↔ Em', desc: 'Klara minst 12 byten på en minut.', xp: 80, auto: (p) => bestPair(p, 'Am', 'Em') >= 12, go: { tab: 'spel', game: 'chal', pair: ['Am', 'Em'] } },
  { id: 'quiz5', title: 'Ackordquiz: 5 rätt i rad', desc: 'Känn igen greppen på bild eller ljud.', xp: 60, auto: (p) => p.quizCombo >= 5, go: { tab: 'spel', game: 'quiz' } },
  { id: 'song-getup', title: 'Spela Get Up, Stand Up', desc: 'Spela med kompet genom hela ackordschemat.', xp: 100, auto: (p) => p.songs.includes('get-up-stand-up'), go: { tab: 'spela', song: 'get-up-stand-up' } },
  { id: 'skank', title: 'Skanka 8 takter', desc: 'Kör Skank-skolan i åtta takter utan att stoppa.', xp: 80, auto: (p) => p.skank8, go: { tab: 'skank' } },
  { id: 'cg', title: 'Lär dig C och G', desc: 'Två av de vanligaste ackorden i pop och reggae.', xp: 60, go: { tab: 'ackord', chord: 'C' } },
  { id: 'ch-c-g', title: '1-minutsbyte C ↔ G', desc: 'Klara minst 15 byten på en minut.', xp: 100, auto: (p) => bestPair(p, 'C', 'G') >= 15, go: { tab: 'spel', game: 'chal', pair: ['C', 'G'] } },
  { id: 'song-rivers', title: 'Spela Rivers of Babylon', desc: 'G, C och D med långa pauser mellan bytena.', xp: 120, auto: (p) => p.songs.includes('rivers-of-babylon'), go: { tab: 'spela', song: 'rivers-of-babylon' } },
  { id: 'song-birds', title: 'Spela Three Little Birds', desc: 'A, D och E. Nu börjar det likna riktig reggae.', xp: 120, auto: (p) => p.songs.includes('three-little-birds'), go: { tab: 'spela', song: 'three-little-birds' } },
  { id: 'solo', title: 'Spela utan hjälp', desc: 'Stäng av "Appen spelar gitarren" och spela en hel låt själv med bandet.', xp: 150, auto: (p) => p.solo, go: { tab: 'spela' } },
  { id: 'song-zombie', title: 'Spela Zombie', desc: 'Samma fyra ackord men i drivande tempo. Nästa steg-nivån börjar här.', xp: 150, auto: (p) => p.songs.includes('zombie'), go: { tab: 'spela', song: 'zombie' } },
  { id: 'ch-em7-g', title: '1-minutsbyte Em7 ↔ Cadd9', desc: 'Lär dig ankarfingrarna. Klara minst 20 byten på en minut.', xp: 120, auto: (p) => bestPair(p, 'Em7', 'Cadd9') >= 20, go: { tab: 'spel', game: 'chal', pair: ['Em7', 'Cadd9'] } },
  { id: 'song-wonderwall', title: 'Spela Wonderwall', desc: 'Fem rockgrepp med samma ankare. Spela hela formen med kompet.', xp: 200, auto: (p) => p.songs.includes('wonderwall'), go: { tab: 'spela', song: 'wonderwall' } },
  { id: 'song-hotel', title: 'Spela Hotel California', desc: 'Åtta olika ackord per varv. Slutprovet.', xp: 250, auto: (p) => p.songs.includes('hotel-california'), go: { tab: 'spela', song: 'hotel-california' } },
];
const BADGES = [
  { id: 'first', ch: '1', title: 'Första steget', desc: 'Klara ditt första uppdrag', got: (p) => p.missions.length >= 1 },
  { id: 'tuned', ch: 'Hz', title: 'Rent stämd', desc: 'Lyssna på alla sex strängar', got: (p) => p.tuned.length >= 6 },
  { id: 'quiz10', ch: '10', title: 'Pricksäker', desc: '10 rätt i rad i quizet', got: (p) => p.quizCombo >= 10 },
  { id: 'fast', ch: '30', title: 'Snabbfingrar', desc: '30 byten på en minut', got: (p) => Object.values(p.best).some((v) => v >= 30) },
  { id: 'song1', ch: '♪', title: 'Första låten', desc: 'Spela en låt hela vägen', got: (p) => p.songs.length >= 1 },
  { id: 'song3', ch: '♫', title: 'Låtsamlare', desc: 'Spela tre olika låtar', got: (p) => p.songs.length >= 3 },
  { id: 'reggae5', ch: 'JA', title: 'Reggaeresenär', desc: 'Spela tre reggaelåtar som inte är Bob Marley', got: (p) => ['tide-is-high', 'red-red-wine', 'what-i-got', 'many-rivers', 'i-can-see-clearly', 'rivers-of-babylon'].filter((x) => p.songs.includes(x)).length >= 3 },
  { id: 'plan1', ch: 'D1', title: 'Igång!', desc: 'Klara dag 1 i tvåveckorsplanen', got: (p) => (p.planDay || 0) >= 1 },
  { id: 'plan14', ch: '14', title: 'Två veckor', desc: 'Klara hela tvåveckorsplanen', got: (p) => (p.planDay || 0) >= 14 },
  { id: 'rock', ch: 'W', title: 'Ankarmästare', desc: 'Spela Wonderwall hela vägen', got: (p) => p.songs.includes('wonderwall') },
  { id: 'all', ch: 'Alla', title: 'Hela repertoaren', desc: 'Spela alla färdiga låtar i appen', got: (p) => INITIAL_SONGS.every((x) => p.songs.includes(x.id)) },
  { id: 'skank', ch: '&', title: 'Off-beat', desc: 'Skanka åtta takter', got: (p) => p.skank8 },
  { id: 'streak3', ch: '3', title: 'Eldsjäl', desc: 'Öva tre dagar i rad', got: (p) => streakOf(p.days) >= 3 },
  { id: 'streak7', ch: '7', title: 'Veckovana', desc: 'Öva sju dagar i rad', got: (p) => streakOf(p.days) >= 7 },
  { id: 'solo', ch: '★', title: 'Egna händer', desc: 'Spela en låt utan appens gitarr', got: (p) => p.solo },
];
const FlameIcon = html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z"/></svg>`;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
