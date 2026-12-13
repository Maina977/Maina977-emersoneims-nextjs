/**
 * Combine harvester procedures (owner 2026-12-13: combines must be part of this build).
 * Straw-walker (conventional) and rotary (axial) machines as found on Kenyan wheat, barley and rice.
 * No figures are invented: every setting is the maker's figure for the crop, read from the
 * operator's manual or the decal on the machine, and the technician enters it.
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

export const COMBINE_PROCEDURES: Procedure[] = [
  {
    id: 'combine-grain-loss',
    title: 'Combine harvester: grain loss, cracked grain and dirty sample, diagnose and set the threshing and cleaning',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Grain on the ground behind the machine', 'Cracked or broken grain in the tank', 'Unthreshed heads in the tank or out the back', 'Chaff and straw in the grain sample', 'Returns (tailings) elevator overloading'],
    tools: ['Loss pan or a measured frame for counting grain on the ground', 'Operator\'s manual crop setting table', 'Feeler gauges or the concave gauge for the machine', 'Hand tachometer', 'Torch, wire brush, sieve hand-check'],
    safety: ['Engine off, key out, header lowered on its stops or locked up with the safety lock, before anyone goes near the drum, rotor, sieves or straw chopper: these run on for a long time after the engine stops.', 'Never clear a blockage with the threshing drive engaged. Use the reverser if fitted, then stop the engine.'],
    drawings: [WD('combine-harvester-section')],
    stages: [
      { name: 'Diagnose first', steps: [
        'Find where the grain is lost before changing anything. Stop in the crop, let the machine empty, then check behind it: grain under the header (header loss), grain in the straw swath (walker or rotor loss), grain in the chaff (sieve loss). Grain lying in front of the header before you cut is pre-harvest shatter, not a machine fault.',
        'Rub heads from the tank and from the straw: unthreshed heads mean threshing too gentle (drum or rotor too slow, concave too open); cracked grain means threshing too hard (too fast, too close) or the elevators and augers are damaging it.',
        'Dirty sample with good threshing: cleaning fan too slow or upper sieve too open. Grain in the chaff: fan too fast, sieves too closed, or the sieves overloaded because threshing is breaking the straw up too much.',
        'Check the crop: damp straw and green weeds change everything. Compare morning and afternoon before blaming a setting.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Drum or rotor speed with a hand tachometer at full engine speed, compared with the reading on the cab display and with the crop table.',
        'Concave clearance front and rear on both sides with the maker\'s gauge: a concave that is not parallel to the drum threshes one side harder than the other. Check rasp bars or rotor elements for wear (rounded edges thresh poorly), bent concave wires and blocked concave holes.',
        'Sieves: open them by hand, check the setting matches the lever, and look for plugged louvres, broken louvres and worn sieve hangers. Walkers: crank bearings, wooden or rubber bearing blocks, and walker steps clear of mud and straw.',
        'Cleaning fan speed, and the fan housing and wind boards clean.',
      ] },
      { name: 'Repair', steps: [
        'Change ONE setting at a time, in small steps, and check the result before the next. Start from the crop table for the crop and moisture.',
        'Replace rasp bars or rotor elements as matched sets, in the positions marked, so the drum stays in balance; replace bent concave sections. Re-level the concave to the drum after any repair.',
        'Clean and repair sieves; replace worn walker bearings and crankshaft bearings in pairs.',
      ] },
      { name: 'Test and commission', steps: [
        'Run a measured strip at normal speed and repeat the loss check behind the machine. Check the tank sample and the returns volume. Record the final settings for that crop on the job card.',
      ] },
    ],
    measures: [
      { what: 'Drum or rotor speed', how: 'Hand tachometer at full engine speed', limit: 'Maker\'s crop table' },
      { what: 'Concave clearance front and rear, both sides', how: 'Maker\'s concave gauge or feeler gauges', limit: 'Maker\'s crop table; equal side to side' },
      { what: 'Upper and lower sieve opening', how: 'Gauge or scale at the louvres', limit: 'Maker\'s crop table' },
      { what: 'Fan speed', how: 'Hand tachometer or display', limit: 'Maker\'s crop table' },
    ],
    model3d: 'combine-harvester',
    mistakes: ['Changing several settings at once, so nobody knows which one helped.', 'Blaming the machine for losses that were on the ground before cutting.', 'Closing the concave to cure unthreshed heads in damp straw, and cracking the grain.', 'Fitting single new rasp bars and throwing the drum out of balance.'],
  },
  {
    id: 'combine-header-feeder',
    title: 'Combine harvester: header, reel, knife and feeder house, overhaul and adjustment',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Uneven cutting or torn stubble', 'Crop bunching or wrapping on the reel or auger', 'Knife breaking sections or guards', 'Header loss', 'Feeder house chain slapping, slipping or blocking'],
    tools: ['Knife section rivet tool or bolts as fitted', 'Straight edge for the guard line', 'Chain tension gauge or ruler', 'Grease gun', 'Torque wrench', 'Lifting gear and stands rated for the header'],
    safety: ['Header lowered on solid blocks or locked with the cylinder safety stop before working under it; never under a header held only by hydraulics.', 'Knife sections are razor-sharp: gloves on, knife removed and carried with a cover.'],
    drawings: [WD('combine-harvester-section')],
    stages: [
      { name: 'Diagnose first', steps: [
        'Watch the header working: crop should fall back onto the table evenly and feed into the auger without bunching. Reel too fast throws grain; too slow lets crop fall forward; too high misses short crop; too low wraps.',
        'Torn or uneven stubble: dull or broken sections, guards out of line, or hold-down clips too loose or too tight.',
        'Feeder house: chain slap, slats bent, chain tension uneven side to side, drum bearings and the reverser.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the knife from the drive end. Check the knife head, the wobble box or knife drive bearing and its play.',
        'Remove the auger fingers and check their guides; check the auger flighting and the slip clutch.',
        'Open the feeder house, measure chain stretch, check slats, sprockets and the bottom drum.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Guards in a straight line (straight edge along the guard faces); bent guards straightened or replaced.',
        'Knife sections sharp and tight; hold-down clips set so the knife moves freely with the least gap the maker allows.',
        'Feeder chain tension equal on both sides and to the maker\'s figure; sprocket teeth not hooked.',
        'Slip clutches slip at the maker\'s setting (a seized slip clutch turns a blockage into a broken shaft).',
      ] },
      { name: 'Repair', steps: [
        'Replace sections and guards; re-rivet or re-bolt; replace worn hold-down clips and wear plates.',
        'Replace knife drive bearing or wobble box if there is play; worn drive play breaks knives.',
        'Replace feeder chain and sprockets together if both are worn.',
      ] },
      { name: 'Assemble', steps: [
        'Fit the knife and check register: at each end of the stroke the sections should centre on the guards as the maker describes.',
        'Grease every point on the header chart; set auger finger timing and clearance to the table.',
      ] },
      { name: 'Test and commission', steps: [
        'Run the header empty at working speed: no knock, no heat at the knife drive after a short run. Then cut a strip and check stubble and header loss.',
      ] },
    ],
    measures: [
      { what: 'Feeder chain tension, both sides', how: 'Ruler or gauge at the point the maker shows', limit: 'Maker\'s figure; equal side to side' },
      { what: 'Knife drive play', how: 'By hand with the drive stopped', limit: 'No free play' },
      { what: 'Slip clutch setting', how: 'Spring length or torque as the maker shows', limit: 'Maker\'s figure' },
    ],
    model3d: 'combine-harvester',
    mistakes: ['Working under a header held only by the hydraulics.', 'Replacing sections but not the bent guards, so the new sections break.', 'Tightening a slip clutch solid to stop it slipping, then breaking a shaft.'],
  },
  {
    id: 'combine-drives-belts',
    title: 'Combine harvester: belts, variators, chains, bearings and elevators, inspect and replace',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Belt squeal or smoke', 'Drum or fan speed drops under load', 'Elevator or auger blocking', 'Hot bearings', 'Before the season'],
    tools: ['Belt tension gauge', 'Straight edge or laser for pulley alignment', 'Infrared thermometer', 'Bearing pullers', 'Chain breaker', 'Grease gun'],
    safety: ['Engine off, key out and all drives stopped before removing any guard; belts and chains on a combine run on after shutdown.'],
    drawings: [WD('combine-harvester-section')],
    stages: [
      { name: 'Diagnose first', steps: [
        'After a working run, check bearing housings and belt pulleys with the infrared thermometer: one much hotter than the others is failing or over-tensioned.',
        'Speed drop under load on a variator drive: worn variator belt, worn sheave faces, or the variator hydraulic cylinder or spring not holding.',
        'Elevator blocking: slack chain, worn paddles, damp crop, or the outlet blocked.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Belts: cracks, glazing, frayed edges and tension to the maker\'s figure. Pulleys in line (straight edge across both faces).',
        'Variator sheaves: smooth faces with no steps; the moving half slides freely.',
        'Chains: stretch against the maker\'s limit; sprocket teeth not hooked. Elevator chains equal tension and paddles intact.',
        'Bearings: play by hand, noise when turned, seals intact.',
      ] },
      { name: 'Repair', steps: [
        'Replace matched belts as sets; replace chain and sprockets together; replace bearings with the seals the maker specifies for dusty work.',
      ] },
      { name: 'Assemble', steps: [
        'Align pulleys, tension belts and chains to the maker\'s figures, re-check after the first hours of work as new belts settle.',
      ] },
      { name: 'Test and commission', steps: [
        'Run all drives empty, then under crop; check bearing temperatures again and the displayed drum and fan speeds under load.',
      ] },
    ],
    measures: [
      { what: 'Belt tension', how: 'Tension gauge at the span the maker shows', limit: 'Maker\'s figure' },
      { what: 'Bearing temperature after a run', how: 'Infrared thermometer', limit: 'Compare with similar bearings on the machine' },
    ],
    model3d: 'combine-harvester',
    mistakes: ['Fitting one new belt next to old ones on a matched drive.', 'Over-tensioning belts and killing the bearings.', 'Skipping the re-check after the first hours of work.'],
  },
];
