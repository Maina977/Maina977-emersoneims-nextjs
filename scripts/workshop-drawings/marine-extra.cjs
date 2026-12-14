// Marine workshop drawings MAR-05..MAR-10 (2026-12-14, yachts directive: sterndrive, variable-speed DC
// generator + inverter, PMG, inverter-charger, outboard gearcase, raw-water pump). Original EmersonEIMS
// drawings in the style of MAR-01..04: shaded metal, hatched cut faces, numbered balloons, parts list,
// title block. Typical arrangements for the type, not any one maker's product.
// node scripts/workshop-drawings/marine-extra.cjs   -> public/images/drawings/<id>.svg
'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', '..', 'public', 'images', 'drawings');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const DEFS = `  <defs>
    <linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset="0.5" stop-color="#c3c9d1"/><stop offset="1" stop-color="#6b737d"/></linearGradient>
    <linearGradient id="mh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b737d"/><stop offset="0.5" stop-color="#eef0f3"/><stop offset="1" stop-color="#6b737d"/></linearGradient>
    <linearGradient id="leg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#495057"/><stop offset="0.5" stop-color="#adb5bd"/><stop offset="1" stop-color="#343a40"/></linearGradient>
    <linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d9a4"/><stop offset="1" stop-color="#b7853a"/></linearGradient>
    <linearGradient id="cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b787"/><stop offset="1" stop-color="#b8571f"/></linearGradient>
    <linearGradient id="rub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#495057"/><stop offset="1" stop-color="#111"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5d8ff"/><stop offset="1" stop-color="#4dabf7"/></linearGradient>
    <linearGradient id="box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8f9fa"/><stop offset="1" stop-color="#ced4da"/></linearGradient>
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fff3bf"/><line x1="0" y1="0" x2="0" y2="10" stroke="#a87b00" stroke-width="1.6"/></pattern>
    <pattern id="lam" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#dee2e6"/><line x1="0" y1="0" x2="0" y2="6" stroke="#495057" stroke-width="1"/></pattern>
    <marker id="dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5"><circle cx="5" cy="5" r="4" fill="#111"/></marker>
    <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="context-stroke"/></marker>
  </defs>`;

function head(title, heading, sub) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 900" width="1500" height="900" font-family="Arial, Helvetica, sans-serif">
  <title>${esc(title)}</title>
${DEFS}
  <rect width="1500" height="900" fill="#fff"/>
  <text x="40" y="50" font-size="30" font-weight="bold" fill="#111">${esc(heading)}</text>
  <text x="40" y="80" font-size="17" fill="#333">${esc(sub)}</text>
`;
}

/** Leader from the part (px,py) to a numbered balloon at (bx,by). */
function B(n, px, py, bx, by) {
  const dx = px - bx, dy = py - by, l = Math.hypot(dx, dy) || 1;
  const ex = Math.round((bx + (dx / l) * 14) * 10) / 10, ey = Math.round((by + (dy / l) * 14) * 10) / 10;
  return `    <line x1="${px}" y1="${py}" x2="${ex}" y2="${ey}" stroke="#111" marker-start="url(#dot)"/><circle cx="${bx}" cy="${by}" r="14" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="${bx}" y="${by + 5}">${n}</text>`;
}
const balloons = (list) => `  <g font-size="14" font-weight="bold" text-anchor="middle">\n${list.map((b) => B(...b)).join('\n')}\n  </g>\n`;

/** Parts list: rows of [no, first line, ...continuation lines]. */
function parts(rows, x = 1040, y = 110, w = 430) {
  let cy = y + 48;
  const out = [];
  for (const [n, first, ...more] of rows) {
    out.push(`    <text x="${x + 10}" y="${cy}"><tspan font-weight="bold">${n}.</tspan> ${esc(first)}</text>`);
    for (const m of more) { cy += 18; out.push(`    <text x="${x + 10}" y="${cy}">      ${esc(m)}</text>`); }
    cy += 22;
  }
  const h = cy - y - 8;
  return { svg: `  <g font-size="13" fill="#111">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#222" stroke-width="1.4"/>
    <text x="${x + 10}" y="${y + 20}" font-weight="bold">No.  Part: what to check</text>
    <line x1="${x}" y1="${y + 28}" x2="${x + w}" y2="${y + 28}" stroke="#222"/>
${out.join('\n')}
  </g>
`, bottom: y + h };
}

function note(x, y, lines, color = '#c92a2a', boldFirst = true) {
  return `  <g font-size="12.5" fill="${color}">\n${lines.map((l, i) => `    <text x="${x}" y="${y + i * 18}"${i === 0 && boldFirst ? ' font-weight="bold"' : ''}>${esc(l)}</text>`).join('\n')}\n  </g>\n`;
}

function tb(no, l1, l2) {
  return `  <g font-size="12" fill="#222">
    <rect x="1040" y="820" width="430" height="60" fill="#fff" stroke="#222" stroke-width="1.4"/>
    <line x1="1040" y1="842" x2="1470" y2="842" stroke="#222"/>
    <text x="1050" y="836" font-weight="bold" font-size="14">EmersonEIMS workshop drawing  ${no}</text>
    <text x="1050" y="860">${esc(l1)}</text>
    <text x="1050" y="875">${esc(l2)}</text>
  </g>
</svg>
`;
}


const D = {};

// ---------------------------------------------------------------- MAR-05 sterndrive
{
  const p = parts([
    ['1', 'Engine (inboard)'],
    ['2', 'Engine mounts: rubber, and the shims or', 'adjusters that set the alignment'],
    ['3', 'Flywheel coupler: splines and rubber damper'],
    ['4', 'Gimbal bearing: rumble or roughness = renew'],
    ['5', 'Transom (cut) and inner transom plate'],
    ['6', 'Gimbal housing and gimbal ring (steering pivot)'],
    ['7', 'U-joint bellows: the U-joints sit inside;', 'a split bellows lets the sea into the boat'],
    ['8', 'Exhaust bellows'],
    ['9', 'Shift cable bellows'],
    ['10', 'Upper gear housing: the shift clutch for forward', 'and reverse; oil level, milky = water in'],
    ['11', 'Trim and tilt cylinders: leaks, pitted rods'],
    ['12', 'Water pick-up slots: clear of fouling'],
    ['13', 'Lower gearcase: pinion and propeller-shaft gear'],
    ['14', 'Anodes: renew at half worn'],
    ['15', 'Propeller (exhaust leaves through the hub)'],
  ]);
  D['sterndrive-section'] = head(
    'Sterndrive (inboard-outboard) installation: engine, flywheel coupler, gimbal bearing, transom assembly, bellows, drive unit, trim cylinders and propeller in section with numbered parts list',
    'Sterndrive (inboard-outboard): section',
    'The engine sits inside; the drive hangs on the transom and steers and trims on the gimbal. Three rubber bellows keep the sea out.') + `
  <!-- sea and waterline -->
  <path d="M570 470 H 1000 V 880 H 570 Z" fill="url(#sea)" opacity="0.45"/>
  <path d="M40 585 H 570 V 880 H 40 Z" fill="url(#sea)" opacity="0.45"/>
  <line x1="40" y1="470" x2="1000" y2="470" stroke="#1864ab" stroke-dasharray="8 6"/>
  <text x="990" y="462" font-size="13" fill="#1864ab" text-anchor="end">waterline</text>
  <text x="200" y="530" font-size="13" fill="#495057">INSIDE THE BOAT</text><text x="880" y="500" font-size="13" fill="#1864ab">SEA</text>
  <!-- hull bottom and transom (cut) -->
  <path d="M40 560 H 540 V 585 H 40 Z" fill="url(#hatch)" stroke="#222" stroke-width="2"/>
  <path d="M540 250 H 570 V 585 H 540 Z" fill="url(#hatch)" stroke="#222" stroke-width="2"/>
  <!-- engine beds and mounts -->
  <rect x="150" y="470" width="40" height="90" fill="url(#hatch)" stroke="#222"/><rect x="380" y="470" width="40" height="90" fill="url(#hatch)" stroke="#222"/>
  <g fill="url(#rub)" stroke="#222"><rect x="150" y="440" width="40" height="30" rx="6"/><rect x="380" y="440" width="40" height="30" rx="6"/></g>
  <!-- engine -->
  <rect x="110" y="250" width="320" height="190" rx="12" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <g fill="url(#mh)" stroke="#222"><rect x="140" y="200" width="60" height="50" rx="4"/><rect x="210" y="200" width="60" height="50" rx="4"/><rect x="280" y="200" width="60" height="50" rx="4"/><rect x="350" y="200" width="60" height="50" rx="4"/></g>
  <!-- exhaust riser and hose to the gimbal housing -->
  <path d="M360 200 V 170 Q 360 150 380 150 H 470 Q 520 150 560 300" fill="none" stroke="#495057" stroke-width="16" stroke-linecap="round"/>
  <!-- flywheel housing and coupler -->
  <rect x="430" y="280" width="50" height="150" rx="6" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <circle cx="470" cy="370" r="18" fill="url(#rub)" stroke="#222"/>
  <!-- input shaft through the transom -->
  <rect x="470" y="364" width="180" height="12" fill="url(#mh)" stroke="#222"/>
  <!-- inner transom plate and gimbal bearing -->
  <rect x="520" y="300" width="20" height="150" fill="url(#m)" stroke="#222"/>
  <circle cx="540" cy="370" r="20" fill="url(#br)" stroke="#222" stroke-width="2"/><circle cx="540" cy="370" r="8" fill="url(#mh)" stroke="#222"/>
  <!-- gimbal housing outside the transom -->
  <path d="M570 290 H 615 Q 630 290 630 305 V 455 Q 630 470 615 470 H 570 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <ellipse cx="605" cy="380" rx="12" ry="70" fill="none" stroke="#111" stroke-width="5"/>
  <!-- bellows (corrugated rubber) -->
  <path d="M630 340 L 640 332 L 650 348 L 660 332 L 670 348 L 680 340 V 400 L 670 408 L 660 392 L 650 408 L 640 392 L 630 400 Z" fill="url(#rub)" stroke="#222"/>
  <path d="M630 420 L 640 414 L 650 426 L 660 414 L 670 426 L 680 420 V 448 L 670 454 L 660 442 L 650 454 L 640 442 L 630 448 Z" fill="url(#rub)" stroke="#222"/>
  <path d="M630 300 L 640 296 L 650 304 L 660 296 L 670 304 L 680 300 V 318 L 670 322 L 660 314 L 650 322 L 640 314 L 630 318 Z" fill="url(#rub)" stroke="#222"/>
  <!-- drive unit -->
  <path d="M680 285 H 790 Q 815 285 815 310 V 460 H 680 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <circle cx="735" cy="370" r="22" fill="url(#br)" stroke="#222"/>
  <rect x="728" y="392" width="14" height="330" fill="url(#mh)" stroke="#222"/>
  <path d="M700 460 H 790 V 700 H 712 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <rect x="728" y="460" width="14" height="262" fill="url(#mh)" stroke="#222"/>
  <!-- anti-ventilation plate and trim tab anode -->
  <rect x="660" y="640" width="230" height="10" rx="3" fill="url(#m)" stroke="#222"/>
  <rect x="830" y="650" width="50" height="14" fill="#e9ecef" stroke="#222"/>
  <!-- lower gearcase (torpedo), skeg -->
  <path d="M650 700 H 860 Q 890 720 860 760 H 650 Q 610 730 650 700 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <path d="M730 760 H 790 L 780 840 H 745 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <path d="M718 712 L 752 712 L 760 728 L 710 728 Z" fill="url(#m)" stroke="#222"/>
  <rect x="760" y="726" width="14" height="32" fill="url(#br)" stroke="#222"/>
  <rect x="700" y="737" width="170" height="10" fill="url(#mh)" stroke="#222"/>
  <g stroke="#222" stroke-width="2"><line x1="704" y1="560" x2="716" y2="560"/><line x1="704" y1="574" x2="716" y2="574"/><line x1="704" y1="588" x2="716" y2="588"/></g>
  <!-- trim cylinder (one side shown) -->
  <path d="M612 462 L 626 448 L 760 560 L 746 574 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <line x1="700" y1="530" x2="772" y2="590" stroke="#adb5bd" stroke-width="6"/>
  <!-- gimbal housing anode -->
  <rect x="575" y="470" width="40" height="14" fill="#e9ecef" stroke="#222"/>
  <!-- propeller (through-hub exhaust) -->
  <rect x="868" y="730" width="34" height="24" rx="8" fill="url(#m)" stroke="#222"/>
  <path d="M895 732 Q 950 690 990 676 Q 950 716 900 742 Z" fill="url(#br)" stroke="#222"/>
  <path d="M895 752 Q 950 794 990 808 Q 950 768 900 742 Z" fill="url(#br)" stroke="#222"/>
  <path d="M905 742 H 960" stroke="#868e96" stroke-width="4" stroke-dasharray="6 5"/>
` + balloons([
    [1, 270, 320, 270, 130], [2, 170, 455, 90, 420], [3, 470, 352, 470, 120], [4, 540, 350, 520, 210],
    [5, 555, 520, 480, 520], [6, 605, 320, 600, 130], [7, 655, 370, 700, 180], [8, 655, 434, 560, 640],
    [9, 655, 305, 760, 140], [10, 790, 330, 880, 270], [11, 690, 510, 610, 560], [12, 716, 574, 640, 600],
    [13, 820, 740, 860, 840], [14, 855, 664, 930, 610], [15, 960, 700, 990, 640],
  ]) + p.svg
    + note(1040, p.bottom + 32, ['Check the three bellows at every lift-out, and renew', 'them at the maker\'s interval or whenever cracked, hard', 'or chafed: a split U-joint bellows can sink the boat.'])
    + note(1040, p.bottom + 100, ['Every time the drive comes off: grease the coupler splines', 'and the U-joints, check the gimbal bearing, and check the', 'engine alignment with the maker\'s alignment tool.'], '#1864ab')
    + tb('MAR-05', 'Sterndrive (inboard-outboard), section. Not to scale.', 'Alignment, oils, bellows and torques: maker\'s figures only.');
}

// ---------------------------------------------------------------- MAR-06 variable-speed DC generator + inverter
{
  const p = parts([
    ['1', 'Diesel engine: its speed follows the charge load'],
    ['2', 'PMG (permanent-magnet generator)'],
    ['3', 'Seacock, strainer and raw-water pump'],
    ['4', 'Heat exchanger (freshwater-cooled engine)'],
    ['5', 'Wet exhaust: water injected at the elbow'],
    ['6', 'Sound shield'],
    ['7', 'Rectifier and charge controller: AC to DC'],
    ['8', 'Speed command from the controller to the engine'],
    ['9', 'DC main fuse, close to the battery'],
    ['10', 'DC busbars, positive and negative'],
    ['11', 'House battery bank'],
    ['12', 'Shunt for the battery monitor'],
    ['13', 'Inverter (or inverter-charger): DC to 230 V 50 Hz'],
    ['14', 'AC distribution panel'],
    ['15', 'Generator start battery and control panel'],
  ]);
  D['variable-speed-dc-generator'] = head(
    'Variable-speed DC generator set with permanent-magnet generator, rectifier and charge controller, battery bank, inverter and AC panel: general arrangement with numbered parts list',
    'Variable-speed DC generator with battery bank and inverter',
    'The engine turns only as fast as the charge needs. The batteries carry the AC loads through the inverter; the generator refills them.') + `
  <!-- sound shield -->
  <rect x="50" y="160" width="560" height="380" rx="16" fill="#f8f9fa" stroke="#495057" stroke-width="3" stroke-dasharray="14 8"/>
  <!-- engine -->
  <rect x="120" y="270" width="230" height="170" rx="12" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <g fill="url(#mh)" stroke="#222"><rect x="140" y="232" width="56" height="38" rx="4"/><rect x="206" y="232" width="56" height="38" rx="4"/><rect x="272" y="232" width="56" height="38" rx="4"/></g>
  <!-- heat exchanger -->
  <rect x="130" y="186" width="200" height="38" rx="18" fill="url(#mh)" stroke="#222" stroke-width="2"/>
  <!-- raw-water pump on the engine front -->
  <circle cx="98" cy="400" r="22" fill="url(#br)" stroke="#222" stroke-width="2"/>
  <!-- exhaust elbow -->
  <path d="M330 232 Q 380 200 420 210 L 560 210" fill="none" stroke="#495057" stroke-width="14" stroke-linecap="round"/>
  <path d="M560 210 H 640" stroke="#495057" stroke-width="14"/><text x="645" y="200" font-size="12" fill="#495057">to water lock and outlet</text>
  <!-- PMG -->
  <rect x="350" y="290" width="150" height="130" rx="14" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <g stroke="#222"><rect x="372" y="310" width="20" height="90" fill="#e03131"/><rect x="396" y="310" width="20" height="90" fill="#1971c2"/><rect x="420" y="310" width="20" height="90" fill="#e03131"/><rect x="444" y="310" width="20" height="90" fill="#1971c2"/><rect x="468" y="310" width="20" height="90" fill="#e03131"/></g>
  <!-- start battery and panel -->
  <rect x="90" y="470" width="90" height="50" rx="5" fill="url(#rub)" stroke="#222"/><text x="135" y="500" font-size="12" fill="#fff" text-anchor="middle">12 V start</text>
  <rect x="220" y="470" width="110" height="50" rx="5" fill="url(#box)" stroke="#222"/><text x="275" y="500" font-size="12" fill="#222" text-anchor="middle">gen panel</text>
  <!-- seacock and raw water -->
  <path d="M40 640 H 300" stroke="#1864ab" stroke-width="2" stroke-dasharray="8 6"/>
  <rect x="80" y="600" width="36" height="40" fill="url(#br)" stroke="#222"/><rect x="74" y="560" width="48" height="40" rx="6" fill="url(#box)" stroke="#222"/>
  <path d="M98 560 V 422" stroke="#1971c2" stroke-width="6" fill="none"/>
  <text x="130" y="660" font-size="13" fill="#1864ab">hull / waterline side</text>
  <!-- controller -->
  <rect x="650" y="290" width="150" height="130" rx="8" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <path d="M670 335 q 10 -20 20 0 t 20 0" fill="none" stroke="#e8590c" stroke-width="3"/><text x="725" y="340" font-size="18" fill="#222">→</text><line x1="750" y1="333" x2="785" y2="333" stroke="#c92a2a" stroke-width="3"/>
  <text x="725" y="385" font-size="13" fill="#222" text-anchor="middle">rectifier</text><text x="725" y="402" font-size="13" fill="#222" text-anchor="middle">and controller</text>
  <!-- 3-phase AC from the PMG -->
  <g stroke="#e8590c" stroke-width="4"><line x1="500" y1="330" x2="650" y2="330"/><line x1="500" y1="345" x2="650" y2="345"/><line x1="500" y1="360" x2="650" y2="360"/></g>
  <text x="604" y="302" font-size="11" fill="#e8590c" text-anchor="end">3-phase AC,</text><text x="604" y="316" font-size="11" fill="#e8590c" text-anchor="end">variable</text>
  <!-- speed command -->
  <path d="M725 420 V 600 H 235 V 440" fill="none" stroke="#7048e8" stroke-width="2.5" stroke-dasharray="7 5" marker-end="url(#arr)"/>
  <!-- DC output -->
  <path d="M800 320 H 850 V 470" fill="none" stroke="#c92a2a" stroke-width="7"/>
  <path d="M800 400 H 830 V 520" fill="none" stroke="#111" stroke-width="7"/>
  <rect x="838" y="440" width="24" height="26" fill="#ffe066" stroke="#222"/>
  <!-- busbars -->
  <rect x="820" y="470" width="190" height="16" fill="url(#cu)" stroke="#222"/><text x="1000" y="483" font-size="12" fill="#222" text-anchor="end">+ busbar</text>
  <rect x="820" y="520" width="190" height="16" fill="#adb5bd" stroke="#222"/><text x="1000" y="533" font-size="12" fill="#222" text-anchor="end">− busbar</text>
  <!-- batteries -->
  <g stroke="#222"><rect x="830" y="640" width="52" height="80" rx="5" fill="url(#rub)"/><rect x="890" y="640" width="52" height="80" rx="5" fill="url(#rub)"/><rect x="950" y="640" width="52" height="80" rx="5" fill="url(#rub)"/></g>
  <path d="M856 640 V 486" stroke="#c92a2a" stroke-width="5" fill="none"/>
  <text x="916" y="745" font-size="12" fill="#495057" text-anchor="middle">batteries in parallel (links not shown)</text>
  <path d="M962 536 V 580 M962 600 V 620 H 976 V 640" stroke="#111" stroke-width="5" fill="none"/>
  <rect x="940" y="580" width="44" height="20" fill="url(#cu)" stroke="#222"/>
  <!-- inverter and AC panel -->
  <rect x="860" y="250" width="140" height="90" rx="8" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <line x1="880" y1="282" x2="910" y2="282" stroke="#c92a2a" stroke-width="3"/><text x="922" y="288" font-size="18" fill="#222">→</text><path d="M945 284 q 8 -16 16 0 t 16 0" fill="none" stroke="#e8590c" stroke-width="3"/>
  <text x="930" y="318" font-size="13" fill="#222" text-anchor="middle">inverter</text>
  <path d="M900 340 V 470 M960 340 V 520" stroke="#495057" stroke-width="5" fill="none"/><circle cx="900" cy="478" r="5" fill="#111"/><circle cx="960" cy="528" r="5" fill="#111"/>
  <rect x="860" y="130" width="140" height="80" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <g fill="#495057"><rect x="875" y="150" width="14" height="24"/><rect x="897" y="150" width="14" height="24"/><rect x="919" y="150" width="14" height="24"/><rect x="941" y="150" width="14" height="24"/><rect x="963" y="150" width="14" height="24"/></g>
  <text x="930" y="198" font-size="12" fill="#222" text-anchor="middle">230 V AC panel</text>
  <path d="M930 250 V 210" stroke="#e8590c" stroke-width="5"/>
` + balloons([
    [1, 235, 360, 235, 120], [2, 425, 300, 440, 120], [3, 98, 580, 40, 560], [4, 230, 190, 120, 120],
    [5, 420, 210, 520, 130], [6, 610, 450, 620, 520], [7, 800, 300, 790, 220], [8, 480, 600, 480, 680],
    [9, 850, 452, 770, 470], [10, 900, 486, 780, 560], [11, 856, 700, 780, 700], [12, 962, 590, 1010, 620],
    [13, 1000, 300, 1020, 360], [14, 1000, 170, 1020, 110], [15, 180, 495, 60, 500],
  ]) + p.svg
    + note(1040, p.bottom + 30, ['The PMG output is three-phase AC whose voltage and', 'frequency rise with engine speed. The rectifier turns it', 'into DC at the battery voltage, so the PMG never feeds', 'the AC panel directly: the inverter makes the 230 V 50 Hz.'], '#1864ab')
    + note(1040, p.bottom + 116, ['The PMG makes voltage whenever the engine turns, even', 'with the controller off. Isolate the battery bank and stop', 'the engine before opening the controller or the PMG.'])
    + tb('MAR-06', 'Variable-speed DC generator, arrangement. Not to scale.', 'Bank voltage, cable sizes and fuses: from the installation design.');
}

// ---------------------------------------------------------------- MAR-07 PMG
{
  const cx = 300, cy = 500;
  const slots = [], mags = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * 15 * Math.PI) / 180;
    const x = cx + Math.cos(a) * 190, y = cy + Math.sin(a) * 190;
    slots.push(`<rect x="${(x - 9).toFixed(1)}" y="${(y - 14).toFixed(1)}" width="18" height="28" rx="3" fill="url(#cu)" stroke="#222" transform="rotate(${i * 15 + 90} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
  }
  for (let i = 0; i < 8; i++) {
    const a0 = ((i * 45 + 4) * Math.PI) / 180, a1 = ((i * 45 + 41) * Math.PI) / 180;
    const P = (r, a) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    mags.push(`<path d="M ${P(132, a0)} A 132 132 0 0 1 ${P(132, a1)} L ${P(158, a1)} A 158 158 0 0 0 ${P(158, a0)} Z" fill="${i % 2 ? '#1971c2' : '#e03131'}" stroke="#222"/>`);
    const am = ((i * 45 + 22.5) * Math.PI) / 180;
    mags.push(`<text x="${(cx + Math.cos(am) * 145).toFixed(1)}" y="${(cy + Math.sin(am) * 145 + 5).toFixed(1)}" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">${i % 2 ? 'S' : 'N'}</text>`);
  }
  const p = parts([
    ['1', 'Frame (housing)'],
    ['2', 'Stator core: stacked thin steel laminations'],
    ['3', 'Stator windings, three-phase (copper)'],
    ['4', 'End windings, with the winding temperature sensor'],
    ['5', 'Air gap: the rotor must never touch the stator'],
    ['6', 'Permanent magnets: N and S alternate'],
    ['7', 'Magnet retaining sleeve or band'],
    ['8', 'Rotor core'],
    ['9', 'Shaft and key'],
    ['10', 'Bearings, drive end and non-drive end'],
    ['11', 'Terminal box: phase leads U, V and W'],
  ]);
  D['pmg-section'] = head(
    'Permanent-magnet generator (PMG): end section showing stator slots, windings, air gap and an eight-pole magnet rotor, and a side half-section with bearings and terminal box, with numbered parts list',
    'Permanent-magnet generator (PMG): end and side sections',
    'Magnets on the rotor replace the exciter, brushes and AVR. Output voltage and frequency follow the shaft speed.') + `
  <text x="${cx}" y="125" font-size="15" font-weight="bold" fill="#222" text-anchor="middle">END SECTION (8-pole rotor shown)</text>
  <circle cx="${cx}" cy="${cy}" r="265" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="245" fill="url(#lam)" stroke="#222" stroke-width="2"/>
  ${slots.join('\n  ')}
  <circle cx="${cx}" cy="${cy}" r="172" fill="#fff" stroke="#222" stroke-width="1.5"/>
  <circle cx="${cx}" cy="${cy}" r="163" fill="#ced4da" stroke="#222" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="160" fill="url(#hatch)" stroke="#222"/>
  ${mags.join('\n  ')}
  <circle cx="${cx}" cy="${cy}" r="132" fill="url(#m)" stroke="#222"/>
  <circle cx="${cx}" cy="${cy}" r="132" fill="url(#lam)" opacity="0.35"/>
  <circle cx="${cx}" cy="${cy}" r="42" fill="url(#hatch)" stroke="#222" stroke-width="2"/>
  <rect x="${cx - 7}" y="${cy - 50}" width="14" height="12" fill="#fff" stroke="#222"/>
  <text x="${cx}" y="${cy + 4}" font-size="11" fill="#222" text-anchor="middle">shaft</text>

  <text x="820" y="125" font-size="15" font-weight="bold" fill="#222" text-anchor="middle">SIDE HALF-SECTION</text>
  <!-- frame -->
  <rect x="640" y="300" width="360" height="400" rx="20" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <rect x="660" y="320" width="320" height="360" rx="10" fill="#fff" stroke="#222"/>
  <!-- stator stack -->
  <rect x="720" y="330" width="200" height="70" fill="url(#lam)" stroke="#222" stroke-width="2"/>
  <rect x="720" y="600" width="200" height="70" fill="url(#lam)" stroke="#222" stroke-width="2"/>
  <!-- end windings -->
  <g fill="url(#cu)" stroke="#222"><path d="M720 345 Q 680 365 720 390 Z"/><path d="M920 345 Q 960 365 920 390 Z"/><path d="M720 610 Q 680 635 720 660 Z"/><path d="M920 610 Q 960 635 920 660 Z"/></g>
  <circle cx="940" cy="368" r="5" fill="#ffe066" stroke="#222"/>
  <!-- rotor with magnets -->
  <rect x="725" y="415" width="190" height="170" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <rect x="725" y="405" width="190" height="10" fill="#e03131" stroke="#222"/><rect x="725" y="585" width="190" height="10" fill="#1971c2" stroke="#222"/>
  <!-- shaft -->
  <rect x="560" y="482" width="460" height="36" fill="url(#hatch)" stroke="#222" stroke-width="2"/>
  <rect x="580" y="482" width="40" height="10" fill="#fff" stroke="#222"/>
  <text x="568" y="540" font-size="12" fill="#495057">drive end</text>
  <!-- bearings -->
  <g stroke="#222"><rect x="664" y="460" width="30" height="80" fill="url(#br)"/><rect x="946" y="460" width="30" height="80" fill="url(#br)"/></g>
  <g fill="#fff" stroke="#222"><circle cx="679" cy="470" r="6"/><circle cx="679" cy="530" r="6"/><circle cx="961" cy="470" r="6"/><circle cx="961" cy="530" r="6"/></g>
  <!-- terminal box -->
  <rect x="760" y="240" width="120" height="60" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <g font-size="12" fill="#222" text-anchor="middle"><text x="785" y="276">U</text><text x="820" y="276">V</text><text x="855" y="276">W</text></g>
  <g fill="url(#cu)" stroke="#222"><circle cx="785" cy="288" r="5"/><circle cx="820" cy="288" r="5"/><circle cx="855" cy="288" r="5"/></g>
  <text x="820" y="730" font-size="12" fill="#495057" text-anchor="middle">air gap shown wider than real</text>
` + balloons([
    [1, 70, 420, 50, 160], [2, 250, 275, 120, 220], [3, 488, 500, 590, 440], [4, 700, 368, 610, 330],
    [5, 300, 335, 400, 150], [6, 420, 420, 560, 260], [7, 186, 610, 80, 760], [8, 280, 430, 160, 780],
    [9, 1000, 500, 1010, 590], [10, 679, 540, 660, 780], [11, 880, 260, 960, 200],
  ]) + p.svg
    + note(1040, p.bottom + 30, ['Frequency (Hz) = number of poles × speed (rpm) ÷ 120.', 'Example: 8 poles at 3,000 rpm = 200 Hz; at 1,500 rpm', '= 100 Hz. Voltage rises with speed as well, so a PMG on', 'a boat feeds a rectifier, not the AC panel directly.'], '#1864ab')
    + note(1040, p.bottom + 116, ['Tests: the three phase-to-phase winding resistances must', 'match each other; open-circuit phase voltages balanced', 'when turned; insulation test only with the rectifier and', 'controller disconnected.'], '#222', false)
    + note(1040, p.bottom + 196, ['No brushes, no exciter, no AVR: it makes voltage whenever', 'the shaft turns. The magnets pull the rotor hard to the', 'stator: withdraw it only with the maker\'s guide tool.'])
    + tb('MAR-07', 'Permanent-magnet generator, sections. Not to scale.', 'Resistances and insulation limits: maker\'s figures only.');
}

// ---------------------------------------------------------------- MAR-08 inverter-charger
{
  const p = parts([
    ['1', 'Battery bank, with the battery temperature sensor'],
    ['2', 'DC main fuse, close to the battery'],
    ['3', 'DC terminals and capacitor bank'],
    ['4', 'Power bridge (transistors on the heat sink)'],
    ['5', 'Low-frequency transformer'],
    ['6', 'Transfer relay: shore or generator AC passes', 'straight through to the output'],
    ['7', 'Earth-neutral relay: bonds neutral to earth', 'only while the unit is inverting'],
    ['8', 'AC input (shore or generator) and input breaker'],
    ['9', 'AC output to the panel'],
    ['10', 'Control board: voltage, current, temperature'],
    ['11', 'Cooling fan and heat-sink temperature sensor'],
    ['12', 'Remote panel'],
  ]);
  D['inverter-charger-internals'] = head(
    'Inverter-charger, typical low-frequency design with the cover removed: battery and DC fuse, capacitor bank, power bridge, transformer, transfer relay, earth-neutral relay, control board and fan, with inverting and charging paths and numbered parts list',
    'Inverter-charger: inside a typical low-frequency unit',
    'One power stage works both ways: battery to 230 V AC when inverting, and shore or generator AC back to the battery when charging.') + `
  <!-- enclosure -->
  <rect x="230" y="130" width="650" height="640" rx="14" fill="#f8f9fa" stroke="#222" stroke-width="3"/>
  <text x="250" y="158" font-size="13" fill="#495057">INVERTER-CHARGER (cover removed)</text>
  <!-- shore / generator AC in -->
  <rect x="50" y="200" width="130" height="70" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <text x="115" y="230" font-size="12" fill="#222" text-anchor="middle">shore or</text><text x="115" y="246" font-size="12" fill="#222" text-anchor="middle">generator AC</text>
  <path d="M180 235 H 300" stroke="#e8590c" stroke-width="6"/>
  <rect x="270" y="215" width="40" height="40" rx="4" fill="#212529" stroke="#222"/><rect x="284" y="222" width="12" height="16" fill="#ffe066"/>
  <!-- transfer relay -->
  <rect x="580" y="190" width="160" height="90" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <line x1="600" y1="250" x2="660" y2="220" stroke="#222" stroke-width="3"/><circle cx="600" cy="250" r="4" fill="#222"/><circle cx="665" cy="220" r="4" fill="#222"/><circle cx="665" cy="260" r="4" fill="#222"/>
  <rect x="690" y="215" width="30" height="40" fill="url(#cu)" stroke="#222"/>
  <path d="M310 235 H 450 V 250 H 600" fill="none" stroke="#e8590c" stroke-width="6"/>
  <path d="M665 220 H 760 V 235 H 900" fill="none" stroke="#e8590c" stroke-width="6"/>
  <!-- AC out -->
  <rect x="900" y="200" width="120" height="80" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <text x="960" y="236" font-size="12" fill="#222" text-anchor="middle">AC panel</text><text x="960" y="252" font-size="12" fill="#222" text-anchor="middle">230 V 50 Hz</text>
  <!-- earth-neutral relay -->
  <rect x="580" y="310" width="160" height="70" rx="6" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <text x="660" y="340" font-size="12" fill="#222" text-anchor="middle">N</text><line x1="650" y1="352" x2="690" y2="335" stroke="#222" stroke-width="3"/>
  <path d="M640 362 H 680 M 646 368 H 674 M 652 374 H 668" stroke="#2f9e44" stroke-width="3"/>
  <!-- transformer -->
  <rect x="580" y="430" width="200" height="220" rx="6" fill="url(#lam)" stroke="#222" stroke-width="2"/>
  <rect x="620" y="470" width="120" height="140" fill="#fff" stroke="#222"/>
  <rect x="600" y="460" width="40" height="160" rx="6" fill="url(#cu)" stroke="#222"/><rect x="720" y="460" width="40" height="160" rx="6" fill="url(#cu)" stroke="#222"/>
  <text x="620" y="672" font-size="12" fill="#495057" text-anchor="middle">low-volt side</text><text x="740" y="672" font-size="12" fill="#495057" text-anchor="middle">230 V side</text>
  <path d="M740 460 V 400 H 760 V 280" fill="none" stroke="#e8590c" stroke-width="5"/>
  <!-- power bridge on heat sink -->
  <rect x="400" y="470" width="150" height="180" rx="4" fill="url(#mh)" stroke="#222" stroke-width="2"/>
  <g stroke="#222" fill="#212529"><rect x="415" y="490" width="26" height="34"/><rect x="460" y="490" width="26" height="34"/><rect x="505" y="490" width="26" height="34"/><rect x="415" y="596" width="26" height="34"/><rect x="460" y="596" width="26" height="34"/><rect x="505" y="596" width="26" height="34"/></g>
  <g stroke="#868e96" stroke-width="3"><line x1="410" y1="545" x2="540" y2="545"/><line x1="410" y1="560" x2="540" y2="560"/><line x1="410" y1="575" x2="540" y2="575"/></g>
  <path d="M550 540 H 600 M550 580 H 600" stroke="#c92a2a" stroke-width="5"/>
  <!-- capacitors -->
  <g stroke="#222"><rect x="280" y="500" width="40" height="70" rx="10" fill="url(#mh)"/><rect x="330" y="500" width="40" height="70" rx="10" fill="url(#mh)"/><rect x="280" y="580" width="40" height="70" rx="10" fill="url(#mh)"/><rect x="330" y="580" width="40" height="70" rx="10" fill="url(#mh)"/></g>
  <path d="M370 540 H 400 M370 610 H 400" stroke="#c92a2a" stroke-width="5"/>
  <!-- DC terminals, fuse, battery -->
  <rect x="236" y="560" width="20" height="18" fill="url(#cu)" stroke="#222"/><rect x="236" y="620" width="20" height="18" fill="#adb5bd" stroke="#222"/>
  <path d="M236 569 H 160 V 690" fill="none" stroke="#c92a2a" stroke-width="8"/><path d="M236 629 H 200 V 690" fill="none" stroke="#111" stroke-width="8"/>
  <path d="M256 569 H 280 M256 629 H 280" stroke="#c92a2a" stroke-width="5"/>
  <rect x="148" y="600" width="24" height="30" fill="#ffe066" stroke="#222"/>
  <g stroke="#222"><rect x="60" y="690" width="70" height="80" rx="5" fill="url(#rub)"/><rect x="140" y="690" width="70" height="80" rx="5" fill="url(#rub)"/></g>
  <circle cx="100" cy="682" r="7" fill="#ffe066" stroke="#222"/><path d="M100 675 Q 100 640 300 300" fill="none" stroke="#7048e8" stroke-width="2" stroke-dasharray="6 4"/>
  <!-- control board -->
  <rect x="270" y="290" width="270" height="140" rx="6" fill="#d3f9d8" stroke="#2b8a3e" stroke-width="2"/>
  <rect x="370" y="330" width="70" height="50" fill="#212529"/><g fill="#495057"><rect x="290" y="310" width="30" height="16"/><rect x="290" y="340" width="30" height="16"/><rect x="470" y="310" width="50" height="20"/><rect x="470" y="390" width="50" height="20"/></g>
  <path d="M540 360 H 580" stroke="#7048e8" stroke-width="2" stroke-dasharray="6 4"/>
  <!-- fan -->
  <circle cx="460" cy="720" r="34" fill="url(#box)" stroke="#222" stroke-width="2"/>
  <g fill="#868e96" stroke="#222"><path d="M460 720 Q 470 690 490 702 Z"/><path d="M460 720 Q 490 735 472 750 Z"/><path d="M460 720 Q 440 745 430 718 Z"/><path d="M460 720 Q 435 700 452 688 Z"/></g>
  <!-- remote panel -->
  <rect x="50" y="380" width="120" height="70" rx="8" fill="url(#box)" stroke="#222" stroke-width="2"/><rect x="65" y="392" width="90" height="28" fill="#1864ab"/>
  <path d="M170 415 H 270" stroke="#7048e8" stroke-width="2" stroke-dasharray="6 4"/>
  <!-- path legend -->
  <g font-size="13"><line x1="270" y1="800" x2="320" y2="800" stroke="#c92a2a" stroke-width="4" marker-end="url(#arr)"/><text x="330" y="805" fill="#c92a2a">Inverting: battery → bridge → transformer → transfer relay → AC out</text>
  <line x1="270" y1="830" x2="320" y2="830" stroke="#e8590c" stroke-width="4" marker-end="url(#arr)"/><text x="330" y="835" fill="#e8590c">Charging: AC in → relay passes it on, and runs transformer and bridge backwards</text></g>
` + balloons([
    [1, 130, 730, 40, 820], [2, 160, 615, 120, 560], [3, 350, 535, 340, 470], [4, 475, 510, 470, 450],
    [5, 680, 450, 810, 470], [6, 700, 225, 760, 160], [7, 690, 345, 820, 360], [8, 290, 235, 340, 180],
    [9, 960, 280, 990, 330], [10, 405, 300, 410, 260], [11, 494, 720, 560, 740], [12, 110, 380, 110, 340],
  ]) + p.svg
    + note(1040, p.bottom + 30, ['When shore or generator AC is present and within limits,', 'the transfer relay passes it to the output and the unit', 'charges. When it fails, the relay opens and the unit', 'inverts from the battery. While inverting, the unit is the', 'AC source, so its neutral is bonded to earth by relay 7;', 'on shore power that bond is at the shore supply.'], '#1864ab', false)
    + note(1040, p.bottom + 146, ['The capacitors hold charge after the battery is isolated:', 'wait the time on the label and measure before touching.', 'Never join the AC output back to the AC input.'])
    + tb('MAR-08', 'Inverter-charger, typical low-frequency design. Not to scale.', 'Settings and limits: the unit\'s own manual and the bank maker.');
}

// ---------------------------------------------------------------- MAR-09 outboard gearcase
{
  const p = parts([
    ['1', 'Gearcase housing (cut): impact cracks, corrosion'],
    ['2', 'Drive shaft'],
    ['3', 'Water pump housing'],
    ['4', 'Impeller and its key or drive'],
    ['5', 'Wear plate and gasket: scoring = weak stream'],
    ['6', 'Pinion gear and nut'],
    ['7', 'Forward gear and bearing'],
    ['8', 'Clutch dog and cross pin: rounded dog edges', '= jumps out of gear'],
    ['9', 'Shift shaft and shift plunger'],
    ['10', 'Propeller shaft: straight, splines and seal faces'],
    ['11', 'Reverse gear'],
    ['12', 'Bearing carrier and propeller-shaft seals'],
    ['13', 'Thrust washer'],
    ['14', 'Propeller (rubber or splined hub)'],
    ['15', 'Spacer, nut and split pin'],
    ['16', 'Oil drain screw (lower) and vent screw (upper)'],
    ['17', 'Anode / trim tab'],
  ]);
  D['outboard-gearcase-exploded'] = head(
    'Outboard gearcase (lower unit) exploded: housing in section with drive shaft, pinion and forward gear, water pump parts, clutch dog, shift shaft, propeller shaft, reverse gear, bearing carrier, propeller and fasteners, with numbered parts list',
    'Outboard gearcase (lower unit): exploded view',
    'The pinion turns both gears all the time; the sliding clutch dog locks forward or reverse to the propeller shaft.') + `
  <!-- water pump stack (exploded above the housing) -->
  <rect x="246" y="110" width="12" height="400" fill="url(#mh)" stroke="#222"/>
  <path d="M200 150 H 300 V 200 Q 300 214 286 214 H 214 Q 200 214 200 200 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <g transform="translate(252 248)"><circle r="34" fill="#212529" stroke="#222"/><circle r="12" fill="url(#br)" stroke="#222"/>
    <g stroke="#212529" stroke-width="9" stroke-linecap="round"><line x1="0" y1="-34" x2="10" y2="-44"/><line x1="29" y1="-17" x2="42" y2="-14"/><line x1="29" y1="17" x2="34" y2="29"/><line x1="0" y1="34" x2="-10" y2="44"/><line x1="-29" y1="17" x2="-42" y2="14"/><line x1="-29" y1="-17" x2="-34" y2="-29"/></g></g>
  <rect x="196" y="298" width="112" height="8" fill="url(#mh)" stroke="#222"/>
  <rect x="196" y="310" width="112" height="5" fill="#495057"/>
  <!-- housing (cut, hatched) -->
  <path d="M140 330 H 400 V 430 H 500 V 448 H 400 V 500 Q 470 520 470 560 Q 470 600 400 620 H 360 L 350 760 H 290 L 280 620 H 140 Q 60 600 60 560 Q 60 520 140 500 V 330 Z" fill="url(#hatch)" stroke="#222" stroke-width="2"/>
  <path d="M150 515 H 400 Q 440 530 440 560 Q 440 590 400 605 H 150 Q 100 590 100 560 Q 100 530 150 515 Z" fill="#fff" stroke="#222"/>
  <rect x="242" y="330" width="20" height="185" fill="#fff" stroke="#222"/>
  <rect x="246" y="330" width="12" height="185" fill="url(#mh)" stroke="#222"/>
  <!-- pinion and forward gear inside -->
  <path d="M232 505 H 272 L 280 528 H 224 Z" fill="url(#m)" stroke="#222"/>
  <path d="M170 530 L 200 520 V 600 L 170 590 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <rect x="130" y="540" width="40" height="40" fill="url(#br)" stroke="#222"/>
  <!-- shift shaft -->
  <rect x="322" y="200" width="10" height="320" fill="url(#mh)" stroke="#222"/><rect x="318" y="520" width="18" height="14" fill="url(#m)" stroke="#222"/>
  <!-- drain/vent screws, anode -->
  <rect x="300" y="610" width="16" height="12" fill="#ffe066" stroke="#222"/><rect x="380" y="436" width="16" height="12" fill="#ffe066" stroke="#222"/>
  <rect x="410" y="448" width="70" height="14" fill="#e9ecef" stroke="#222"/>
  <!-- axis -->
  <line x1="60" y1="560" x2="1010" y2="560" stroke="#868e96" stroke-dasharray="14 6 3 6"/>
  <!-- clutch dog + cross pin -->
  <rect x="510" y="530" width="50" height="60" rx="4" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <g fill="url(#m)" stroke="#222"><rect x="502" y="535" width="8" height="12"/><rect x="502" y="573" width="8" height="12"/><rect x="560" y="535" width="8" height="12"/><rect x="560" y="573" width="8" height="12"/></g>
  <rect x="531" y="515" width="8" height="90" fill="url(#mh)" stroke="#222"/>
  <!-- prop shaft -->
  <rect x="590" y="552" width="230" height="16" fill="url(#mh)" stroke="#222"/>
  <g stroke="#495057"><line x1="600" y1="552" x2="600" y2="568"/><line x1="608" y1="552" x2="608" y2="568"/><line x1="616" y1="552" x2="616" y2="568"/><line x1="790" y1="552" x2="790" y2="568"/><line x1="798" y1="552" x2="798" y2="568"/><line x1="806" y1="552" x2="806" y2="568"/></g>
  <!-- reverse gear -->
  <path d="M850 520 L 880 530 V 590 L 850 600 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <!-- bearing carrier -->
  <path d="M900 515 H 980 Q 1000 515 1000 535 V 585 Q 1000 605 980 605 H 900 Z" fill="url(#leg)" stroke="#222" stroke-width="2"/>
  <rect x="975" y="545" width="18" height="30" fill="url(#rub)" stroke="#222"/>
  <!-- propeller row (fits on the end of item 10) -->
  <text x="540" y="690" font-size="13" fill="#495057">fits on the end of the propeller shaft, in this order:</text>
  <line x1="540" y1="770" x2="1010" y2="770" stroke="#868e96" stroke-dasharray="14 6 3 6"/>
  <rect x="560" y="740" width="14" height="60" rx="3" fill="url(#m)" stroke="#222"/>
  <rect x="640" y="745" width="70" height="50" rx="14" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <path d="M660 745 Q 680 700 720 705 Q 700 730 690 745 Z" fill="url(#m)" stroke="#222"/><path d="M660 795 Q 680 840 720 835 Q 700 810 690 795 Z" fill="url(#m)" stroke="#222"/>
  <rect x="770" y="752" width="30" height="36" rx="3" fill="url(#m)" stroke="#222"/>
  <path d="M840 755 h 30 l 8 15 l -8 15 h -30 l -8 -15 Z" fill="url(#m)" stroke="#222"/>
  <path d="M920 770 h 40" stroke="#222" stroke-width="3"/><path d="M960 770 a 6 6 0 0 1 0 -12 h -40" fill="none" stroke="#222" stroke-width="2"/>
` + balloons([
    [1, 170, 400, 70, 300], [2, 252, 130, 180, 110], [3, 300, 180, 380, 130], [4, 280, 240, 380, 220],
    [5, 300, 302, 400, 290], [6, 260, 515, 220, 460], [7, 185, 560, 120, 460], [8, 535, 530, 560, 470],
    [9, 332, 260, 440, 380], [10, 700, 552, 700, 490], [11, 865, 525, 860, 470], [12, 950, 515, 960, 460],
    [13, 567, 800, 560, 850], [14, 690, 838, 680, 870], [15, 860, 790, 880, 850], [16, 308, 622, 250, 680],
    [17, 470, 455, 520, 410],
  ]) + p.svg
    + note(1040, p.bottom + 30, ['Gear oil: fill from the lower drain hole until oil comes out', 'of the upper vent hole; fit the vent screw first, then the', 'drain screw. Milky oil = water getting in: pressure-test', 'the gearcase, and look for fishing line behind the propeller.'], '#1864ab', false)
    + note(1040, p.bottom + 112, ['Pinion height and gear backlash are set with shims to the', 'maker\'s figures: see the gearcase shimming procedure.'], '#222', false)
    + tb('MAR-09', 'Outboard gearcase (lower unit), exploded. Not to scale.', 'Oil grade, shims and torques: maker\'s figures only.');
}

// ---------------------------------------------------------------- MAR-10 raw-water pump
{
  const vanes = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * 36 * Math.PI) / 180;
    const r0 = 34;
    // vanes nearest the cam (top) are bent over more
    const top = Math.sin(a) < -0.5;
    const len = top ? 46 : 76, bend = top ? 0.9 : 0.35;
    const x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0;
    const x1 = Math.cos(a + bend) * (r0 + len), y1 = Math.sin(a + bend) * (r0 + len);
    vanes.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q ${(Math.cos(a) * (r0 + len * 0.7)).toFixed(1)} ${(Math.sin(a) * (r0 + len * 0.7)).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#212529" stroke-width="9" fill="none" stroke-linecap="round"/>`);
  }
  const p = parts([
    ['1', 'Drive gear or pulley'],
    ['2', 'Bearings'],
    ['3', 'Pump shaft'],
    ['4', 'Lip seals (water side and oil side)'],
    ['5', 'Weep hole between the seals: drips = a seal', 'is leaking; never plug it'],
    ['6', 'Pump body with inlet and outlet'],
    ['7', 'Cam and cam screw (sealed)'],
    ['8', 'Flexible impeller (key, flats or splines)'],
    ['9', 'Wear plate: scored = loss of flow'],
    ['10', 'Gasket or O-ring'],
    ['11', 'Cover plate and screws'],
  ]);
  D['raw-water-pump-exploded'] = head(
    'Flexible-impeller raw-water pump exploded: drive, bearings, shaft, lip seals and weep hole, body, cam, impeller, wear plate, gasket and cover, with an end view of how the cam squeezes the vanes, and numbered parts list',
    'Raw-water pump (flexible impeller): exploded view',
    'The cam squeezes the rubber vanes as they pass: the space between them shrinks and pushes sea water out to the engine.') + `
  <line x1="40" y1="300" x2="1010" y2="300" stroke="#868e96" stroke-dasharray="14 6 3 6"/>
  <!-- drive gear -->
  <g transform="translate(80 300)"><circle r="48" fill="url(#m)" stroke="#222" stroke-width="2"/><circle r="40" fill="none" stroke="#495057" stroke-width="6" stroke-dasharray="5 4"/><circle r="12" fill="url(#mh)" stroke="#222"/></g>
  <!-- shaft -->
  <rect x="130" y="292" width="300" height="16" fill="url(#mh)" stroke="#222"/>
  <!-- bearings -->
  <g stroke="#222"><rect x="160" y="270" width="26" height="60" fill="url(#br)"/><rect x="196" y="270" width="26" height="60" fill="url(#br)"/></g>
  <!-- seals -->
  <g stroke="#222"><rect x="246" y="276" width="16" height="48" rx="3" fill="url(#rub)"/><rect x="292" y="276" width="16" height="48" rx="3" fill="url(#rub)"/></g>
  <!-- body -->
  <path d="M340 220 H 480 Q 500 220 500 240 V 360 Q 500 380 480 380 H 340 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <rect x="380" y="170" width="26" height="50" fill="url(#m)" stroke="#222"/><rect x="440" y="170" width="26" height="50" fill="url(#m)" stroke="#222"/>
  <text x="393" y="162" font-size="12" fill="#1864ab" text-anchor="middle">in</text><text x="453" y="162" font-size="12" fill="#1864ab" text-anchor="middle">out</text>
  <circle cx="370" cy="390" r="6" fill="#fff" stroke="#222"/>
  <path d="M370 396 V 410" stroke="#1971c2" stroke-width="3" stroke-dasharray="3 3"/>
  <!-- cam + screw -->
  <path d="M540 250 Q 580 236 620 250 L 616 262 Q 580 252 544 262 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <rect x="574" y="190" width="12" height="44" fill="url(#mh)" stroke="#222"/>
  <!-- impeller (side) -->
  <rect x="650" y="244" width="60" height="112" rx="8" fill="#212529" stroke="#222"/><rect x="660" y="292" width="40" height="16" fill="url(#br)"/>
  <!-- wear plate -->
  <rect x="750" y="230" width="12" height="140" fill="url(#mh)" stroke="#222"/>
  <!-- gasket -->
  <rect x="800" y="230" width="6" height="140" fill="#f08c00" stroke="#222"/>
  <!-- cover -->
  <rect x="850" y="220" width="20" height="160" rx="4" fill="url(#m)" stroke="#222" stroke-width="2"/>
  <g stroke="#222" fill="url(#mh)"><rect x="900" y="236" width="70" height="8"/><rect x="900" y="356" width="70" height="8"/><rect x="890" y="230" width="10" height="20"/><rect x="890" y="350" width="10" height="20"/></g>

  <!-- end view: how it pumps -->
  <text x="520" y="470" font-size="15" font-weight="bold" fill="#222" text-anchor="middle">END VIEW, COVER OFF: HOW IT PUMPS</text>
  <g transform="translate(520 650)">
    <circle r="130" fill="url(#m)" stroke="#222" stroke-width="2"/>
    <circle r="112" fill="#e7f5ff" stroke="#222"/>
    <path d="M-90 -66 Q 0 -124 90 -66 Q 0 -96 -90 -66 Z" fill="url(#m)" stroke="#222" stroke-width="2"/>
    ${vanes.join('\n    ')}
    <circle r="34" fill="#212529" stroke="#222"/><circle r="12" fill="url(#br)" stroke="#222"/>
    <path d="M-160 -40 H -116" stroke="#1971c2" stroke-width="5" marker-end="url(#arr)"/><text x="-170" y="-50" font-size="13" fill="#1864ab" text-anchor="end">inlet: vanes open, suck water in</text>
    <path d="M116 -40 H 160" stroke="#1971c2" stroke-width="5" marker-end="url(#arr)"/><text x="170" y="-50" font-size="13" fill="#1864ab">outlet: cam squeezes the vanes</text>
    <path d="M-60 80 A 100 100 0 0 0 60 80" fill="none" stroke="#e8590c" stroke-width="3" marker-end="url(#arr)"/><text x="0" y="152" font-size="12" fill="#e8590c" text-anchor="middle">rotation (vane tips trail behind)</text>
  </g>
` + balloons([
    [1, 80, 260, 80, 200], [2, 191, 270, 191, 200], [3, 140, 308, 150, 380], [4, 277, 276, 277, 200],
    [5, 370, 396, 300, 430], [6, 480, 230, 520, 160], [7, 580, 200, 620, 150], [8, 680, 244, 690, 190],
    [9, 756, 370, 740, 420], [10, 803, 370, 820, 420], [11, 860, 220, 870, 170],
  ]) + p.svg
    + note(1040, p.bottom + 30, ['Renew the impeller at the maker\'s interval and at any set,', 'crack or missing vane tip. Count the vanes on the old one:', 'missing pieces go downstream, usually to the heat', 'exchanger inlet, and must be found and removed.'], '#1864ab', false)
    + note(1040, p.bottom + 112, ['Fit the new impeller with the vanes bent the way the pump', 'turns, lubricated as the maker specifies. Never run it dry.'], '#222', false)
    + note(1040, p.bottom + 164, ['Close the seacock before opening the pump: below the', 'waterline it floods. Open it again before starting.'])
    + tb('MAR-10', 'Raw-water pump (flexible impeller), exploded. Not to scale.', 'Impeller, seals and interval: maker\'s parts list and manual.');
}

const only = process.argv.slice(2);
for (const [id, svg] of Object.entries(D)) {
  if (only.length && !only.includes(id)) continue;
  fs.writeFileSync(path.join(OUT, `${id}.svg`), svg, 'utf8');
  console.log(path.join(OUT, `${id}.svg`));
}
