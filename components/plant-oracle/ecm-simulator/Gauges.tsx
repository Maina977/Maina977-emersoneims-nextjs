/**
 * Simulator instruments (19 Dec 2026): dial gauges, bar gauges, warning lamps and the multimeter face.
 * A gauge whose sensor has failed parks its needle and says SENSOR FAULT, as a real cluster shows dashes.
 */
const ARC = 270;

export function Dial({ label, unit, value, min, max, red, decimals = 0 }: { label: string; unit: string; value: number | null; min: number; max: number; red?: [number, number]; decimals?: number }) {
  const cx = 70, cy = 70, r = 54;
  const ang = (v: number) => -135 + (ARC * (Math.min(Math.max(v, min), max) - min)) / (max - min);
  const pt = (a: number, rr: number) => [cx + rr * Math.sin((a * Math.PI) / 180), cy - rr * Math.cos((a * Math.PI) / 180)];
  const arc = (a0: number, a1: number, rr: number) => { const [x0, y0] = pt(a0, rr), [x1, y1] = pt(a1, rr); return `M${x0} ${y0} A ${rr} ${rr} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  const ticks = Array.from({ length: 11 }, (_, i) => min + ((max - min) * i) / 10);
  const a = value === null ? -135 : ang(value);
  const [nx, ny] = pt(a, r - 10);
  const inRed = red && value !== null && value >= red[0] && value <= red[1];
  return (
    <figure className="text-center">
      <svg viewBox="0 0 140 130" className="w-full h-auto" role="img" aria-label={`${label}: ${value === null ? 'sensor fault' : value.toFixed(decimals) + ' ' + unit}`}>
        <circle cx={cx} cy={cy} r={64} fill="#0b1220" stroke="#334155" strokeWidth={2} />
        <path d={arc(-135, 135, r)} stroke="#334155" strokeWidth={6} fill="none" />
        {red && <path d={arc(ang(red[0]), ang(red[1]), r)} stroke="#ef4444" strokeWidth={6} fill="none" />}
        {ticks.map((t, i) => { const [x0, y0] = pt(ang(t), r - 4), [x1, y1] = pt(ang(t), r + 3); return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#94a3b8" strokeWidth={i % 5 === 0 ? 2 : 1} />; })}
        {[0, 5, 10].map((i) => { const [x, y] = pt(ang(ticks[i]), r - 16); return <text key={i} x={x} y={y + 3} fontSize={8} fill="#94a3b8" textAnchor="middle">{Math.round(ticks[i])}</text>; })}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={value === null ? '#475569' : inRed ? '#ef4444' : '#fbbf24'} strokeWidth={3} strokeLinecap="round" style={{ transition: 'all 0.25s linear' }} />
        <circle cx={cx} cy={cy} r={5} fill="#e2e8f0" />
        <text x={cx} y={cy + 28} fontSize={value === null ? 9 : 13} fill={value === null ? '#f87171' : '#f8fafc'} textAnchor="middle" fontWeight={700}>{value === null ? 'SENSOR FAULT' : value.toFixed(decimals)}</text>
        <text x={cx} y={cy + 40} fontSize={8} fill="#94a3b8" textAnchor="middle">{unit}</text>
      </svg>
      <figcaption className="text-xs text-slate-300 -mt-1">{label}</figcaption>
    </figure>
  );
}

export function Bar({ label, value, max, unit, warnAt }: { label: string; value: number | null; max: number; unit: string; warnAt?: number }) {
  const pct = value === null ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  const hot = warnAt !== undefined && value !== null && value >= warnAt;
  return (
    <div className="text-xs">
      <div className="flex justify-between text-slate-300"><span>{label}</span><span className={value === null ? 'text-red-400' : ''}>{value === null ? 'SENSOR FAULT' : `${value.toFixed(value < 10 ? 1 : 0)} ${unit}`}</span></div>
      <div className="h-2 rounded bg-slate-800 overflow-hidden"><div className={`h-2 ${hot ? 'bg-red-500' : 'bg-amber-400'}`} style={{ width: `${pct}%`, transition: 'width 0.25s linear' }} /></div>
    </div>
  );
}

const LAMP_STYLE = { amber: ['bg-amber-400', 'Amber warning'], red: ['bg-red-500', 'Red stop'], mil: ['bg-orange-500', 'Emissions (MIL)'], protect: ['bg-sky-400', 'Engine protection / derate'] } as const;
export function Lamps({ on }: { on: Record<keyof typeof LAMP_STYLE, boolean> }) {
  return (
    <div className="flex flex-wrap gap-3" aria-label="Warning lamps">
      {(Object.keys(LAMP_STYLE) as (keyof typeof LAMP_STYLE)[]).map((k) => (
        <span key={k} className="flex items-center gap-1 text-xs text-slate-300">
          <span className={`inline-block h-4 w-4 rounded-full border border-slate-500 ${on[k] ? LAMP_STYLE[k][0] + ' shadow-[0_0_10px_currentColor]' : 'bg-slate-800'}`} />
          {LAMP_STYLE[k][1]}{on[k] ? ' ON' : ''}
        </span>
      ))}
    </div>
  );
}

export function MeterFace({ text, mode, label }: { text: string; mode: string; label: string }) {
  return (
    <svg viewBox="0 0 220 300" className="w-full max-w-[220px] h-auto" role="img" aria-label={`Multimeter reading ${text}`}>
      <rect x={6} y={6} width={208} height={288} rx={22} fill="#facc15" stroke="#854d0e" strokeWidth={3} />
      <rect x={22} y={24} width={176} height={70} rx={6} fill="#a3b18a" stroke="#1f2937" strokeWidth={2} />
      <text x={190} y={74} fontSize={30} fontFamily="ui-monospace, monospace" textAnchor="end" fill="#111827" fontWeight={700}>{text}</text>
      <text x={30} y={42} fontSize={10} fill="#111827">{label}</text>
      <circle cx={110} cy={170} r={52} fill="#1f2937" />
      {[['V⎓', -60], ['V~', -20], ['Ω', 20], ['Hz', 60]].map(([l, a]) => { const r = ((a as number) * Math.PI) / 180; return <text key={l as string} x={110 + 70 * Math.sin(r)} y={170 - 70 * Math.cos(r) + 4} fontSize={13} textAnchor="middle" fill="#111827" fontWeight={700}>{l}</text>; })}
      <line x1={110} y1={170} x2={110 + 44 * Math.sin((({ dcv: -60, acv: -20, ohm: 20, hz: 60 } as Record<string, number>)[mode] ?? 0) * Math.PI / 180)} y2={170 - 44 * Math.cos((({ dcv: -60, acv: -20, ohm: 20, hz: 60 } as Record<string, number>)[mode] ?? 0) * Math.PI / 180)} stroke="#f8fafc" strokeWidth={6} strokeLinecap="round" />
      <circle cx={70} cy={262} r={10} fill="#111827" /><circle cx={150} cy={262} r={10} fill="#b91c1c" />
      <text x={70} y={284} fontSize={9} textAnchor="middle" fill="#111827">COM</text><text x={150} y={284} fontSize={9} textAnchor="middle" fill="#111827">V Ω Hz</text>
    </svg>
  );
}
