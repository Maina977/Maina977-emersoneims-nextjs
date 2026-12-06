'use client';

/**
 * SOLAR DESIGN STUDIO — roof layout, sun-path shading, SLD and wire schedule
 *
 * Features:
 * 1. Interactive Roof Editor - Draw roof, place panels drag-drop
 * 2. Sun angle - sun slider showing low-sun loss on the panels (no obstacles are modelled)
 * 3. Auto SLD Generator - Professional electrical diagrams
 * 4. Complete System Calculator - Strings, wires, batteries
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sun, Zap, Battery, Calculator, FileText, Play, Pause, Trash2, Plus, Grid, Layers, Cable,
  AlertTriangle, CheckCircle2, Settings, Box, MapPin, Printer, Share2, Activity
} from 'lucide-react';
import { estimateInstalledCost, gridSaving, pricesVerified, customerRate, REQUEST_QUOTATION } from '@/lib/solar/sizing';
import { sizeAcCable, sizeBatteryCable } from './acCableSizing';
import { studioSunPosition, incidenceCos, jinkoModule, deyeInverter, studioStringCheck, stringWindow, autoStringPlan, EAT_UTC_OFFSET_H, type StudioModule, type StudioTemps } from '@/lib/solar/studioDesign';
import { MOUNTINGS, MOUNTING_INFO, type Mounting } from '@/lib/solar/design/moduleTemperature';
import type { Inverter } from '@/lib/solar/design/validate';

// Roof drawing scale (px per metre). Module size comes from the module datasheet below.
const PX_PER_M = 20;
const EDGE_SETBACK_M = 0.3;

// 2026-12-06 audit (C10, M9, M10): module and inverter electrical data are now the
// selected datasheet's own values (lib/solar/studioDesign.ts), the string checks are
// the Design Check engine's (validateStrings) at the site record low, and the sun
// position is the NOAA/Meeus algorithm at the local clock time.
const JINKO = jinkoModule();
const DEYE = deyeInverter();
type ModuleForm = { pmaxW: string; vocV: string; iscA: string; vmpV: string; impA: string; betaVocPct: string; betaVmpPct: string; maxSystemV: string; maxSeriesFuseA: string; lengthMm: string; widthMm: string };
type InverterForm = { acKw: string; maxDcV: string; mpptMinV: string; mpptMaxV: string; mpptCount: string; maxInputA: string; maxIscA: string };
const EMPTY_MODULE: ModuleForm = { pmaxW: '', vocV: '', iscA: '', vmpV: '', impA: '', betaVocPct: '', betaVmpPct: '', maxSystemV: '', maxSeriesFuseA: '', lengthMm: '', widthMm: '' };
const EMPTY_INVERTER: InverterForm = { acKw: '5', maxDcV: '', mpptMinV: '', mpptMaxV: '', mpptCount: '', maxInputA: '', maxIscA: '' };
const fnum = (s: string) => (s.trim() === '' ? NaN : Number(s));
const r1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '—');
const r0 = (x: number) => (Number.isFinite(x) ? x.toFixed(0) : '—');

// =============================================================================
// TYPES
// =============================================================================

interface Point { x: number; y: number; }
interface Panel { id: string; x: number; y: number; width: number; height: number; watts: number; shaded: number; }
interface RoofSegment { id: string; points: Point[]; area: number; azimuth: number; tilt: number; }
interface SunPosition { altitude: number; azimuth: number; hour: number; }

// Sun position: studioSunPosition (lib/solar/studioDesign.ts, NOAA/Meeus). The
// former in-file formula put solar noon at 12 − lon/15 on the EAT clock, about
// 3 h early in Kenya (2026-12-06 audit M9: Nairobi at 12:00 gave 53° instead of ~80°).

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function SolarDesignStudioPro() {
  // Mode
  const [activeTab, setActiveTab] = useState<'design' | 'shading' | 'electrical' | 'report'>('design');

  // Location
  // Kept as typed text: a blank or partly typed field printed NaN on screen and
  // in the WhatsApp message (2026-12-06 audit). Nairobi by default.
  const [latInput, setLatInput] = useState('-1.2921');
  const [lonInput, setLonInput] = useState('36.8219');
  const latParsed = fnum(latInput), lonParsed = fnum(lonInput);
  const coordsValid = Number.isFinite(latParsed) && Number.isFinite(lonParsed) && Math.abs(latParsed) <= 90 && Math.abs(lonParsed) <= 180;
  const latitude = coordsValid ? latParsed : NaN;
  const longitude = coordsValid ? lonParsed : NaN;
  const coordsText = coordsValid ? `${latitude.toFixed(3)}, ${longitude.toFixed(3)}` : 'coordinates not set';
  const [utcOffsetInput, setUtcOffsetInput] = useState(String(EAT_UTC_OFFSET_H));
  const utcOffset = Number.isFinite(fnum(utcOffsetInput)) && Math.abs(fnum(utcOffsetInput)) <= 14 ? fnum(utcOffsetInput) : EAT_UTC_OFFSET_H;
  const [location, setLocation] = useState('Nairobi, Kenya');

  // Module and inverter datasheets (M10): a record from data/solar/equipment or the user's own values.
  const [moduleSource, setModuleSource] = useState<'jinko' | 'own'>('jinko');
  const [moduleForm, setModuleForm] = useState<ModuleForm>(EMPTY_MODULE);
  const [inverterSource, setInverterSource] = useState<'deye' | 'own'>('deye');
  const [inverterForm, setInverterForm] = useState<InverterForm>(EMPTY_INVERTER);
  // Site temperatures for the string voltage checks (C10). The record low drives the cold
  // Voc; 0 °C is a conservative screening assumption for Kenyan highland sites, to be
  // replaced with the nearest weather station's record low.
  const [recordLowInput, setRecordLowInput] = useState('0');
  const [maxAmbientInput, setMaxAmbientInput] = useState('40');
  const [mounting, setMounting] = useState<Mounting>('roof-gap');

  // Roof
  const [roofSegments, setRoofSegments] = useState<RoofSegment[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [roofTilt, setRoofTilt] = useState(15);
  const [roofAzimuth, setRoofAzimuth] = useState(0);
  // What the site uses and pays: the saving depends on them, not only on the
  // array drawn (2026-10-30 audit: 90% of any array was valued at KES 25).
  const [monthlyUseKwh, setMonthlyUseKwh] = useState(450);
  const [tariffInput, setTariffInput] = useState('');
  // The customer's quoted installed cost (a user-provided assumption).
  const [quotedCostInput, setQuotedCostInput] = useState('');
  const [daytimeUsePct, setDaytimeUsePct] = useState(50);

  // Panels
  const [panels, setPanels] = useState<Panel[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<string | null>(null);
  // The module in use: the datasheet record, or the user's typed datasheet values.
  const ownModule: StudioModule = {
    model: 'Your module (values you entered from its datasheet)',
    pmaxW: fnum(moduleForm.pmaxW), vocV: fnum(moduleForm.vocV), iscA: fnum(moduleForm.iscA), vmpV: fnum(moduleForm.vmpV), impA: fnum(moduleForm.impA),
    betaVocPct: fnum(moduleForm.betaVocPct), betaVmpPct: fnum(moduleForm.betaVmpPct), alphaIscPct: NaN, gammaPmaxPct: NaN, noctC: NaN, // not used by the string checks
    maxSystemV: fnum(moduleForm.maxSystemV), maxSeriesFuseA: fnum(moduleForm.maxSeriesFuseA),
    lengthMm: fnum(moduleForm.lengthMm), widthMm: fnum(moduleForm.widthMm),
    datasheet: 'Values entered by the user from their module datasheet', notes: [],
  };
  const pvModule: StudioModule = moduleSource === 'jinko' ? JINKO : ownModule;
  const moduleReady = Number.isFinite(pvModule.pmaxW) && pvModule.pmaxW > 0;
  const panelWatts = moduleReady ? pvModule.pmaxW : 0;
  // One scale for the roof and the panels: PX_PER_M pixels = 1 m (each 20 px grid
  // square is 1 m). Module size from the datasheet; not entered: 2278 × 1134 mm
  // (the record's size) is drawn and the drawing says so.
  const moduleSizeGiven = Number.isFinite(pvModule.lengthMm) && pvModule.lengthMm > 0 && Number.isFinite(pvModule.widthMm) && pvModule.widthMm > 0;
  const panelWidth = Math.round(((moduleSizeGiven ? pvModule.widthMm : JINKO.widthMm) / 1000) * PX_PER_M);
  const panelHeight = Math.round(((moduleSizeGiven ? pvModule.lengthMm : JINKO.lengthMm) / 1000) * PX_PER_M);
  const ownInverter: Inverter = {
    model: 'Your inverter (values you entered from its datasheet)', acKw: fnum(inverterForm.acKw),
    maxDcV: fnum(inverterForm.maxDcV), mpptMinV: fnum(inverterForm.mpptMinV), mpptMaxV: fnum(inverterForm.mpptMaxV),
    mpptCount: fnum(inverterForm.mpptCount), maxInputA: fnum(inverterForm.maxInputA), maxIscA: fnum(inverterForm.maxIscA),
    generatorCompatibility: null, datasheet: 'Values entered by the user from their inverter datasheet',
  };
  const dcInverter: Inverter = inverterSource === 'deye' ? DEYE : ownInverter;
  const temps: StudioTemps = { recordLowC: fnum(recordLowInput), maxAmbientC: fnum(maxAmbientInput), mounting };

  // Sun & Shading
  // The date as typed (YYYY-MM-DD, the site's calendar day); today by default.
  const [currentDate, setCurrentDate] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const [currentHour, setCurrentHour] = useState(12);
  const [isAnimating, setIsAnimating] = useState(false);
  const [sunPosition, setSunPosition] = useState<SunPosition>({ altitude: 0, azimuth: 0, hour: 12 });

  // System. With the Deye datasheet record the AC size is that inverter's 8 kW.
  const [inverterSizeSelect, setInverterSize] = useState(5);
  const inverterSize = inverterSource === 'deye' ? DEYE.acKw : inverterSizeSelect;
  // Site design ambient for the AC cable rating (review 328c44aa, M4): blank = assumed 40 °C.
  const [cableAmbientInput, setCableAmbientInput] = useState('');
  const [batteryCapacity, setBatteryCapacity] = useState(10);
  const [stringConfig, setStringConfig] = useState({ series: 2, parallel: 2 });
  const [autoPlanNote, setAutoPlanNote] = useState('');

  // NASA POWER sun-hours for the chosen point (via /api/site/pvwatts, kw=1). No
  // made-up fallback (it was a flat 5.5): while NASA has not answered, no energy is shown.
  const [sunHours, setSunHours] = useState<number | null>(null);
  const [sunSource, setSunSource] = useState('NASA POWER loading…');
  useEffect(() => {
    let cancelled = false;
    if (!coordsValid) { setSunHours(null); setSunSource('Enter a valid latitude and longitude for NASA POWER sun-hours'); return; }
    const t = setTimeout(() => {
      // Sun-hours on the panel plane: the roof's tilt and azimuth (2026-10-30 audit).
      fetch(`/api/site/pvwatts?lat=${latitude}&lon=${longitude}&kw=1&tilt=${Math.min(90, Math.max(0, roofTilt || 0))}&az=${((roofAzimuth % 360) + 360) % 360}`)
        .then((r) => r.json())
        .then((j) => {
          if (cancelled) return;
          if (j?.success && j.data?.solradAnnualKwhM2) {
            setSunHours(j.data.solradAnnualKwhM2);
            setSunSource(`NASA POWER long-term average for ${latitude.toFixed(2)}, ${longitude.toFixed(2)}${j.data.tiltDeg != null ? `, on a ${j.data.tiltDeg}° panel facing ${j.data.azimuthDeg}° (${Math.round((j.data.gainVsHorizontal - 1) * 100)}% vs flat)` : ', flat panel'}`);
          } else {
            setSunHours(null);
            setSunSource('NASA POWER did not answer: no energy estimate (try again later)');
          }
        })
        .catch(() => { if (!cancelled) { setSunHours(null); setSunSource('NASA POWER did not answer: no energy estimate (try again later)'); } });
    }, 600);
    return () => { cancelled = true; clearTimeout(t); };
  }, [coordsValid, latitude, longitude, roofTilt, roofAzimuth]);

  // Canvas refs
  const roofCanvasRef = useRef<HTMLCanvasElement>(null);
  const shadingCanvasRef = useRef<HTMLCanvasElement>(null);

  // ==========================================================================
  // CALCULATIONS
  // ==========================================================================

  const totalPanels = panels.length;
  const totalWatts = panels.reduce((sum, p) => sum + p.watts, 0);
  const totalKW = totalWatts / 1000;
  const avgShading = panels.length > 0
    ? panels.reduce((sum, p) => sum + p.shaded, 0) / panels.length
    : 0;
  // The performance ratio below already covers heat, dust, wiring and
  // low-sun losses. The sun-angle view is for one moment of one day, so it
  // must not scale the annual figure (2026-10-25 audit: moving the time
  // slider changed the yearly production).
  const effectiveKW = totalKW;
  // Production = kWp × NASA POWER sun-hours for this location × 78%
  // performance ratio (2026-10-18 tool audit: was kWp × a flat 5.5 with no
  // losses at all, ~28% high). No estimate until NASA answers (2026-12-06: the
  // flat 5.5 fallback had no source). PR 0.78: lib/solar/sizing.ts PERFORMANCE_RATIO.
  const PERFORMANCE_RATIO = 0.78;
  const energyKnown = sunHours != null;
  const dailyProduction = energyKnown ? effectiveKW * (sunHours as number) * PERFORMANCE_RATIO : NaN;
  const monthlyProduction = dailyProduction * 30;
  const annualProduction = energyKnown ? dailyProduction * 365 : 0;
  // Price policy (management decision 2026-11-13): no unsourced prices or
  // assumed tariffs. Cost from verified prices or the customer's quotation;
  // saving only from the customer's own tariff.
  const installedCost = pricesVerified() ? estimateInstalledCost(totalKW, inverterSize, batteryCapacity, batteryCapacity > 0 ? 'hybrid' : 'grid-tied') : null;
  const quotedCost = customerRate(quotedCostInput);
  const costForPayback = quotedCost ?? installedCost?.midKes ?? null;
  const tariffGiven = customerRate(tariffInput);
  const TARIFF_KES = tariffGiven ?? 0;
  // The calculator's own rule (gridSaving in lib/solar/sizing.ts): only the
  // solar the site can use is valued, against its consumption and tariff.
  const saving = gridSaving({
    type: batteryCapacity > 0 ? 'hybrid' : 'grid-tied',
    annualEnergyKwh: annualProduction,
    annualConsumptionKwh: (Math.max(0, monthlyUseKwh) / 30) * 365, // as sizeSolar
    daytimeUsePct,
    batteryKwh: batteryCapacity,
    tariffKesPerKwh: TARIFF_KES,
  });
  const annualSavingKes = tariffGiven ? saving.annualSavingKes : 0;
  const usedShare = annualProduction > 0 ? saving.energyUsedKwh / annualProduction : 0;

  // The module's OWN datasheet values (2026-12-06 audit M10: every module of
  // 400 W and above used one generic 550 W data set, so a 650 W module's string
  // cable came out one size small).
  const panelVmp = pvModule.vmpV;
  const panelVoc = pvModule.vocV;
  const panelIsc = pvModule.iscA;
  const stringVoc = stringConfig.series * panelVoc;
  const stringDesignA = 1.25 * panelIsc;               // per string (IEC 62548; rule to be confirmed against the purchased standard)
  const arrayDesignA = stringDesignA * Math.max(1, stringConfig.parallel);
  const systemCurrent = panelIsc * Math.max(1, stringConfig.parallel);
  // Nothing fits: say so, never the largest size (audit 2026-10-31: 334 A on 35 mm²).
  const OVER = 'parallel runs: engineer to size';
  const pickCsa = (amps: number, table: [number, string][]) => (table.find(([a]) => amps <= a) ?? [0, OVER])[1];
  // PV1-F on a hot roof (derated): 4 mm² to ~22 A, 6 mm² to ~28 A, 10 mm² to ~39 A.
  const wireSize = pickCsa(stringDesignA, [[22, '4mm²'], [28, '6mm²'], [39, '10mm²'], [52, '16mm²']]);
  const combinerWire = pickCsa(arrayDesignA, [[22, '4mm²'], [28, '6mm²'], [39, '10mm²'], [52, '16mm²'], [69, '25mm²'], [86, '35mm²']]);
  // Site design ambient for the AC and battery cable ratings: blank = assumed 40 °C.
  const cableAmbientC = cableAmbientInput.trim() === '' ? NaN : Number(cableAmbientInput);
  const cableConditions = { ambientC: Number.isFinite(cableAmbientC) && cableAmbientC >= 0 ? cableAmbientC : undefined };
  // 48 V battery: inverter kW at ~90% efficiency; short run, copper. Review of
  // 1bf9dad6, M4: it was a fixed 30 °C table with no breaker (10 kW: 231.5 A on
  // 95 mm², 224.5 A at 40 °C). Now sized as the engine's battery cable: breaker
  // at or above 1.25 × I_B, then Iz × Ca × Cg ≥ In.
  const batt = sizeBatteryCable(inverterSize, cableConditions);
  const batteryAmps = batt.designA;
  const batteryWire = batt.csaMm2 ? `${batt.csaMm2}mm²` : OVER;
  const BATTERY_CABLE_BASIS = batt.basis;
  // AC: single phase to 10 kW, three phase above.
  const threePhase = inverterSize > 10;
  // Breaker at 1.25 x the inverter's AC current, then a cable whose DERATED rating
  // is at least the breaker's, so the breaker protects the cable (IEC 60364-4-43).
  // Ratings: IEC 60364-5-52, method B1 (PVC in conduit), copper: Table B.52.2 (two
  // loaded conductors) for single phase, Table B.52.4 (three loaded conductors) for three phase.
  // 2026-10-27 audit: the diagram always printed "63A MCB + 6 mm²" (6 mm² is
  // about 41 A, so a 63 A breaker did not protect it) for 3 kW to 15 kW.
  // Review 328c44aa, M4: the rating was the 30 °C figure with no correction; now
  // Iz × Ca × Cg at the site ambient (assumed 40 °C when not entered), one circuit.
  const ac = sizeAcCable(inverterSize, cableConditions);
  const acAmps = ac.acAmps;
  const acBreakerA = ac.breakerA;
  const acCsa = ac.csaMm2;
  const acWire = acCsa ? `${acCsa}mm²` : OVER;
  const AC_CABLE_BASIS = ac.basis;
  const acBreakerLabel = acBreakerA ? `${acBreakerA}A ${threePhase ? '4-pole (3P+N)' : 'double-pole'} MCB` : 'Above MCB range: MCCB, engineer to size';
  // Protective earth (IEC 60364-5-54): as the phase up to 16 mm², 16 mm² to 35, half above.
  const earthCsa = !acCsa ? 0 : acCsa <= 16 ? acCsa : acCsa <= 35 ? 16 : acCsa / 2;
  const dcAcRatio = inverterSize > 0 ? totalKW / inverterSize : 0;

  // String checks (2026-12-06 audit C10): the Design Check engine's
  // validateStrings() with this module's and inverter's datasheet values, cold
  // Voc at the site record low (Voc,max = N × Voc × [1 + β_Voc × (T_min − 25)]),
  // hot Vmp from the PVsyst thermal model for the mounting, and the MPPT input
  // and short-circuit currents. It was cold Voc at 10 °C against a "typical"
  // window, which passed 19 × 550 W at 978.6 V where 0 °C gives 1,004 V.
  const strWindow = stringWindow(pvModule, dcInverter, temps);
  const stringCheck = studioStringCheck(pvModule, dcInverter, stringConfig.series, stringConfig.parallel, temps);
  const checkOf = (id: string) => stringCheck.checks.find((c) => c.id === id);
  const stringVocCold = checkOf('cold-voc')?.value ?? NaN;
  const stringVmpHot = checkOf('hot-vmp')?.value ?? NaN;
  const stringVmpCold = checkOf('cold-vmp')?.value ?? NaN;
  // Review 2026-12-06: the DC isolator's voltage rating is sized from the string's
  // cold open-circuit voltage at the record-low temperature (the highest voltage it
  // can see), not from Voc at STC × 1.15. Hand check (built-in Jinko, Voc 52.63 V,
  // β -0.25 %/°C), 8 in series, record low 5 °C: 52.63 × (1 + 0.0025 × 20) × 8 =
  // 442.09 V -> at least 443 V (the old 8 × 52.63 × 1.15 = 484.2 V had no temperature basis).
  const isolatorVoltsLabel = Number.isFinite(stringVocCold) ? `${Math.ceil(stringVocCold)}V` : 'Voc(cold)V';
  const mpptProblems: string[] = stringCheck.errors.length
    ? stringCheck.errors
    : stringCheck.checks.filter((c) => c.verdict !== 'PASS' && c.id !== 'module-temperature' && c.id !== 'dc-ac')
      .map((c) => `${c.verdict === 'REFUSE' ? 'NOT ALLOWED' : 'Check'}: ${c.title}: ${c.value} ${c.unit} against ${c.limit} ${c.unit}${c.note ? `. ${c.note}` : ''}.`);
  const stringRefused = stringCheck.errors.length > 0 || stringCheck.checks.some((c) => c.verdict === 'REFUSE');
  const plannedPanels = stringConfig.series * stringConfig.parallel;

  // ==========================================================================
  // SUN POSITION UPDATE (NOAA / Meeus at the local clock time; audit M9)
  // ==========================================================================

  // The "shading" figure was a table of invented percentages by sun height. It is
  // now the sun-angle loss of the beam on this roof plane at this moment:
  // 1 − cos θ (Duffie & Beckman §1.6; lib/solar/studioDesign.ts incidenceCos).
  // Trees, walls and other obstacles are NOT modelled.
  const sunNow = coordsValid ? studioSunPosition(latitude, longitude, currentDate, currentHour, utcOffset) : { altitude: 0, azimuth: 0, valid: false };
  const sunLossPct = Math.round((1 - incidenceCos(sunNow.altitude, sunNow.azimuth, Number.isFinite(roofTilt) ? roofTilt : 0, Number.isFinite(roofAzimuth) ? roofAzimuth : 0)) * 1000) / 10;
  useEffect(() => {
    setSunPosition({ altitude: sunNow.altitude, azimuth: sunNow.azimuth, hour: currentHour });
    setPanels((prev) => (prev.length ? prev.map((panel) => ({ ...panel, shaded: sunLossPct })) : prev));
  }, [sunNow.altitude, sunNow.azimuth, currentHour, sunLossPct]);
  // A different module: the placed modules take its power rating and size.
  useEffect(() => {
    setPanels((prev) => (prev.some((p) => p.watts !== panelWatts || p.width !== panelWidth || p.height !== panelHeight) ? prev.map((p) => ({ ...p, watts: panelWatts, width: panelWidth, height: panelHeight })) : prev));
  }, [panelWatts, panelWidth, panelHeight]);

  // Animation
  useEffect(() => {
    if (!isAnimating) return;
    const interval = setInterval(() => {
      setCurrentHour(h => {
        if (h >= 18) return 6;
        return h + 0.1;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isAnimating]);

  // ==========================================================================
  // ROOF DRAWING
  // ==========================================================================

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = roofCanvasRef.current;
    if (!canvas) return;

    // The canvas is drawn at 900 × 500 but shown at the page width: map the
    // click into canvas pixels so points land where they were clicked.
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    setCurrentPoints(prev => [...prev, { x, y }]);
  }, [isDrawing]);

  const finishRoof = useCallback(() => {
    if (currentPoints.length < 3) return;

    // Calculate area using shoelace formula
    let area = 0;
    for (let i = 0; i < currentPoints.length; i++) {
      const j = (i + 1) % currentPoints.length;
      area += currentPoints[i].x * currentPoints[j].y;
      area -= currentPoints[j].x * currentPoints[i].y;
    }
    area = Math.abs(area) / 2;

    const newSegment: RoofSegment = {
      id: `roof-${Date.now()}`,
      points: currentPoints,
      area: area / (PX_PER_M * PX_PER_M), // px² to m²
      azimuth: roofAzimuth,
      tilt: roofTilt
    };

    setRoofSegments(prev => [...prev, newSegment]);
    setCurrentPoints([]);
    setIsDrawing(false);
  }, [currentPoints, roofAzimuth, roofTilt]);

  // ==========================================================================
  // PANEL PLACEMENT
  // ==========================================================================

  const addPanel = useCallback((x: number, y: number) => {
    const newPanel: Panel = {
      id: `panel-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      x, y,
      width: panelWidth,
      height: panelHeight,
      watts: panelWatts,
      shaded: sunLossPct
    };
    setPanels(prev => [...prev, newPanel]);
  }, [panelWatts, panelWidth, panelHeight, sunLossPct]);

  const removePanel = useCallback((id: string) => {
    setPanels(prev => prev.filter(p => p.id !== id));
    if (selectedPanel === id) setSelectedPanel(null);
  }, [selectedPanel]);

  const autoPlacePanels = useCallback(() => {
    if (roofSegments.length === 0) return;

    const segment = roofSegments[0];
    const bounds = {
      minX: Math.min(...segment.points.map(p => p.x)),
      maxX: Math.max(...segment.points.map(p => p.x)),
      minY: Math.min(...segment.points.map(p => p.y)),
      maxY: Math.max(...segment.points.map(p => p.y))
    };

    const newPanels: Panel[] = [];
    const spacing = Math.max(1, Math.round(0.05 * PX_PER_M)); // ~5 cm between modules
    const setback = Math.round(EDGE_SETBACK_M * PX_PER_M);    // clear strip at the roof edge

    for (let y = bounds.minY + setback; y + panelHeight <= bounds.maxY - setback; y += panelHeight + spacing) {
      for (let x = bounds.minX + setback; x + panelWidth <= bounds.maxX - setback; x += panelWidth + spacing) {
        // The whole module, with the edge setback, must be on the roof: its
        // corners and edge midpoints are checked, not only its centre (which
        // let panels overhang the edge).
        const x0 = x - setback, x1 = x + panelWidth + setback, y0 = y - setback, y1 = y + panelHeight + setback;
        const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        const probes = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y1 }, { x: xm, y: y0 }, { x: xm, y: y1 }, { x: x0, y: ym }, { x: x1, y: ym }];
        if (probes.every((p) => isPointInPolygon(p, segment.points))) {
          newPanels.push({
            id: `panel-${Date.now()}-${newPanels.length}`,
            x, y,
            width: panelWidth,
            height: panelHeight,
            watts: panelWatts,
            shaded: 0
          });
        }
      }
    }

    setPanels(newPanels.map((p) => ({ ...p, shaded: sunLossPct })));
    // A string plan for the panels placed (2026-10-29 audit: the plan stayed 2S x 2P
    // after Auto-Fill placed 14 panels). 2026-12-06 audit C10: the plan is now the
    // one that strings the most modules with NO refusal from the Design Check
    // string checks (cold Voc at the record low, MPPT window, MPPT currents), so
    // Auto-Fill can no longer push a string past the inverter's maximum DC voltage.
    const n = newPanels.length;
    if (n > 0) {
      const plan = autoStringPlan(n, pvModule, dcInverter, temps);
      if (plan) {
        setStringConfig({ series: plan.series, parallel: plan.parallel });
        setAutoPlanNote(plan.used < n ? `${plan.used} of the ${n} modules placed can be strung on this inverter (${plan.series} in series × ${plan.parallel} strings); the other ${n - plan.used} need another inverter or MPPT, or remove them.` : `All ${n} modules strung: ${plan.series} in series × ${plan.parallel} strings.`);
      } else {
        setAutoPlanNote(`No string plan for ${n} modules passes the checks with this module, inverter and site temperatures: see the string sizing below.`);
      }
    }
  }, [roofSegments, panelWatts, panelWidth, panelHeight, pvModule, dcInverter, temps, sunLossPct]);

  // Point in polygon check
  function isPointInPolygon(point: Point, polygon: Point[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      if (((yi > point.y) !== (yj > point.y)) && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  // ==========================================================================
  // CANVAS RENDERING
  // ==========================================================================

  useEffect(() => {
    const canvas = roofCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = '#2d2d44';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw roof segments
    roofSegments.forEach(segment => {
      ctx.beginPath();
      ctx.moveTo(segment.points[0].x, segment.points[0].y);
      segment.points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.fill();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw current drawing
    if (currentPoints.length > 0) {
      ctx.beginPath();
      ctx.moveTo(currentPoints[0].x, currentPoints[0].y);
      currentPoints.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      currentPoints.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
      });
    }

    // Draw sun direction indicator
    const sunX = canvas.width / 2 + Math.cos((sunPosition.azimuth - 90) * Math.PI / 180) * 100;
    const sunY = 50;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 20);
    sunGrad.addColorStop(0, '#fbbf24');
    sunGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sunGrad;
    ctx.fill();

    // Draw panels with shading
    panels.forEach(panel => {
      const isSelected = panel.id === selectedPanel;

      // Shadow
      if (sunPosition.altitude > 0) {
        const shadowLength = (90 - sunPosition.altitude) / 3;
        const shadowX = Math.cos((sunPosition.azimuth - 90) * Math.PI / 180) * shadowLength;
        const shadowY = Math.sin((sunPosition.azimuth - 90) * Math.PI / 180) * shadowLength;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(panel.x + shadowX, panel.y + shadowY, panel.width, panel.height);
      }

      // Panel
      ctx.fillStyle = isSelected ? '#10b981' : `rgba(30, 58, 138, ${1 - panel.shaded/200})`;
      ctx.fillRect(panel.x, panel.y, panel.width, panel.height);

      // Panel grid lines
      ctx.strokeStyle = isSelected ? '#34d399' : '#60a5fa';
      ctx.lineWidth = 1;
      ctx.strokeRect(panel.x, panel.y, panel.width, panel.height);

      // Cell lines
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(panel.x, panel.y + (panel.height/6) * i);
        ctx.lineTo(panel.x + panel.width, panel.y + (panel.height/6) * i);
        ctx.stroke();
      }
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(panel.x + (panel.width/4) * i, panel.y);
        ctx.lineTo(panel.x + (panel.width/4) * i, panel.y + panel.height);
        ctx.stroke();
      }

      // Shading indicator
      if (panel.shaded > 20) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
        ctx.fillRect(panel.x, panel.y, panel.width, panel.height * (panel.shaded / 100));
      }

      // Watts label
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${panel.watts}W`, panel.x + panel.width/2, panel.y + panel.height/2 + 4);
    });

  }, [roofSegments, currentPoints, panels, selectedPanel, sunPosition]);

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-3 sm:px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 shrink-0 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center">
              <Sun className="w-7 h-7 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-2xl font-bold text-white" role="heading" aria-level={2}>Solar Design Studio</p>
              <p className="text-slate-400 text-sm">Roof layout, sun angle and wiring</p>
            </div>
          </div>

          {/* Save / Load / "Export PDF" had no handlers and did nothing
              (2026-10-18 tool audit). Print works in every browser and gives
              a PDF via "Save as PDF"; sending the design to an engineer is the
              real next step. */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            <a
              href={`https://wa.me/254768860665?text=${encodeURIComponent(`Hi EmersonEIMS, please check my solar layout: ${totalPanels} panels, ${totalKW.toFixed(2)} kW at ${location} (${coordsText}).`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" /> Send to an engineer
            </a>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'design', label: 'Roof Design', icon: Layers },
            { id: 'shading', label: 'Sun Angle', icon: Sun },
            { id: 'electrical', label: 'Electrical (SLD)', icon: Zap },
            { id: 'report', label: 'Report', icon: FileText }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-col lg:flex-row">
        {/* Left Sidebar - Tools (stacks above the canvas on phones) */}
        <aside className="w-full lg:w-64 shrink-0 bg-slate-800/50 border-b lg:border-b-0 lg:border-r border-slate-700 p-4 lg:min-h-[calc(100vh-140px)]">
          {/* Location */}
          <div className="mb-6">
            <label className="text-slate-400 text-sm mb-2 block">Location</label>
            <div className="flex items-center gap-2 bg-slate-700/50 rounded-lg px-3 py-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <input
                type="text"
                aria-label="Location name"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="bg-transparent text-white text-sm flex-1 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <input
                type="number"
                aria-label="Latitude"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="bg-slate-700/50 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                placeholder="Lat"
                step="0.0001"
              />
              <input
                type="number"
                aria-label="Longitude"
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                className="bg-slate-700/50 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                placeholder="Lng"
                step="0.0001"
              />
            </div>
            {!coordsValid && <p className="text-amber-400 text-xs mt-1" role="alert">Enter a latitude (−90 to 90) and longitude (−180 to 180).</p>}
            <label className="text-slate-500 text-xs mt-2 block" htmlFor="studio-utc">Clock time zone (hours from UTC; Kenya EAT = +3)</label>
            <input id="studio-utc" type="number" step="0.5" value={utcOffsetInput} onChange={(e) => setUtcOffsetInput(e.target.value)} className="w-full bg-slate-700/50 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0" />
          </div>

          {activeTab === 'design' && (
            <>
              {/* Roof Tools */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-400" /> Roof Tools
                </h3>
                <div className="space-y-2">
                  <button
                    onClick={() => setIsDrawing(!isDrawing)}
                    className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 ${
                      isDrawing ? 'bg-amber-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <Grid className="w-4 h-4" /> {isDrawing ? 'Drawing...' : 'Draw Roof'}
                  </button>
                  {isDrawing && currentPoints.length >= 3 && (
                    <button
                      onClick={finishRoof}
                      className="w-full px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Complete Roof
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div>
                      <label className="text-slate-500 text-xs">Tilt (°)</label>
                      <input
                        type="number"
                        aria-label="Roof tilt in degrees"
                        value={roofTilt}
                        min={0}
                        max={90}
                        onChange={(e) => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) setRoofTilt(Math.min(90, Math.max(0, v))); }}
                        className="w-full bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 text-xs">Azimuth (° from north, clockwise)</label>
                      <input
                        type="number"
                        aria-label="Roof azimuth in degrees from north, clockwise"
                        value={roofAzimuth}
                        onChange={(e) => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) setRoofAzimuth(((v % 360) + 360) % 360); }}
                        className="w-full bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Panel Tools */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Box className="w-4 h-4 text-emerald-400" /> Panel Placement
                </h3>
                <div className="space-y-2">
                  <button
                    onClick={() => addPanel(100 + Math.random() * 200, 100 + Math.random() * 200)}
                    disabled={!moduleReady}
                    className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Add Panel
                  </button>
                  <button
                    onClick={autoPlacePanels}
                    disabled={roofSegments.length === 0 || !moduleReady}
                    className="w-full px-3 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-600 text-white rounded-lg flex items-center gap-2"
                  >
                    <Grid className="w-4 h-4" /> Auto-Fill Roof
                  </button>
                  <button
                    onClick={() => setPanels([])}
                    className="w-full px-3 py-2 bg-red-600/50 hover:bg-red-600 text-white rounded-lg flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Clear Panels
                  </button>

                  {/* Module datasheet (audit M10): was a 450/550/650 W picker that used one
                      generic 550 W electrical data set for every size. */}
                  <div className="mt-3">
                    <label className="text-slate-500 text-xs" htmlFor="studio-module">Module (electrical data from its datasheet)</label>
                    <select
                      id="studio-module"
                      value={moduleSource}
                      onChange={(e) => setModuleSource(e.target.value as 'jinko' | 'own')}
                      className="w-full bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0 mt-1"
                    >
                      <option value="jinko">{JINKO.model}: datasheet record</option>
                      <option value="own">My module: enter its datasheet values</option>
                    </select>
                    {moduleSource === 'jinko' ? (
                      <div className="text-xs text-slate-400 mt-1 space-y-1">
                        <p>Pmax {JINKO.pmaxW} W, Voc {JINKO.vocV} V, Isc {JINKO.iscA} A, Vmp {JINKO.vmpV} V, Imp {JINKO.impA} A, β_Voc {JINKO.betaVocPct} %/°C, {JINKO.lengthMm} × {JINKO.widthMm} mm.</p>
                        {JINKO.notes.map((n) => <p key={n}>{n}</p>)}
                        <p>Source: {JINKO.datasheet}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {([
                          ['pmaxW', 'Pmax (W)'], ['vocV', 'Voc (V)'], ['iscA', 'Isc (A)'], ['vmpV', 'Vmp (V)'], ['impA', 'Imp (A)'],
                          ['betaVocPct', 'β Voc (%/°C)'], ['betaVmpPct', 'β Vmp (%/°C; not printed: γ Pmax − α Isc)'], ['maxSystemV', 'Max system V'], ['maxSeriesFuseA', 'Max series fuse (A)'],
                          ['lengthMm', 'Length (mm)'], ['widthMm', 'Width (mm)'],
                        ] as [keyof ModuleForm, string][]).map(([k, lbl]) => (
                          <label key={k} className="text-slate-500 text-xs flex flex-col">{lbl}
                            <input type="number" step="any" value={moduleForm[k]} onChange={(e) => setModuleForm((f) => ({ ...f, [k]: e.target.value }))} className="bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0" />
                          </label>
                        ))}
                        {!moduleReady && <p className="col-span-2 text-amber-400 text-xs" role="alert">Enter Pmax to place modules.</p>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'shading' && (
            <>
              {/* Sun Controls */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-400" /> Sun Position
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-400">Time of Day</span>
                      <span className="text-amber-400">{Math.floor(currentHour)}:{String(Math.floor((currentHour % 1) * 60)).padStart(2, '0')}</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Hour of day for the sun view"
                      min="5"
                      max="19"
                      step="0.1"
                      value={currentHour}
                      onChange={(e) => setCurrentHour(parseFloat(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>5 AM</span>
                      <span>12 PM</span>
                      <span>7 PM</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsAnimating(!isAnimating)}
                    className={`w-full px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${
                      isAnimating ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
                    }`}
                  >
                    {isAnimating ? <><Pause className="w-4 h-4" /> Stop Animation</> : <><Play className="w-4 h-4" /> Animate Sun</>}
                  </button>

                  <div className="bg-slate-700/50 rounded-lg p-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-slate-500">Altitude</span>
                        <p className="text-amber-400 font-medium">{sunPosition.altitude.toFixed(1)}°</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Azimuth</span>
                        <p className="text-amber-400 font-medium">{sunPosition.azimuth.toFixed(1)}°</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-500 text-xs">Date</label>
                    <input
                      type="date"
                    aria-label="Date for the sun view"
                      value={currentDate}
                      onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setCurrentDate(e.target.value); }}
                      className="w-full bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0 mt-1"
                    />
                  </div>
                  <p className="text-slate-500 text-xs">Sun position: NOAA solar position equations (Meeus), local clock time at UTC{utcOffset >= 0 ? '+' : ''}{utcOffset}; azimuth clockwise from north.</p>
                </div>
              </div>

              {/* Sun-angle result (was "Shading Analysis" with invented percentages) */}
              <div className="bg-slate-700/50 rounded-lg p-3">
                <h4 className="text-white font-medium mb-2">Sun angle on this roof</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sun-angle loss now (1 − cos θ)</span>
                    <span className={sunLossPct > 20 ? 'text-red-400' : 'text-emerald-400'}>{sunNow.altitude > 0 ? `${sunLossPct.toFixed(1)}%` : 'sun down'}</span>
                  </div>
                  <p className="text-slate-500 text-xs">Direct sunlight lost because it strikes the {roofTilt}° plane facing {roofAzimuth}° at an angle (Duffie &amp; Beckman §1.6). One moment only; trees, walls and other obstacles are not modelled.</p>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Array rating (STC)</span>
                    <span className="text-emerald-400">{effectiveKW.toFixed(2)} kWp</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'electrical' && (
            <>
              {/* String Configuration */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Cable className="w-4 h-4 text-cyan-400" /> String Config
                </h3>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="studio-series" className="text-slate-500 text-xs">Panels in Series</label>
                    <input
                      id="studio-series"
                      type="number"
                      value={stringConfig.series}
                      onChange={(e) => setStringConfig(s => ({ ...s, series: Math.min(100, Math.max(1, parseInt(e.target.value) || 1)) }))}
                      className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0 mt-1"
                      min="1"
                    />
                  </div>
                  <div>
                    <label htmlFor="studio-parallel" className="text-slate-500 text-xs">Strings in Parallel</label>
                    <input
                      id="studio-parallel"
                      type="number"
                      value={stringConfig.parallel}
                      onChange={(e) => setStringConfig(s => ({ ...s, parallel: Math.min(100, Math.max(1, parseInt(e.target.value) || 1)) }))}
                      className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0 mt-1"
                      min="1"
                    />
                  </div>
                  {plannedPanels !== totalPanels && (
                    <p className="text-amber-400 text-xs" role="status">
                      The string plan ({stringConfig.series} × {stringConfig.parallel} = {plannedPanels} panels) does not match the {totalPanels} panels placed on the roof.
                    </p>
                  )}
                  {autoPlanNote && <p className="text-slate-300 text-xs" role="status">Auto-Fill: {autoPlanNote}</p>}
                  <div className={`text-xs rounded p-2 ${stringRefused ? 'bg-red-500/10 text-red-300' : mpptProblems.length ? 'bg-amber-500/10 text-amber-300' : 'bg-green-500/10 text-green-300'}`} role="status">
                    <p>String: {r0(stringVmpHot)}–{r0(stringVmpCold)} V working (hot cell to record low), {r0(stringVocCold)} V open-circuit at the record low {Number.isFinite(temps.recordLowC) ? `${temps.recordLowC} °C` : '(enter it)'}.</p>
                    {mpptProblems.length
                      ? mpptProblems.map((m) => <p key={m}>{m}</p>)
                      : <p>Passes the Design Check string checks for {dcInverter.model}: cold Voc under {Math.min(dcInverter.maxDcV, pvModule.maxSystemV)} V, Vmp inside {dcInverter.mpptMinV}–{dcInverter.mpptMaxV} V, MPPT currents within {dcInverter.maxInputA} A / {dcInverter.maxIscA} A.</p>}
                    <p className="text-slate-400 mt-1">Strings are spread over the inverter&apos;s {Number.isFinite(dcInverter.mpptCount) ? dcInverter.mpptCount : '?'} MPPT inputs. Formula: Voc,max = N × Voc × [1 + β_Voc × (T_min − 25)] (IEC 62548-1 practice; rule to be confirmed against the purchased standard).</p>
                  </div>
                  {/* String sizing (new tool, 2026-12-06): the window of allowed series counts. */}
                  <div className="text-xs rounded p-2 bg-slate-700/40 text-slate-300">
                    <p className="font-medium text-white">String sizing for this module and inverter</p>
                    {strWindow.errors.length
                      ? strWindow.errors.map((e) => <p key={e} className="text-amber-300">{e}</p>)
                      : <>
                          <p>{strWindow.valid ? `${strWindow.minSeries} to ${strWindow.maxSeries} modules in series; up to ${strWindow.maxStringsPerMppt} string(s) per MPPT.` : 'No series count fits this inverter\'s window with this module: choose another inverter or module.'}</p>
                          {strWindow.lines.map((l) => <p key={l} className="text-slate-400">{l}</p>)}
                        </>}
                  </div>
                </div>
              </div>

              {/* Site temperatures for the string checks */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3">Site temperatures</h3>
                <label htmlFor="studio-tmin" className="text-slate-500 text-xs block">Record low (°C): sets the cold open-circuit voltage</label>
                <input id="studio-tmin" type="number" step="0.5" value={recordLowInput} onChange={(e) => setRecordLowInput(e.target.value)} className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0" />
                <p className="text-slate-500 text-xs mt-1">0 °C is a conservative screening assumption for Kenyan highland sites, not a measured value: enter the nearest weather station&apos;s record low. Design Check uses the site&apos;s weather year.</p>
                <label htmlFor="studio-tmax" className="text-slate-500 text-xs block mt-2">Highest air temperature while generating (°C)</label>
                <input id="studio-tmax" type="number" step="0.5" value={maxAmbientInput} onChange={(e) => setMaxAmbientInput(e.target.value)} className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0" />
                <p className="text-slate-500 text-xs mt-1">40 °C is an assumption; enter the site&apos;s value.</p>
                <label htmlFor="studio-mounting" className="text-slate-500 text-xs block mt-2">Mounting (sets the hot cell temperature)</label>
                <select id="studio-mounting" value={mounting} onChange={(e) => setMounting(e.target.value as Mounting)} className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0">
                  {MOUNTINGS.map((m) => <option key={m} value={m}>{MOUNTING_INFO[m].label}</option>)}
                </select>
              </div>

              {/* Inverter */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-400" /> Inverter
                </h3>
                <label htmlFor="studio-inverter" className="text-slate-500 text-xs block">Inverter (DC input data from its datasheet)</label>
                <select
                  id="studio-inverter"
                  value={inverterSource}
                  onChange={(e) => setInverterSource(e.target.value as 'deye' | 'own')}
                  className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                >
                  <option value="deye">{DEYE.model} ({DEYE.acKw} kW): datasheet record</option>
                  <option value="own">My inverter: enter its datasheet values</option>
                </select>
                {inverterSource === 'deye' ? (
                  <p className="text-slate-400 text-xs mt-1">Max DC {DEYE.maxDcV} V, MPPT {DEYE.mpptMinV}–{DEYE.mpptMaxV} V, {DEYE.mpptCount} MPPTs, {DEYE.maxInputA} A input / {DEYE.maxIscA} A short-circuit per MPPT. Source: {DEYE.datasheet}</p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {([
                        ['maxDcV', 'Max DC input (V)'], ['mpptMinV', 'MPPT min (V)'], ['mpptMaxV', 'MPPT max (V)'], ['mpptCount', 'MPPT inputs'],
                        ['maxInputA', 'Max input A per MPPT'], ['maxIscA', 'Max Isc A per MPPT'],
                      ] as [keyof InverterForm, string][]).map(([k, lbl]) => (
                        <label key={k} className="text-slate-500 text-xs flex flex-col">{lbl}
                          <input type="number" step="any" value={inverterForm[k]} onChange={(e) => setInverterForm((f) => ({ ...f, [k]: e.target.value }))} className="bg-slate-700 text-white text-sm rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0" />
                        </label>
                      ))}
                    </div>
                    <label className="text-slate-500 text-xs block mt-2" htmlFor="studio-inv-kw">AC size (for the AC and battery cables)</label>
                    <select
                      id="studio-inv-kw"
                      value={inverterSizeSelect}
                      onChange={(e) => { const v = parseInt(e.target.value, 10); setInverterSize(v); setInverterForm((f) => ({ ...f, acKw: String(v) })); }}
                      className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                    >
                      <option value={3}>3 kW</option>
                      <option value={5}>5 kW</option>
                      <option value={8}>8 kW</option>
                      <option value={10}>10 kW</option>
                      <option value={15}>15 kW (three-phase)</option>
                    </select>
                  </>
                )}
                <label htmlFor="studio-cable-ambient" className="text-slate-500 text-xs mt-2 block">Site design ambient for the AC and battery cables (°C, blank = assumed 40)</label>
                <input
                  id="studio-cable-ambient"
                  type="number"
                  min={0}
                  max={60}
                  value={cableAmbientInput}
                  onChange={(e) => setCableAmbientInput(e.target.value)}
                  placeholder="hottest air around the cable run"
                  className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                />
              </div>

              {/* Battery */}
              <div className="mb-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Battery className="w-4 h-4 text-green-400" /> Battery
                </h3>
                <select
                  aria-label="Battery capacity"
                  value={batteryCapacity}
                  onChange={(e) => setBatteryCapacity(parseInt(e.target.value))}
                  className="w-full bg-slate-700 text-white rounded px-2 py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                >
                  <option value={5}>5 kWh nominal</option>
                  <option value={10}>10 kWh nominal</option>
                  <option value={15}>15 kWh nominal</option>
                  <option value={20}>20 kWh nominal</option>
                </select>
              </div>
            </>
          )}
        </aside>

        {/* Main Canvas */}
        <div className="flex-1 min-w-0 p-3 sm:p-6">
          {(activeTab === 'design' || activeTab === 'shading') && (
            <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-700">
                <h2 className="text-white font-medium">
                  {activeTab === 'design' ? 'Roof Designer' : 'Shading Simulation'}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="text-slate-400">Panels: <span className="text-white">{totalPanels}</span></span>
                  <span className="text-slate-400">Total: <span className="text-amber-400">{totalKW.toFixed(2)} kW</span></span>
                  <span className="text-slate-400">Sun-angle loss now: <span className="text-emerald-400">{sunNow.altitude > 0 ? `${sunLossPct.toFixed(1)}%` : 'sun down'}</span></span>
                </div>
              </div>
              <canvas
                ref={roofCanvasRef}
                width={900}
                height={500}
                onClick={handleCanvasClick}
                className="w-full cursor-crosshair"
                style={{ background: '#1a1a2e' }}
              />
              {isDrawing && (
                <div className="px-4 py-2 bg-amber-500/20 text-amber-400 text-sm">
                  Click to add points. Click "Complete Roof" when done (min 3 points). Each grid square is 1 m; Auto-Fill keeps a {EDGE_SETBACK_M} m clear strip at the edge.
                </div>
              )}
            </div>
          )}

          {activeTab === 'electrical' && (
            <div className="space-y-6">
              {/* Auto-Generated SLD */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h2 className="text-white font-bold text-xl mb-4 flex items-center gap-2">
                  <Zap className="w-6 h-6 text-yellow-400" />
                  Single Line Diagram (Auto-Generated)
                </h2>

                {/* SLD Diagram */}
                <div className="bg-slate-900 rounded-lg p-6 font-mono text-sm overflow-x-auto">
                  <pre className="text-slate-300 overflow-x-auto">
{`
┌─────────────────────────────────────────────────────────────────────────────┐
│                        SINGLE LINE DIAGRAM - AUTO GENERATED                  │
│                        System Size: ${totalKW.toFixed(2)} kW | ${totalPanels} Panels                       │
└─────────────────────────────────────────────────────────────────────────────┘

     ☀️ SOLAR ARRAY
     ═══════════════

     ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐
     │ String 1│   │ String 2│   │ String 3│   │ String 4│  ...
     │ ${stringConfig.series} panels │   │ ${stringConfig.series} panels │   │ ${stringConfig.series} panels │   │ ${stringConfig.series} panels │
     │ ${(stringConfig.series * panelWatts / 1000).toFixed(1)}kW    │   │ ${(stringConfig.series * panelWatts / 1000).toFixed(1)}kW    │   │ ${(stringConfig.series * panelWatts / 1000).toFixed(1)}kW    │   │ ${(stringConfig.series * panelWatts / 1000).toFixed(1)}kW    │
     └────┬────┘   └────┬────┘   └────┬────┘   └────┬────┘
          │             │             │             │
          │   ${wireSize}     │   ${wireSize}     │   ${wireSize}     │   ${wireSize}
          │             │             │             │
          └──────┬──────┴──────┬──────┴──────┬──────┘
                 │             │             │
          ┌──────┴─────────────┴─────────────┴──────┐
          │          DC COMBINER BOX                 │
          │   Voc: ${stringVoc.toFixed(0)}V  |  Design: ${arrayDesignA.toFixed(1)}A              │
          │   Surge Protection: Type II              │
          └────────────────┬─────────────────────────┘
                           │
                           │  DC Cable ${combinerWire}
                           │  Vmp: ${(stringConfig.series * panelVmp).toFixed(0)}V
                           │
                    ┌──────┴──────┐
                    │  DC ISOLATOR │
                    │  ≥${isolatorVoltsLabel} / ${Math.ceil(arrayDesignA * 1.25)}A  │
                    └──────┬──────┘
                           │
          ┌────────────────┴────────────────┐
          │     ⚡ HYBRID INVERTER           │
          │     Model: ${inverterSize}kW Hybrid              │
          │     MPPT: 2 inputs               │
          │     Battery Port: 48V            │
          │     Grid Port: 230V AC           │
          └───┬─────────────┬───────────────┘
              │             │
         DC   │             │  AC
              │             │
     ┌────────┴────────┐   │
     │  🔋 BATTERY BANK │   │
     │  ${batteryCapacity}kWh LiFePO4     │   │
     │  48V ${(batteryCapacity * 1000 / 48).toFixed(0)}Ah         │   │
     │  (module count: datasheet)│   │
     └─────────────────┘   │
                           │
                    ┌──────┴──────┐
                    │ AC ISOLATOR  │
                    │  ${(acBreakerA + 'A MCB').padEnd(11)}│
                    └──────┬──────┘
                           │
          ┌────────────────┴────────────────┐
          │     📊 ENERGY METER              │
          │     Bidirectional                │
          │     CT sized to the supply       │
          └────────────────┬────────────────┘
                           │
          ┌────────────────┴────────────────┐
          │     🏠 MAIN DISTRIBUTION BOARD   │
          │     ├── Lights Circuit  (example)│
          │     ├── Sockets Circuit (example)│
          │     ├── Other circuits  (example)│
          │     └── Backup circuits (example)│
          └────────────────┬────────────────┘
                           │
                    ┌──────┴──────┐
                    │  GRID TIE   │
                    │  (Optional) │
                    └─────────────┘

═══════════════════════════════════════════════════════════════════════════════
SPECIFICATIONS:
───────────────────────────────────────────────────────────────────────────────
  Total System Size    : ${totalKW.toFixed(2)} kW
  Number of Panels     : ${totalPanels} x ${panelWatts}W
  String Configuration : ${stringConfig.series}S x ${stringConfig.parallel}P
  System Voltage (Vmp) : ${(stringConfig.series * panelVmp).toFixed(0)}V DC
  System Current       : ${systemCurrent.toFixed(1)}A
  Inverter Size        : ${inverterSize} kW Hybrid
  Battery Capacity     : ${batteryCapacity} kWh
  DC Cable Size        : ${wireSize} (UV resistant)
  AC Cable Size        : ${acWire} (to DB; rated at least the breaker)
                         ${AC_CABLE_BASIS}

PROTECTION:
───────────────────────────────────────────────────────────────────────────────
  DC Surge Protection  : Type II SPD
  AC Surge Protection  : Type II SPD
  DC Isolator          : at least ${isolatorVoltsLabel} DC (string Voc at the record-low temperature) / ${Math.ceil(arrayDesignA * 1.25)}A
  AC MCB               : ${acBreakerLabel} (1.25 x ${acAmps.toFixed(1)} A inverter output)
  ELCB/RCD             : 30mA, rated at least ${acBreakerA}A

EARTHING:
───────────────────────────────────────────────────────────────────────────────
  Earth Rod            : 2m Copper-clad steel
  Earth Cable          : ${earthCsa}mm² Green/Yellow (IEC 60364-5-54)
  Lightning Protection : Recommended for arrays > 5kW
═══════════════════════════════════════════════════════════════════════════════
`}
                  </pre>
                </div>

                {/* These three buttons had no handlers (2026-10-18 tool audit). */}
                <div className="flex flex-wrap gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" /> Print / save as PDF
                  </button>
                  <a
                    href={`https://wa.me/254768860665?text=${encodeURIComponent(`Hi EmersonEIMS, please check the wiring for my solar design: ${totalPanels} × ${panelWatts} W (${totalKW.toFixed(2)} kW), ${stringConfig.series} in series × ${stringConfig.parallel} strings, ${inverterSize} kW inverter, ${batteryCapacity} kWh battery.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg flex items-center gap-2"
                  >
                    <Share2 className="w-4 h-4" /> Send to an engineer
                  </a>
                </div>
              </div>

              {/* Wire Schedule */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h3 className="text-white font-bold mb-4">Wire Schedule</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-700">
                      <th className="text-left py-2">Section</th>
                      <th className="text-left py-2">Type</th>
                      <th className="text-left py-2">Size</th>
                      <th className="text-left py-2">Length (est.)</th>
                      <th className="text-left py-2">Color</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    <tr className="border-b border-slate-700/50">
                      <td className="py-2">Panel to Combiner</td>
                      <td>DC Solar Cable</td>
                      <td>{wireSize}</td>
                      <td>~{totalPanels * 2}m</td>
                      <td>Red (+) / Black (-)</td>
                    </tr>
                    <tr className="border-b border-slate-700/50">
                      <td className="py-2">Combiner to Inverter</td>
                      <td>DC Cable</td>
                      <td>{combinerWire}</td>
                      <td>~10m</td>
                      <td>Red (+) / Black (-)</td>
                    </tr>
                    <tr className="border-b border-slate-700/50">
                      <td className="py-2">Inverter to Battery</td>
                      <td>Battery Cable ({Math.round(batteryAmps)} A at 48 V; {batt.breakerA ? `breaker ${batt.breakerA} A` : 'breaker: engineer to size'})</td>
                      <td>{batteryWire}<div className="text-xs text-slate-400 mt-1">{BATTERY_CABLE_BASIS}</div></td>
                      <td>~3m</td>
                      <td>Red (+) / Black (-)</td>
                    </tr>
                    <tr className="border-b border-slate-700/50">
                      <td className="py-2">Inverter to DB</td>
                      <td>AC Cable ({Math.round(acAmps)} A{threePhase ? ', 3-phase' : ''}; breaker {acBreakerA} A)</td>
                      <td>{acWire}<div className="text-xs text-slate-400 mt-1">{AC_CABLE_BASIS}</div></td>
                      <td>~15m</td>
                      <td>Brown/Blue/Green-Yellow</td>
                    </tr>
                    <tr>
                      <td className="py-2">Earth</td>
                      <td>Earth Cable</td>
                      <td>{earthCsa}mm²</td>
                      <td>~20m</td>
                      <td>Green/Yellow</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'report' && (
            <div className="space-y-6">
              {/* System Summary */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h2 className="text-white font-bold text-xl mb-4">System Summary Report</h2>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-xl p-4 border border-amber-500/30">
                    <Sun className="w-8 h-8 text-amber-400 mb-2" />
                    <p className="text-slate-400 text-sm">System Size</p>
                    <p className="text-white text-2xl font-bold">{totalKW.toFixed(2)} kW</p>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-500/20 to-green-500/20 rounded-xl p-4 border border-emerald-500/30">
                    <Zap className="w-8 h-8 text-emerald-400 mb-2" />
                    <p className="text-slate-400 text-sm">Daily Production</p>
                    <p className="text-white text-2xl font-bold">{r1(dailyProduction)} kWh</p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl p-4 border border-blue-500/30">
                    <Battery className="w-8 h-8 text-blue-400 mb-2" />
                    <p className="text-slate-400 text-sm">Battery Backup</p>
                    <p className="text-white text-2xl font-bold">{batteryCapacity} kWh</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl p-4 border border-purple-500/30">
                    <Calculator className="w-8 h-8 text-purple-400 mb-2" />
                    {/* The solar actually used, not all that is produced: this read 20x its
                        own Report figure on a large roof (audit 2026-10-31). */}
                    <p className="text-slate-400 text-sm">Annual saving ({Math.round(usedShare * 100)}% of the solar used)</p>
                    <p className="text-white text-2xl font-bold">KSh {Math.round(annualSavingKes).toLocaleString()}</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-white font-medium mb-3">Production Estimates</h3>
                    <table className="w-full text-sm">
                      <tbody className="text-slate-300">
                        <tr className="border-b border-slate-700/50">
                          <td className="py-2">Daily (avg)</td>
                          <td className="text-right text-emerald-400">{r1(dailyProduction)} kWh</td>
                        </tr>
                        <tr className="border-b border-slate-700/50">
                          <td className="py-2">Monthly (avg)</td>
                          <td className="text-right text-emerald-400">{r0(monthlyProduction)} kWh</td>
                        </tr>
                        <tr>
                          <td className="py-2">Annual</td>
                          <td className="text-right text-emerald-400">{energyKnown ? r0(annualProduction) : "—"} kWh</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h3 className="text-white font-medium mb-3">Financial Summary</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                      <label className="text-slate-400 text-xs flex flex-col gap-1">Site use (kWh/month)
                        <input type="number" min={10} value={monthlyUseKwh} onChange={(e) => setMonthlyUseKwh(Number(e.target.value))} className="bg-slate-700 text-white text-sm rounded px-2 py-2 min-h-[44px]" />
                      </label>
                      <label className="text-slate-400 text-xs flex flex-col gap-1">Your tariff (KES/kWh)
                        <input type="number" min={1} value={tariffInput} onChange={(e) => setTariffInput(e.target.value)} placeholder="bill ÷ kWh" className="bg-slate-700 text-white text-sm rounded px-2 py-2 min-h-[44px]" />
                      </label>
                      <label className="text-slate-400 text-xs flex flex-col gap-1">Quoted installed cost (KES, optional)
                        <input type="number" min={0} value={quotedCostInput} onChange={(e) => setQuotedCostInput(e.target.value)} placeholder="from a quotation" className="bg-slate-700 text-white text-sm rounded px-2 py-2 min-h-[44px]" />
                      </label>
                      <label className="text-slate-400 text-xs flex flex-col gap-1">Use while the sun is up (%)
                        <input type="number" min={0} max={100} value={daytimeUsePct} onChange={(e) => setDaytimeUsePct(Math.min(100, Math.max(0, Number(e.target.value))))} className="bg-slate-700 text-white text-sm rounded px-2 py-2 min-h-[44px]" />
                      </label>
                    </div>
                    <table className="w-full text-sm">
                      <tbody className="text-slate-300">
                        <tr className="border-b border-slate-700/50">
                          <td className="py-2">{quotedCost ? 'Installed cost (your quotation: your assumption)' : 'Installed cost'}</td>
                          <td className="text-right">{quotedCost ? `KSh ${quotedCost.toLocaleString()}` : installedCost ? `KSh ${installedCost.lowKes.toLocaleString()} – ${installedCost.highKes.toLocaleString()}` : REQUEST_QUOTATION}</td>
                        </tr>
                        <tr className="border-b border-slate-700/50">
                          <td className="py-2">Estimated annual saving ({Math.round(usedShare * 100)}% of the solar used on site at {monthlyUseKwh} kWh/month, {tariffGiven ? `KSh ${TARIFF_KES}/kWh` : 'at your tariff'}{batteryCapacity > 0 ? '' : '; no battery, so no power during KPLC cuts'})</td>
                          <td className="text-right text-emerald-400">{tariffGiven ? `KSh ${Math.round(annualSavingKes).toLocaleString()}` : 'Enter your tariff'}</td>
                        </tr>
                        <tr>
                          <td className="py-2">Simple payback (longer if less of the solar is used on site)</td>
                          <td className="text-right text-amber-400">{annualSavingKes > 0 && costForPayback ? `${(costForPayback / annualSavingKes).toFixed(1)} years` : 'Needs a cost and your tariff'}</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="text-xs text-slate-500 mt-2">
                      Sun data: {sunSource} ({sunHours == null ? "no" : sunHours} sun-hours a day), 78% performance ratio. Tariff and quoted cost are
                      your own figures (user-provided assumptions); we price the system in a quotation after a site survey.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-2"
                  >
                    <Printer className="w-5 h-5" /> Print / save as PDF
                  </button>
                  <a
                    href={`https://wa.me/254768860665?text=${encodeURIComponent(`Hi EmersonEIMS, please quote this solar design: ${totalPanels} × ${panelWatts} W (${totalKW.toFixed(2)} kW), ${inverterSize} kW inverter, ${batteryCapacity} kWh battery, at ${location}.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2"
                  >
                    <FileText className="w-5 h-5" /> Get a quotation on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Stats */}
        <aside className="w-full lg:w-72 shrink-0 bg-slate-800/50 border-t lg:border-t-0 lg:border-l border-slate-700 p-4 lg:min-h-[calc(100vh-140px)]">
          <h3 className="text-white font-medium mb-4">System Overview</h3>

          <div className="space-y-4">
            <div className="bg-slate-700/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Total Capacity</span>
                <Sun className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-white text-2xl font-bold">{totalKW.toFixed(2)} kW</p>
              <p className="text-slate-500 text-xs">{totalPanels} panels @ {panelWatts}W</p>
            </div>

            <div className="bg-slate-700/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Energy basis</span>
                <Zap className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-emerald-400 text-2xl font-bold">PR 78%</p>
              <p className="text-slate-500 text-xs">Daily energy = kWp × NASA POWER sun-hours × 0.78 performance ratio (heat, dust, wiring, low sun)</p>
            </div>

            <div className="bg-slate-700/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Daily Production</span>
                <Activity className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-blue-400 text-2xl font-bold">{r1(dailyProduction)} kWh</p>
              <p className="text-slate-500 text-xs">{sunHours == null ? "NASA sun-hours not loaded" : `${sunHours.toFixed(2)} peak sun hours`}</p>
            </div>

            <div className="bg-slate-700/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Inverter</span>
                <Settings className="w-4 h-4 text-purple-400" />
              </div>
              {/* No verdict until panels are placed (2026-10-20 audit: "5 kW ✓ Properly sized" with 0 panels). */}
              <p className="text-purple-400 text-2xl font-bold">{totalPanels > 0 ? `${inverterSize} kW` : '—'}</p>
              <p className={`text-xs ${totalPanels === 0 ? 'text-slate-500' : inverterSize < totalKW ? 'text-red-400' : 'text-emerald-400'}`}>
                {totalPanels === 0 ? 'Place panels first' : dcAcRatio > 1.35 ? '⚠️ Array too large for this inverter (clipping)' : dcAcRatio < 0.8 && batteryCapacity === 0 ? '⚠️ Inverter large for this array' : `✓ DC/AC ${dcAcRatio.toFixed(2)}`}
              </p>
            </div>

            <div className="bg-slate-700/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Battery</span>
                <Battery className="w-4 h-4 text-green-400" />
              </div>
              <p className="text-green-400 text-2xl font-bold">{totalPanels > 0 ? `${batteryCapacity} kWh` : '—'}</p>
              <p className="text-slate-500 text-xs">{totalPanels === 0 ? 'Place panels first' : batteryCapacity > 0 ? `${(batteryCapacity * 0.9).toFixed(1)} kWh usable (90% depth)` : 'No battery'}</p>
            </div>

            {roofSegments.length > 0 && (
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">Roof Area</span>
                  <Layers className="w-4 h-4 text-cyan-400" />
                </div>
                <p className="text-cyan-400 text-2xl font-bold">
                  {roofSegments.reduce((sum, s) => sum + s.area, 0).toFixed(1)} m²
                </p>
                <p className="text-slate-500 text-xs">{roofSegments.length} segment(s)</p>
              </div>
            )}
          </div>

          {/* Warnings */}
          {(totalKW / Math.max(inverterSize, 0.1) > 1.3 || avgShading > 25) && (
            <div className="mt-4 space-y-2">
              <h4 className="text-amber-400 font-medium text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Warnings
              </h4>
              {/* DC/AC up to about 1.3 is normal practice (some clipping at peak
                  sun); it was flagged as soon as the array exceeded the inverter. */}
              {totalKW / Math.max(inverterSize, 0.1) > 1.3 && (
                <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-2 text-red-400 text-xs">
                  DC/AC ratio {(totalKW / inverterSize).toFixed(2)} is above 1.3: expect heavy clipping. A {Math.ceil(totalKW / 1.15)} kW inverter or larger suits this array.
                </div>
              )}
              {avgShading > 25 && (
                <div className="bg-amber-500/20 border border-amber-500/30 rounded-lg p-2 text-amber-400 text-xs">
                  Low sun at this time ({avgShading.toFixed(0)}% loss). Obstacles such as trees and walls are not modelled: check them on site.
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
