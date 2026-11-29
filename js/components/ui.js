// Konfetti vid belöningar (egen liten motor, inga beroenden). Respekterar "minska rörelse".
function confetti(power = 1) {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.className = 'confetti'; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; document.body.appendChild(cv);
  const x = cv.getContext('2d'), cs = getComputedStyle(document.documentElement);
  const cols = ['--ember', '--leaf', '--brass', '--sky'].map((v) => cs.getPropertyValue(v).trim() || '#c65');
  cols.push('#ffd23f');
  const N = Math.round(90 * power), P = [];
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, a = (-90 + side * (25 + Math.random() * 30)) * Math.PI / 180, v = (9 + Math.random() * 9) * dpr * (0.8 + power * 0.2);
    P.push({ x: (side < 0 ? 0.12 : 0.88) * cv.width, y: cv.height * 0.85, vx: -side * Math.abs(Math.cos(a)) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
      w: (6 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr, c: cols[i % cols.length] });
  }
  let t0 = performance.now();
  const step = (now) => {
    const age = (now - t0) / 1000; x.clearRect(0, 0, cv.width, cv.height);
    for (const p of P) { p.vy += 0.32 * dpr; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1.6) / 0.8); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); x.restore(); }
    if (age < 2.4) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

/* ---------------------------------------------------------------- icons */
const I = {
  play: html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>`,
  stop: html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  down: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M5 13l7 7 7-7"/></svg>`,
  up: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg>`,
  vol: html`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>`,
  mute: html`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg>`,
  spark: html`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>`,
};
/* ---------------------------------------------------------------- components */
function Diagram({ k, easy, selected, onClick, hide = false }) {
  const ch = CHORD_DB[k], d = voicing(k, easy), X = (i) => 16 + i * 17.6, Y = (f) => 26 + f * 19;
  return html`<button className=${'dg' + (selected ? ' sel' : '')} onClick=${onClick} aria-label=${hide ? 'Lyssna på ackordet' : 'Visa och spela ' + ch.fullName}>
    <div className="hd"><span className="nm">${hide ? '?' : ch.name}</span>${d.barre ? html`<span className="badge">Barré</span>` : null}</div>
    <svg viewBox="0 0 120 146" aria-hidden="true">
      <rect x=${X(0)} y="26" width=${X(5) - X(0)} height="95" fill="var(--surface-2)" />
      <line x1=${X(0) - 1} y1="26" x2=${X(5) + 1} y2="26" stroke="var(--bone)" strokeWidth="4" />
      ${[1, 2, 3, 4, 5].map((f) => html`<line key=${f} x1=${X(0)} y1=${Y(f)} x2=${X(5)} y2=${Y(f)} stroke="var(--faint)" strokeWidth="1.2" />`)}
      ${[0, 1, 2, 3, 4, 5].map((i) => html`<g key=${i}>
        <line x1=${X(i)} y1="26" x2=${X(i)} y2=${Y(5)} stroke=${i < 3 ? 'var(--muted)' : 'var(--text)'} strokeWidth=${i < 3 ? 1.9 - i * 0.2 : 1} opacity=${d.frets[i] < 0 ? 0.35 : 0.85} />
        ${d.frets[i] === -1 ? html`<text x=${X(i)} y="17" textAnchor="middle" fill="var(--ember)" fontSize="13" fontWeight="800">×</text>` : null}
        ${d.frets[i] === 0 ? html`<circle cx=${X(i)} cy="13" r="4" fill="none" stroke="var(--leaf)" strokeWidth="1.7" />` : null}
        <text x=${X(i)} y="140" textAnchor="middle" fill=${d.fingers[i] ? 'var(--text)' : 'var(--faint)'} fontSize="13" fontWeight="700" fontFamily="var(--f-mono)">${d.fingers[i] || '–'}</text>
      </g>`)}
      ${d.barre ? html`<rect x=${X(d.barre.from) - 7} y=${Y(d.barre.fret) - 15.5} width=${X(d.barre.to) - X(d.barre.from) + 14} height="13" rx="6.5" fill=${FINGERS[d.barre.finger].c} />` : null}
      ${[0, 1, 2, 3, 4, 5].map((i) => d.frets[i] > 0 ? html`<g key=${'d' + i}>
        <circle cx=${X(i)} cy=${Y(d.frets[i]) - 9.5} r="7" fill=${FINGERS[d.fingers[i]] ? FINGERS[d.fingers[i]].c : 'var(--text)'} />
        <text x=${X(i)} y=${Y(d.frets[i]) - 6} textAnchor="middle" fill="#111" fontSize="11" fontWeight="800">${d.fingers[i] || ''}</text></g>` : null)}
    </svg>
    <span className=${'ft' + (easy && ch.easy.note && !hide ? ' easy' : '')}>${hide ? 'Klicka för att lyssna' : easy && ch.easy.note ? ch.easy.note : ch.fullName}</span>
  </button>`;
}

function useNarrow(q = '(max-width: 600px)') {
  const mq = useMemo(() => window.matchMedia(q), [q]);
  const [m, setM] = useState(mq.matches);
  useEffect(() => { const h = () => setM(mq.matches); mq.addEventListener ? mq.addEventListener('change', h) : mq.addListener(h); return () => (mq.removeEventListener ? mq.removeEventListener('change', h) : mq.removeListener(h)); }, [mq]);
  return m;
}

function Fretboard({ k, ghost = null, easy, title, extra }) {
  const ch = CHORD_DB[k], d = voicing(k, easy), gd = ghost ? voicing(ghost, easy) : null;
  const [vib, setVib] = useState([]);
  useEffect(() => {
    let to; const h = (e) => { setVib(e.detail); clearTimeout(to); to = setTimeout(() => setVib([]), 380); };
    window.addEventListener('ng-pluck', h); return () => { window.removeEventListener('ng-pluck', h); clearTimeout(to); };
  }, []);
  const narrow = useNarrow();
  const NUT = 92, FW = 126, X = (f) => NUT + (f - 0.5) * FW, Y = (i) => 42 + i * 31;
  const pluck = (i) => {
    if (d.frets[i] < 0) return; const s = STRINGS[i];
    engine.note(fq(s.freq, d.frets[i]), engine.now(), { vel: 1, wound: s.wound });
    window.dispatchEvent(new CustomEvent('ng-pluck', { detail: [i] }));
  };
  if (narrow) {
    // Stående greppbräda för mobil: strängarna lodrätt, som ett stort ackorddiagram
    const SX = (i) => 52 + i * 42, FY = (f) => 64 + f * 60, DY = (f) => FY(f) - 30;
    return html`<section className="board" aria-label="Greppbräda">
      <div className="row between" style=${{ marginBottom: 6 }}>
        <div style=${{ minWidth: 0 }}><div className="label">${ghost ? 'Streckat = nästa grepp' : 'Tryck på en sträng'}</div>
          <h3 style=${{ fontSize: 20 }}>${title || ch.fullName}</h3></div>
        <button className="btn primary" onClick=${() => engine.playChord(d.frets)}>Slå an</button>
      </div>
      ${!title ? html`<p className="muted" style=${{ fontSize: 13, marginBottom: 6 }}>${ch.description}</p>` : null}
      ${extra ? html`<div className="row" style=${{ marginBottom: 6 }}>${extra}</div>` : null}
      <svg viewBox="0 0 300 380" style=${{ width: '100%', maxWidth: 360, display: 'block', margin: '0 auto', userSelect: 'none' }}>
        <defs><linearGradient id="woodv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--wood-1)"/><stop offset=".5" stopColor="var(--wood-2)"/><stop offset="1" stopColor="var(--wood-1)"/></linearGradient></defs>
        <rect x="34" y=${FY(0)} width="252" height=${FY(5) - FY(0) + 6} rx="4" fill="url(#woodv)" />
        <rect x="30" y=${FY(0) - 8} width="260" height="10" rx="3" fill="var(--bone)" />
        ${[1, 2, 3, 4, 5].map((f) => html`<g key=${f}><rect x="34" y=${FY(f) - 2} width="252" height="4" fill="#cfc6b6" />
          <text x="18" y=${DY(f) + 4} textAnchor="middle" fill="var(--muted)" fontSize="12" fontWeight="700" fontFamily="var(--f-mono)">${f}</text></g>`)}
        <circle cx="160" cy=${DY(3)} r="6" fill="var(--bone)" opacity=".3" /><circle cx="160" cy=${DY(5)} r="6" fill="var(--bone)" opacity=".3" />
        ${d.barre ? html`<rect x=${SX(d.barre.from) - 17} y=${DY(d.barre.fret) - 17} width=${SX(d.barre.to) - SX(d.barre.from) + 34} height="34" rx="17" fill=${FINGERS[d.barre.finger].c} opacity=".38" />` : null}
        ${STRINGS.map((s, i) => {
          const f = d.frets[i], fi = d.fingers[i], x = SX(i), nf = gd ? gd.frets[i] : null, nfi = gd ? gd.fingers[i] : null;
          const anchor = gd && f > 0 && f === nf && fi === nfi;
          return html`<g key=${i} className=${'str' + (vib.includes(i) ? ' vibx' : '')} onClick=${() => pluck(i)}>
            <rect x=${x - 21} y="0" width="42" height="380" fill="transparent" />
            <text x=${x} y="16" textAnchor="middle" fill="var(--muted)" fontSize="13" fontWeight="800" fontFamily="var(--f-mono)">${s.note}</text>
            ${f === -1 ? html`<text x=${x} y="42" textAnchor="middle" fill="var(--ember)" fontSize="18" fontWeight="800">×</text>` : null}
            ${f === 0 ? html`<circle cx=${x} cy="36" r="8" fill="none" stroke="var(--leaf)" strokeWidth="2.6" />` : null}
            <g className="line"><line x1=${x} y1=${FY(0) - 4} x2=${x} y2=${FY(5) + 6} stroke=${s.wound ? '#b9ad97' : '#d6ecf6'} strokeWidth=${s.wound ? s.th : s.th + 0.6} strokeDasharray=${s.wound ? '2 1' : null} opacity=${f === -1 ? 0.3 : s.wound ? 1 : 0.75} /></g>
            ${gd && nf > 0 && !anchor ? html`<g><circle cx=${x} cy=${DY(nf)} r="15" fill="var(--surface)" stroke=${FINGERS[nfi] ? FINGERS[nfi].c : 'var(--muted)'} strokeWidth="2.4" strokeDasharray="4 3" />
              <text x=${x} y=${DY(nf) + 5} textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="800">${nfi}</text></g>` : null}
            ${f > 0 ? html`<g>${anchor ? html`<circle cx=${x} cy=${DY(f)} r="21" fill="none" stroke="var(--brass)" strokeWidth="2.6" />` : null}
              <circle cx=${x} cy=${DY(f)} r="16" fill=${FINGERS[fi] ? FINGERS[fi].c : 'var(--brass)'} stroke="rgba(0,0,0,.35)" strokeWidth="1" />
              <text x=${x} y=${DY(f) + 6} textAnchor="middle" fill="#111" fontSize="16" fontWeight="800">${fi}</text></g>` : null}
          </g>`;
        })}
      </svg>
      <div className="legend">${Object.entries(FINGERS).map(([n, f]) => html`<span key=${n}><span className="dot" style=${{ background: f.c }}>${n}</span>${f.name}</span>`)}</div>
    </section>`;
  }
  return html`<section className="board" aria-label="Greppbräda">
    <div className="row between" style=${{ marginBottom: 10 }}>
      <div style=${{ minWidth: 0 }}>
        <div className="label">${ghost ? 'Ackordbyte · streckade ringar visar nästa grepp' : 'Greppbräda · sett uppifrån när gitarren ligger i knät'}</div>
        <h3 style=${{ fontSize: 18, marginTop: 2 }}>${title || html`${ch.fullName} <span className="muted" style=${{ fontWeight: 500, fontFamily: 'var(--f-body)', fontSize: 14 }}>${ch.description}</span>`}</h3>
      </div>
      <div className="row">${extra}<button className="btn primary" onClick=${() => engine.playChord(d.frets)}>Slå an ${ch.name}</button></div>
    </div>
    <div className="board-scroll">
      <svg viewBox="0 0 740 250">
        <defs>
          <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--wood-1)"/><stop offset=".5" stopColor="var(--wood-2)"/><stop offset="1" stopColor="var(--wood-1)"/></linearGradient>
          <pattern id="wound" width="3" height="8" patternUnits="userSpaceOnUse"><rect width="3" height="8" fill="#b9ad97"/><line x1="0" y1="0" x2="0" y2="8" stroke="#6d6252" strokeWidth="1"/></pattern>
        </defs>
        <rect x=${NUT} y="22" width="640" height="196" rx="4" fill="url(#wood)" />
        <rect x=${NUT - 10} y="19" width="11" height="202" rx="3" fill="var(--bone)" />
        ${[1, 2, 3, 4, 5].map((f) => html`<g key=${f}>
          <rect x=${NUT + f * FW - 2} y="22" width="4" height="196" fill="#cfc6b6" />
          <text x=${X(f)} y="242" textAnchor="middle" fill="var(--muted)" fontSize="11" fontWeight="700" letterSpacing="1.5">BAND ${f}</text></g>`)}
        <circle cx=${X(3)} cy="120" r="7" fill="var(--bone)" opacity=".3" />
        <circle cx=${X(5)} cy="120" r="7" fill="var(--bone)" opacity=".3" />
        ${d.barre ? html`<rect x=${X(d.barre.fret) - 15} y=${Y(d.barre.from) - 15} width="30" height=${Y(d.barre.to) - Y(d.barre.from) + 30} rx="15" fill=${FINGERS[d.barre.finger].c} opacity=".38" />` : null}
        ${STRINGS.map((s, i) => {
          const f = d.frets[i], fi = d.fingers[i], y = Y(i);
          const nf = gd ? gd.frets[i] : null, nfi = gd ? gd.fingers[i] : null;
          const anchor = gd && f > 0 && f === nf && fi === nfi;
          return html`<g key=${i} className=${'str' + (vib.includes(i) ? ' vib' : '')} onClick=${() => pluck(i)}>
            <rect x="0" y=${y - 15} width="740" height="30" fill="transparent" />
            <text x="8" y=${y + 4} fill="var(--muted)" fontSize="12" fontWeight="700" fontFamily="var(--f-mono)">${s.n} ${s.note}</text>
            ${f === -1 ? html`<text x="62" y=${y + 5} textAnchor="middle" fill="var(--ember)" fontSize="15" fontWeight="800">×</text>` : null}
            ${f === 0 ? html`<circle cx="62" cy=${y} r="7" fill="none" stroke="var(--leaf)" strokeWidth="2.4" />` : null}
            <g className="line">
              <line x1=${NUT - 10} y1=${y} x2="732" y2=${y} stroke=${s.wound ? 'url(#wound)' : '#d6ecf6'} strokeWidth=${s.wound ? s.th : s.th + 0.6} opacity=${f === -1 ? 0.3 : s.wound ? 1 : 0.7} />
              ${!s.wound ? html`<line x1=${NUT - 10} y1=${y - 0.6} x2="732" y2=${y - 0.6} stroke="#fff" strokeWidth=".8" opacity=${f === -1 ? 0.15 : 0.6} />` : null}
            </g>
            ${gd && nf > 0 && !anchor ? html`<g opacity=".9">
              <circle cx=${X(nf)} cy=${y} r="13" fill="var(--surface)" stroke=${FINGERS[nfi] ? FINGERS[nfi].c : 'var(--muted)'} strokeWidth="2.4" strokeDasharray="4 3" />
              <text x=${X(nf)} y=${y + 4} textAnchor="middle" fill="var(--text)" fontSize="11" fontWeight="800">${nfi}</text></g>` : null}
            ${f > 0 ? html`<g>
              ${anchor ? html`<circle cx=${X(f)} cy=${y} r="19" fill="none" stroke="var(--brass)" strokeWidth="2.6" />` : null}
              <circle cx=${X(f)} cy=${y} r="14" fill=${FINGERS[fi] ? FINGERS[fi].c : 'var(--brass)'} stroke="rgba(0,0,0,.35)" strokeWidth="1" />
              <text x=${X(f)} y=${y + 5} textAnchor="middle" fill="#111" fontSize="14" fontWeight="800">${fi}</text></g>` : null}
          </g>`;
        })}
      </svg>
    </div>
    <div className="legend">
      ${Object.entries(FINGERS).map(([n, f]) => html`<span key=${n}><span className="dot" style=${{ background: f.c }}>${n}</span>${f.name}</span>`)}
      <span style=${{ marginLeft: 'auto' }}>Klicka på en sträng för att knäppa den</span>
    </div>
  </section>`;
}

