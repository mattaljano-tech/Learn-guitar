// ---------------------------------------------------------------- appens egna funktioner på Android (Fas 2)
const NP = () => (NATIVE && window.Capacitor && window.Capacitor.Plugins) || {};
const ngSet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const ngPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
// Spela med skärmen släckt: en förgrundstjänst håller appen vid liv och visar en notis med Stoppa-knapp
const ngBg = {
  on: false, asked: false,
  async start() {
    if (!NATIVE || this.on) return; this.on = true;
    const P = NP();
    try { P.NgNative && (await P.NgNative.setPlaying({ on: true })); } catch (e) {}
    const F = P.ForegroundService; if (!F) return;
    try {
      if (!this.asked) { this.asked = true; try { await F.requestPermissions(); } catch (e) {} }
      if (!this.listen) { this.listen = true; try { F.addListener('buttonClicked', () => window.dispatchEvent(new Event('ng-stop-all'))); } catch (e) {} }
      await F.startForegroundService({ id: 77, title: tr('NylonGitarr spelar'), body: tr('Kompet spelar vidare med skärmen släckt'), smallIcon: 'ic_stat_ng', silent: true, buttons: [{ id: 1, title: tr('Stoppa') }] });
    } catch (e) {}
  },
  async stop() {
    if (!NATIVE || !this.on) return; this.on = false;
    const P = NP();
    try { P.NgNative && (await P.NgNative.setPlaying({ on: false })); } catch (e) {}
    try { P.ForegroundService && (await P.ForegroundService.stopForegroundService()); } catch (e) {}
  },
};
// Jamma-widgeten spelar in utan att appen öppnas. Här hämtas de inspelningarna in till Jamma.
async function ngImportJams() {
  const P = NP(); if (!P.NgNative || !P.Filesystem) return 0;
  let list = []; try { const r = await P.NgNative.takeJams(); list = JSON.parse((r && r.list) || '[]'); } catch (e) { return 0; }
  let n = 0;
  for (const j of list) {
    try {
      const f = await P.Filesystem.readFile({ path: j.path, directory: 'DATA' });
      const bin = atob(f.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      await RecDB.put({ id: 'w' + j.at, song: 'jam', title: 'Widget-jam', at: j.at, dur: j.dur, blob: new Blob([u], { type: 'audio/mp4' }) });
      try { await P.Filesystem.deleteFile({ path: j.path, directory: 'DATA' }); } catch (e) {}
      n++;
    } catch (e) {}
  }
  if (n) window.dispatchEvent(new Event('ng-jams-imported'));
  return n;
}
// Takt i handen: telefonen vibrerar på varje slag, starkare på ettan
const beatVib = (t, one) => {
  if (!ngSet('ng-beat-vib', false) || !navigator.vibrate || !engine.ctx) return;
  const ms = (t - engine.ctx.currentTime + engine.lat()) * 1000;
  setTimeout(() => { try { navigator.vibrate(one ? 70 : 28); } catch (e) {} }, Math.max(0, ms));
};
// Påminnelser och widget: byggs om varje gång framstegen ändras
const REMIND0 = { on: false, time: '18:00', days: [0, 1, 2, 3, 4, 5, 6], evening: true };
async function ngSyncNative(status) {
  if (!NATIVE) return;
  const P = NP();
  try { P.NgNative && P.NgNative.setWidget({ json: JSON.stringify({ streak: status.streak, label: tr(status.streak === 1 ? 'dag i rad' : 'dagar i rad'), goal: status.goal, button: tr(status.done ? 'Öva mer' : 'Kör igång'), jam: tr('Jamma'), jamStop: tr('Tryck för att spara'), jamOpen: tr('Öppna appen'), level: tr('Nivå') + ' ' + status.level }) }); } catch (e) {}
  const L = P.LocalNotifications; if (!L) return;
  const r = { ...REMIND0, ...ngSet('ng-remind', {}) };
  try {
    const ids = [301, 302, 303, 304, 305, 306, 307, 399].map((id) => ({ id }));
    await L.cancel({ notifications: ids });
    if (!r.on) return;
    const [h, m] = (r.time || '18:00').split(':').map(Number), list = [];
    const body = (status.streak ? tr(status.streak === 1 ? '1 dag i rad' : status.streak + ' dagar i rad') + ' · ' : '') + tr('Dagens mål:') + ' ' + status.goal;
    for (const d of r.days) list.push({ id: 301 + d, title: tr('Dags att spela gitarr'), body, smallIcon: 'ic_stat_ng', schedule: { on: { weekday: ((d + 1) % 7) + 1, hour: h, minute: m }, allowWhileIdle: true } });
    const eve = new Date(); eve.setHours(20, 30, 0, 0);
    if (r.evening && status.streak > 0 && !status.practiced && Date.now() < eve.getTime())
      list.push({ id: 399, title: tr('Rädda din streak!'), body: tr('Du har inte övat idag. Fem minuter räcker för att hålla elden vid liv.'), smallIcon: 'ic_stat_ng', schedule: { at: eve, allowWhileIdle: true } });
    if (list.length) await L.schedule({ notifications: list });
  } catch (e) {}
}
function PhoneSettings() {
  const [r, setR] = useState(() => ({ ...REMIND0, ...ngSet('ng-remind', {}) }));
  const [vibOn, setVibOn] = useState(() => ngSet('ng-beat-vib', false));
  const [volOn, setVolOn] = useState(() => ngSet('ng-volbtn', false));
  const [studioOn, setStudioOn] = useState(() => ngSet('ng-studio', true));
  const [msg, setMsg] = useState('');
  const save = async (n) => {
    setR(n); ngPut('ng-remind', n);
    if (n.on && NATIVE && NP().LocalNotifications) { try { const p = await NP().LocalNotifications.requestPermissions(); if (p.display !== 'granted') setMsg('Tillåt notiser för appen i telefonens inställningar, annars kommer inga påminnelser.'); else setMsg(''); } catch (e) {} }
    window.dispatchEvent(new Event('ng-resync'));
  };
  const DAYS = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
  return html`<div className="set-sec"><b>Påminnelser och telefonen</b>
    ${NATIVE ? null : html`<small>Påminnelser, widget, volymknappen och att spela med skärmen släckt finns i Android-appen.</small>`}
    <div className="set-row"><div><b>Påminn mig att öva</b><small>En notis med din streak och dagens mål</small></div>
      <button className=${'chip' + (r.on ? ' on' : '')} onClick=${() => save({ ...r, on: !r.on })}>${r.on ? 'På' : 'Av'}</button></div>
    ${r.on ? html`<div className="row" style=${{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      <label className="muted" style=${{ fontSize: 14 }}>Klockan <input type="time" value=${r.time} onChange=${(e) => save({ ...r, time: e.target.value || '18:00' })} style=${{ font: 'inherit', padding: '6px 10px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--text)' }} /></label>
      <div className="seg ng-days" role="group" aria-label="Dagar">${DAYS.map((d, i) => html`<button key=${i} aria-pressed=${r.days.includes(i)} onClick=${() => save({ ...r, days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })}>${d}</button>`)}</div></div>
      <label className="jam-check"><input type="checkbox" checked=${r.evening} onChange=${(e) => save({ ...r, evening: e.target.checked })} /> Extra påminnelse kl 20.30 om streaken håller på att brytas</label>` : null}
    ${msg ? html`<small className="muted">${msg}</small>` : null}
    <div className="set-row"><div><b>Takt i handen</b><small>Telefonen vibrerar på varje slag och starkare på ettan, när en låt eller Rytmbanan spelar</small></div>
      <button className=${'chip' + (vibOn ? ' on' : '')} onClick=${() => { ngPut('ng-beat-vib', !vibOn); setVibOn(!vibOn); try { navigator.vibrate && navigator.vibrate(!vibOn ? [70, 120, 28, 120, 28] : 0); } catch (e) {} }}>${vibOn ? 'På' : 'Av'}</button></div>
    <div className="set-row"><div><b>Studioljud på jamminspelningar</b><small>Tar bort muller och boomig bas, jämnar ut volymen och lägger på ett litet rum</small></div>
      <button className=${'chip' + (studioOn ? ' on' : '')} onClick=${() => { ngPut('ng-studio', !studioOn); setStudioOn(!studioOn); }}>${studioOn ? 'På' : 'Av'}</button></div>
    <div className="set-row"><div><b>Volymknappen startar och stoppar</b><small>Volym upp spelar och stoppar låten (bara i appen). När den är på går det inte att ändra ljudvolymen med knapparna.</small></div>
      <button className=${'chip' + (volOn ? ' on' : '')} onClick=${() => { ngPut('ng-volbtn', !volOn); setVolOn(!volOn); try { window.dispatchEvent(new Event('ng-volbtn')); } catch (e) {} }}>${volOn ? 'På' : 'Av'}</button></div>
    <small>Fotpedal eller tangentbord: mellanslag eller Enter spelar och stoppar, Page Down och Page Up byter låt, pilarna hoppar en takt.</small>
  </div>`;
}

// ---------------------------------------------------------------- Fas 4: lära smartare
// veckan börjar på måndag; nyckeln är måndagens datum
const weekStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const dkey = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
const weekDays = (ws = weekStart()) => Array.from({ length: 7 }, (_, i) => { const x = new Date(ws); x.setDate(x.getDate() + i); return dkey(x); });
const weekTags = (n) => { const out = []; weekDays().forEach((d) => out.push(...(((n.daily || {})[d]) || []))); return out; };
const weekLog = (n) => { const a = weekStart().getTime(); return (n.log || []).filter((e) => e.t >= a); };
// Veckans utmaning byts varje måndag
const WEEKLY = [
  { t: 'Spela tre olika låtar hela vägen', goal: 3, val: (n) => new Set(weekTags(n).filter((x) => x.startsWith('song:'))).size },
  { t: 'Öva fem dagar den här veckan', goal: 5, val: (n) => weekDays().filter((d) => (n.days || []).includes(d)).length },
  { t: 'Få tre stjärnor i Rytmbanan', goal: 1, val: (n) => weekLog(n).filter((e) => /^Rytmbanan: .*★★★/.test(e.w)).length },
  { t: 'Jamma tre gånger', goal: 3, val: (n) => weekLog(n).filter((e) => /^Jam/.test(e.w)).length },
  { t: 'Klara tre ackordbyten-utmaningar', goal: 3, val: (n) => weekTags(n).filter((x) => x.startsWith('chal:')).length },
  { t: 'Öva 60 minuter den här veckan', goal: 60, val: () => { const m = ngSet('ng-minutes', {}); return Math.round(weekDays().reduce((s, d) => s + (m[d] || 0), 0)); } },
];
const weeklyNow = () => { const w = weekStart(), wn = Math.floor(w.getTime() / (7 * 864e5)); return { key: dkey(w), ...WEEKLY[((wn % WEEKLY.length) + WEEKLY.length) % WEEKLY.length] }; };
// Övningsminuter: räknas när ljud spelas eller mikrofonen lyssnar
setInterval(() => {
  try {
    if (document.hidden && !(typeof ngBg !== 'undefined' && ngBg.on)) return;
    const on = (engine.activeAt && performance.now() - engine.activeAt < 6000) || window.__ngMicOn;
    if (!on) return; const m = ngSet('ng-minutes', {}), d = today(); m[d] = Math.round(((m[d] || 0) + 0.25) * 100) / 100; ngPut('ng-minutes', m);
  } catch (e) {}
}, 15000);
// Svagaste bytet: de par du redan övat där rekordet är lägst, annars dagens plan
function weakPair(n) {
  const best = n.best || {}, seen = {};
  Object.entries(best).forEach(([k, v]) => { const [a, b] = k.split('-'); if (!CHORD_DB[a] || !CHORD_DB[b]) return; const key = [a, b].sort().join('-'); seen[key] = Math.max(seen[key] || 0, v); });
  const list = Object.entries(seen).sort((x, y) => x[1] - y[1]);
  if (list.length) { const [k, v] = list[0]; return { p: k.split('-'), best: v, n: Math.max(8, v + 3) }; }
  return null;
}
function MiniBars({ data, unit, color = 'var(--ember)', h = 110 }) {
  const max = Math.max(1, ...data.map((d) => d.v)), W = 320, bw = W / data.length;
  if (!data.some((d) => d.v)) return html`<p className="muted mini-empty">Inget här än. Stapeln växer när du övar.</p>`;
  return html`<svg className="mini-bars" viewBox=${'0 -16 ' + W + ' ' + (h + 38)} role="img" aria-label=${data.map((d) => d.l + ' ' + d.v + ' ' + unit).join(', ')}>
    ${data.map((d, i) => { const bh = Math.round((d.v / max) * h); return html`<g key=${i}>
      <rect x=${i * bw + bw * 0.18} y=${h - bh} width=${bw * 0.64} height=${Math.max(bh, d.v ? 2 : 0)} rx="3" fill=${d.hi ? color : 'color-mix(in oklab, ' + color + ' 45%, transparent)'} />
      ${d.v ? html`<text x=${i * bw + bw / 2} y=${h - bh - 4} textAnchor="middle" fontSize="10" fill="var(--muted)">${d.v}</text>` : null}
      <text x=${i * bw + bw / 2} y=${h + 15} textAnchor="middle" fontSize="10" fill="var(--muted)">${d.l}</text></g>`; })}
  </svg>`;
}
function Spark({ pts }) {
  if (pts.length < 2) return null;
  const W = 120, H = 32, lo = Math.min(...pts), hi = Math.max(...pts), r = hi - lo || 1;
  const d = pts.map((v, i) => (i ? 'L' : 'M') + ((i / (pts.length - 1)) * (W - 4) + 2).toFixed(1) + ' ' + (H - 3 - ((v - lo) / r) * (H - 6)).toFixed(1)).join(' ');
  return html`<svg width=${W} height=${H} viewBox=${'0 0 ' + W + ' ' + H} aria-hidden="true"><path d=${d} fill="none" stroke="var(--ember)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>`;
}

/* ---------------------------------------------------------------- säkerhetskopia och fördröjning */
const blobTo64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(b); });
const b64ToBlob = (s, type) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: type || 'audio/webm' }); };
async function makeBackup() {
  const ls = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ng-')) ls[k] = localStorage.getItem(k); }
  let recs = []; try { recs = await RecDB.all(); } catch (e) {}
  const rec = [];
  for (const r of recs) { if (!r || !r.blob) continue; const { blob, ...rest } = r; rec.push({ ...rest, type: blob.type, data: await blobTo64(blob) }); }
  return { app: 'NylonGitarr', schema: NG_SCHEMA, at: new Date().toISOString(), ls, rec };
}
function backupInfo(d) {
  const j = (k, f) => { try { return JSON.parse(d.ls[k]) || f; } catch (e) { return f; } };
  const prog = j('ng-progress', {}), rec = d.rec || [];
  return { xp: prog.xp || 0, songs: j('ng-songs', []).length, beats: j('ng-beats', []).length, recs: rec.filter((r) => r.song !== 'sample').length, samples: rec.filter((r) => r.song === 'sample').length,
    when: d.at ? new Date(d.at).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }) : 'okänt datum' };
}
async function restoreBackup(d) {
  for (const [k, v] of Object.entries(d.ls || {})) if (k.startsWith('ng-') && typeof v === 'string') localStorage.setItem(k, v);
  for (const r of d.rec || []) { const { data, type, ...rest } = r; if (data && rest.id) await RecDB.put({ ...rest, blob: b64ToBlob(data, type) }); }
}
// ---------------------------------------------------------------- Fas 6: synk mellan telefon och dator
// Data som följer med: allt under ng- utom inställningar som hör till just den här enheten.
const SYNC_SKIP = /^ng-(sync|lat$|mic-cal|lang$|skin|remind|volbtn|beat-vib|tab|backup-at|schema|jam-skin|bs-mode|vibe)/;
const syncId = () => { try { return localStorage.getItem('ngx-sync-id') || ''; } catch (e) { return ''; } };
async function syncUrl() {
  try { const c = localStorage.getItem('ngx-sync-url'); if (c) return c; } catch (e) {}
  for (const u of ['sync-url.json', 'https://mattaljano-tech.github.io/Learn-guitar/sync-url.json']) {
    try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j && j.url) { try { localStorage.setItem('ngx-sync-url', j.url); } catch (e) {} return j.url; } } } catch (e) {}
  }
  return '';
}
const syncLocal = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ng-') && !SYNC_SKIP.test(k)) o[k] = localStorage.getItem(k); } return o; };
const uniq = (a) => [...new Set(a)];
function mergeProgress(a, b) {
  const o = { ...b, ...a };
  o.xp = Math.max(a.xp || 0, b.xp || 0); o.planDay = Math.max(a.planDay || 0, b.planDay || 0);
  ['days', 'missions', 'badges', 'songs', 'tuned'].forEach((k) => { o[k] = uniq([...(a[k] || []), ...(b[k] || [])]).sort(); });
  ['dayXp', 'best', 'plays', 'ghBest', 'ladder'].forEach((k) => { const m = { ...(b[k] || {}) }; Object.entries(a[k] || {}).forEach(([x, v]) => { m[x] = Math.max(m[x] || 0, v); }); o[k] = m; });
  const dl = { ...(b.daily || {}) }; Object.entries(a.daily || {}).forEach(([d, t]) => { dl[d] = uniq([...(dl[d] || []), ...t]); }); o.daily = dl;
  const seen = new Set(), log = []; [...(b.log || []), ...(a.log || [])].sort((x, y) => x.t - y.t).forEach((e) => { const k = e.t + '|' + e.w; if (!seen.has(k)) { seen.add(k); log.push(e); } }); o.log = log.slice(-400);
  const tp = { ...(b.tempo || {}) }; Object.entries(a.tempo || {}).forEach(([id, l]) => { const s = new Set((tp[id] || []).map((e) => e.d + e.bpm)); tp[id] = [...(tp[id] || []), ...l.filter((e) => !s.has(e.d + e.bpm))].slice(-30); }); o.tempo = tp;
  ['skank8', 'solo'].forEach((k) => { o[k] = !!(a[k] || b[k]); });
  // Låtstegen (v3): planen följer den enhet som kommit längst, stjärnor och överhoppade steg slås ihop
  // En gammal (cachad) version saknar planAt: behåll då det senaste kända datumet i stället för att tömma det.
  const paA = a.planAt || '', paB = b.planAt || '', paMax = paA > paB ? paA : paB;
  if ((a.planDay || 0) !== (b.planDay || 0)) o.planAt = ((a.planDay || 0) > (b.planDay || 0) ? paA : paB) || paMax;
  else o.planAt = paMax;
  o.planMoved = Math.max(a.planMoved || 0, b.planMoved || 0);
  o.planStars = { ...(b.planStars || {}) }; Object.entries(a.planStars || {}).forEach(([d, v]) => { o.planStars[d] = Math.max(o.planStars[d] || 0, v); });
  o.planSkip = { ...(b.planSkip || {}) }; Object.entries(a.planSkip || {}).forEach(([d, l]) => { o.planSkip[d] = uniq([...(o.planSkip[d] || []), ...l]); });
  o.rate = { ...(b.rate || {}) }; Object.entries(a.rate || {}).forEach(([id, l]) => { const seen = new Set((o.rate[id] || []).map((r) => r.d + r.r + r.pct)); o.rate[id] = [...(o.rate[id] || []), ...l.filter((r) => !seen.has(r.d + r.r + r.pct))].sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0)).slice(-12); });
  o.seen = { ...(b.seen || {}) }; Object.entries(a.seen || {}).forEach(([k, v]) => { const w = o.seen[k]; if (!w || v.d > w.d || (v.d === w.d && v.n > w.n)) o.seen[k] = v; });
  o.v = Math.max(a.v || 0, b.v || 0) || undefined;
  // Min repertoar: den senast satta statusen per låt vinner, bytenas historik slås ihop utan dubbletter
  o.repSet = { ...(b.repSet || {}) }; Object.entries(a.repSet || {}).forEach(([id, v]) => { const w = o.repSet[id]; if (!w || (v && (v.t || 0) >= (w.t || 0))) o.repSet[id] = v; });
  const cs = new Set(), chg = []; [...(Array.isArray(b.chg) ? b.chg : []), ...(Array.isArray(a.chg) ? a.chg : [])].filter((e) => e && e.p).sort((x, y) => (x.t || 0) - (y.t || 0)).forEach((e) => { const k = e.t + '|' + e.p + '|' + e.n; if (!cs.has(k)) { cs.add(k); chg.push(e); } }); o.chg = chg.slice(-600);
  ['quizCombo', 'quizRight', 'jams'].forEach((k) => { o[k] = Math.max(a[k] || 0, b[k] || 0); });
  return o;
}
function mergeKey(k, a, b) {
  try {
    if (k === 'ng-progress') return JSON.stringify(mergeProgress(JSON.parse(a), JSON.parse(b)));
    const A = JSON.parse(a), B = JSON.parse(b);
    if (Array.isArray(A) && Array.isArray(B) && A.every((x) => x && x.id)) { const m = new Map(B.map((x) => [x.id, x])); A.forEach((x) => m.set(x.id, x)); return JSON.stringify([...m.values()]); }
    if (A && B && typeof A === 'object' && !Array.isArray(A) && Object.values(A).every((v) => typeof v === 'number')) { const m = { ...B }; Object.entries(A).forEach(([x, v]) => { m[x] = Math.max(m[x] || 0, v); }); return JSON.stringify(m); }
  } catch (e) {}
  return a;
}
// trevägs-sammanslagning: det som ändrats på en sida sedan förra synken vinner, ändringar på båda sidor slås ihop
function syncMerge(local, remote, last) {
  const out = {}, keys = uniq([...Object.keys(local), ...Object.keys(remote || {})]);
  for (const k of keys) {
    const L = local[k], R = remote ? remote[k] : undefined, B = last[k];
    if (R === undefined) { if (L !== undefined && (B === undefined || L !== B)) out[k] = L; continue; }
    if (L === undefined) { if (B === undefined || R !== B) out[k] = R; continue; }
    out[k] = L === R ? L : L === B ? R : R === B ? L : mergeKey(k, L, R);
  }
  return out;
}
let syncBusy = false;
async function syncNow({ withRec } = {}) {
  const id = syncId(); if (!id || syncBusy) return { ok: false };
  syncBusy = true;
  try {
    const base = await syncUrl(); if (!base) return { ok: false, err: 'Synktjänsten är inte igång än.' };
    for (let tries = 0; tries < 3; tries++) {
      const r = await fetch(base + '/v1/' + id, { cache: 'no-store' }); if (!r.ok) return { ok: false, err: 'Synktjänsten svarar inte.' };
      const rem = await r.json(), local = syncLocal(), last = ngSet('ng-sync-last', null) || ngSet('ngx-sync-last', {}) || {};
      const remote = rem.data ? rem.data.ls : null, merged = syncMerge(local, remote, last);
      let changed = false;
      Object.entries(merged).forEach(([k, v]) => { if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed = true; } });
      // inspelningar (om du valt det): de som saknas läggs till på båda håll
      let rec = rem.data && rem.data.rec ? rem.data.rec : [];
      if (withRec) {
        const have = new Set(((await RecDB.all()) || []).map((x) => x.id));
        for (const x of rec) if (!have.has(x.id)) { const { data, type, ...rest } = x; await RecDB.put({ ...rest, blob: b64ToBlob(data, type) }); changed = true; }
        const ids = new Set(rec.map((x) => x.id)); let size = rec.reduce((a, x) => a + x.data.length, 0);
        for (const x of (await RecDB.all()) || []) if (!ids.has(x.id) && x.blob && x.kind !== 'video' && size < 14e6) { const { blob, ...rest } = x; const data = await blobTo64(blob); size += data.length; rec = rec.concat([{ ...rest, type: blob.type, data }]); }
      }
      const same = remote && JSON.stringify(merged) === JSON.stringify(remote) && (!withRec || (rem.data.rec || []).length === rec.length);
      if (!same) {
        const p = await fetch(base + '/v1/' + id, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ base: rem.rev || 0, data: { ls: merged, rec: withRec ? rec : (rem.data && rem.data.rec) || [] } }) });
        if (p.status === 409) continue; if (!p.ok) return { ok: false, err: 'Synken gick inte att spara.' };
      }
      try { localStorage.setItem('ngx-sync-last', JSON.stringify(merged)); localStorage.setItem('ngx-sync-at', String(Date.now())); } catch (e) {}
      if (changed) window.dispatchEvent(new Event('ng-synced'));
      return { ok: true, changed };
    }
    return { ok: false, err: 'Synken krockade flera gånger, försök igen.' };
  } catch (e) { return { ok: false, err: 'Ingen kontakt med synktjänsten. Är du online?' }; }
  finally { syncBusy = false; }
}
const newSyncId = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); };
const fmtSync = (id) => id.replace(/(.{6})(?=.)/g, '$1-').toUpperCase();
function SyncSettings() {
  const [id, setId] = useState(syncId), [inp, setInp] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(() => { try { return localStorage.getItem('ngx-sync-rec') === '1'; } catch (e) { return false; } });
  const at = (() => { try { return +localStorage.getItem('ngx-sync-at') || 0; } catch (e) { return 0; } })();
  const run = async (newId) => {
    if (newId) { try { localStorage.setItem('ngx-sync-id', newId); localStorage.removeItem('ngx-sync-last'); } catch (e) {} setId(newId); }
    setBusy(true); setMsg('Synkar …'); const r = await syncNow({ withRec: rec }); setBusy(false);
    setMsg(r.ok ? (r.changed ? 'Klart! Data från din andra enhet är inläst.' : 'Klart! Allt är i synk.') : r.err || 'Synken misslyckades.');
    if (r.ok && r.changed) setTimeout(() => location.reload(), 900);
  };
  const join = () => { const c = inp.replace(/[^a-z0-9]/gi, '').toLowerCase(); if (c.length !== 24) { setMsg('Koden ska vara 24 tecken, som XXXXXX-XXXXXX-XXXXXX-XXXXXX.'); return; } run(c); };
  const stop = () => { try { ['ngx-sync-id', 'ngx-sync-last', 'ngx-sync-at'].forEach((k) => localStorage.removeItem(k)); } catch (e) {} setId(''); setMsg('Synken är avstängd på den här enheten. Datan finns kvar.'); };
  return html`<div className="set-sec"><b>Synk mellan enheter</b>
    <small>Håller framsteg, egna låtar, komp och statistik lika på telefonen och datorn. Synken sker av sig själv när appen öppnas och när du övar.</small>
    ${id ? html`<div className="sync-code"><span className="label">Din synk-kod</span><b className="mono">${fmtSync(id)}</b>
        <small>Skriv in koden på din andra enhet under Inställningar → Synk mellan enheter.</small></div>
      <label className="jam-check"><input type="checkbox" checked=${rec} onChange=${(e) => { setRec(e.target.checked); try { localStorage.setItem('ngx-sync-rec', e.target.checked ? '1' : '0'); } catch (x) {} }} /> Synka inspelningar också (tar mer plats)</label>
      <div className="row"><button className="btn primary" disabled=${busy} onClick=${() => run()}>Synka nu</button>
        <button className="btn" onClick=${() => { try { navigator.clipboard.writeText(fmtSync(id)); setMsg('Koden är kopierad.'); } catch (e) {} }}>Kopiera koden</button>
        <button className="btn" onClick=${stop}>Stäng av</button></div>
      ${at ? html`<small>Senast synkad ${new Date(at).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}.</small>` : null}`
    : html`<div className="row"><button className="btn primary" disabled=${busy} onClick=${() => run(newSyncId())}>Starta synk här</button></div>
      <small>Eller koppla den här enheten till en du redan synkar:</small>
      <div className="row"><input type="text" className="jam-name" placeholder="XXXXXX-XXXXXX-XXXXXX-XXXXXX" value=${inp} onInput=${(e) => setInp(e.target.value)} onChange=${() => {}} aria-label="Synk-kod" />
        <button className="btn" disabled=${busy} onClick=${join}>Koppla</button></div>`}
    ${msg ? html`<small className="muted">${msg}</small>` : null}
  </div>`;
}

function DataSettings() {
  const [last, setLast] = useState(() => { try { return localStorage.getItem('ng-backup-at'); } catch (e) { return null; } });
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [ask, setAsk] = useState(null), [store, setStore] = useState(null);
  useEffect(() => {
    if (!navigator.storage || !navigator.storage.estimate) return;
    Promise.all([navigator.storage.estimate(), navigator.storage.persisted ? navigator.storage.persisted() : false]).then(([e, ok]) => setStore({ mb: (e.usage || 0) / 1048576, ok })).catch(() => {});
  }, []);
  const save = async () => {
    setBusy(true); setMsg('');
    try {
      const d = await makeBackup(), day = d.at.slice(0, 10), name = 'nylongitarr-sakerhetskopia-' + day + '.json';
      if (!(await saveFile(new Blob([JSON.stringify(d)], { type: 'application/json' }), name, 'NylonGitarr säkerhetskopia'))) { setBusy(false); return; }
      const now = new Date().toISOString(); try { localStorage.setItem('ng-backup-at', now); } catch (e) {} setLast(now);
      const i = backupInfo(d); setMsg('Sparad: ' + i.beats + ' beats, ' + i.songs + ' egna låtar, ' + i.recs + ' inspelningar och ' + i.samples + ' samplingar. Lägg filen någonstans säkert, t.ex. i Google Drive.');
    } catch (e) { setMsg('Säkerhetskopian gick inte att skapa. Försök igen.'); }
    setBusy(false);
  };
  const pick = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    f.text().then((t) => {
      const d = JSON.parse(t); if (!d || d.app !== 'NylonGitarr' || !d.ls) throw new Error('fel');
      const i = backupInfo(d); setAsk(d);
      setMsg('Filen är från ' + i.when + ' och innehåller ' + i.xp + ' XP, ' + i.beats + ' beats, ' + i.songs + ' egna låtar, ' + i.recs + ' inspelningar och ' + i.samples + ' samplingar. Inställningar och framsteg ersätts, inspelningar läggs till.');
    }).catch(() => { setAsk(null); setMsg('Filen gick inte att läsa. Välj en säkerhetskopia från NylonGitarr (.json).'); });
  };
  const apply = async () => {
    setBusy(true);
    try { await restoreBackup(ask); setAsk(null); setMsg('Klart! Appen startar om med din säkerhetskopia.'); setTimeout(() => location.reload(), 900); }
    catch (e) { setAsk(null); setMsg('Något gick fel när filen lästes in. Försök igen.'); setBusy(false); }
  };
  const lastTxt = last ? new Date(last).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' }) : 'aldrig';
  return html`<div className="set-sec"><b>Säkerhetskopia</b>
    <small>Sparar allt i en fil: framsteg, egna låtar, beats, komp, inställningar, inspelningar och samplingar. Filen går också att läsa in i den riktiga appen sen. Senast sparad: ${lastTxt}.</small>
    <div className="row">
      <button className="btn primary" disabled=${busy} onClick=${save}>${busy && !ask ? 'Sparar …' : 'Spara säkerhetskopia'}</button>
      <label className="btn" style=${{ cursor: 'pointer' }}>Läs in fil<input type="file" accept=".json,application/json" onChange=${pick} style=${{ display: 'none' }} /></label>
    </div>
    ${ask ? html`<div className="row"><button className="btn primary" disabled=${busy} onClick=${apply}>Ja, läs in</button><button className="btn" onClick=${() => { setAsk(null); setMsg(''); }}>Avbryt</button></div>` : null}
    ${msg ? html`<p className="muted" style=${{ fontSize: 13 }}>${msg}</p>` : null}
    ${store ? html`<small>${'Appen använder ' + (store.mb < 1 ? 'under 1' : store.mb.toFixed(1)) + ' MB. ' + (store.ok ? 'Datan är skyddad mot automatisk rensning.' : 'Webbläsaren kan rensa datan om telefonen får ont om plats, så spara en säkerhetskopia ibland.')}</small>` : null}
  </div>`;
}
function LatencySettings() {
  const [ms, setMs] = useState(() => Math.round(engine.userLat * 1000));
  const [run, setRun] = useState(false);
  const [msg, setMsg] = useState('');
  const R = useRef(null);
  const set = (v) => { const n = Math.max(-100, Math.min(400, Math.round(v))); setMs(n); engine.setLat(n); };
  const finish = () => {
    const r = R.current; R.current = null; setRun(false); if (!r) return;
    const offs = [];
    for (const t of r.taps) { const k = Math.round((t - r.t0) / r.spb); if (k < 3 || k >= r.n) continue; const o = t - (r.t0 + k * r.spb); if (o > -0.25 && o < 0.45) offs.push(o); }
    if (offs.length < 5) { setMsg('För få knackningar. Försök igen och knacka på varje klick.'); return; }
    offs.sort((a, b) => a - b); const med = offs[offs.length >> 1], spread = offs[Math.floor(offs.length * 0.8)] - offs[Math.floor(offs.length * 0.2)];
    const rep = (engine.ctx.outputLatency || 0) * 1000, extra = med * 1000 - rep;
    set(extra);
    setMsg('Uppmätt fördröjning ' + Math.round(med * 1000) + ' ms (webbläsaren rapporterar ' + Math.round(rep) + ' ms). Justeringen är satt till ' + Math.round(Math.max(-100, Math.min(400, extra))) + ' ms.' + (spread > 0.06 ? ' Knackningarna var ganska ojämna, så gör gärna om mätningen.' : ''));
  };
  const start = () => {
    engine.init(); const c = engine.ctx, spb = 60 / 90, n = 16, t0 = c.currentTime + 0.5;
    for (let i = 0; i < n; i++) engine.click(t0 + i * spb, i % 4 === 0);
    R.current = { t0, spb, n, taps: [] }; setRun(true); setMsg('Knacka på knappen precis när du hör klicken. Börja när du hittat takten.');
    setTimeout(finish, (0.5 + n * spb + 0.6) * 1000);
  };
  const tap = (e) => {
    const r = R.current; if (!r) return;
    const lag = e && e.timeStamp ? Math.min(0.25, Math.max(0, (performance.now() - e.timeStamp) / 1000)) : 0;
    r.taps.push(engine.ctx.currentTime - lag); vib(10);
  };
  return html`<div className="set-sec"><b>Fördröjning i ljudet</b>
    <small>Om ljudet kommer efter det du ser, t.ex. med Bluetooth-hörlurar, blir spelen och takten fel. Mät med samma hörlurar eller högtalare som du brukar använda.</small>
    <div className="row">
      <button className="btn" onClick=${() => set(ms - 10)} aria-label="Minska fördröjningen">−</button>
      <b style=${{ minWidth: 70, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>${(ms > 0 ? '+' : '') + ms} ms</b>
      <button className="btn" onClick=${() => set(ms + 10)} aria-label="Öka fördröjningen">+</button>
      ${ms ? html`<button className="btn" onClick=${() => { set(0); setMsg(''); }}>Nollställ</button>` : null}
    </div>
    ${run ? html`<button className="btn primary" style=${{ minHeight: 64, fontSize: 18, touchAction: 'manipulation' }} onPointerDown=${tap}>Knacka här i takt</button>` : html`<div className="row"><button className="btn primary" onClick=${start}>Mät med knackning</button></div>`}
    ${msg ? html`<p className="muted" style=${{ fontSize: 13 }}>${msg}</p>` : null}
  </div>`;
}

