/**
 * Security (electric fence + CCTV) inline-SVG illustration library.
 * Server-safe components; each renders one accessible, responsive <svg>.
 */
import type { ComponentType } from 'react';
import type { IllustrationProps } from './_shared';
import {
  AngledBracketIllustration,
  EarthSpikeIllustration,
  EnergiserIllustration,
  FenceTesterIllustration,
  GateContactIllustration,
  GsmModuleIllustration,
  HtCableIllustration,
  HtWireIllustration,
  InsulatorsIllustration,
  IntermediatePostIllustration,
  KeypadIllustration,
  LightningDiverterIllustration,
  SirenIllustration,
  StrainPostIllustration,
  TensionerIllustration,
  WallTopBracketIllustration,
  WarningSignIllustration,
} from './fence-materials';
import {
  BulletCameraIllustration,
  Cat6Illustration,
  CoaxIllustration,
  DomeCameraIllustration,
  DvrIllustration,
  HddIllustration,
  JunctionBoxIllustration,
  MonitorIllustration,
  NvrIllustration,
  PoeSwitchIllustration,
  PsuIllustration,
  PtzCameraIllustration,
  RemoteViewIllustration,
  TurretCameraIllustration,
  UpsIllustration,
} from './cctv-materials';

export type { IllustrationProps } from './_shared';
export * from './fence-materials';
export * from './cctv-materials';
export * from './fence-diagrams';
export * from './cctv-diagrams';
export * from './power-diagrams';

export const FENCE_MATERIAL_KEYS = [
  'energiser',
  'ht-wire',
  'wall-top-bracket',
  'angled-bracket',
  'intermediate-post',
  'strain-post',
  'insulators',
  'tensioner',
  'earth-spike',
  'lightning-diverter',
  'ht-cable',
  'warning-sign',
  'gate-contact',
  'siren',
  'keypad',
  'gsm-module',
  'fence-tester',
] as const;

export const CCTV_MATERIAL_KEYS = [
  'bullet-camera',
  'dome-camera',
  'turret-camera',
  'ptz-camera',
  'nvr',
  'dvr',
  'hdd',
  'poe-switch',
  'cat6',
  'coax',
  'junction-box',
  'psu',
  'ups',
  'monitor',
  'remote-view',
] as const;

export type MaterialKey = (typeof FENCE_MATERIAL_KEYS)[number] | (typeof CCTV_MATERIAL_KEYS)[number];

type Illustration = ComponentType<IllustrationProps>;

/**
 * Stable key -> illustration, for rendering a materials catalogue by key.
 * Known keys are typed as present; lookups by an arbitrary string return `Illustration | undefined`.
 */
export const MATERIAL_ILLUSTRATIONS: Record<MaterialKey, Illustration> & Partial<Record<string, Illustration>> = {
  energiser: EnergiserIllustration,
  'ht-wire': HtWireIllustration,
  'wall-top-bracket': WallTopBracketIllustration,
  'angled-bracket': AngledBracketIllustration,
  'intermediate-post': IntermediatePostIllustration,
  'strain-post': StrainPostIllustration,
  insulators: InsulatorsIllustration,
  tensioner: TensionerIllustration,
  'earth-spike': EarthSpikeIllustration,
  'lightning-diverter': LightningDiverterIllustration,
  'ht-cable': HtCableIllustration,
  'warning-sign': WarningSignIllustration,
  'gate-contact': GateContactIllustration,
  siren: SirenIllustration,
  keypad: KeypadIllustration,
  'gsm-module': GsmModuleIllustration,
  'fence-tester': FenceTesterIllustration,
  'bullet-camera': BulletCameraIllustration,
  'dome-camera': DomeCameraIllustration,
  'turret-camera': TurretCameraIllustration,
  'ptz-camera': PtzCameraIllustration,
  nvr: NvrIllustration,
  dvr: DvrIllustration,
  hdd: HddIllustration,
  'poe-switch': PoeSwitchIllustration,
  cat6: Cat6Illustration,
  coax: CoaxIllustration,
  'junction-box': JunctionBoxIllustration,
  psu: PsuIllustration,
  ups: UpsIllustration,
  monitor: MonitorIllustration,
  'remote-view': RemoteViewIllustration,
};
