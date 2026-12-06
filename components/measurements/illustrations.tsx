import type { ComponentType } from 'react';
import type { Illustration } from '@/lib/measurements/types';
import { Fig } from './svgParts';
import * as E from './drawingsElectrical';
import * as S from './drawingsSystems';

/**
 * Illustration registry: lib/measurements data names a key; this maps the key
 * to its drawing. A test checks every key used in the data exists here.
 */
export const DRAWINGS: Record<string, ComponentType> = {
  'cat-locations': E.CatLocations,
  'dmm-face-acv': E.DmmFaceAcv,
  'dmm-alternator-uvwn': E.DmmAlternatorUvwn,
  'dmm-battery-dc': E.DmmBatteryDc,
  'dmm-current-series': E.DmmCurrentSeries,
  'clamp-face-dc-zero': E.ClampFaceDcZero,
  'clamp-one-conductor': E.ClampOneConductor,
  'clamp-leakage': E.ClampLeakage,
  'clamp-pv-string': E.ClampPvString,
  'ir-face': E.IrFace,
  'ir-motor-box': E.IrMotorBox,
  'ir-alternator-avr': E.IrAlternatorAvr,
  'ir-pi-curve': E.IrPiCurve,
  'tp-prove-test-prove': E.TpProveTestProve,
  'tp-test-pairs': E.TpTestPairs,
  'tp-probe-tips': E.TpProbeTips,
  'ncv-use': E.NcvUse,
  'ncv-false-negative': E.NcvFalseNegative,
  'ncv-vs-two-pole': E.NcvVsTwoPole,
  'earth-fop-layout': S.EarthFopLayout,
  'earth-fop-curve': S.EarthFopCurve,
  'earth-clamp-limits': S.EarthClampLimits,
  'pv-iv-curve': S.PvIvCurve,
  'pv-combiner-voc': S.PvCombinerVoc,
  'pv-irradiance': S.PvIrradiance,
  'batt-hydrometer': S.BattHydrometer,
  'batt-bank-ir': S.BattBankIr,
  'batt-ocv-curves': S.BattOcvCurves,
  'batt-load-test': S.BattLoadTest,
  'pq-connection': S.PqConnection,
  'phase-rotation': S.PhaseRotation,
  'pq-waveform': S.PqWaveform,
  'poles-diagram': S.PolesDiagram,
  'tach-optical': S.TachOptical,
  'freq-meter-face': S.FreqMeterFace,
  'ir-spot-size': S.IrSpotSize,
  'thermal-hotspot': S.ThermalHotspot,
  'emissivity-tape': S.EmissivityTape,
};

export function MeasurementIllustration({ ill, n }: { ill: Illustration; n: number }) {
  const Draw = DRAWINGS[ill.key];
  if (!Draw) return null;
  return (
    <Fig id={`mi-${ill.key}`} title={`Figure ${n}. ${ill.title}`} description={ill.description} w={480} h={300}>
      <Draw />
    </Fig>
  );
}
