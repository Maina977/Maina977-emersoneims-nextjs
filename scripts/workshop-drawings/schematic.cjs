// Workshop schematic and harness/sensor-location drawing engine (EmersonEIMS, 2026-12-14).
// Current-flow style: supply rails 30 and 15 across the top, earth (31) along the bottom, one numbered
// current path per column. Relay coils show the paths of their contacts and contacts the path of their coil.
// Every drawing is original: no maker's wire numbers, colours or pin numbers are claimed.
'use strict';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(s, n) {
  const out = []; let line = '';
  for (const w of String(s).split(/\s+/)) {
    if (!line) line = w; else if ((line + ' ' + w).length <= n) line += ' ' + w; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  return out;
}
const textLines = (x, y, lines, attrs = '', lh = 12) => lines.map((l, i) => `<text x="${x}" y="${y + i * lh}" ${attrs}>${esc(l)}</text>`).join('');

// ---------------------------------------------------------------- schematic -------------------------------------
const COL = 106, PADL = 36, R30 = 46, R15 = 104, Y0 = 136;
const HGT = { fuse: 46, sw: 56, ps: 56, ts: 56, ls: 56, prox: 56, contact: 56, coil: 54, lamp: 50, motor: 56, y: 54, horn: 50, buzzer: 46, heater: 56, res: 46, diode: 42, to: 40, battery: 60, starter: 76, alt: 70, sender: 56, gauge: 52, ecu: 50 };

const lbl = (x, y, it) => {
  const head = it.id ? `<tspan font-weight="bold">${esc(it.id)}</tspan>${it.term ? ' ' + esc(it.term) : ''}` : '';
  const body = wrap(it.label || '', 14).slice(0, 4);
  const xr = it.xref ? `<text x="${x}" y="${y + 12 * (body.length + (head ? 1 : 0)) - 2}" font-size="9" fill="#1864ab">${esc(it.xref)}</text>` : '';
  return (head ? `<text x="${x}" y="${y - 2}" font-size="10.5">${head}</text>` : '') + textLines(x, y + (head ? 10 : 0), body, 'font-size="9.5" fill="#333"', 10.5) + xr;
};
const erase = (x, y, w, h) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="#fff"/>`;

const SYM = {
  fuse: (x, y) => `<rect x="${x - 5}" y="${y - 14}" width="10" height="28" fill="#fff" stroke="#111" stroke-width="1.3"/><line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}" stroke="#111"/>`,
  sw: (x, y, it) => erase(x, y, 22, 30) + `<circle cx="${x}" cy="${y - 14}" r="2.2" fill="#111"/><circle cx="${x}" cy="${y + 14}" r="2.2" fill="#111"/>` +
    (it.nc ? `<line x1="${x}" y1="${y + 14}" x2="${x + 7}" y2="${y - 12}" stroke="#111" stroke-width="1.6"/><line x1="${x - 2}" y1="${y - 14}" x2="${x + 10}" y2="${y - 14}" stroke="#111" stroke-width="1.6"/>`
      : `<line x1="${x}" y1="${y + 14}" x2="${x - 12}" y2="${y - 9}" stroke="#111" stroke-width="1.6"/>`),
  contact: (x, y, it) => SYM.sw(x, y, it),
  coil: (x, y) => `<rect x="${x - 12}" y="${y - 15}" width="24" height="30" fill="#fff" stroke="#111" stroke-width="1.4"/><line x1="${x - 12}" y1="${y + 15}" x2="${x + 12}" y2="${y - 15}" stroke="#111"/>`,
  lamp: (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="#111" stroke-width="1.4"/><path d="M${x - 8.5} ${y - 8.5}L${x + 8.5} ${y + 8.5}M${x + 8.5} ${y - 8.5}L${x - 8.5} ${y + 8.5}" stroke="#111"/>`,
  motor: (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#111" stroke-width="1.4"/><text x="${x}" y="${y + 5}" font-size="14" text-anchor="middle" font-weight="bold">M</text>`,
  y: (x, y) => `<rect x="${x - 12}" y="${y - 13}" width="24" height="26" fill="#fff" stroke="#111" stroke-width="1.4"/><line x1="${x - 12}" y1="${y + 13}" x2="${x + 12}" y2="${y - 13}" stroke="#111"/><path d="M${x - 24} ${y - 6}h8v12h-8z" fill="#fff" stroke="#111"/><path d="M${x - 20} ${y - 6}v12" stroke="#111"/>`,
  horn: (x, y) => erase(x, y, 26, 26) + `<path d="M${x - 6} ${y - 11}h12v6l8 10h-28l8-10z" fill="#fff" stroke="#111" stroke-width="1.3"/>`,
  buzzer: (x, y) => `<path d="M${x - 12} ${y + 6}a12 12 0 0 1 24 0z" fill="#fff" stroke="#111" stroke-width="1.3"/><line x1="${x}" y1="${y - 6}" x2="${x}" y2="${y + 6}" stroke="#111" opacity="0"/>`,
  heater: (x, y) => `<rect x="${x - 9}" y="${y - 18}" width="18" height="36" fill="#fff" stroke="#111" stroke-width="1.4"/><path d="M${x} ${y - 14}l6 4l-12 6l12 6l-12 6l6 4" fill="none" stroke="#c92a2a" stroke-width="1.3"/>`,
  res: (x, y) => `<rect x="${x - 6}" y="${y - 15}" width="12" height="30" fill="#fff" stroke="#111" stroke-width="1.4"/>`,
  diode: (x, y, it) => it && it.up ? `<path d="M${x - 9} ${y + 7}h18l-9 -13z" fill="#111"/><line x1="${x - 10}" y1="${y - 7}" x2="${x + 10}" y2="${y - 7}" stroke="#111" stroke-width="2"/>`
    : `<path d="M${x - 9} ${y - 7}h18l-9 13z" fill="#111"/><line x1="${x - 10}" y1="${y + 7}" x2="${x + 10}" y2="${y + 7}" stroke="#111" stroke-width="2"/>`,
  sender: (x, y) => `<rect x="${x - 9}" y="${y - 16}" width="18" height="32" fill="#fff" stroke="#111" stroke-width="1.4"/><path d="M${x - 14} ${y + 12}L${x + 12} ${y - 14}" stroke="#111"/><path d="M${x + 12} ${y - 14}l-7 1l5 5z" fill="#111"/>`,
  gauge: (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#111" stroke-width="1.4"/><path d="M${x - 7} ${y + 6}L${x + 6} ${y - 7}" stroke="#c92a2a" stroke-width="2"/>`,
  battery: (x, y) => erase(x, y, 40, 40) + [-14, 2].map((d) => `<line x1="${x - 16}" y1="${y + d}" x2="${x + 16}" y2="${y + d}" stroke="#111" stroke-width="1.6"/><line x1="${x - 9}" y1="${y + d + 8}" x2="${x + 9}" y2="${y + d + 8}" stroke="#111" stroke-width="4"/>`).join('') + `<text x="${x - 24}" y="${y - 12}" font-size="11" font-weight="bold">+</text>`,
  starter: (x, y, it) => `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="${x}" y="${y + 6}" font-size="17" text-anchor="middle" font-weight="bold">M</text><text x="${x - 30}" y="${y - 18}" font-size="9">30</text><text x="${x + 16}" y="${y - 22}" font-size="9">50</text>`,
  alt: (x, y, it) => it && it.pm ? `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="${x}" y="${y + 2}" font-size="15" text-anchor="middle" font-weight="bold">G</text><text x="${x}" y="${y + 14}" font-size="11" text-anchor="middle">~</text>` : `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="${x}" y="${y + 2}" font-size="15" text-anchor="middle" font-weight="bold">G</text><text x="${x}" y="${y + 14}" font-size="11" text-anchor="middle">~</text><text x="${x - 32}" y="${y - 16}" font-size="9">B+</text><text x="${x + 15}" y="${y - 20}" font-size="9">D+</text>`,
  to: (x, y) => `<path d="M${x - 5} ${y - 4}l5 8l5-8z" fill="#111"/>`,
};
SYM.ps = (x, y, it) => SYM.sw(x, y, it) + (it.right // sensing element to the right (rail frames, where the left is the previous column's label)
  ? `<rect x="${x + 5}" y="${y - 8}" width="14" height="16" fill="#fff" stroke="#111"/><text x="${x + 12}" y="${y + 4}" font-size="10" text-anchor="middle">${it.sense || 'p'}</text><line x1="${x - 5}" y1="${y}" x2="${x + 5}" y2="${y}" stroke="#111" stroke-dasharray="2 2"/>`
  : `<rect x="${x - 36}" y="${y - 8}" width="14" height="16" fill="#fff" stroke="#111"/><text x="${x - 29}" y="${y + 4}" font-size="10" text-anchor="middle">${it.sense || 'p'}</text><line x1="${x - 22}" y1="${y}" x2="${x - 6}" y2="${y}" stroke="#111" stroke-dasharray="2 2"/>`);
SYM.ts = (x, y, it) => SYM.ps(x, y, { ...it, sense: 't°' });
SYM.ls = (x, y, it) => SYM.ps(x, y, { ...it, sense: 'L' });
SYM.prox = (x, y, it) => SYM.ps(x, y, { ...it, sense: '◇' });

function railFrame(fr, num) {
  // fr.paths: [{rail:'30'|'15', items:[...], gnd:true|false}]
  const n = fr.paths.length, w = PADL + n * COL + 10;
  let maxY = 0;
  const cols = fr.paths.map((p, i) => {
    const cx = PADL + i * COL + 30; let y = Y0; const pos = [];
    for (const it of p.items) { const lh = it.t === 'to' ? 0 : 14 + 10.5 * wrap(it.label || '', 14).slice(0, 4).length + (it.xref ? 12 : 0); const h = Math.max(HGT[it.t] || 50, lh + 6); pos.push(y + h / 2 - (h - (HGT[it.t] || 50)) / 2); y += h; }
    maxY = Math.max(maxY, y);
    return { p, cx, pos, end: y };
  });
  return { w, minH: maxY + 70, draw(h) {
    const G = h - 44; let s = '';
    s += `<line x1="16" y1="${R30}" x2="${w - 6}" y2="${R30}" stroke="#c92a2a" stroke-width="2.2"/><text x="4" y="${R30 + 4}" font-size="11" font-weight="bold" fill="#c92a2a">30</text>`;
    s += `<line x1="16" y1="${R15}" x2="${w - 6}" y2="${R15}" stroke="#e8590c" stroke-width="2.2"/><text x="4" y="${R15 + 4}" font-size="11" font-weight="bold" fill="#e8590c">15</text>`;
    s += `<line x1="16" y1="${G}" x2="${w - 6}" y2="${G}" stroke="#111" stroke-width="2.2"/><text x="4" y="${G + 4}" font-size="11" font-weight="bold">31</text>`;
    cols.forEach(({ p, cx, pos, end }, i) => {
      const top = p.from ? Y0 - 6 : (p.rail === '15' ? R15 : R30);
      const bottom = p.gnd === false ? end - 8 : G;
      s += `<line x1="${cx}" y1="${top}" x2="${cx}" y2="${bottom}" stroke="#111" stroke-width="1.3"/>`;
      if (!p.from) s += `<circle cx="${cx}" cy="${top}" r="3" fill="#111"/>`;
      else s += textLines(cx + 6, Y0 - 16, wrap(p.from, 16), 'font-size="9" fill="#1864ab"', 10);
      if (p.gnd !== false) s += `<circle cx="${cx}" cy="${G}" r="3" fill="#111"/>`;
      p.items.forEach((it, k) => {
        const y = pos[k];
        const SENSE = ['ps', 'ts', 'ls', 'prox'].includes(it.t);
        s += (SYM[it.t] || SYM.coil)(cx, y, SENSE ? { ...it, right: true } : it);
        if (it.t === 'to') s += textLines(cx + 9, y + 4, wrap(it.label, 16), 'font-size="9" fill="#1864ab"', 10);
        else s += lbl(cx + (it.t === 'battery' || it.t === 'alt' ? 24 : it.t === 'starter' || SENSE ? 26 : 17), y - 4, it);
      });
      s += `<rect x="${cx - 14}" y="${h - 26}" width="28" height="16" fill="#f1f3f5" stroke="#868e96"/><text x="${cx}" y="${h - 14}" font-size="10" text-anchor="middle">${num + i}</text>`;
    });
    return s;
  } };
}

// ECU frame: control unit box across the top; each path is a sensor, a switch input, an output or a supply.
function ecuFrame(fr, num) {
  const n = fr.paths.length, w = PADL + n * COL + 10;
  return { w, minH: 470, draw(h) {
    const G = h - 44, BT = 40, BB = 92; let s = '';
    s += `<rect x="16" y="${BT}" width="${w - 26}" height="${BB - BT}" rx="5" fill="#e7f5ff" stroke="#1864ab" stroke-width="1.8"/>`;
    s += `<text x="26" y="${BT + 20}" font-size="13" font-weight="bold" fill="#1864ab">${esc(fr.ecu.id)}  ${esc(fr.ecu.label)}</text>`;
    s += `<line x1="16" y1="${G}" x2="${w - 6}" y2="${G}" stroke="#111" stroke-width="2.2"/><text x="4" y="${G + 4}" font-size="11" font-weight="bold">31</text>`;
    const SY = 250;
    fr.paths.forEach((p, i) => {
      const cx = PADL + i * COL + 30, pins = p.pins || [], k = pins.length;
      const xs = pins.map((_, j) => cx + (j - (k - 1) / 2) * 14);
      pins.forEach((pn, j) => {
        s += `<rect x="${xs[j] - 4}" y="${BB - 4}" width="8" height="8" fill="#fff" stroke="#1864ab"/>`;
        s += `<text transform="translate(${xs[j] + 3} ${BB + 10}) rotate(90)" font-size="8.5" fill="#1864ab">${esc(pn)}</text>`;
      });
      const it = p.item; const kind = it.t;
      if (kind === 'supply') { // pins straight down to a source note or to earth
        xs.forEach((x) => { s += `<line x1="${x}" y1="${BB + 4}" x2="${x}" y2="${p.gnd ? G : SY}" stroke="#111" stroke-width="1.3"/>`; if (p.gnd) s += `<circle cx="${x}" cy="${G}" r="3" fill="#111"/>`; });
        if (!p.gnd) s += SYM.to(cx, SY + 4) + textLines(cx - 30, SY + 22, wrap(it.label, 16), 'font-size="9" fill="#1864ab"', 10);
        else s += textLines(cx + 12, SY, wrap(it.label, 14), 'font-size="9.5" fill="#333"', 10.5);
      } else {
        const sensor = ['p3', 'pos3', 'ntc', 'ind', 'hall', 'sig2'].includes(kind);
        const bw = Math.max(30, (k - 1) * 14 + 18);
        xs.forEach((x) => { s += `<line x1="${x}" y1="${BB + 4}" x2="${x}" y2="${SY - 15}" stroke="#111" stroke-width="1.3"/>`; });
        if (sensor) {
          const txt = it.glyph || { p3: 'p', pos3: '∠', ntc: 't°', ind: 'n', hall: 'n', sig2: '~' }[kind];
          s += `<rect x="${cx - bw / 2}" y="${SY - 15}" width="${bw}" height="30" rx="3" fill="#fff4e6" stroke="#111" stroke-width="1.4"/><text x="${cx}" y="${SY + 5}" font-size="12" text-anchor="middle" font-weight="bold">${txt}</text>`;
          if (kind === 'p3' || kind === 'pos3' || kind === 'hall') s += textLines(cx - bw / 2, SY + 28, ['5V SIG 0V'], 'font-size="8" fill="#555"');
        } else if (kind === 'swin') { // switch input to earth
          s += `<line x1="${cx}" y1="${SY - 15}" x2="${cx}" y2="${SY - 14}" stroke="#111"/>` + SYM.sw(cx, SY, it) + `<line x1="${cx}" y1="${SY + 14}" x2="${cx}" y2="${G}" stroke="#111" stroke-width="1.3"/><circle cx="${cx}" cy="${G}" r="3" fill="#111"/>`;
          if (it.sense) s += SYM.ps(cx, SY, it);
        } else { // outputs: injector, solenoid, lamp, relay coil, motor
          const sym = kind === 'inj' ? 'y' : kind;
          const y2 = SY + 10;
          if (k === 2) { // high side and low side back to the unit
            s += `<line x1="${xs[0]}" y1="${SY - 15}" x2="${xs[0]}" y2="${y2 - 24}" stroke="#111" stroke-width="1.3"/><path d="M${xs[1]} ${SY - 15}V${y2 + 30}H${cx}V${y2 + 14}" fill="none" stroke="#111" stroke-width="1.3"/><path d="M${xs[0]} ${y2 - 24}H${cx}V${y2 - 14}" fill="none" stroke="#111" stroke-width="1.3"/>`;
          } else {
            s += `<line x1="${cx}" y1="${SY - 15}" x2="${cx}" y2="${G}" stroke="#111" stroke-width="1.3"/><circle cx="${cx}" cy="${G}" r="3" fill="#111"/>`;
          }
          s += SYM[sym](cx, y2, it);
        }
        s += lbl(cx + bw / 2 + 4 > cx + 17 ? cx + bw / 2 + 4 : cx + 17, SY + 52, { ...it, label: it.label });
      }
      s += `<rect x="${cx - 14}" y="${h - 26}" width="28" height="16" fill="#f1f3f5" stroke="#868e96"/><text x="${cx}" y="${h - 14}" font-size="10" text-anchor="middle">${num + i}</text>`;
    });
    return s;
  } };
}

// CAN network frame: nodes above a two-wire bus with a 120 ohm terminator at each end.
function canFrame(fr) {
  const n = fr.nodes.length, w = 120 + n * 150;
  return { w, minH: 330, draw() {
    let s = ''; const YH = 190, YL = 214;
    s += `<line x1="40" y1="${YH}" x2="${w - 40}" y2="${YH}" stroke="#f59f00" stroke-width="3"/><text x="${w - 36}" y="${YH + 4}" font-size="10" font-weight="bold">CAN H</text>`;
    s += `<line x1="40" y1="${YL}" x2="${w - 40}" y2="${YL}" stroke="#2f9e44" stroke-width="3"/><text x="${w - 36}" y="${YL + 4}" font-size="10" font-weight="bold">CAN L</text>`;
    for (const x of [40, w - 80]) s += `<line x1="${x + 20}" y1="${YH}" x2="${x + 20}" y2="${YL}" stroke="#111"/><rect x="${x + 12}" y="${YH + 4}" width="16" height="16" fill="#fff" stroke="#111"/><text x="${x + 20}" y="${YL + 22}" font-size="9" text-anchor="middle">120 Ω</text>`;
    fr.nodes.forEach((nd, i) => {
      const x = 100 + i * 150;
      s += `<rect x="${x - 55}" y="56" width="110" height="64" rx="5" fill="${nd.diag ? '#fff9db' : '#e7f5ff'}" stroke="#1864ab" stroke-width="1.6"/>`;
      s += `<text x="${x}" y="74" font-size="11" font-weight="bold" text-anchor="middle">${esc(nd.id)}</text>` + textLines(x, 88, wrap(nd.label, 18).slice(0, 2), 'font-size="9.5" text-anchor="middle"', 11);
      s += `<line x1="${x - 6}" y1="120" x2="${x - 6}" y2="${YH}" stroke="#f59f00" stroke-width="2"/><line x1="${x + 6}" y1="120" x2="${x + 6}" y2="${YL}" stroke="#2f9e44" stroke-width="2"/><circle cx="${x - 6}" cy="${YH}" r="3"/><circle cx="${x + 6}" cy="${YL}" r="3"/>`;
    });
    s += textLines(40, 252, ['Power off, measured between CAN H and CAN L: about 60 Ω (two 120 Ω terminators in parallel).', 'About 120 Ω = one terminator open or missing. Near 0 Ω = H and L shorted. Key on, at rest: each line about 2.5 V.'], 'font-size="10.5" fill="#333"', 15);
    return s;
  } };
}

function sheetSVG(sh) {
  const W = sh.width || 2400, M = 30;
  let num = 1; const built = [];
  for (const fr of sh.frames) {
    const b = fr.type === 'ecu' ? ecuFrame(fr, num) : fr.type === 'can' ? canFrame(fr) : fr.type === 'custom' ? { w: fr.w, minH: fr.h, draw: fr.draw } : railFrame(fr, num);
    if (fr.type !== 'can' && fr.type !== 'custom') num += fr.paths.length;
    built.push({ fr, b });
  }
  // rows
  const rows = []; let row = [], rw = 0;
  for (const x of built) { if (rw + x.b.w > W - 2 * M && row.length) { rows.push(row); row = []; rw = 0; } row.push(x); rw += x.b.w + 12; }
  if (row.length) rows.push(row);
  let y = 118, body = '';
  for (const r of rows) {
    const h = Math.max(...r.map((x) => x.b.minH)) + 26;
    const spare = (W - 2 * M - r.reduce((a, x) => a + x.b.w + 12, -12)) / r.length;
    let x = M;
    for (const { fr, b } of r) {
      const fw = b.w + spare;
      body += `<g transform="translate(${x} ${y})"><rect width="${fw}" height="${h}" fill="#fff" stroke="#495057" stroke-width="1.4"/><rect width="${fw}" height="24" fill="#f1f3f5" stroke="#495057" stroke-width="1.4"/><text x="10" y="17" font-size="13" font-weight="bold">${esc(fr.title)}</text><g transform="translate(0 24)">${b.draw(h - 24)}</g></g>`;
      x += fw + 12;
    }
    y += h + 14;
  }
  // component list
  const comp = new Map();
  const add = (it) => { if (it && it.id && !comp.has(it.id)) comp.set(it.id, it.desc || it.label || ''); };
  for (const fr of sh.frames) {
    if (fr.ecu) add(fr.ecu);
    for (const p of fr.paths || []) { (p.items || []).forEach(add); add(p.item); }
    for (const nd of fr.nodes || []) if (!/^X/.test(nd.id)) add(nd);
    (fr.extra || []).forEach(add);
  }
  const ids = [...comp.keys()].sort((a, b) => a[0].localeCompare(b[0]) || (parseInt(a.slice(1)) || 0) - (parseInt(b.slice(1)) || 0) || a.localeCompare(b));
  const perCol = Math.ceil(ids.length / 5), cw = (W - 2 * M) / 5;
  let list = `<text x="${M}" y="${y + 18}" font-size="14" font-weight="bold">Components</text>`;
  ids.forEach((id, i) => {
    const cx = M + Math.floor(i / perCol) * cw, cy = y + 38 + (i % perCol) * 15;
    list += `<text x="${cx}" y="${cy}" font-size="11"><tspan font-weight="bold">${esc(id)}</tspan>  ${esc(comp.get(id).slice(0, 52))}</text>`;
  });
  y += 38 + perCol * 15 + 10;
  const notes = [
    `How to read: supply rail 30 is live from the battery at all times; rail 15 is live ${sh.rail15long || 'with the key on'}; 31 is earth (battery negative). Numbers at the bottom are current paths.`,
    'A relay coil lists the paths of its contacts (→), and a contact lists the path of its coil. A switch drawn in several paths is one switch with several contacts.',
    'Sensors: p = pressure, t° = temperature, ∠ = position, n = speed. Three-wire sensors: 5 V reference, signal, 0 V return to the control unit (not to chassis earth).',
    sh.note || 'This is the typical circuit for this type of machine. Fuse numbers and ratings, wire colours and connector pins differ by make and model: take those from the machine\'s own diagram.',
  ];
  let foot = textLines(M, y + 14, notes, 'font-size="11.5" fill="#333"', 17);
  y += 14 + notes.length * 17 + 6;
  foot += `<rect x="${W - M - 470}" y="${y}" width="470" height="62" fill="#fff" stroke="#222" stroke-width="1.4"/><line x1="${W - M - 470}" y1="${y + 22}" x2="${W - M}" y2="${y + 22}" stroke="#222"/>` +
    `<text x="${W - M - 460}" y="${y + 16}" font-size="14" font-weight="bold">EmersonEIMS workshop drawing  ${esc(sh.no)}</text>` +
    `<text x="${W - M - 460}" y="${y + 40}" font-size="12">${esc(sh.block || sh.title)}</text><text x="${W - M - 460}" y="${y + 55}" font-size="12">Electrical schematic, typical. ${esc(sh.volts || '24 V')} system.</text>`;
  const H = y + 74;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif">
  <title>${esc(sh.title)}: electrical schematic with numbered current paths and component list</title>
  <rect width="${W}" height="${H}" fill="#fff"/>
  <text x="${M}" y="46" font-size="32" font-weight="bold" fill="#111">${esc(sh.title)}: electrical schematic</text>
  <text x="${M}" y="78" font-size="17" fill="#333">${esc(sh.subtitle)}</text>
  <text x="${M}" y="102" font-size="13" fill="#495057">Red = rail 30 (battery), orange = rail 15 (${esc(sh.rail15 || 'key on')}), black = earth 31. Frames run left to right in path order.</text>
  ${body}${list}${foot}
</svg>
`;
}

// ---------------------------------------------------------------- harness and sensor location ------------------
const HC = { engine: ['#e8590c', 'Engine harness'], main: ['#1971c2', 'Main (chassis) harness'], cab: ['#2f9e44', 'Cab / operator harness'], lights: ['#9c36b5', 'Lighting harness'], impl: ['#c2255c', 'Implement / attachment harness'], battery: ['#c92a2a', 'Battery and starter cables'] };
const TYPES = {
  NTC: ['2-wire temperature', 'Unplugged: resistance falls as it warms. Compare with the maker\'s table.'],
  P3: ['3-wire pressure, 5 V', '5 V ref, 0 V return; signal typically 0.5 to 4.5 V and rises with pressure.'],
  POS3: ['3-wire position, 5 V', '5 V ref, 0 V return; signal changes smoothly through the travel, no dropouts.'],
  IND: ['2-wire speed (inductive)', 'Coil resistance per the maker; AC volts appear when the shaft turns.'],
  HALL: ['3-wire speed (Hall)', 'Supply, 0 V, signal; signal switches high and low as teeth pass.'],
  SW: ['Switch', 'Continuity open or closed at the set point or position.'],
  PSW: ['Pressure switch', 'Changes over at its pressure; check with a gauge on the same port.'],
  TSW: ['Temperature switch', 'Changes over at its temperature; check in a water bath with a thermometer.'],
  LSW: ['Level switch / float', 'Open or closed with the level; lift the float to test.'],
  PROX: ['Proximity switch', 'Indicator LED or output changes when steel is near the face; set the air gap.'],
  Y: ['Solenoid valve', 'Coil resistance per the maker; supply volts with the function selected.'],
  K: ['Relay', 'Coil 85/86, contact 30/87: listen for the click, then measure the volt drop across 30-87.'],
  M: ['Motor', 'Current draw and volt drop on the supply and earth while running.'],
  ECU: ['Control unit', 'Supplies, earths and CAN first; then the fault codes.'],
  F: ['Fuses and relays', 'Volt drop across each fuse with the circuit on; replace like for like.'],
  H: ['Horn / alarm / lamp', 'Supply and earth at the plug with the function on.'],
  G: ['Battery / alternator', 'Resting and charging voltage; volt drop on the cables while cranking.'],
  INJ: ['Injectors', 'Coil resistance per the maker, equal on all; balance test on the scan tool.'],
  SEND: ['Sender (gauge)', 'Resistance changes with level, pressure or temperature; compare with the gauge maker\'s range.'],
};

function placeBalloons(items, top, bottom, x0, x1, mid) {
  const up = items.filter((it) => it.y < mid).sort((a, b) => a.x - b.x);
  const dn = items.filter((it) => it.y >= mid).sort((a, b) => a.x - b.x);
  const lay = (arr, y) => {
    // minimum-displacement placement: pool adjacent balloons that would overlap, centre each pool on its items
    const G = 34; let pools = [];
    for (const it of arr) {
      pools.push({ items: [it], x: Math.min(Math.max(it.x, x0), x1) });
      for (;;) {
        const n = pools.length; if (n < 2) break;
        const a = pools[n - 2], b = pools[n - 1];
        if (a.x + (a.items.length - 1) * G + G <= b.x) break;
        const items = a.items.concat(b.items);
        const mean = items.reduce((t, q, i) => t + (Math.min(Math.max(q.x, x0), x1) - i * G), 0) / items.length;
        pools.splice(n - 2, 2, { items, x: mean });
      }
    }
    // keep inside x0..x1
    let shift = 0; const last = pools[pools.length - 1]; const end = last.x + (last.items.length - 1) * G;
    if (end > x1) shift = x1 - end; if (pools[0].x + shift < x0) shift = x0 - pools[0].x;
    pools.forEach((pl) => pl.items.forEach((it, i) => { it.bx = Math.round(pl.x + shift + i * G); it.by = y; }));
  };
  lay(up, top); lay(dn, bottom);
}

function harnessSVG(m) {
  const W = 2000, OX = 70, OY = 210, RH = 40; const H = Math.max(1170, 150 + m.items.length * RH + 130);
  const [VX, VY, SC] = m.view || [0, 0, 1]; // optional zoom: local (VX,VY) maps to (OX,OY), scaled by SC
  const items = m.items.map((it, i) => ({ ...it, n: i + 1, x: Math.round(OX + (it.x - VX) * SC), y: Math.round(OY + (it.y - VY) * SC) }));
  const ys = items.map((q) => q.y).sort((a, b) => a - b); const med = ys[Math.floor(ys.length / 2)];
  placeBalloons(items, 150, 930, 90, 1330, med);
  // number the balloons in reading order: top row left to right, then the bottom row
  items.sort((p, q) => p.by - q.by || p.bx - q.bx).forEach((q, i) => { q.n = i + 1; });
  let s = '';
  // outline
  for (const sh of m.outline) {
    const [k, ...a] = sh; const st = a[a.length - 1] && typeof a[a.length - 1] === 'string' && /^(body|dark|glass|light|metal|none)$/.test(a[a.length - 1]) ? a.pop() : 'body';
    const fill = { body: '#eef0f2', dark: '#ced4da', glass: '#f1f8ff', light: '#f8f9fa', metal: '#e9ecef', none: 'none' }[st];
    const attr = `fill="${fill}" stroke="#868e96" stroke-width="2" vector-effect="non-scaling-stroke"`;
    if (k === 'rect') s += `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="${a[4] || 0}" ${attr}/>`;
    else if (k === 'circ') s += `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" ${attr}/>`;
    else if (k === 'path') s += `<path d="${a[0]}" ${attr}/>`;
    else if (k === 'text') s += `<text x="${a[0]}" y="${a[1]}" font-size="13" fill="#868e96" font-weight="bold">${esc(a[2])}</text>`;
  }
  // harnesses
  for (const h of m.harness) {
    const [col] = HC[h.k];
    s += `<polyline points="${h.pts}" fill="none" stroke="#fff" stroke-width="10" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${h.pts}" fill="none" stroke="${col}" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  const conn = (m.connectors || []).map((c) => ({ ...c, x: Math.round(OX + (c.x - VX) * SC), y: Math.round(OY + (c.y - VY) * SC) }));
  const g = `<g transform="translate(${OX} ${OY}) scale(${SC}) translate(${-VX} ${-VY})">${s}</g>`;
  // items, leaders, balloons
  let fg = '';
  for (const it of items) {
    const col = { NTC: '#c92a2a', P3: '#c92a2a', POS3: '#c92a2a', IND: '#c92a2a', HALL: '#c92a2a', SEND: '#c92a2a', SW: '#1864ab', PSW: '#1864ab', TSW: '#1864ab', LSW: '#1864ab', PROX: '#1864ab', Y: '#e67700', INJ: '#e67700', K: '#495057', F: '#495057', M: '#2b8a3e', ECU: '#1864ab', H: '#9c36b5', G: '#495057' }[it.type] || '#111';
    fg += `<line x1="${it.x}" y1="${it.y}" x2="${it.bx}" y2="${it.by + (it.by < it.y ? 13 : -13)}" stroke="#111" stroke-width="0.9"/>`;
    fg += ['SW', 'PSW', 'TSW', 'LSW', 'PROX'].includes(it.type) ? `<rect x="${it.x - 6}" y="${it.y - 6}" width="12" height="12" fill="${col}" stroke="#fff" stroke-width="1.5"/>`
      : ['Y', 'INJ'].includes(it.type) ? `<path d="M${it.x} ${it.y - 8}l8 8l-8 8l-8-8z" fill="${col}" stroke="#fff" stroke-width="1.5"/>`
        : ['ECU', 'F', 'K'].includes(it.type) ? `<rect x="${it.x - 9}" y="${it.y - 7}" width="18" height="14" rx="2" fill="${col}" stroke="#fff" stroke-width="1.5"/>`
          : `<circle cx="${it.x}" cy="${it.y}" r="6.5" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
    fg += `<circle cx="${it.bx}" cy="${it.by}" r="13" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="${it.bx}" y="${it.by + 4.5}" font-size="12" font-weight="bold" text-anchor="middle">${it.n}</text>`;
  }
  for (const c of conn) fg += `<rect x="${c.x - 8}" y="${c.y - 6}" width="16" height="12" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="${c.x + (c.dx || 10)}" y="${c.y + (c.dy || -9)}" font-size="11" font-weight="bold">${esc(c.id)}</text>`;
  // table
  const TX = 1370; let ty = 150;
  let tb = `<rect x="${TX}" y="${ty - 22}" width="${W - TX - 30}" height="${items.length * RH + 30}" fill="#fff" stroke="#222" stroke-width="1.3"/>`;
  tb += `<text x="${TX + 8}" y="${ty - 6}" font-size="12" font-weight="bold">No.</text><text x="${TX + 40}" y="${ty - 6}" font-size="12" font-weight="bold">Part and where it is</text><text x="${TX + 330}" y="${ty - 6}" font-size="12" font-weight="bold">Type / how to check</text>`;
  tb += `<line x1="${TX}" y1="${ty}" x2="${W - 30}" y2="${ty}" stroke="#222"/>`;
  items.forEach((it, i) => {
    const y = ty + 16 + i * RH; const [tn, chk] = TYPES[it.type] || ['', ''];
    if (i % 2) tb += `<rect x="${TX + 1}" y="${y - 15}" width="${W - TX - 32}" height="${RH}" fill="#f8f9fa"/>`;
    tb += `<text x="${TX + 12}" y="${y + 2}" font-size="12" font-weight="bold">${it.n}</text>`;
    tb += textLines(TX + 40, y, wrap(it.label, 44).slice(0, 2), 'font-size="11"', 13);
    tb += `<text x="${TX + 330}" y="${y}" font-size="10.5" font-weight="bold">${esc(it.typeText || tn)}</text>` + textLines(TX + 330, y + 12, wrap(it.check || chk, 54).slice(0, 2), 'font-size="9.5" fill="#444"', 11);
  });
  // legend
  const used = [...new Set(m.harness.map((h) => h.k))];
  let lg = `<text x="70" y="1000" font-size="13" font-weight="bold">Harnesses</text>`;
  used.forEach((k, i) => { const [c, t] = HC[k]; const x = 70 + (i % 3) * 300, y = 1022 + Math.floor(i / 3) * 22; lg += `<line x1="${x}" y1="${y - 4}" x2="${x + 40}" y2="${y - 4}" stroke="${c}" stroke-width="5"/><text x="${x + 48}" y="${y}" font-size="12">${t}</text>`; });
  const SX = (x) => x - 930, SY = 66; // symbols legend sits under the harness legend
  lg += `<text x="70" y="${1000 + SY}" font-size="13" font-weight="bold">Symbols</text>` +
    `<circle cx="${SX(1008)}" cy="${1018 + SY}" r="6" fill="#c92a2a"/><text x="${SX(1020)}" y="${1022 + SY}" font-size="12">sensor</text><rect x="${SX(1082)}" y="${1012 + SY}" width="12" height="12" fill="#1864ab"/><text x="${SX(1100)}" y="${1022 + SY}" font-size="12">switch</text>` +
    `<path d="M${SX(1170)} ${1010 + SY}l8 8l-8 8l-8-8z" fill="#e67700"/><text x="${SX(1184)}" y="${1022 + SY}" font-size="12">solenoid</text><rect x="${SX(1250)}" y="${1011 + SY}" width="18" height="14" rx="2" fill="#495057"/><text x="${SX(1274)}" y="${1022 + SY}" font-size="12">control unit, fuses, relay</text>` +
    `<rect x="${SX(1440)}" y="${1012 + SY}" width="16" height="12" fill="#fff" stroke="#111"/><text x="${SX(1462)}" y="${1022 + SY}" font-size="12">connector (X numbers are this drawing's own)</text>`;
  const notes = textLines(70, 1122, [m.note || 'Typical layout for this type of machine: exact positions, connector numbers and wire colours differ by make and model.', 'Before unplugging anything: key off, battery isolator off, and wait for the control units to shut down. Check the pins for corrosion and spread terminals before replacing a part.'], 'font-size="12" fill="#333"', 17);
  const tbk = `<rect x="${W - 500}" y="${H - 86}" width="470" height="62" fill="#fff" stroke="#222" stroke-width="1.4"/><line x1="${W - 500}" y1="${H - 64}" x2="${W - 30}" y2="${H - 64}" stroke="#222"/><text x="${W - 490}" y="${H - 70}" font-size="14" font-weight="bold">EmersonEIMS workshop drawing  ${esc(m.no)}</text><text x="${W - 490}" y="${H - 46}" font-size="12">${esc(m.title)}: harness and sensor locations.</text><text x="${W - 490}" y="${H - 31}" font-size="12">Not to scale. Numbers match the table.</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif">
  <title>${esc(m.title)}: wiring harness routes and the location of every sensor, switch, solenoid and control unit</title>
  <rect width="${W}" height="${H}" fill="#fff"/>
  <text x="40" y="48" font-size="32" font-weight="bold" fill="#111">${esc(m.title)}: harness and sensor locations</text>
  <text x="40" y="80" font-size="17" fill="#333">${esc(m.subtitle || 'Where each harness runs and where every sensor, switch, solenoid and control unit sits. Numbers match the table.')}</text>
  ${g}${fg}${tb}${lg}${notes}${tbk}
</svg>
`;
}

module.exports = { sheetSVG, harnessSVG, wrap, esc, TYPES, HC };
