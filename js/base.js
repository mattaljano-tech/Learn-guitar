const { useState, useEffect, useRef, useMemo } = React;
/* Datalagring: allt sparas under nycklar som börjar med ng- (inspelningar och samplingar i IndexedDB 'ng-rec').
   Lagringen är versionsmärkt, så att en framtida ändring av formatet kan flytta gammal data utan att något går förlorat. */
const NG_SCHEMA = 3;
// Körs appen som riktig Android-app (Capacitor)? Då sparas och delas filer via appens egna funktioner.
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const blobB64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(b); });
function flashMsg(t) {
  const d = document.createElement('div'); d.textContent = t; d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;background:#1f2a24;color:#fff;padding:10px 16px;border-radius:12px;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4);max-width:88vw;text-align:center';
  document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
}
async function writeCache(blob, name) {
  const P = window.Capacitor.Plugins, CH = 3 * 1024 * 1024; let w = null;
  for (let o = 0; o < Math.max(1, blob.size); o += CH) {
    const data = await blobB64(blob.slice(o, o + CH));
    if (o === 0) w = await P.Filesystem.writeFile({ path: name, data, directory: 'CACHE' });
    else await P.Filesystem.appendFile({ path: name, data, directory: 'CACHE' });
  }
  return w;
}
async function saveFile(blob, name, title) {
  if (NATIVE) {
    const P = window.Capacitor.Plugins, w = await writeCache(blob, name);
    // Spara direkt i telefonen (film -> Filmer/NylonGitarr, ljud -> Musik/NylonGitarr, annat -> Hämtade filer/NylonGitarr).
    // Delningsmenyn används bara om telefonen är för gammal för det.
    const ext = (name.split('.').pop() || '').toLowerCase();
    const mime = blob.type || ({ mp4: 'video/mp4', webm: 'video/webm', m4a: 'audio/mp4', wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', json: 'application/json' }[ext] || 'application/octet-stream');
    if (P.NgNative && P.NgNative.saveToDevice) {
      try {
        const r = await P.NgNative.saveToDevice({ path: name, name, mime });
        try { await P.Filesystem.deleteFile({ path: name, directory: 'CACHE' }); } catch (e) {}
        const where = /^video/.test(mime) ? 'Filmer › NylonGitarr (syns i Galleriet)' : /^audio/.test(mime) ? 'Musik › NylonGitarr' : 'Hämtade filer › NylonGitarr';
        flashMsg('✓ Sparad i telefonen: ' + where);
        return true;
      } catch (e) { /* faller tillbaka på delningsmenyn */ }
    }
    try { await P.Share.share({ title: title || name, url: w.uri, dialogTitle: title || 'Spara eller dela' }); } catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; return false; }
    return true;
  }
  const file = new File([blob], name, { type: blob.type });
  const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: title || name }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
(function migrate() {
  try {
    const v = +(localStorage.getItem('ng-schema') || 1);
    if (v < 2) { /* v1 → v2: samma format, bara versionsmärkning */ }
    // v2 → v3: ng-progress får Låtstegen i kapitel. Själva flytten görs i progFrom (data-course.js) varje gång framstegen läses,
    // så att även data från synk, säkerhetskopia eller en flyttkod med gammalt format följer med.
    localStorage.setItem('ng-schema', String(NG_SCHEMA));
  } catch (e) {}
  // be webbläsaren att inte rensa appens data automatiskt när telefonen får ont om plats
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then((ok) => ok || navigator.storage.persist()); } catch (e) {}
})();
try { const MIG = { salvia: 'ceder', riddim: 'valnot', svartvit: 'valnot', neon: 'valnot' }; let sk = localStorage.getItem('ng-skin2'); if (MIG[sk]) { sk = MIG[sk]; localStorage.setItem('ng-skin2', sk); } const dk = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.setAttribute('data-skin', sk === 'auto' ? (dk ? 'valnot' : 'ceder') : ['ceder', 'valnot', 'sol'].indexOf(sk) >= 0 ? sk : 'ceder'); } catch (e) { document.documentElement.setAttribute('data-skin', 'ceder'); }
/* Inbyggd mallmotor (ersätter htm-biblioteket, inga externa beroenden) */
const html = (() => {
  const P = '', cache = new WeakMap(), VOID = { input: 1, br: 1, img: 1, hr: 1, meta: 1, link: 1 };
  const parse = (strings) => {
    const src = strings.join(P); let i = 0, vi = 0;
    const clean = (t) => t.replace(/^\s*\n\s*|\s*\n\s*$/g, '');
    const nodes = (closeTag) => {
      const out = []; let text = '';
      const flush = () => { const t = clean(text); if (t) out.push({ t: 'x', v: t }); text = ''; };
      while (i < src.length) {
        const c = src[i];
        if (c === P) { flush(); out.push({ t: 'v', i: vi++ }); i++; continue; }
        if (c === '<') {
          if (src[i + 1] === '/') { flush(); const e = src.indexOf('>', i); for (let k = i; k < e; k++) if (src[k] === P) vi++; i = e + 1; return out; }
          flush(); out.push(el()); continue;
        }
        text += c; i++;
      }
      flush(); return out;
    };
    const el = () => {
      i++; let type;
      if (src[i] === P) { type = { i: vi++ }; i++; }
      else { const m = /^[A-Za-z][\w:.-]*/.exec(src.slice(i)); type = m[0]; i += m[0].length; }
      const props = [];
      for (;;) {
        while (/\s/.test(src[i])) i++;
        if (src.startsWith('/>', i)) { i += 2; return { t: 'e', type, props, kids: [] }; }
        if (src[i] === '>') { i++; break; }
        if (src.startsWith('...' + P, i)) { props.push({ spread: vi++ }); i += 4; continue; }
        const m = /^[^\s=/>]+/.exec(src.slice(i)); const name = m[0]; i += name.length;
        if (src[i] === '=') {
          i++;
          if (src[i] === P) { props.push({ name, i: vi++ }); i++; }
          else if (src[i] === '"' || src[i] === "'") { const q = src[i], e = src.indexOf(q, i + 1); props.push({ name, s: src.slice(i + 1, e) }); i = e + 1; }
          else { const m2 = /^[^\s/>]+/.exec(src.slice(i)); props.push({ name, s: m2[0] }); i += m2[0].length; }
        } else props.push({ name, s: true });
      }
      if (typeof type === 'string' && VOID[type]) return { t: 'e', type, props, kids: [] };
      return { t: 'e', type, props, kids: nodes() };
    };
    const root = nodes(); return root;
  };
  const build = (n, v) => {
    if (n.t === 'x') return n.v;
    if (n.t === 'v') return v[n.i];
    const props = {};
    for (const p of n.props) {
      if (p.spread !== undefined) Object.assign(props, v[p.spread]);
      else props[p.name === 'class' ? 'className' : /^(aria|data)-/.test(p.name) ? p.name : p.name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = p.i !== undefined ? v[p.i] : p.s;
    }
    const type = typeof n.type === 'string' ? n.type : v[n.type.i];
    return React.createElement(type, props, ...n.kids.map((k) => build(k, v)));
  };
  return (strings, ...values) => {
    let ast = cache.get(strings); if (!ast) { ast = parse(strings); cache.set(strings, ast); }
    return ast.length === 1 ? build(ast[0], values) : ast.map((n) => build(n, values));
  };
})();


