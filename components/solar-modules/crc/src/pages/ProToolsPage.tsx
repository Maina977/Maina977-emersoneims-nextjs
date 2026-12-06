import React, { useState } from 'react';
import styled from 'styled-components';
import { finance, solar, sustain, biz, reports, downloadBlob, research } from '../services/api';
import { proposalFinance } from '../services/proposalFinance';
/**
 * DEMONSTRATION CONTENT ONLY (management decision 2026-11-13, item 5). The
 * sample proposal and sample Excel show the report layout with ILLUSTRATIVE
 * figures. They are constants of this file, never read from or written to the
 * project store, so they cannot reach a live estimate, BOM, report or
 * quotation. Every price is labelled illustrative, not an EmersonEIMS offer.
 */
export const ILLUSTRATIVE = {
  label: 'illustrative price, not an EmersonEIMS offer',
  banner: 'DEMONSTRATION — illustrative prices, not an EmersonEIMS offer or quotation',
  tariffKesPerKwh: 25, // illustrative tariff for the example only
  bom: [
    ['485 Wp mono panel', 14, 12500, 175000],
    ['5 kW hybrid inverter', 1, 180000, 180000],
    ['10 kWh LiFePO4 battery', 1, 360000, 360000],
    ['Mounting, cabling, protection, installation & commissioning', 1, 285000, 285000],
  ] as Array<[string, number, number, number]>,
  batteryReplacementKes: 360000,
} as const;

// ============================================
// Pro Tools — surfaces every new backend endpoint
// 5 tabs: Finance · Solar · Sustainability · Reports · Business · R&D
// ============================================

const Container = styled.div`
  padding: 2rem;
  color: #e6f1ff;
  max-width: 1400px;
  margin: 0 auto;
`;

const Title = styled.h2`
  font-size: 2rem;
  background: linear-gradient(135deg, #00d9ff, #ff006e);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 0.25rem;
`;

const Sub = styled.p`
  opacity: 0.7;
  margin-top: 0;
  margin-bottom: 1.5rem;
`;

const Tabs = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 1.5rem;
  border-bottom: 1px solid rgba(0, 217, 255, 0.2);
  padding-bottom: 0.75rem;
`;

const Tab = styled.button<{ $active: boolean }>`
  padding: 0.55rem 1.1rem;
  background: ${(p) => (p.$active ? 'linear-gradient(135deg, #00d9ff, #ff006e)' : 'rgba(255,255,255,0.05)')};
  color: ${(p) => (p.$active ? '#0a0e27' : '#e6f1ff')};
  border: 1px solid rgba(0, 217, 255, 0.25);
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  &:hover { background: ${(p) => (p.$active ? '' : 'rgba(0,217,255,0.12)')}; }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 1.25rem;
`;

const Card = styled.div`
  background: rgba(15, 20, 50, 0.7);
  border: 1px solid rgba(0, 217, 255, 0.2);
  border-radius: 12px;
  padding: 1.25rem;
`;

const CardH = styled.h3`
  margin: 0 0 0.5rem;
  color: #00d9ff;
  font-size: 1.05rem;
`;

const CardSub = styled.div`
  font-size: 0.78rem;
  opacity: 0.6;
  margin-bottom: 0.85rem;
`;

const Row = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
`;

// Phones: 44 px touch targets and 16 px text (iOS zooms into smaller fields);
// 2026-10-29 audit found 110 targets under 32 px at 390 px.
const touch = `
  @media (max-width: 768px) {
    min-height: 44px;
    font-size: 16px;
  }
`;

const InputBase = styled.input`
  width: 100%;
  padding: 0.45rem 0.6rem;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(0, 217, 255, 0.25);
  color: #e6f1ff;
  border-radius: 6px;
  font-size: 0.9rem;
  ${touch}
`;

const SelectBase = styled.select`
  width: 100%;
  padding: 0.45rem 0.6rem;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(0, 217, 255, 0.25);
  color: #e6f1ff;
  border-radius: 6px;
  ${touch}
`;

const FieldLabel = styled.label`
  flex: 1;
  min-width: 100px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  & > span { font-size: 0.72rem; opacity: 0.75; }
`;

// Every field shows its name above it (the 2026-10-29 audit found fields
// labelled only by placeholder text, which disappears once you type).
const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <FieldLabel><span>{props['aria-label']}</span><InputBase {...props} /></FieldLabel>
);
const Select = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <FieldLabel><span>{props['aria-label']}</span><SelectBase {...props} /></FieldLabel>
);

const Btn = styled.button`
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #00d9ff, #ff006e);
  color: #0a0e27;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
  &:disabled { opacity: 0.5; cursor: wait; }
  ${touch}
`;

const Out = styled.pre`
  margin-top: 0.75rem;
  background: rgba(0, 0, 0, 0.4);
  padding: 0.75rem;
  border-radius: 6px;
  font-size: 0.78rem;
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  color: #b6f3ff;
`;

type State = Record<string, any>;

function useTool() {
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<any>) => {
    setBusy(true); setErr(null);
    try { setOut(await fn()); } catch (e: any) { setErr(e?.message || String(e)); }
    finally { setBusy(false); }
  };
  return { busy, out, err, run, setOut };
}

const Result: React.FC<{ out: any; err: string | null }> = ({ out, err }) => {
  if (err) return <Out style={{ color: '#ff6b9d' }}>Error: {err}</Out>;
  if (!out) return null;
  if (out instanceof Blob) {
    return <Out>Binary file received ({(out as Blob).size} bytes) — download triggered.</Out>;
  }
  return <Out style={{ whiteSpace: 'normal' }}><Pretty v={out} depth={0} /></Out>;
};

/** Results as readable tables, not JSON (2026-10-20). */
const label = (k: string) => k.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const fmt = (v: any): string => (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString() : v.toLocaleString(undefined, { maximumFractionDigits: 2 })) : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v == null ? '—'
  // A nested object inside a table cell (e.g. the sun's position) printed "[object Object]" (2026-10-25 audit).
  : typeof v === 'object' ? (Array.isArray(v) ? v.map(fmt).join(', ') : Object.entries(v).map(([k, x]) => `${label(k)} ${fmt(x)}`).join(', '))
  : String(v));
const Pretty: React.FC<{ v: any; depth: number }> = ({ v, depth }) => {
  if (v == null || typeof v !== 'object') return <span>{fmt(v)}</span>;
  if (Array.isArray(v)) {
    if (!v.length) return <span>—</span>;
    if (v.every((x) => x == null || typeof x !== 'object')) return <span>{v.map(fmt).join(', ')}</span>;
    const keys = Array.from(new Set(v.slice(0, 12).flatMap((o) => Object.keys(o || {})))).slice(0, 7);
    return (
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.75rem' }}>
        <thead><tr>{keys.map((k) => <th key={k} style={{ textAlign: 'left', padding: '2px 6px', color: '#7fd6ff' }}>{label(k)}</th>)}</tr></thead>
        <tbody>{v.slice(0, 30).map((row, i) => <tr key={i}>{keys.map((k) => <td key={k} style={{ padding: '2px 6px' }}>{fmt(row?.[k])}</td>)}</tr>)}</tbody>
      </table>
    );
  }
  const entries = Object.entries(v).filter(([k]) => !['success', 'ok'].includes(k));
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.78rem' }}>
      <tbody>{entries.map(([k, x]) => (
        <tr key={k}>
          <th style={{ textAlign: 'left', verticalAlign: 'top', padding: '2px 8px 2px 0', color: '#7fd6ff', fontWeight: 600, whiteSpace: 'nowrap' }}>{label(k)}</th>
          <td style={{ padding: '2px 0' }}>{depth < 3 ? <Pretty v={x} depth={depth + 1} /> : fmt(x)}</td>
        </tr>
      ))}</tbody>
    </table>
  );
};

// ---------- Tools ----------
const NpvTool = () => {
  const t = useTool();
  const [rate, setRate] = useState(0.10);
  // Starts blank: the customer's own cash flows, not sample figures (item 5, 2026-11-13).
  const [cf, setCf] = useState('');
  return (
    <Card>
      <CardH>NPV — Discounted Cash Flow</CardH>
      <CardSub>Brealey & Myers methodology, real arithmetic</CardSub>
      <Row>
        <Input aria-label="Discount rate (decimal, e.g. 0.10 for 10%)" type="number" step="0.01" value={rate} onChange={(e) => setRate(+e.target.value)} placeholder="discount rate" />
      </Row>
      <Row>
        <Input aria-label="Cash flows, comma-separated" value={cf} onChange={(e) => setCf(e.target.value)} placeholder="your cash flows, e.g. -1000000, 200000, 200000" />
      </Row>
      <Btn disabled={t.busy || !cf.trim()} onClick={() => t.run(() => finance.npv(rate, cf.split(',').map(Number)))}>Calculate NPV</Btn>
      <Result {...t} />
    </Card>
  );
};

const IrrTool = () => {
  const t = useTool();
  // Starts blank: the customer's own cash flows, not sample figures (item 5, 2026-11-13).
  const [cf, setCf] = useState('');
  return (
    <Card>
      <CardH>IRR — Newton–Raphson</CardH>
      <CardSub>With bisection fallback</CardSub>
      <Row><Input aria-label="Cash flows, comma-separated" value={cf} onChange={(e) => setCf(e.target.value)} placeholder="your cash flows, e.g. -1000000, 200000, 200000" /></Row>
      <Btn disabled={t.busy || !cf.trim()} onClick={() => t.run(() => finance.irr(cf.split(',').map(Number)))}>Calculate IRR</Btn>
      <Result {...t} />
    </Card>
  );
};

const LoanTool = () => {
  const t = useTool();
  const [p, setP] = useState({ principal: 1000000, annualRate: 0.14, years: 5 });
  return (
    <Card>
      <CardH>Loan Amortization</CardH>
      <CardSub>Standard annuity (PMT) formula</CardSub>
      <Row>
        <Input aria-label="Loan principal" type="number" value={p.principal} onChange={(e) => setP({ ...p, principal: +e.target.value })} placeholder="Principal" />
        <Input aria-label="Annual interest rate (decimal)" type="number" step="0.01" value={p.annualRate} onChange={(e) => setP({ ...p, annualRate: +e.target.value })} placeholder="Rate" />
        <Input aria-label="Loan term in years" type="number" value={p.years} onChange={(e) => setP({ ...p, years: +e.target.value })} placeholder="Years" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => finance.loan(p.principal, p.annualRate, p.years))}>Amortize</Btn>
      <Result {...t} />
    </Card>
  );
};

// Rates a user can take from their own bill (defaults dated in lib/solar-genius/server/financial.js).
const TARIFF_FIELDS: [string, string, string][] = [
  ['energyKES', 'Energy KES/kWh', 'band rate'],
  ['fuelEnergyCharge', 'Fuel cost KES/kWh', '3.54'],
  ['foreignExchange', 'Forex KES/kWh', '1.0031'],
  ['wraLevy', 'WRA levy KES/kWh', '0.013606'],
  ['inflationAdjustment', 'Inflation adj. KES/kWh', '0'],
  ['epraLevy', 'EPRA levy KES/kWh', '0.03'],
  ['repLevyPct', 'REP levy %', '5'],
  ['vatPct', 'VAT %', '16'],
];

const TariffTool = () => {
  const t = useTool();
  const [cat, setCat] = useState('domestic');
  const [kwh, setKwh] = useState(250);
  const [rates, setRates] = useState<Record<string, string>>({});
  return (
    <Card>
      <CardH>KPLC Tariff Bill</CardH>
      <CardSub>Indicative; check your latest KPLC bill. 2023 Schedule of Tariffs (rates as reported) and EPRA pass-throughs of 20 Nov 2026. The band follows your 3-month average use. Every rate can be replaced with the one on your bill.</CardSub>
      <Row>
        <Select aria-label="Tariff category" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="domestic">Domestic (DC1/DC2/DC3)</option>
          <option value="smallCommercial">Small commercial (SC1/SC2/SC3)</option>
        </Select>
        <Input type="number" min={1} value={kwh} onChange={(e) => setKwh(+e.target.value)} placeholder="kWh/month (3-month average)" aria-label="Average kWh per month over the last 3 months" />
      </Row>
      <Row>
        {TARIFF_FIELDS.map(([k, label, dflt]) => (
          <Input key={k} type="number" step="any" min={0} value={rates[k] ?? ''} placeholder={`${label} (${dflt})`} aria-label={`${label}, default ${dflt}`} onChange={(e) => setRates({ ...rates, [k]: e.target.value })} />
        ))}
      </Row>
      <Btn disabled={t.busy || !(kwh > 0)} onClick={() => t.run(() => finance.tariff(cat, kwh, rates))}>Compute Bill</Btn>
      <Result {...t} />
    </Card>
  );
};

const FxTool = () => {
  const t = useTool();
  const [a, setA] = useState(1000);
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('KES');
  return (
    <Card>
      <CardH>Currency Conversion</CardH>
      <CardSub>ECB reference rates (Frankfurter); KES and other non-ECB currencies: European Commission InforEuro monthly rates (© EU, CC BY 4.0)</CardSub>
      <Row>
        <Input aria-label="Amount" type="number" value={a} onChange={(e) => setA(+e.target.value)} />
        <Input aria-label="From currency (ISO code)" value={from} onChange={(e) => setFrom(e.target.value.toUpperCase())} />
        <Input aria-label="To currency (ISO code)" value={to} onChange={(e) => setTo(e.target.value.toUpperCase())} />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => finance.currency(a, from, to))}>Convert</Btn>
      <Result {...t} />
    </Card>
  );
};

// ----- Solar -----
const SunPosTool = () => {
  const t = useTool();
  const [lat, setLat] = useState(-1.2865);
  const [lon, setLon] = useState(36.8172);
  return (
    <Card>
      <CardH>Sun Position</CardH>
      <CardSub>Michalsky 1988, ±0.01°</CardSub>
      <Row>
        <Input aria-label="Latitude (decimal degrees)" type="number" value={lat} onChange={(e) => setLat(+e.target.value)} />
        <Input aria-label="Longitude (decimal degrees)" type="number" value={lon} onChange={(e) => setLon(+e.target.value)} />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => solar.sunPosition(lat, lon))}>Get Position Now</Btn>
      <Result {...t} />
    </Card>
  );
};

const HourlyTool = () => {
  const t = useTool();
  const [p, setP] = useState({ lat: -1.2865, lon: 36.8172, dateISO: '2026-04-21', tilt: 15, azimuth: 0, systemKwStc: 6.8 });
  return (
    <Card>
      <CardH>Hourly Production Simulation</CardH>
      <CardSub>Clear-sky estimate for one day (synthetic sunshine, no cloud), so it reads high in rainy months. Use the calculator for yearly energy from NASA sun-hours.</CardSub>
      <Row>
        <Input type="number" value={p.lat} onChange={(e) => setP({ ...p, lat: +e.target.value })} placeholder="lat" aria-label="lat" />
        <Input type="number" value={p.lon} onChange={(e) => setP({ ...p, lon: +e.target.value })} placeholder="lon" aria-label="lon" />
      </Row>
      <Row>
        <Input value={p.dateISO} onChange={(e) => setP({ ...p, dateISO: e.target.value })} placeholder="YYYY-MM-DD" aria-label="YYYY-MM-DD" />
        <Input type="number" value={p.tilt} onChange={(e) => setP({ ...p, tilt: +e.target.value })} placeholder="tilt°" aria-label="tilt°" />
        <Input type="number" value={p.azimuth} onChange={(e) => setP({ ...p, azimuth: +e.target.value })} placeholder="azimuth°" aria-label="azimuth°" />
        <Input type="number" value={p.systemKwStc} onChange={(e) => setP({ ...p, systemKwStc: +e.target.value })} placeholder="kWp" aria-label="kWp" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => solar.hourly(p))}>Simulate Day</Btn>
      <Result {...t} />
    </Card>
  );
};

const StringConfigTool = () => {
  const t = useTool();
  const [p, setP] = useState({
    panelVocStc: 49.5, panelVmppStc: 41.5, panelImppStc: 11.7, panelIscStc: 12.4,
    inverterMaxDcV: 600, inverterMpptMinV: 150, inverterMpptMaxV: 500, inverterMaxInputA: 25, inverterMpptCount: 2,
    // Coldest morning on the panels: highland sites (Nyahururu, Timau) reach
    // about 0-5 °C; it sets the highest string voltage (2026-10-30 audit).
    siteTempMinC: 5,
  });
  const upd = (k: string) => (e: any) => setP({ ...p, [k]: +e.target.value });
  return (
    <Card>
      <CardH>String Configuration</CardH>
      <CardSub>IEC 62548: cold Voc under the inverter maximum, cold Vmp inside the MPPT window; operating current (Impp) within the input limit (up to 10% over only clips), Isc within the inverter's short-circuit rating</CardSub>
      <Row>
        <Input type="number" value={p.panelVocStc} onChange={upd('panelVocStc')} placeholder="Panel Voc" aria-label="Panel Voc" />
        <Input type="number" value={p.panelVmppStc} onChange={upd('panelVmppStc')} placeholder="Panel Vmpp" aria-label="Panel Vmpp" />
        <Input type="number" value={p.panelIscStc} onChange={upd('panelIscStc')} placeholder="Panel Isc" aria-label="Panel Isc" />
      </Row>
      <Row>
        <Input type="number" value={p.inverterMaxDcV} onChange={upd('inverterMaxDcV')} placeholder="Inv max DC V" aria-label="Inv max DC V" />
        <Input type="number" value={p.inverterMpptMinV} onChange={upd('inverterMpptMinV')} placeholder="MPPT min V" aria-label="MPPT min V" />
        <Input type="number" value={p.inverterMpptMaxV} onChange={upd('inverterMpptMaxV')} placeholder="MPPT max V" aria-label="MPPT max V" />
      </Row>
      <Row>
        <Input type="number" value={p.inverterMaxInputA} onChange={upd('inverterMaxInputA')} placeholder="Max input A per MPPT" aria-label="Max input A per MPPT" />
        <Input type="number" value={p.panelImppStc} onChange={upd('panelImppStc')} placeholder="Panel Impp" aria-label="Panel Impp" />
        <Input type="number" value={p.siteTempMinC} onChange={upd('siteTempMinC')} placeholder="Coldest module °C" aria-label="Coldest module temperature (°C; highlands 0-5)" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => solar.stringConfig(p))}>Compute</Btn>
      <Result {...t} />
    </Card>
  );
};

const InverterMatchTool = () => {
  const t = useTool();
  const [pv, setPv] = useState(6.8);
  const [inv, setInv] = useState(5.0);
  const [type, setType] = useState('grid-tied');
  return (
    <Card>
      <CardH>Inverter Match Check</CardH>
      <CardSub>DC/AC ratio with verdict</CardSub>
      <Row>
        <Input type="number" value={pv} onChange={(e) => setPv(+e.target.value)} placeholder="PV kWp" aria-label="PV kWp" />
        <Input type="number" value={inv} onChange={(e) => setInv(+e.target.value)} placeholder="Inverter kW" aria-label="Inverter kW" />
        <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="System type">
          <option value="grid-tied">Grid-tied</option>
          <option value="hybrid">Hybrid (battery)</option>
          <option value="off-grid">Off-grid</option>
        </Select>
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => solar.inverterMatch({ pvKwStc: pv, inverterAcKw: inv, systemType: type }))}>Check</Btn>
      <Result {...t} />
    </Card>
  );
};

// ----- Sustainability -----
const CarbonFootprintTool = () => {
  const t = useTool();
  const [k, setK] = useState(12000);
  const [c, setC] = useState('KE');
  const [gf, setGf] = useState('');
  return (
    <Card>
      <CardH>Carbon Footprint</CardH>
      <CardSub>Footprint of electricity used. Kenya: average grid intensity 0.095 kg/kWh (Ember via OWID, 2025); other countries from the table. You can enter your own factor.</CardSub>
      <Row>
        <Input type="number" value={k} onChange={(e) => setK(+e.target.value)} placeholder="Annual kWh" aria-label="Annual kWh" />
        <Select aria-label="Country" value={c} onChange={(e) => setC(e.target.value)}>
          {['KE','UG','TZ','RW','ET','NG','ZA','EG','MA','GH','GLOBAL_AVG'].map((x) => <option key={x}>{x}</option>)}
        </Select>
      </Row>
      <Row>
        <Input type="number" step="0.001" min={0} max={1.5} value={gf} onChange={(e) => setGf(e.target.value)} placeholder="Grid factor kg/kWh (optional)" aria-label="Grid factor kg CO2 per kWh (optional)" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => sustain.carbonFootprint(k, c, gf === '' ? undefined : Number(gf)))}>Compute</Btn>
      <Result {...t} />
    </Card>
  );
};

const SolarOffsetTool = () => {
  const t = useTool();
  const [k, setK] = useState(12600);
  const [c, setC] = useState('KE');
  const [y, setY] = useState(25);
  const [gf, setGf] = useState('');
  return (
    <Card>
      <CardH>Solar Offset (Lifetime)</CardH>
      <CardSub>Net of UNECE PV LCA. Kenya default 0.478 kg/kWh, margin method (IFI dataset v2.0, 2019): solar displaces marginal generation. Average grid intensity is 0.095 (Ember via OWID, 2025); enter either.</CardSub>
      <Row>
        <Input type="number" value={k} onChange={(e) => setK(+e.target.value)} placeholder="Annual PV kWh" aria-label="Annual PV kWh" />
        <Select aria-label="Country" value={c} onChange={(e) => setC(e.target.value)}>
          {['KE','UG','TZ','ZA','GLOBAL_AVG'].map((x) => <option key={x}>{x}</option>)}
        </Select>
        <Input type="number" value={y} onChange={(e) => setY(+e.target.value)} placeholder="Years" aria-label="Years" />
      </Row>
      <Row>
        <Input type="number" step="0.001" min={0} max={1.5} value={gf} onChange={(e) => setGf(e.target.value)} placeholder="Grid factor kg/kWh (optional)" aria-label="Grid factor kg CO2 per kWh (optional)" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => sustain.solarOffset(k, c, y, gf === '' ? undefined : Number(gf)))}>Compute</Btn>
      <Result {...t} />
    </Card>
  );
};

const EvTool = () => {
  const t = useTool();
  const [v, setV] = useState('tesla_model3_lr_rwd');
  const [km, setKm] = useState(50);
  const [psh, setPsh] = useState(5.82);
  return (
    <Card>
      <CardH>EV Charging Sizing</CardH>
      <CardSub>Extra PV = kWh at the plug × 70 % solar share ÷ (sun-hours × PR 0.78). Cars: US EPA 2024 ratings at the wall; motorcycle: maker's figure; tuk-tuk, matatu, bus: assumptions. Sun-hours default: NASA POWER, Nairobi; enter your site's.</CardSub>
      <Row>
        <Select aria-label="Vehicle type" value={v} onChange={(e) => setV(e.target.value)}>
          {[
            ['tesla_model3_lr_rwd', 'Tesla Model 3 LR RWD (EPA)'],
            ['tesla_modely_lr_rwd', 'Tesla Model Y LR RWD (EPA)'],
            ['ioniq5_lr_rwd', 'Hyundai Ioniq 5 LR RWD (EPA)'],
            ['f150_lightning_4wd', 'Ford F-150 Lightning 4WD (EPA)'],
            ['roam_air_motorcycle', 'Roam Air motorcycle (maker)'],
            ['tuktuk_ev', 'Electric tuk-tuk (assumption)'],
            ['matatu_ev', 'Electric matatu, minibus (assumption)'],
            ['bus_ev', 'Electric bus (assumption)'],
          ].map(([x, l]) => <option key={x} value={x}>{l}</option>)}
        </Select>
        <Input type="number" min={0} value={km} onChange={(e) => setKm(+e.target.value)} placeholder="km/day" aria-label="km/day" />
        <Input type="number" step="0.01" min={0.5} max={9} value={psh} onChange={(e) => setPsh(+e.target.value)} placeholder="Peak sun hours" aria-label="Peak sun hours (kWh/m²/day)" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => sustain.evCharging({ vehicleType: v, kmPerDay: km, peakSunHours: psh }))}>Size</Btn>
      <Result {...t} />
    </Card>
  );
};

const MicrogridTool = () => {
  const t = useTool();
  const [p, setP] = useState({ households: 50, avgDailyKwhPerHousehold: 4, productiveLoadKwh: 30, peakKwLoad: 25 });
  const upd = (k: string) => (e: any) => setP({ ...p, [k]: +e.target.value });
  return (
    <Card>
      <CardH>Microgrid Sizing</CardH>
      <CardSub>HOMER Pro / NREL daily-balance</CardSub>
      <Row>
        <Input type="number" value={p.households} onChange={upd('households')} placeholder="Households" aria-label="Households" />
        <Input type="number" value={p.avgDailyKwhPerHousehold} onChange={upd('avgDailyKwhPerHousehold')} placeholder="kWh/day each" aria-label="kWh/day each" />
      </Row>
      <Row>
        <Input type="number" value={p.productiveLoadKwh} onChange={upd('productiveLoadKwh')} placeholder="Productive kWh" aria-label="Productive kWh" />
        <Input type="number" value={p.peakKwLoad} onChange={upd('peakKwLoad')} placeholder="Peak kW" aria-label="Peak kW" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => sustain.microgrid(p))}>Size Microgrid</Btn>
      <Result {...t} />
    </Card>
  );
};

const DieselVsSolarTool = () => {
  const t = useTool();
  // Audit 2026-12-06 C13: it opened with sample figures (50,000 kWh, KES 4.5 M) and
  // one click gave "payback 1.38 yrs, NPV KES 20.35 M" with PV replacing 100 % of
  // the diesel. Every project figure is now the user's own; nothing is prefilled.
  const [p, setP] = useState({ annualKwh: '', solarSharePct: '', dieselLitresPerKwh: '', pvCapexKes: '', dieselKesPerLitre: '' });
  const upd = (k: keyof typeof p) => (e: React.ChangeEvent<HTMLInputElement>) => setP({ ...p, [k]: e.target.value });
  const n = (x: string) => (x === '' ? NaN : Number(x));
  const ready = n(p.annualKwh) > 0 && n(p.solarSharePct) > 0 && n(p.solarSharePct) <= 100 && n(p.dieselLitresPerKwh) > 0 && n(p.pvCapexKes) > 0;
  return (
    <Card>
      <CardH>Diesel vs Solar</CardH>
      <CardSub>Your figures only. Diesel price blank = current EPRA Nairobi maximum pump price (source shown). Without a battery solar replaces daytime kWh only: set the share to match.</CardSub>
      <Row>
        <Input type="number" min={0} value={p.annualKwh} onChange={upd('annualKwh')} placeholder="Generator kWh a year" aria-label="Generator kWh a year" />
        <Input type="number" min={0} max={100} value={p.solarSharePct} onChange={upd('solarSharePct')} placeholder="Share solar replaces %" aria-label="Share solar replaces (%)" />
      </Row>
      <Row>
        <Input type="number" step="0.01" min={0} value={p.dieselLitresPerKwh} onChange={upd('dieselLitresPerKwh')} placeholder="Generator L/kWh" aria-label="Generator fuel use (litres per kWh)" />
        <Input type="number" min={0} value={p.pvCapexKes} onChange={upd('pvCapexKes')} placeholder="Quoted solar price KES" aria-label="Quoted solar price (KES)" />
      </Row>
      <Row>
        <Input type="number" step="0.01" min={0} value={p.dieselKesPerLitre} onChange={upd('dieselKesPerLitre')} placeholder="Diesel KES/L (optional)" aria-label="Diesel price KES per litre (optional)" />
      </Row>
      <Btn disabled={t.busy || !ready} onClick={() => t.run(() => sustain.dieselVsSolar({
        annualKwh: n(p.annualKwh), solarSharePct: n(p.solarSharePct), dieselLitresPerKwh: n(p.dieselLitresPerKwh), pvCapexKes: n(p.pvCapexKes),
        ...(p.dieselKesPerLitre !== '' ? { dieselKesPerLitre: n(p.dieselKesPerLitre) } : {}),
      }))}>Compare</Btn>
      <Result {...t} />
    </Card>
  );
};

// ----- Reports -----
const ProposalPdfTool = () => {
  const t = useTool();
  const [name, setName] = useState('Demonstration Customer');
  const generate = async () => {
    // A fixed, self-consistent example: the BOM adds up to the capex, and
    // payback/NPV/IRR come from the 25-year table printed in the PDF
    // (2026-10-25 audit: a 3-row "25-year" table, and a 735k BOM vs 1.25M capex).
    // Every line says its price is illustrative.
    const bom: Array<[string, number, number, number]> = ILLUSTRATIVE.bom.map(([item, qty, unit, total]) => [`${item} (${ILLUSTRATIVE.label})`, qty, unit, total]);
    const capexKes = bom.reduce((s, r) => s + r[3], 0);
    const annualKwh = 6.8 * 1600;                 // 1,600 kWh/kWp/yr, Nairobi (estimate)
    const consumptionKwhMonth = 1000;
    const tariff = ILLUSTRATIVE.tariffKesPerKwh;  // illustrative tariff for the example only
    const year1SavingsKes = Math.round(annualKwh * 0.85 * tariff); // 85 % used on site
    const f = proposalFinance({ capexKes, year1SavingsKes, batteryReplacement: { year: 12, costKes: ILLUSTRATIVE.batteryReplacementKes } });
    const blob = await reports.proposalBlob({
      brand: { companyName: 'EmersonEIMS', primaryHex: '#0b8457', tagline: ILLUSTRATIVE.banner },
      customer: { name: `${name} (demonstration)`, site: 'Nairobi (example)' },
      site: { irradianceKwhPerM2Day: 5.4, monthlyConsumptionKwh: consumptionKwhMonth, tariffKesPerKwh: tariff },
      design: { systemKw: 6.8, batteryKwh: 10, panelCount: 14, panelW: 485, inverterKw: 5, tiltDeg: 15, azimuthDeg: 0, specificYieldKwhPerKwp: 1600,
        annualOffsetPct: Math.round(annualKwh / (consumptionKwhMonth * 12) * 100), bom },
      financial: { capexKes, year1SavingsKes, paybackYears: f.paybackYears, irrPct: f.irrPct, npvKes: f.npvKes,
        discountRatePct: f.assumptions.discountRatePct, tariffEscalationPct: f.assumptions.tariffEscalationPct,
        panelDegradationPct: f.assumptions.panelDegradationPct, cashFlowTable: f.cashFlowTable },
      provenance: [
        { label: 'Demonstration inputs', source: `Illustrative only: every price and the KES ${tariff}/kWh tariff are example values, not an EmersonEIMS offer; 85% of output used on site, O&M ${f.assumptions.omPctOfCapex}% of capex/yr, battery replaced in year 12`, url: 'internal' },
      ],
    });
    downloadBlob(blob as any, `DEMONSTRATION-proposal-${Date.now()}.pdf`);
    return { ok: true, message: 'Demonstration PDF downloaded (illustrative prices, not an offer)' };
  };
  return (
    <Card>
      <CardH>Demonstration Proposal PDF</CardH>
      <CardSub>Shows the proposal layout with a fixed example design (6.8 kWp, Nairobi). Every price in it is illustrative, not an EmersonEIMS offer; it is not built from your inputs and is not a quotation. Request a quotation for real prices.</CardSub>
      <Row><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" aria-label="Customer name" /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(generate)}>Generate &amp; Download PDF</Btn>
      <Result {...t} />
    </Card>
  );
};

const XlsxTool = () => {
  const t = useTool();
  const generate = async () => {
    const blob = await reports.xlsxBlob({
      sheets: [
        // A format sample, labelled as such (2026-10-29 audit: fixed figures with no label).
        { name: 'DEMONSTRATION - not an offer', aoa: [['Demonstration of the export format. All figures are illustrative, not an EmersonEIMS offer or quotation. Use the Report page for your own project.'], [], ['Year', 'Net (KES) - illustrative'], ...[1,2,3,4,5].map(y => [y, 240000])] },
        { name: 'BOM (illustrative prices)', rows: [
          { item: `Panel 485W (${ILLUSTRATIVE.label})`, qty: 14, unit: 12500, total: 175000 },
          { item: `Inverter 5kW (${ILLUSTRATIVE.label})`, qty: 1, unit: 180000, total: 180000 }
        ]}
      ]
    });
    downloadBlob(blob as any, `DEMONSTRATION-export-${Date.now()}.xlsx`);
    return { ok: true, message: 'Demonstration Excel downloaded (illustrative figures, not an offer)' };
  };
  return (
    <Card>
      <CardH>Excel Export</CardH>
      <CardSub>Demonstration xlsx showing the export format: illustrative figures, not an EmersonEIMS offer</CardSub>
      <Btn disabled={t.busy} onClick={() => t.run(generate)}>Download Excel</Btn>
      <Result {...t} />
    </Card>
  );
};

const SchematicTool = () => {
  const t = useTool();
  const [p, setP] = useState({ panels: 14, panelW: 485, strings: 2, inverterKw: 5, batteryKwh: 10, hasGrid: true });
  const upd = (k: string) => (e: any) => setP({ ...p, [k]: typeof (p as any)[k] === 'boolean' ? e.target.checked : +e.target.value });
  return (
    <Card>
      <CardH>Single-Line Schematic</CardH>
      <CardSub>IEC 60617 ASCII + nodes/edges JSON</CardSub>
      <Row>
        <Input type="number" value={p.panels} onChange={upd('panels')} placeholder="Panels" aria-label="Panels" />
        <Input type="number" value={p.panelW} onChange={upd('panelW')} placeholder="W each" aria-label="W each" />
        <Input type="number" value={p.inverterKw} onChange={upd('inverterKw')} placeholder="Inv kW" aria-label="Inv kW" />
        <Input type="number" value={p.batteryKwh} onChange={upd('batteryKwh')} placeholder="Bat kWh" aria-label="Bat kWh" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => reports.schematic(p))}>Generate</Btn>
      <Result {...t} />
    </Card>
  );
};

// ----- Business / CRM -----
const LeadCaptureTool = () => {
  const t = useTool();
  const [p, setP] = useState({ name: '', email: '', phone: '', monthlyBillKes: 0, source: 'website' });
  const upd = (k: string) => (e: any) => setP({ ...p, [k]: e.target.value });
  return (
    <Card>
      <CardH>Capture Lead</CardH>
      <CardSub>Demo: kept in server memory only, not saved permanently</CardSub>
      <Row>
        <Input placeholder="Name" aria-label="Name" value={p.name} onChange={upd('name')} />
        <Input placeholder="Email" aria-label="Email" value={p.email} onChange={upd('email')} />
      </Row>
      <Row>
        <Input placeholder="Phone" aria-label="Phone" value={p.phone} onChange={upd('phone')} />
        <Input type="number" placeholder="Monthly bill KES" aria-label="Monthly bill KES" value={p.monthlyBillKes} onChange={(e) => setP({ ...p, monthlyBillKes: +e.target.value })} />
      </Row>
      <Btn disabled={t.busy || !p.name || (!p.email && !p.phone)} onClick={() => t.run(() => biz.captureLead(p))}>Capture</Btn>
      <Result {...t} />
    </Card>
  );
};

const PipelineTool = () => {
  const t = useTool();
  return (
    <Card>
      <CardH>Sales Pipeline</CardH>
      <CardSub>7-stage CRM with weighted forecast</CardSub>
      <Btn disabled={t.busy} onClick={() => t.run(() => biz.pipeline())}>Refresh Pipeline</Btn>
      <Result {...t} />
    </Card>
  );
};

const ConversionTool = () => {
  const t = useTool();
  const [d, setD] = useState(90);
  return (
    <Card>
      <CardH>Conversion Funnel</CardH>
      <CardSub>From the events recorded in this session</CardSub>
      <Row><Input type="number" value={d} onChange={(e) => setD(+e.target.value)} placeholder="Days" aria-label="Days" /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => biz.conversion(d))}>Compute Funnel</Btn>
      <Result {...t} />
    </Card>
  );
};

const PortfolioTool = () => {
  const t = useTool();
  return (
    <Card>
      <CardH>Multi-Site Portfolio</CardH>
      <CardSub>Aggregated kWp, batteries, CAPEX</CardSub>
      <Btn disabled={t.busy} onClick={() => t.run(() => biz.portfolio())}>Show Portfolio</Btn>
      <Result {...t} />
    </Card>
  );
};

const ProfitTool = () => {
  const t = useTool();
  return (
    <Card>
      <CardH>Profit Summary</CardH>
      <CardSub>From recorded jobs</CardSub>
      <Btn disabled={t.busy} onClick={() => t.run(() => biz.profit())}>Show Profit</Btn>
      <Result {...t} />
    </Card>
  );
};

// ----- Research -----
const ResearchTool = () => {
  const t = useTool();
  return (
    <Card>
      <CardH>R&amp;D Catalogue</CardH>
      <CardSub>Lists each research feature and whether it is implemented yet</CardSub>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.list())}>List All</Btn>
      <Result {...t} />
    </Card>
  );
};

const ShadingTool = () => {
  const t = useTool();
  const [p, setP] = useState({ lat: -1.2865, lon: 36.8172, dateISO: '2026-04-21', radiusMeters: 100 });
  return (
    <Card>
      <CardH>OSM Shading Analyzer</CardH>
      <CardSub>Free: OpenStreetMap buildings + sun geometry</CardSub>
      <Row>
        <Input type="number" value={p.lat} onChange={(e) => setP({ ...p, lat: +e.target.value })} placeholder="lat" aria-label="lat" />
        <Input type="number" value={p.lon} onChange={(e) => setP({ ...p, lon: +e.target.value })} placeholder="lon" aria-label="lon" />
      </Row>
      <Row>
        <Input value={p.dateISO} onChange={(e) => setP({ ...p, dateISO: e.target.value })} placeholder="YYYY-MM-DD" aria-label="YYYY-MM-DD" />
        <Input type="number" value={p.radiusMeters} onChange={(e) => setP({ ...p, radiusMeters: +e.target.value })} placeholder="radius m" aria-label="radius m" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.satelliteShading(p))}>Analyze (slow first call)</Btn>
      <Result {...t} />
    </Card>
  );
};

const NlpTool = () => {
  const t = useTool();
  const [q, setQ] = useState('how do I size my system and check savings');
  return (
    <Card>
      <CardH>NL Solar Advisor</CardH>
      <CardSub>Free: keyword-intent rule engine (no LLM)</CardSub>
      <Row><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything..." aria-label="Ask anything..." /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.nlpAdvisor(q))}>Ask</Btn>
      <Result {...t} />
    </Card>
  );
};

const FaultDetectTool = () => {
  const t = useTool();
  const [csv, setCsv] = useState(Array.from({length:30},(_,i)=>(100+Math.sin(i/3)*5+(i===20?40:0)).toFixed(2)).join(','));
  const run = () => {
    const series = csv.split(',').map((v, i) => ({ ts: i, value: parseFloat(v) }));
    return research.faultPrediction({ series });
  };
  return (
    <Card>
      <CardH>Fault Anomaly Detection</CardH>
      <CardSub>Free: EWMA + z-score (Hunter 1986)</CardSub>
      <Row><Input value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="comma-separated values" aria-label="comma-separated values" /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(run)}>Detect</Btn>
      <Result {...t} />
    </Card>
  );
};

const ForecastTool = () => {
  const t = useTool();
  const [csv, setCsv] = useState('110,115,120,135,150,160,170,165,140,125,115,108,112,118,125,140,155,165,175,170,145,128,118,110');
  const [season, setSeason] = useState(12);
  const [horizon, setHorizon] = useState(6);
  const run = () => research.loadForecast({ series: csv.split(',').map(Number), season, horizon });
  return (
    <Card>
      <CardH>Load Forecast (Holt-Winters)</CardH>
      <CardSub>Free: triple exponential smoothing</CardSub>
      <Row><Input value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="historical kWh series" aria-label="historical kWh series" /></Row>
      <Row>
        <Input type="number" value={season} onChange={(e) => setSeason(+e.target.value)} placeholder="season" aria-label="season" />
        <Input type="number" value={horizon} onChange={(e) => setHorizon(+e.target.value)} placeholder="horizon" aria-label="horizon" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(run)}>Forecast</Btn>
      <Result {...t} />
    </Card>
  );
};

const TouTool = () => {
  const t = useTool();
  const [batt, setBatt] = useState(10);
  const run = () => research.touDispatch({
    batteryKwh: batt,
    hourlyLoadKwh: Array.from({length:24},(_,h)=> h>=18&&h<22?2.5:0.8),
    hourlyPvKwh: Array.from({length:24},(_,h)=> h>=6&&h<18?Math.sin((h-6)/12*Math.PI)*4:0)
  });
  return (
    <Card>
      <CardH>TOU Battery Dispatch</CardH>
      <CardSub>Free: deterministic peak/off-peak heuristic (NREL REopt)</CardSub>
      <Row><Input type="number" value={batt} onChange={(e) => setBatt(+e.target.value)} placeholder="Battery kWh" aria-label="Battery kWh" /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(run)}>Compute Schedule</Btn>
      <Result {...t} />
    </Card>
  );
};

const PermitTool = () => {
  const t = useTool();
  const [p, setP] = useState({ country: 'KE', projectKw: 6.8, customerName: 'Demo Co', siteAddress: 'Nairobi' });
  return (
    <Card>
      <CardH>Permit Pack</CardH>
      <CardSub>Free: KE/UG/TZ/RW regulator checklists</CardSub>
      <Row>
        <Select aria-label="Country" value={p.country} onChange={(e) => setP({ ...p, country: e.target.value })}>
          {['KE','UG','TZ','RW'].map(x=><option key={x}>{x}</option>)}
        </Select>
        <Input type="number" value={p.projectKw} onChange={(e) => setP({ ...p, projectKw: +e.target.value })} placeholder="kWp" aria-label="kWp" />
      </Row>
      <Row>
        <Input value={p.customerName} onChange={(e) => setP({ ...p, customerName: e.target.value })} placeholder="Customer" aria-label="Customer" />
        <Input value={p.siteAddress} onChange={(e) => setP({ ...p, siteAddress: e.target.value })} placeholder="Site" aria-label="Site" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.permitPack(p))}>Generate Pack</Btn>
      <Result {...t} />
    </Card>
  );
};

const PanelCountTool = () => {
  const t = useTool();
  const [area, setArea] = useState(60);
  return (
    <Card>
      <CardH>Panel Counter (Roof Area)</CardH>
      <CardSub>Free: IEC 62548 packing-factor geometry</CardSub>
      <Row><Input type="number" value={area} onChange={(e) => setArea(+e.target.value)} placeholder="Roof area m²" aria-label="Roof area m²" /></Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.panelCounter({ roofAreaM2: area }))}>Count</Btn>
      <Result {...t} />
    </Card>
  );
};

const SoilingTool = () => {
  const t = useTool();
  const [p, setP] = useState({ lat: -1.2865, lon: 36.8172, climate: 'semiarid', days: 30 });
  return (
    <Card>
      <CardH>Real Soiling (Open-Meteo + Kimber)</CardH>
      <CardSub>Free: weather archive → cleaning event detection</CardSub>
      <Row>
        <Input type="number" value={p.lat} onChange={(e) => setP({ ...p, lat: +e.target.value })} placeholder="lat" aria-label="lat" />
        <Input type="number" value={p.lon} onChange={(e) => setP({ ...p, lon: +e.target.value })} placeholder="lon" aria-label="lon" />
      </Row>
      <Row>
        <Select aria-label="Climate zone" value={p.climate} onChange={(e) => setP({ ...p, climate: e.target.value })}>
          {['arid','semiarid','tropical','temperate'].map(x=><option key={x}>{x}</option>)}
        </Select>
        <Input type="number" value={p.days} onChange={(e) => setP({ ...p, days: +e.target.value })} placeholder="days" aria-label="days" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.satelliteSoiling(p))}>Analyze</Btn>
      <Result {...t} />
    </Card>
  );
};

const YieldValTool = () => {
  const t = useTool();
  const [p, setP] = useState({ lat: -1.2865, lon: 36.8172, systemKwStc: 6.8, performanceRatio: 0.78 });
  return (
    <Card>
      <CardH>Yield Validation vs NASA POWER</CardH>
      <CardSub>Free: NASA POWER monthly GHI climatology</CardSub>
      <Row>
        <Input type="number" value={p.lat} onChange={(e) => setP({ ...p, lat: +e.target.value })} placeholder="lat" aria-label="lat" />
        <Input type="number" value={p.lon} onChange={(e) => setP({ ...p, lon: +e.target.value })} placeholder="lon" aria-label="lon" />
        <Input type="number" value={p.systemKwStc} onChange={(e) => setP({ ...p, systemKwStc: +e.target.value })} placeholder="kWp" aria-label="kWp" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(() => research.yieldValidation(p))}>Compare</Btn>
      <Result {...t} />
    </Card>
  );
};

const EvRouteTool = () => {
  const t = useTool();
  const [p, setP] = useState({ from: { lat: -1.2865, lon: 36.8172 }, to: { lat: -0.0917, lon: 34.768 }, vehicleType: 'sedan_ev', batteryKwh: 60 });
  const run = () => research.evRoute(p);
  return (
    <Card>
      <CardH>EV Route Energy (OSRM)</CardH>
      <CardSub>Free: OSRM demo router + EV-Database 2024</CardSub>
      <Row>
        <Input type="number" value={p.from.lat} onChange={(e) => setP({ ...p, from: { ...p.from, lat: +e.target.value } })} placeholder="from lat" aria-label="from lat" />
        <Input type="number" value={p.from.lon} onChange={(e) => setP({ ...p, from: { ...p.from, lon: +e.target.value } })} placeholder="from lon" aria-label="from lon" />
      </Row>
      <Row>
        <Input type="number" value={p.to.lat} onChange={(e) => setP({ ...p, to: { ...p.to, lat: +e.target.value } })} placeholder="to lat" aria-label="to lat" />
        <Input type="number" value={p.to.lon} onChange={(e) => setP({ ...p, to: { ...p.to, lon: +e.target.value } })} placeholder="to lon" aria-label="to lon" />
      </Row>
      <Btn disabled={t.busy} onClick={() => t.run(run)}>Route</Btn>
      <Result {...t} />
    </Card>
  );
};

const MqttTool = () => {
  const t = useTool();
  const [p, setP] = useState({ brokerUrl: 'mqtt://broker.hivemq.com:1883', topic: 'solar/test/#', username: '', password: '' });
  return (
    <Card>
      <CardH>IoT Live MQTT Subscribe</CardH>
      <CardSub>Free: any MQTT broker (HiveMQ, Mosquitto demo)</CardSub>
      <Row>
        <Input value={p.brokerUrl} onChange={(e) => setP({ ...p, brokerUrl: e.target.value })} placeholder="broker URL" aria-label="broker URL" />
      </Row>
      <Row>
        <Input value={p.topic} onChange={(e) => setP({ ...p, topic: e.target.value })} placeholder="topic" aria-label="topic" />
      </Row>
      <Row>
        <Btn disabled={t.busy} onClick={() => t.run(() => research.mqttConnect(p))}>Connect</Btn>
        <Btn disabled={t.busy} onClick={() => t.run(() => research.mqttStatus())}>Check Status</Btn>
      </Row>
      <Result {...t} />
    </Card>
  );
};

const OcrTool = () => {
  const t = useTool();
  const [b64, setB64] = useState('');
  const onFile = (e: any) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setB64(String(r.result || ''));
    r.readAsDataURL(f);
  };
  return (
    <Card>
      <CardH>Invoice OCR → BOM</CardH>
      <CardSub>Free: tesseract.js + regex parser</CardSub>
      <Row><input type="file" accept="image/*" onChange={onFile} style={{ color: '#e6f1ff' }} /></Row>
      <Btn disabled={t.busy || !b64} onClick={() => t.run(() => research.ocrBom(b64))}>Extract BOM (slow)</Btn>
      <Result {...t} />
    </Card>
  );
};

// ============================================
// Page
// ============================================
const ProToolsPage: React.FC = () => {
  // 2026-10-18 tool audit: the 'Business' tab exposed the CRM (leads,
  // pipeline, profit) — /api/biz is admin-only now — and every 'R&D' tool
  // called /api/research/*, which returns 501 (they were empty success
  // stubs). Both tabs are off the public page.
  const tabs = ['Finance', 'Solar', 'Sustainability', 'Reports'] as const;
  type T = typeof tabs[number];
  const [tab, setTab] = useState<T>('Finance');

  return (
    <Container>
      <Title>Pro Tools</Title>
      <Sub>Direct access to every engineering, financial, sustainability and business endpoint — backed by published algorithms or cited datasets. Results are engineering estimates; check them before relying on them.</Sub>
      <Tabs>
        {tabs.map((x) => <Tab key={x} $active={tab === x} onClick={() => setTab(x)}>{x}</Tab>)}
      </Tabs>
      <Grid>
        {tab === 'Finance' && (<>
          <NpvTool /><IrrTool /><LoanTool /><TariffTool /><FxTool />
        </>)}
        {tab === 'Solar' && (<>
          <SunPosTool /><HourlyTool /><StringConfigTool /><InverterMatchTool />
        </>)}
        {tab === 'Sustainability' && (<>
          <CarbonFootprintTool /><SolarOffsetTool /><EvTool /><MicrogridTool /><DieselVsSolarTool />
        </>)}
        {tab === 'Reports' && (<>
          <ProposalPdfTool /><XlsxTool /><SchematicTool />
        </>)}
      </Grid>
    </Container>
  );
};

export default ProToolsPage;
