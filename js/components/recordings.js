/* ---------- egna inspelningar: sparas i telefonens IndexedDB, per låt ---------- */
const RecDB = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('ng-rec', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('rec', { keyPath: 'id' }).createIndex('song', 'song');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
    const t = db.transaction('rec', mode), q = fn(t.objectStore('rec'));
    t.oncomplete = () => res(q ? q.result : undefined); t.onerror = () => rej(t.error);
  }));
  return { put: (r) => run('readwrite', (st) => st.put(r)), del: (id) => run('readwrite', (st) => st.delete(id)), list: (song) => run('readonly', (st) => st.index('song').getAll(song)), all: () => run('readonly', (st) => st.getAll()) };
})();
// Vilka inspelningar som får ge plats när listan är full: de äldsta som redan sparats i telefonen först, och aldrig den nyaste.
const JAM_MAX_VID = 6, JAM_MAX_ALL = 20;
const recVictims = (list, max, extra = 0) => {
  const n = list.length + extra - max; if (n <= 0) return [];
  const newest = list.reduce((m, r) => (r.at > m ? r.at : m), 0), old = list.filter((r) => extra || r.at !== newest).sort((a, b) => a.at - b.at);
  const saved = old.filter((r) => r.saved), uns = old.filter((r) => !r.saved);
  return [...saved, ...uns].slice(0, n);
};
const recWhen = (r) => { const d = new Date(r.at); return d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }); };
const recFileName = (r) => r.title + ' ' + recWhen(r).replace(/[: ]/g, '-') + '.' + (r.kind === 'video' ? (/mp4/.test(r.blob.type) ? 'mp4' : 'webm') : /mp4/.test(r.blob.type) ? 'm4a' : 'webm');
async function markRecSaved(r) {
  try { const cur = ((await RecDB.list(r.song)) || []).find((x) => x.id === r.id); if (cur && !cur.saved) { await RecDB.put({ ...cur, saved: true }); window.dispatchEvent(new Event('ng-jams-imported')); } } catch (e) {}
}
// Dela en inspelning (Messenger, mejl, Drive …). Video/ljud packas om först i appen så att längden blir rätt även hos mottagaren.
async function shareRec(r) {
  const name = recFileName(r), title = r.kind === 'video' ? 'Min jamvideo' : 'Min jam';
  if (NATIVE) {
    const P = window.Capacitor.Plugins; let w = await writeCache(r.blob, name);
    try { if (P.NgNative && P.NgNative.remuxCache) { const x = await P.NgNative.remuxCache({ path: name, mime: r.blob.type || '' }); if (x && x.uri) w = { uri: x.uri }; } } catch (e) {}
    try { await P.Share.share({ title, url: w.uri, dialogTitle: 'Dela' }); } catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; }
    return;
  }
  const f = new File([r.blob], name, { type: r.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title }); } catch (e) {} return; }
  flashMsg('Den här webbläsaren kan inte dela filer. Ladda ner med ↓ och dela därifrån.');
}
async function saveRec(r) { const ok = await saveFile(r.blob, recFileName(r), 'Inspelning'); if (ok) { const n = { ...r, saved: true }; await RecDB.put(n); window.dispatchEvent(new Event('ng-jams-imported')); return n; } return null; }
const fmtDur = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
// Du själv under jammet: hela kamerabilden i ett fönster som går att dra runt och byta storlek på (sparas)
function SelfiePip({ vref }) {
  const [pos, setPos] = useState(() => { try { return JSON.parse(localStorage.getItem('ng-selfie')) || { x: 1, y: 1, s: 1 }; } catch (e) { return { x: 1, y: 1, s: 1 }; } });
  const [ar, setAr] = useState(4 / 3), box = useRef(null), drag = useRef(null);
  const save = (p) => { setPos(p); try { localStorage.setItem('ng-selfie', JSON.stringify(p)); } catch (e) {} };
  const W = [0.3, 0.45, 0.62][pos.s] || 0.45;
  const down = (e) => { const el = box.current, par = el && el.parentElement; if (!par) return; e.preventDefault(); el.setPointerCapture && el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect(); drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, sx: e.clientX, sy: e.clientY }; };
  const move = (e) => { const d = drag.current, el = box.current; if (!d || !el) return; const par = el.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 6) d.moved = true; if (!d.moved) return;
    const fx = (e.clientX - d.dx - par.left) / Math.max(1, par.width - r.width), fy = (e.clientY - d.dy - par.top) / Math.max(1, par.height - r.height);
    setPos((p) => ({ ...p, x: Math.max(0, Math.min(1, fx)), y: Math.max(0, Math.min(1, fy)) })); };
  const up = () => { const d = drag.current; drag.current = null; if (!d) return; if (d.moved) save(pos); };
  // placera i pixlar utifrån scenens storlek (andelar sparas, så det funkar i alla storlekar)
  const place = () => { const el = box.current, par = el && el.parentElement; if (!par) return; const pw = par.clientWidth, ph = par.clientHeight, w = Math.min(pw * W, ph * ar * 0.9), h = w / ar;
    el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.left = (pw - w) * pos.x + 'px'; el.style.top = (ph - h) * pos.y + 'px'; };
  useEffect(() => { place(); const later = () => { place(); setTimeout(place, 250); }; window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
    return () => { window.removeEventListener('resize', later); window.removeEventListener('orientationchange', later); }; });
  return html`<div className="jam-selfie" ref=${box}
      onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}>
    <video ref=${vref} muted playsInline autoPlay aria-label="Du, live från framkameran" onLoadedMetadata=${(e) => { const v = e.target; if (v.videoWidth && v.videoHeight) setAr(v.videoWidth / v.videoHeight); }} onResize=${(e) => { const v = e.target; if (v.videoWidth && v.videoHeight) setAr(v.videoWidth / v.videoHeight); }}></video>
    <button className="jam-selfie-sz" onPointerDown=${(e) => e.stopPropagation()} onClick=${() => save({ ...pos, s: (pos.s + 1) % 3 })} aria-label="Ändra storlek">⤢</button>
  </div>`;
}
// Spara jamvideon med ackord och pilar inbrända i bilden, så att den går att dela. Spelas upp tyst i bakgrunden i realtid.
async function exportJamVideo(r, url, onProg, cancelRef, v0) {
  engine.init(); const ac = engine.ctx; try { await ac.resume(); } catch (e) {}
  const v = v0 || document.createElement('video'); if (!v0) { v.src = url; v.playsInline = true; v.preload = 'auto'; }
  if (v.readyState < 1) await new Promise((ok, bad) => { v.onloadedmetadata = ok; v.onerror = () => bad(new Error('kunde inte läsa videon')); });
  // webm från MediaRecorder saknar ofta längd: hoppa till slutet en gång så blir den känd
  if (!isFinite(v.duration)) { await new Promise((ok) => { v.ondurationchange = () => { if (isFinite(v.duration)) ok(); }; v.currentTime = 1e7; setTimeout(ok, 3000); }); v.currentTime = 0; }
  const dur = isFinite(v.duration) ? v.duration : r.dur || 1;
  const sc = Math.min(1, 960 / Math.max(v.videoWidth || 720, v.videoHeight || 1280)), W = Math.round((v.videoWidth || 720) * sc / 2) * 2, H = Math.round((v.videoHeight || 1280) * sc / 2) * 2;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest);
  const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const mime = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x)) || '';
  const mr = new MediaRecorder(stream, { videoBitsPerSecond: 1800000, audioBitsPerSecond: 160000, ...(mime ? { mimeType: mime } : {}) }), chunks = [];
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const css = getComputedStyle(document.documentElement), cD = (css.getPropertyValue('--ember') || '#e0603a').trim() || '#e0603a', cU = (css.getPropertyValue('--sky') || '#4aa8e0').trim() || '#4aa8e0';
  const ev = r.ev || { on: [], segs: [] }, u = W / 100, font = (w, px) => w + ' ' + Math.round(px) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
  const arrow = (x, y, sz, up, col, a) => {
    g.save(); g.globalAlpha = a; g.translate(x, y); if (up) g.rotate(Math.PI);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = sz * 0.15; g.fillStyle = col;
    g.beginPath(); g.moveTo(-sz * 0.16, -sz * 0.5); g.lineTo(sz * 0.16, -sz * 0.5); g.lineTo(sz * 0.16, sz * 0.05); g.lineTo(sz * 0.42, sz * 0.05); g.lineTo(0, sz * 0.5); g.lineTo(-sz * 0.42, sz * 0.05); g.lineTo(-sz * 0.16, sz * 0.05); g.closePath(); g.fill(); g.restore();
  };
  const draw = () => {
    const t = v.currentTime; g.drawImage(v, 0, 0, W, H);
    const grd = g.createLinearGradient(0, 0, 0, H * 0.22); grd.addColorStop(0, 'rgba(0,0,0,.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, H * 0.22);
    const sg = ev.segs.find((x) => t >= x[0] && t < x[1]), nm = sg && CHORD_DB[sg[2]] ? CHORD_DB[sg[2]].name : '';
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = u * 2; g.fillStyle = '#fff'; g.textBaseline = 'top';
    if (nm) { g.font = font(800, u * 13); g.fillText(nm, u * 4, u * 4); }
    g.shadowBlur = 0;
    let i = -1; for (let j = ev.on.length - 1; j >= 0; j--) if (ev.on[j][0] <= t + 0.02) { i = j; break; }
    if (i >= 0) { const o = ev.on[i], age = t - o[0]; if (age < 0.6 && o[1]) arrow(W - u * 12, u * 13, u * 18, o[1] === 'U', o[1] === 'U' ? cU : cD, 1 - age / 0.6); }
    // de senaste slagen i en rad längst ner
    const last = ev.on.slice(Math.max(0, i - 7), i + 1).filter((o) => t - o[0] < 4), bw = u * 9, y0 = H - u * 16;
    if (last.length) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect ? g.roundRect(u * 3, y0 - u * 3, last.length * bw + u * 4, u * 13, u * 3) : g.rect(u * 3, y0 - u * 3, last.length * bw + u * 4, u * 13); g.fill(); }
    last.forEach((o, k) => { if (o[1]) arrow(u * 5 + k * bw + bw / 2, y0 + u * 3.5, u * 7, o[1] === 'U', o[1] === 'U' ? cU : cD, k === last.length - 1 ? 1 : 0.55); });
    g.font = font(700, u * 3.2); g.fillStyle = 'rgba(255,255,255,.75)'; g.textBaseline = 'bottom'; g.textAlign = 'right'; g.fillText('NylonGitarr', W - u * 3, H - u * 3); g.textAlign = 'left';
  };
  const out = await new Promise((ok, bad) => {
    let raf = 0; const loop = () => { if (cancelRef && cancelRef.current) { v.pause(); try { mr.stop(); } catch (e) {} cancelAnimationFrame(raf); ok(null); return; } draw(); onProg && onProg(Math.min(1, v.currentTime / dur)); raf = requestAnimationFrame(loop); };
    v.onended = () => { cancelAnimationFrame(raf); draw(); setTimeout(() => { try { mr.stop(); } catch (e) {} }, 250); };
    mr.onstop = () => { try { src.disconnect(); } catch (e) {} ok(cancelRef && cancelRef.current ? null : new Blob(chunks, { type: (mr.mimeType || mime || 'video/webm').split(';')[0] })); };
    v.currentTime = 0; mr.start(1000); v.play().then(() => { raf = requestAnimationFrame(loop); }).catch((e) => { try { mr.stop(); } catch (x) {} bad(e); });
  });
  return out;
}
// Videon från ett jam med ackordet och pilarna ovanpå, i takt med det du spelade
function JamVideo({ r, url, vRef }) {
  const ownV = useRef(null), vR = vRef || ownV, chR = useRef(null), arR = useRef(null), [full, setFull] = useState(false);
  const [ex, setEx] = useState(0), [exMsg, setExMsg] = useState(''), cancelR = useRef(false);
  const doExport = async () => {
    cancelR.current = false; setExMsg(''); setEx(0.001); try { vR.current && vR.current.pause(); } catch (e) {}
    // starta uppspelningen direkt i trycket, annars får telefonen inte spela upp videon i bakgrunden
    const v0 = document.createElement('video'); v0.src = url; v0.playsInline = true; v0.preload = 'auto';
    try { const pp = v0.play(); if (pp) await pp.then(() => v0.pause()).catch(() => {}); } catch (e) {}
    try {
      const b = await exportJamVideo(r, url, (p) => setEx(Math.max(0.001, p)), cancelR, v0);
      if (b) {
        const d = new Date(r.at), nm = 'Jam ' + d.toLocaleDateString('sv-SE') + ' ' + d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }).replace(':', '-') + (/mp4/.test(b.type) ? '.mp4' : '.webm');
        let ok = true;
        if (NATIVE) ok = await saveFile(b, nm, 'Jamvideo med pilar'); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
        if (ok) await markRecSaved(r);
        setExMsg('Klart! Videon med ackord och pilar är sparad.');
      }
    } catch (e) { setExMsg('Det gick inte att göra videon (' + ((e && (e.name || e.message)) || 'okänt fel') + '). Ta en skärmbild och skicka till Claude.'); }
    setEx(0);
  };
  useEffect(() => {
    let raf = 0; const ev = r.ev || { on: [], segs: [] };
    const tick = () => {
      raf = requestAnimationFrame(tick); const v = vR.current; if (!v || !chR.current) return; const t = v.currentTime;
      const g = ev.segs.find((x) => t >= x[0] && t < x[1]), nm = g && CHORD_DB[g[2]] ? CHORD_DB[g[2]].name : '';
      if (chR.current.textContent !== nm) chR.current.textContent = nm;
      let o = null; for (let i = ev.on.length - 1; i >= 0; i--) if (ev.on[i][0] <= t + 0.02) { o = ev.on[i]; break; }
      const age = o ? t - o[0] : 9, el = arR.current; if (!el) return;
      el.dataset.d = o && age < 0.6 ? o[1] || 'D' : ''; el.style.opacity = o && age < 0.6 ? String(1 - age / 0.6) : '0';
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [r.id, r.ev]);
  return html`<div className=${'jv' + (full ? ' full' : '')}>
    <video ref=${vR} src=${url} controls playsInline preload="metadata"></video>
    <div className="jv-ov" aria-hidden="true"><b ref=${chR}></b><span ref=${arR} className="jv-ar"><i className="d">${I.down}</i><i className="u">${I.up}</i></span></div>
    <button className="jv-full" onClick=${() => setFull(!full)} aria-label=${full ? 'Mindre' : 'Större'}>${full ? '×' : '⤢'}</button>
  </div>
  <div className="jv-exp">
    ${ex ? html`<div className="js-busy"><span>Gör videon med pilar … ${Math.round(ex * 100)} %. Håll skärmen tänd.</span><div className="bar"><i style=${{ width: Math.round(ex * 100) + '%' }}></i></div></div>
      <button className="btn" onClick=${() => { cancelR.current = true; }}>Avbryt</button>`
    : html`<button className="btn primary" onClick=${doExport}>Spara video med ackord och pilar</button>`}
    ${exMsg ? html`<small className="muted">${exMsg}</small>` : null}
  </div>`;
}
// Jambladet: allt du spelade, ackord för ackord med varje slag upp eller ner, i takt med inspelningen
function jamRows(ev) {
  const segs = (ev.segs || []).slice().sort((a, b) => a[0] - b[0]), rows = [];
  for (const g of segs) { const l = rows[rows.length - 1]; if (l && l.k === g[2] && g[0] - l.t1 < 0.6) l.t1 = g[1]; else rows.push({ k: g[2], t0: g[0], t1: g[1], st: [] }); }
  for (const o of ev.on || []) {
    let r = null; for (const x of rows) { if (o[0] >= x.t0 - 0.15) r = x; else break; }
    if (!r || o[0] > r.t1 + 1.5) { r = { k: '', t0: o[0], t1: o[0], st: [] }; rows.push(r); rows.sort((a, b) => a.t0 - b.t0); }
    r.st.push(o); if (o[0] > r.t1) r.t1 = o[0];
  }
  return rows.filter((r) => r.st.length || r.t1 - r.t0 >= 0.8);
}
function JamSheet({ r, aRef }) {
  const ev = r.ev || { on: [], segs: [] }, rows = useMemo(() => jamRows(ev), [r.id, ev]);
  const listR = useRef(null), [cur, setCur] = useState(-1), [tNow, setTNow] = useState(-1);
  useEffect(() => {
    let raf = 0, last = -2;
    const tick = () => {
      raf = requestAnimationFrame(tick); const a = aRef && aRef.current; if (!a || a.paused) return;
      const t = a.currentTime; let i = -1; for (let j = 0; j < rows.length; j++) if (rows[j].t0 - 0.1 <= t) i = j; else break;
      setTNow(Math.round(t * 20) / 20);
      if (i !== last) { last = i; setCur(i); const el = listR.current && listR.current.children[i]; if (el && listR.current) listR.current.scrollTo({ top: el.offsetTop - listR.current.offsetTop - 40, behavior: 'smooth' }); }
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [rows]);
  const seek = (t) => { const a = aRef && aRef.current; if (!a) return; try { a.currentTime = Math.max(0, t - 0.3); a.play(); } catch (e) {} };
  const nD = ev.on.filter((o) => o[1] === 'D').length, nU = ev.on.filter((o) => o[1] === 'U').length;
  const chords = r.chords && r.chords.length ? r.chords : [...new Set(rows.map((x) => x.k).filter((k) => k && CHORD_DB[k]))];
  const nm = (k) => (CHORD_DB[k] ? CHORD_DB[k].name : k || '–');
  return html`<div className="jsheet">
    <div className="jam-stats">
      ${r.bpm ? html`<div className="stat"><b>${r.bpm}</b><span>BPM</span></div>` : null}
      <div className="stat"><b>${nD}</b><span>Nedslag ↓</span></div>
      <div className="stat"><b>${nU}</b><span>Uppslag ↑</span></div>
    </div>
    ${chords.length ? html`<div className="jam-block"><span className="label">Ackorden du använde</span><div className="ns-bars jam-bars">${chords.map((k) => html`<span key=${k}>${nm(k)}</span>`)}</div></div>` : null}
    ${r.pattern && r.pattern.some((d) => d !== '-') ? html`<div className="jam-block"><span className="label">Kompet${r.style ? ': ' + r.style : ''}</span><${BeatStrip} pattern=${r.pattern} accents=${[0]} cur=${-1} /></div>` : null}
    ${r.loop && r.loop.length ? html`<div className="jam-block"><span className="label">Rundan, takt för takt</span><div className="ns-bars jam-bars">${r.loop.map((b, i) => html`<span key=${i}>${[].concat(b).map(nm).join(' · ')}</span>`)}</div></div>` : null}
    ${r.parts && r.parts.length > 1 ? html`<div className="jam-block"><span className="label">Delar i jammet</span>
      <ol className="jam-parts">${r.parts.map((p, i) => html`<li key=${i}><div className="jp-head"><b>Del ${i + 1}</b><button className="linkbtn mono" onClick=${() => seek(p.from)}>${fmtDur(p.from)}–${fmtDur(p.to)}</button></div>
        <div className="jp-tags"><span>${p.bpm || '–'} BPM</span><span>${p.name}</span></div>
        ${p.pattern ? html`<${BeatStrip} pattern=${p.pattern} accents=${[0]} cur=${-1} />` : null}
        ${p.loop && p.loop.length ? html`<div className="ns-bars">${p.loop.map((b, j) => html`<span key=${j}>${[].concat(b).map(nm).join(' · ')}</span>`)}</div>` : null}</li>`)}</ol></div>` : null}
    ${rows.length ? html`<div className="jam-block"><span className="label">Hela jammet, slag för slag</span>
      <small className="muted">Tryck på en rad för att lyssna därifrån. Raden lyser medan inspelningen spelar.</small>
      <ol className="js-rows" ref=${listR}>${rows.map((x, i) => html`<li key=${i} className=${i === cur ? 'on' : ''} onClick=${() => seek(x.t0)}>
        <span className="js-t mono">${fmtDur(x.t0)}</span><b className="js-k">${nm(x.k)}</b>
        <span className="js-st">${x.st.map((o, j) => html`<i key=${j} className=${(o[1] === 'U' ? 'u' : o[1] === 'D' ? 'd' : 'q') + (i === cur && tNow >= o[0] - 0.02 && tNow < o[0] + 0.35 ? ' hit' : '')}>${o[1] === 'U' ? '↑' : o[1] === 'D' ? '↓' : '·'}</i>`)}</span>
      </li>`)}</ol></div>` : html`<p className="muted">Appen hörde inga tydliga slag i den här inspelningen.</p>`}
  </div>`;
}
function RecItem({ r: r0, onDel }) {
  const [r, setR] = useState(r0), [open, setOpen] = useState(false), [busy, setBusy] = useState(0), [err, setErr] = useState('');
  useEffect(() => { if (r0.saved && !r.saved) setR((x) => ({ ...x, saved: true })); }, [r0.saved]);
  const aRef = useRef(null), isJam = r.song === 'jam';
  const url = useMemo(() => URL.createObjectURL(r.blob), [r.id]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const hasEv = !!(r.ev && ((r.ev.on && r.ev.on.length) || (r.ev.segs && r.ev.segs.length)));
  const analyze = async () => {
    setErr(''); setBusy(0.01);
    try {
      const a = await analyzeAudioFile(r.blob, false, (p) => setBusy(Math.max(0.01, p)), true);
      const n = { ...r, deep: true, ev: a.ev, bpm: a.bpm || r.bpm, pattern: a.pattern, loop: a.loop, style: a.name, chords: a.chords, parts: a.parts };
      await RecDB.put(n); setR(n); setOpen(true);
    } catch (e) { setErr('Inspelningen gick inte att läsa.'); }
    setBusy(0);
  };
  const d = new Date(r.at), when = d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  const ext = r.kind === 'video' ? (/mp4/.test(r.blob.type) ? 'mp4' : 'webm') : /mp4/.test(r.blob.type) ? 'm4a' : 'webm';
  return html`<li className="rec-item">
    <div className="rec-meta"><b>${when}</b><span>${fmtDur(r.dur)}${r.bpm ? ' · ' + r.bpm + ' BPM' : ''}${isJam ? (r.saved ? html` · <em className="rec-ok">✓ sparad i telefonen</em>` : html` · <em className="rec-unsaved">bara i appen</em>`) : null}</span></div>
    ${!isJam && r.pattern && r.pattern.some((d) => d !== '-') ? html`<div className="rec-strum">${r.loop && r.loop.length ? html`<div className="ns-bars">${r.loop.slice(0, 8).map((b, i) => html`<span key=${i}>${[].concat(b).map((k) => (CHORD_DB[k] ? CHORD_DB[k].name : k)).join(' · ')}</span>`)}</div>` : null}<${BeatStrip} pattern=${r.pattern} accents=${[0]} cur=${-1} /></div>` : null}
    ${r.kind === 'video' ? html`<${JamVideo} r=${r} url=${url} vRef=${aRef} />` : html`<audio ref=${aRef} controls preload="metadata" src=${url}></audio>`}
    <a className="rec-x" href=${url} download=${recFileName(r)} onClick=${NATIVE ? (e) => { e.preventDefault(); saveRec(r).then((n) => n && setR(n)).catch(() => {}); } : () => { const n = { ...r, saved: true }; RecDB.put(n).then(() => setR(n)).catch(() => {}); }} title="Spara i telefonen" aria-label="Spara inspelningen i telefonen">↓</a>
    <button className="rec-x" onClick=${() => shareRec(r).catch(() => flashMsg('Det gick inte att dela inspelningen.'))} title="Dela" aria-label="Dela inspelningen"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6" /><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="19" r="2.6" /><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3" /></svg></button>
    <button className="rec-x" onClick=${() => onDel(r.id)} title="Ta bort" aria-label="Ta bort inspelningen">×</button>
    ${isJam ? html`<div className="rec-sheet">
      ${busy ? html`<div className="js-busy"><span>Lyssnar igenom inspelningen … ${Math.round(busy * 100)} %</span><div className="bar"><i style=${{ width: Math.round(busy * 100) + '%' }}></i></div></div>`
      : hasEv ? html`<div className="row" style=${{ flexWrap: 'wrap', gap: 8 }}><button className=${'btn' + (open ? '' : ' primary')} onClick=${() => setOpen(!open)}>${open ? 'Dölj ackord och slag' : 'Visa ackord och slag'}</button>
          ${r.deep ? null : html`<button className="btn" onClick=${analyze} title="Lyssnar igenom hela inspelningen i efterhand. Träffar ofta ackordbytena och slagen bättre än det appen hann höra live.">Lyssna igenom noggrant</button>`}</div>`
      : html`<button className="btn primary" onClick=${analyze}>Ta fram ackord och slag</button>`}
      ${err ? html`<small className="muted">${err}</small>` : null}
      ${open && hasEv ? html`<${JamSheet} r=${r} aRef=${aRef} />` : null}
    </div>` : null}
  </li>`;
}

