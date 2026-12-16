// ═══════════════════════════════════════════════════════════════════════════════
// MUST inverter fault codes, settings and limits (2026-12-16, owner: "you forgot to include the MUST
// inverter, include all the fault codes, illustration, animations, simulator and how to remove the fault
// codes ... address the entire issues that it creates").
//
// Every code, meaning, limit and setting below was read from MUST's own manuals, downloaded from the maker's
// download index (copies in EmersonEIMS-proposals/fault-code-research-2026-12-16/raw/must):
//   Family A (high-frequency hybrids / off-grid, LCD codes 01-58, warnings 61-77):
//     PV18 1012 VPK (VPM) T1.1 (4200-010014-01A8), PV1800 2-5.5KW VHM 80A 250V T1.2 (4200-010022-02A1),
//     PH1800 3-5.2KW PRO 80A T1.7 (4200-010339-07A1), PV1900 8-11KW EXP T1.0 (4200-010049-0000),
//     EP18-5048 (4200-010318-03A1).
//   Family B (EP2000 PRO inverter/charger, no solar): EP2000 PRO T1.4 (4200-020300-04A4).
//   Family C (low-frequency transformer models): PV3300 TLV 1-6K T1.4 (4200-030020-04A1),
//     EP3000 PLUS LV2 1-6KW T1.3 (4200-030023-03A1).
// Meanings follow the manuals. "What to do" is our wording of the manual's corrective step; where a manual
// gives no step for a code (sensor errors), the step says so and sends the unit to the workshop.
// `clears`: auto = goes away by itself once the condition is gone (all warnings; grid codes);
//           restart = the manual says restart (or the unit stays off until restarted);
//           fix = find and fix the cause first, or workshop repair.
// ═══════════════════════════════════════════════════════════════════════════════

export type MustZone = 'pv' | 'battery' | 'acin' | 'output' | 'bus' | 'cooling' | 'settings';
export type MustClears = 'auto' | 'restart' | 'fix';

export interface MustCode {
  code: string;
  kind: 'fault' | 'warning';
  name: string;
  meaning: string;
  causes: string[];
  action: string;
  zone: MustZone;
  clears: MustClears;
  /** owner can do it (true) or needs a technician / workshop (false) */
  owner: boolean;
}

export interface MustFamily {
  id: 'a' | 'b' | 'c';
  title: string;
  models: string;
  manuals: string;
  codes: MustCode[];
}

export const ZONE_LABEL: Record<MustZone, string> = {
  pv: 'Solar (PV) charger',
  battery: 'Battery',
  acin: 'Mains / generator input',
  output: 'Output and load',
  bus: 'Internal power stage',
  cooling: 'Fans and temperature',
  settings: 'Settings and communication',
};

export const MUST_CLEARS_LABEL: Record<MustClears, string> = {
  auto: 'Clears itself',
  restart: 'Restart clears it',
  fix: 'Fix the cause first',
};

const WORKSHOP = 'Internal circuit fault. Restart once (switch off, disconnect PV, mains and battery, wait 5 minutes); if the code returns, the unit needs workshop repair.';

// ── Family A: PV18 / PV1800 / PH1800 / PV1900 / EP18 ─────────────────────────────
const A: MustCode[] = [
  { code: '01', kind: 'fault', name: 'Fan locked (inverter off)', meaning: 'A cooling fan is locked when the inverter is off.', causes: ['Fan blocked by dust, insects or a cable', 'Fan worn out'], action: 'Switch off and isolate, clear the fan; the manual\'s remedy is to replace the fan.', zone: 'cooling', clears: 'fix', owner: false },
  { code: '02', kind: 'fault', name: 'Over temperature', meaning: 'Inverter transformer over temperature: an internal component is above 90 °C.', causes: ['Air flow blocked (unit in a cupboard, against a hot wall, vents covered)', 'Room too hot (above the 50 °C operating limit)', 'Fan not turning (see 61/62)', 'Continuous heavy load'], action: 'Clear the air path, ventilate the room, keep it out of direct sun. The unit stays off until restarted unless program 08 (auto restart after over temperature) is set to enable.', zone: 'cooling', clears: 'restart', owner: true },
  { code: '03', kind: 'fault', name: 'Battery voltage too high', meaning: 'Battery voltage is too high (battery over-charged).', causes: ['Wrong battery bank voltage for the model (too many batteries in series)', 'Charge voltage set too high in programs 17 / 18 (User-defined battery)', 'Lithium BMS disconnected while charging', 'Over-charging circuit fault'], action: 'Check the bank voltage and number of batteries match the model (12/24/48 V) and the charge voltages in 17 and 18. If the settings and bank are right, the manual says return it to the repair centre.', zone: 'battery', clears: 'fix', owner: true },
  { code: '04', kind: 'fault', name: 'Battery voltage too low', meaning: 'Battery voltage fell below the low DC cut-off.', causes: ['Battery run flat overnight', 'Old or sulphated batteries that collapse under load', 'Thin or loose battery cables (voltage drop under load)', 'Low DC cut-off (program 19) set too high'], action: 'Recharge the battery (mains, generator or sun). On a 48 V PV1800 VHM the cut-off is 42.0 V below 20 % load, 40.8 V at 20–50 %, 38.4 V at 50 % load or more. Check cable size and tightness; test the batteries if it keeps happening.', zone: 'battery', clears: 'fix', owner: true },
  { code: '05', kind: 'fault', name: 'Output short circuit', meaning: 'The output is short-circuited.', causes: ['Faulty appliance or extension', 'Wiring fault on the output circuit', 'L–N swapped into an earth fault'], action: 'Switch off, unplug all loads, check the output wiring, then restart and reconnect loads one by one to find the faulty one.', zone: 'output', clears: 'fix', owner: true },
  { code: '06', kind: 'fault', name: 'Output voltage high', meaning: 'Inverter output voltage is high (output outside 202–253 Vac).', causes: ['Inverter regulation fault', 'Feedback from another source connected to the output'], action: 'Reduce the connected load; never connect the output to the mains or a generator. If it repeats, return to the repair centre.', zone: 'output', clears: 'fix', owner: false },
  { code: '07', kind: 'fault', name: 'Overload time out', meaning: 'The inverter was overloaded (110 % or more) and the time limit ran out.', causes: ['Too many appliances at once (iron + kettle + water heater)', 'Motor starting current: pumps, compressors, welders', 'Load on battery above the rating'], action: 'Switch off some loads, then restart. Limits on the PV1800 VHM: 10 s at 110–150 % load, 5 s at 150 % or more. It stays off until restarted unless program 07 (auto restart after overload) is enabled.', zone: 'output', clears: 'restart', owner: true },
  { code: '08', kind: 'fault', name: 'Bus voltage too high', meaning: 'Inverter internal DC bus voltage is too high.', causes: ['Internal component failure'], action: 'The manual lists it with 09, 53 and 57 as internal component failure: return to the repair centre.', zone: 'bus', clears: 'fix', owner: false },
  { code: '09', kind: 'fault', name: 'Bus soft start failed', meaning: 'The internal DC bus failed to pre-charge at start-up.', causes: ['Internal component failure'], action: 'Internal component failure: return to the repair centre.', zone: 'bus', clears: 'fix', owner: false },
  { code: '11', kind: 'fault', name: 'Main relay failed', meaning: 'The mains transfer relay failed.', causes: ['Relay contacts welded or coil failed', 'Repeated switching under heavy load'], action: WORKSHOP, zone: 'acin', clears: 'fix', owner: false },
  { code: '21', kind: 'fault', name: 'Output voltage sensor error', meaning: 'Inverter output voltage sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'bus', clears: 'fix', owner: false },
  { code: '22', kind: 'fault', name: 'Grid voltage sensor error', meaning: 'Inverter grid voltage sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'acin', clears: 'fix', owner: false },
  { code: '23', kind: 'fault', name: 'Output current sensor error', meaning: 'Inverter output current sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'bus', clears: 'fix', owner: false },
  { code: '24', kind: 'fault', name: 'Grid current sensor error', meaning: 'Inverter grid current sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'acin', clears: 'fix', owner: false },
  { code: '25', kind: 'fault', name: 'Load current sensor error', meaning: 'Inverter load current sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'output', clears: 'fix', owner: false },
  { code: '26', kind: 'fault', name: 'Grid over current', meaning: 'Inverter grid over-current error (too much current through the mains side).', causes: ['Load plus battery charging above the input rating', 'Short circuit on the output while on mains'], action: 'Reduce the load and the utility charging current (program 13), check the output wiring, then restart. If it repeats, call a technician.', zone: 'acin', clears: 'restart', owner: true },
  { code: '27', kind: 'fault', name: 'Heat sink over temperature', meaning: 'Inverter radiator (heat sink) over temperature.', causes: ['Blocked air flow', 'Hot room', 'Fan failure'], action: 'Same as 02: clear the air path and cool the room, then restart.', zone: 'cooling', clears: 'restart', owner: true },
  { code: '31', kind: 'fault', name: 'Battery voltage class error', meaning: 'Solar charger battery voltage class error: the battery voltage does not match the model.', causes: ['24 V bank on a 48 V model or the reverse', 'One battery missing from the series string'], action: 'Measure the bank: it must be the model\'s nominal 12, 24 or 48 V. Correct the battery wiring.', zone: 'pv', clears: 'fix', owner: true },
  { code: '32', kind: 'fault', name: 'Solar charger current sensor error', meaning: 'Solar charger current sensor error.', causes: ['Measuring circuit fault'], action: WORKSHOP, zone: 'pv', clears: 'fix', owner: false },
  { code: '33', kind: 'fault', name: 'Solar charge current uncontrollable', meaning: 'The solar charger current cannot be controlled.', causes: ['Solar charger power stage fault'], action: `${WORKSHOP} Keep the PV isolator off until then.`, zone: 'pv', clears: 'fix', owner: false },
  { code: '41', kind: 'fault', name: 'Grid voltage low', meaning: 'Inverter grid voltage is low.', causes: ['Low mains voltage (end of a long rural line, overloaded transformer)', 'Generator voltage low under load', 'Thin or long AC input cable'], action: 'Measure the mains at the inverter. Set program 02 to APL (90–280 Vac) for appliances, GEN when a generator feeds it. Clears when the supply is back in range.', zone: 'acin', clears: 'auto', owner: true },
  { code: '42', kind: 'fault', name: 'Grid voltage high', meaning: 'Inverter grid voltage is high.', causes: ['High mains voltage (near the transformer, light load at night)', 'Generator AVR set high'], action: 'Measure the mains at the inverter (above 280 Vac it is rejected on APL/UPS/GEN, 253 V on VDE). Report persistent high voltage to the utility; adjust a generator AVR. Clears when back in range.', zone: 'acin', clears: 'auto', owner: true },
  { code: '43', kind: 'fault', name: 'Grid under frequency', meaning: 'Inverter grid under-frequency.', causes: ['Generator running slow under load (governor)'], action: 'Check generator speed and frequency (low limit 40 ± 1 Hz on APL/UPS/GEN). Set program 02 to GEN. Clears when back in range.', zone: 'acin', clears: 'auto', owner: true },
  { code: '44', kind: 'fault', name: 'Grid over frequency', meaning: 'Inverter grid over-frequency.', causes: ['Generator running fast or hunting'], action: 'Check generator speed and governor (high limit 65 ± 1 Hz). Clears when back in range.', zone: 'acin', clears: 'auto', owner: true },
  { code: '51', kind: 'fault', name: 'Over current protection', meaning: 'Inverter over-current or surge.', causes: ['Large surge load (motor start, welder)', 'Output short circuit'], action: 'Restart the unit; if the error happens again, return it to the repair centre.', zone: 'output', clears: 'restart', owner: true },
  { code: '52', kind: 'fault', name: 'Bus voltage too low', meaning: 'Inverter internal bus voltage is too low.', causes: ['Battery voltage collapsing under a heavy load', 'Internal fault'], action: 'Restart the unit; if the error happens again, return it to the repair centre.', zone: 'bus', clears: 'restart', owner: true },
  { code: '53', kind: 'fault', name: 'Inverter soft start failed', meaning: 'Inverter soft start failed.', causes: ['Internal component failure'], action: 'Internal component failure: return to the repair centre.', zone: 'bus', clears: 'fix', owner: false },
  { code: '55', kind: 'fault', name: 'DC voltage in AC output', meaning: 'Over DC voltage in the AC output (output voltage unbalanced).', causes: ['Inverter bridge imbalance', 'Half-wave loads (some heaters, faulty rectifier loads)'], action: 'Restart the unit; if the error happens again, return it to the repair centre.', zone: 'output', clears: 'restart', owner: true },
  { code: '56', kind: 'fault', name: 'Battery connection open', meaning: 'Battery connection is open: the battery is not connected well or the fuse is burnt.', causes: ['Battery breaker or isolator off', 'Loose or corroded battery terminal', 'Battery fuse blown', 'Lithium battery asleep or its BMS has opened (no output)'], action: 'Check the battery breaker, fuse and every terminal; wake the lithium battery with its own power button. If the battery is connected well, the manual says return it to the repair centre.', zone: 'battery', clears: 'fix', owner: true },
  { code: '57', kind: 'fault', name: 'Control current sensor error', meaning: 'Inverter control current sensor error.', causes: ['Internal component failure'], action: 'Internal component failure: return to the repair centre.', zone: 'bus', clears: 'fix', owner: false },
  { code: '58', kind: 'fault', name: 'Output voltage too low', meaning: 'Inverter output voltage is too low (below 202 Vac).', causes: ['Load too heavy for the battery or inverter', 'Battery voltage sagging'], action: 'Reduce the connected load. If it repeats at normal load, return it to the repair centre.', zone: 'output', clears: 'fix', owner: true },
  { code: '61', kind: 'warning', name: 'Fan locked (inverter on)', meaning: 'A cooling fan is locked while the inverter is running.', causes: ['Dust, insects, a cable in the fan', 'Fan worn out'], action: 'Reduce the load and arrange a fan clean or replacement before it trips on 02.', zone: 'cooling', clears: 'auto', owner: false },
  { code: '62', kind: 'warning', name: 'Fan 2 locked (inverter on)', meaning: 'The second fan is locked while the inverter is running.', causes: ['As 61'], action: 'As 61.', zone: 'cooling', clears: 'auto', owner: false },
  { code: '63', kind: 'warning', name: 'Battery over-charged', meaning: 'The battery is over-charged.', causes: ['Charge voltage set too high', 'Wrong battery type in program 14'], action: 'Check program 14 (battery type) and, for User-defined, the voltages in 17 and 18 against the battery datasheet.', zone: 'battery', clears: 'auto', owner: true },
  { code: '64', kind: 'warning', name: 'Low battery', meaning: 'Battery voltage is at the low DC warning level.', causes: ['Battery discharging towards cut-off'], action: 'Reduce load or start charging. On a 48 V PV1800 VHM the warning comes at 44.0 V below 20 % load, 42.8 V at 20–50 %, 40.4 V at 50 % or more.', zone: 'battery', clears: 'auto', owner: true },
  { code: '67', kind: 'warning', name: 'Overload', meaning: 'The load is above the rating.', causes: ['Too much connected load'], action: 'Switch off loads now, before the timer runs out and it trips on 07.', zone: 'output', clears: 'auto', owner: true },
  { code: '70', kind: 'warning', name: 'Output power derating', meaning: 'Output power is being reduced.', causes: ['Low AC input voltage: on the PV1800 VHM output power falls from rated at 170 Vac to 50 % at 90 Vac', 'High temperature'], action: 'Check the mains voltage at the inverter and the ventilation. Reduce load.', zone: 'acin', clears: 'auto', owner: true },
  { code: '72', kind: 'warning', name: 'Solar charging stopped: battery low', meaning: 'The solar charger has stopped because the battery voltage is too low.', causes: ['Battery drained below the minimum voltage the solar charger starts at: 34 V on 48 V models, 17 V on 24 V models (PV1800 VHM)'], action: 'Charge the battery from the mains or a generator (or a separate charger) above that voltage; the sun alone cannot restart charging. Then find why it drained so far.', zone: 'pv', clears: 'auto', owner: true },
  { code: '73', kind: 'warning', name: 'Solar charging stopped: PV voltage high', meaning: 'The solar charger has stopped because the PV voltage is too high.', causes: ['Too many panels in series: the string open-circuit voltage is above the model maximum (250 V on the PV1800 VHM, 450 V on the PV1800 / PH1800 PRO, 500 V on the PV1900 EXP 8–12 kW single unit)', 'Cold clear mornings raise panel voltage'], action: 'Switch off the PV isolator and re-wire the string with fewer panels in series so the cold-morning Voc is under the maximum (worked example on this page). Repeated over-voltage can destroy the charger.', zone: 'pv', clears: 'auto', owner: false },
  { code: '74', kind: 'warning', name: 'Solar charging stopped: overload', meaning: 'The solar charger has stopped because of overload.', causes: ['Load above the rating'], action: 'Reduce the load.', zone: 'pv', clears: 'auto', owner: true },
  { code: '75', kind: 'warning', name: 'Solar charger over temperature', meaning: 'The solar charger is too hot.', causes: ['Blocked air flow, hot room'], action: 'Improve ventilation; keep the unit out of direct sun.', zone: 'cooling', clears: 'auto', owner: true },
  { code: '76', kind: 'warning', name: 'PV charger communication error', meaning: 'Internal communication with the PV charger failed.', causes: ['Internal communication fault'], action: 'Restart once; if it stays, call a technician.', zone: 'pv', clears: 'auto', owner: false },
  { code: '77', kind: 'warning', name: 'Parameter error', meaning: 'A setting conflicts with another.', causes: ['Float voltage (18) set above bulk voltage (17)', 'Program 21 (stop charging) set below program 20 (stop discharging)'], action: 'Bulk (17) must be above float (18) and program 21 above program 20. If unsure, reset to factory settings (hold MENU 6 s, select "rSt").', zone: 'settings', clears: 'auto', owner: true },
  { code: '90', kind: 'warning', name: 'Lithium battery full', meaning: 'Lithium battery full (PV1900 single unit).', causes: ['Normal when a communicating lithium battery reports full'], action: 'No action; charging resumes when the battery asks for it.', zone: 'battery', clears: 'auto', owner: true },
];

// ── Family B: EP2000 PRO ─────────────────────────────────────────────────────────
const B: MustCode[] = [
  { code: '02', kind: 'fault', name: 'Over temperature', meaning: 'Temperature of the machine is too high.', causes: ['Blocked vents, hot room'], action: 'Power off and wait some minutes, clear the air path, then restart.', zone: 'cooling', clears: 'restart', owner: true },
  { code: '03', kind: 'fault', name: 'Battery voltage too high', meaning: 'Battery voltage is too high.', causes: ['Wrong battery voltage or count', 'Absorption / float voltage set too high'], action: 'Check the battery specification and programs 17 and 18.', zone: 'battery', clears: 'fix', owner: true },
  { code: '04', kind: 'fault', name: 'Battery voltage too low', meaning: 'Battery voltage is too low.', causes: ['Battery flat or worn'], action: 'Check the battery; recharge. Shutdown voltage is program 19 (12 V model 10.0–12.0 V, default 10.5 V; 24 V model 20.0–24.0 V, default 21.0 V).', zone: 'battery', clears: 'fix', owner: true },
  { code: '05', kind: 'fault', name: 'Output short circuit', meaning: 'Output short-circuited.', causes: ['Faulty load or wiring'], action: 'The manual says return to the repair centre; first unplug all loads and check the wiring.', zone: 'output', clears: 'fix', owner: false },
  { code: '06', kind: 'fault', name: 'Output voltage high', meaning: 'Inverter output voltage is high.', causes: ['Regulation fault'], action: 'Return to the repair centre.', zone: 'output', clears: 'fix', owner: false },
  { code: '07', kind: 'fault', name: 'Overload', meaning: 'Over load.', causes: ['Too much load'], action: 'Decrease the load. Program 07 (auto restart after overload) is enabled by default on this model.', zone: 'output', clears: 'restart', owner: true },
  { code: '11', kind: 'fault', name: 'Main relay fault', meaning: 'Main relay fault.', causes: ['Relay failure'], action: 'Restart the machine. If it still does not work, return it to the repair centre.', zone: 'acin', clears: 'restart', owner: true },
  { code: '41', kind: 'fault', name: 'Input voltage too low', meaning: 'Input voltage is too low.', causes: ['Low mains or generator voltage'], action: 'Check the input power.', zone: 'acin', clears: 'auto', owner: true },
  { code: '42', kind: 'fault', name: 'Input voltage too high', meaning: 'Input voltage is too high.', causes: ['High mains or generator voltage'], action: 'Check the input power.', zone: 'acin', clears: 'auto', owner: true },
  { code: '43', kind: 'fault', name: 'Input frequency too low', meaning: 'Input frequency is too low.', causes: ['Generator running slow'], action: 'Check the input power.', zone: 'acin', clears: 'auto', owner: true },
  { code: '44', kind: 'fault', name: 'Input frequency too high', meaning: 'Input frequency is too high.', causes: ['Generator running fast'], action: 'Check the input power.', zone: 'acin', clears: 'auto', owner: true },
  { code: '45', kind: 'fault', name: 'AVR fault', meaning: 'AVR (voltage regulator) fault.', causes: ['Internal regulator fault'], action: 'Restart the machine. If it still does not work, return it to the repair centre.', zone: 'acin', clears: 'restart', owner: true },
  { code: '51', kind: 'fault', name: 'Over current', meaning: 'Over current (output short circuit).', causes: ['Surge or short on the output'], action: 'Check the wiring and remove the abnormal load.', zone: 'output', clears: 'fix', owner: true },
  { code: '58', kind: 'fault', name: 'Output voltage too low', meaning: 'Inverter output voltage is low.', causes: ['Too much load'], action: 'Decrease the load.', zone: 'output', clears: 'fix', owner: true },
  { code: '77', kind: 'fault', name: 'Parameter error', meaning: 'Parameter error.', causes: ['Absorption voltage (17) not higher than float voltage (18)'], action: 'Make sure the absorption charge voltage is higher than the float charge voltage.', zone: 'settings', clears: 'fix', owner: true },
];

// ── Family C: PV3300 TLV / EP3000 PLUS (low-frequency transformer) ───────────────
const C: MustCode[] = [
  { code: '01', kind: 'fault', name: 'Fan fault', meaning: 'Fan stopped running.', causes: ['Blocked or failed fan'], action: 'Check the fan.', zone: 'cooling', clears: 'restart', owner: false },
  { code: '02', kind: 'fault', name: 'Over temperature', meaning: 'Battery temperature sensor above 65 °C (recovers below 60 °C) or inverter above 90 °C (recovers below 85 °C), each for 1 minute.', causes: ['Hot battery room', 'Blocked air flow'], action: 'Power off and wait some minutes; ventilate, then restart.', zone: 'cooling', clears: 'restart', owner: true },
  { code: '03', kind: 'fault', name: 'DC voltage too high', meaning: 'Battery above the charge voltage + 1 V per 12 V for 30 s.', causes: ['Wrong battery count or voltage', 'Charge voltage too high'], action: 'Check the battery specification and settings.', zone: 'battery', clears: 'restart', owner: true },
  { code: '04', kind: 'fault', name: 'DC voltage too low', meaning: 'Battery below the cut-off voltage (low-voltage alarm comes first, at cut-off + 0.5 V per 12 V).', causes: ['Battery flat or worn'], action: 'Check the battery; recharge.', zone: 'battery', clears: 'restart', owner: true },
  { code: '05', kind: 'fault', name: 'Output short circuit', meaning: 'Output short circuit in battery mode.', causes: ['Faulty load or wiring'], action: 'Remove the load and restart.', zone: 'output', clears: 'restart', owner: true },
  { code: '06', kind: 'fault', name: 'Output over voltage', meaning: 'Output above 135 V / 270 V (110 V / 230 V models) for 500 ms.', causes: ['Regulation fault'], action: 'Return to the repair centre.', zone: 'output', clears: 'fix', owner: false },
  { code: '07', kind: 'fault', name: 'Output overload', meaning: 'Overload: 100–110 % for 5 minutes, 110–125 % for 60 s, or above 125 % for 10 s, then output cut.', causes: ['Too much load'], action: 'Decrease the load, then restart.', zone: 'output', clears: 'restart', owner: true },
  { code: '51', kind: 'fault', name: 'Output over current', meaning: 'Inverter output current above 40 A (1–3 kW) or 80 A (4–6 kW) for 200 ms.', causes: ['Surge or short circuit'], action: 'Check the wiring and remove the abnormal load.', zone: 'output', clears: 'restart', owner: true },
  { code: '56', kind: 'fault', name: 'BMS communication failure', meaning: 'Communication with the lithium battery BMS failed (on these models 56 is NOT "battery open").', causes: ['Communication cable not connected', 'Poor contact in the cable'], action: 'Check and re-seat the BMS cable at both ends.', zone: 'settings', clears: 'restart', owner: true },
  { code: '58', kind: 'fault', name: 'Output low voltage', meaning: 'Output below 85 V / 170 V for 500 ms in battery mode.', causes: ['Too much load'], action: 'Decrease the load.', zone: 'output', clears: 'restart', owner: true },
  { code: '80', kind: 'warning', name: 'MPPT hardware protection', meaning: 'Solar charger hardware protection.', causes: ['Solar charger fault'], action: 'Return to the repair centre.', zone: 'pv', clears: 'fix', owner: false },
  { code: '81', kind: 'warning', name: 'MPPT over current', meaning: 'Solar charger over current.', causes: ['Solar charger fault'], action: 'Return to the repair centre.', zone: 'pv', clears: 'fix', owner: false },
  { code: '82', kind: 'warning', name: 'MPPT current sensor error', meaning: 'Solar charger current sensor error.', causes: ['Measuring circuit fault'], action: 'Return to the repair centre.', zone: 'pv', clears: 'fix', owner: false },
  { code: '83', kind: 'warning', name: 'MPPT over temperature', meaning: 'Solar charger over temperature.', causes: ['Hot room, blocked air flow'], action: 'Solar charging will stop soon; ventilate.', zone: 'cooling', clears: 'auto', owner: true },
  { code: '84', kind: 'warning', name: 'PV voltage too high', meaning: 'PV voltage too high.', causes: ['Too many panels in series'], action: 'Check the PV string; fewer panels in series.', zone: 'pv', clears: 'auto', owner: false },
  { code: '85', kind: 'warning', name: 'PV voltage too low', meaning: 'PV voltage too low.', causes: ['Too few panels in series, shading, night'], action: 'Check the PV string.', zone: 'pv', clears: 'auto', owner: true },
  { code: '86', kind: 'warning', name: 'Battery voltage too high (MPPT)', meaning: 'Battery voltage too high for the solar charger.', causes: ['Wrong battery or settings'], action: 'Check the battery.', zone: 'battery', clears: 'auto', owner: true },
  { code: '87', kind: 'warning', name: 'Battery voltage too low (MPPT)', meaning: 'Battery voltage too low for the solar charger.', causes: ['Flat battery'], action: 'Check the battery.', zone: 'battery', clears: 'auto', owner: true },
  { code: '88', kind: 'warning', name: 'MPPT current uncontrollable', meaning: 'Solar charger current is uncontrollable.', causes: ['Solar charger fault'], action: 'Return to the repair centre.', zone: 'pv', clears: 'fix', owner: false },
  { code: '89', kind: 'warning', name: 'MPPT parameter error', meaning: 'Solar charger parameter error.', causes: ['Setting conflict or fault'], action: 'Return to the repair centre.', zone: 'settings', clears: 'fix', owner: false },
  { code: '90', kind: 'warning', name: 'MPPT controller fan', meaning: 'Solar charger fan fault (on these models 90 is NOT "lithium full").', causes: ['Blocked or failed fan'], action: 'Check the solar charger fan.', zone: 'cooling', clears: 'auto', owner: false },
];

export const MUST_FAMILIES: MustFamily[] = [
  { id: 'a', title: 'PV18, PV1800, PH1800, PV1900 and EP18 series', models: 'PV18 VPK / VPM / VPM II, PV1800 VHM / PRO, PV18 PREM / ECO / HP, PH1800 PRO, PH18 VHM, PV1900 / PH1900 EXP, EP18 (high-frequency hybrid and off-grid inverters with a built-in solar charger)', manuals: 'PV18 1012 VPK (VPM) T1.1, PV1800 2–5.5 kW VHM T1.2, PH1800 3–5.2 kW PRO T1.7, PV1900 8–11 kW EXP T1.0 and EP18-5048 user manuals: Fault Reference Code, Warning Indicator, Trouble Shooting and Specifications', codes: A },
  { id: 'b', title: 'EP2000 PRO series', models: 'EP2000 PRO / EP2100 PRO (inverter/charger without a solar charger, 12 V and 24 V)', manuals: 'EP2000 PRO user manual T1.4: Fault Reference Code and Trouble Shooting', codes: B },
  { id: 'c', title: 'PV3300 TLV and EP3000 PLUS series', models: 'PV3300 TLV, PV3000 / PV3500 type low-frequency (transformer) inverters with MPPT, EP3000 PLUS', manuals: 'PV3300 TLV 1–6 kW T1.4 and EP3000 PLUS LV2 1–6 kW T1.3 user manuals: LCD display instruction, MPPT controller warning, Trouble shooting', codes: C },
];

export const MUST_TOTAL_CODES = MUST_FAMILIES.reduce((n, f) => n + f.codes.length, 0);

// ── Settings that cause or cure faults (Family A, PV1800 VHM manual, LCD Setting) ──
export interface MustSetting { program: string; name: string; options: string; faults: string }
export const MUST_SETTINGS: MustSetting[] = [
  { program: '01', name: 'Output source priority', options: 'SUb (default), SbU, SOL, UtI', faults: 'Wrong priority drains the battery overnight (04/64) or never uses the sun.' },
  { program: '02', name: 'AC input voltage range', options: 'APL 90–280 Vac (default), UPS 170–280 Vac, GEN (generator), VDE 184–253 Vac', faults: 'UPS or VDE on a weak supply makes it drop to battery (green LED flashing); use GEN on a generator.' },
  { program: '03', name: 'Output voltage', options: '220–240 Vac', faults: '' },
  { program: '04', name: 'Output frequency', options: '50 Hz (default), 60 Hz', faults: 'Kenya is 50 Hz.' },
  { program: '05', name: 'Solar supply priority', options: 'bLU (default), LbU', faults: '' },
  { program: '06', name: 'Overload bypass', options: 'bYd disable, bYE enable (default)', faults: 'Enabled: an overload in battery mode moves the load to mains instead of tripping.' },
  { program: '07', name: 'Auto restart after overload', options: 'LtD disable (default), LtE enable', faults: 'Default: after 07 the output stays OFF until you restart.' },
  { program: '08', name: 'Auto restart after over temperature', options: 'ttD disable (default), ttE enable', faults: 'Default: after 02 the output stays OFF until you restart.' },
  { program: '10', name: 'Charger source priority', options: 'CSO solar first, SNU solar and utility (default), OSO only solar', faults: 'OSO with poor sun leaves the battery low (04/64/72).' },
  { program: '11', name: 'Maximum charging current', options: '1–120 A (default 60 A) or 1–140 A (default 80 A) by model', faults: 'Set it to what the battery datasheet allows; too high overheats batteries.' },
  { program: '13', name: 'Maximum utility charging current', options: '1–60 A (default 30 A)', faults: 'High values with heavy load can trip on 26.' },
  { program: '14', name: 'Battery type', options: 'AGM (default), FLd flooded, GEL, LEA lead, LI lithium, USE user-defined', faults: 'Wrong type over- or under-charges (03/63/04). LI needs BMS communication; the battery icon flashes if it fails.' },
  { program: '17', name: 'Bulk (C.V) charging voltage', options: '24 V: 24.0–29.2 V (default 28.2 V); 48 V: 48.0–58.4 V (default 56.4 V)', faults: 'Must be above 18, or 77 appears. Only adjustable on USE.' },
  { program: '18', name: 'Floating charging voltage', options: '24 V: 24.0–29.2 V (default 27.0 V); 48 V: 48.0–58.4 V (default 54.0 V)', faults: 'Must be below 17, or 77 appears.' },
  { program: '19', name: 'Low DC cut-off voltage or SOC', options: '24 V: 20.0–24.0 V (default 20.4 V); 48 V: 40.0–48.0 V (default 40.8 V); SOC 0–90 % (default 10 %)', faults: 'Too high: the unit cuts off early on 04. Fixed at this value regardless of load when set.' },
  { program: '20', name: 'Battery stop discharging voltage when grid is available', options: '24 V: 22.0–29.0 V (default 23.0 V); 48 V: 44.0–58.0 V (default 46.0 V)', faults: 'Must be below 21, or 77 appears.' },
  { program: '21', name: 'Battery stop charging voltage when grid is available', options: '24 V: 22.0–29.0 V (default 27.0 V); 48 V: 44.0–58.0 V (default 54.0 V)', faults: '' },
  { program: '24', name: 'Alarm (buzzer)', options: 'bON (default), bOF', faults: 'Silencing the buzzer does not clear the fault.' },
  { program: '27', name: 'Record fault code', options: 'Record enable (default), record disable', faults: 'Keep enabled: the history helps diagnosis and warranty.' },
  { program: '29', name: 'Power saving mode', options: 'SdS disable (default), SEN enable', faults: 'Enabled: output switches off when the load is very low — looks like a fault but is not.' },
  { program: '37', name: 'BMS control method', options: 'VOL voltage (default), SOC percent', faults: '' },
  { program: '38', name: 'Battery stop discharging % (SOC)', options: '5–95 % (default 20 %)', faults: '' },
  { program: '39', name: 'Battery stop charging % (SOC)', options: '10–100 % (default 95 %)', faults: '' },
  { program: '40', name: 'BMS communication', options: 'IdP (default): keep charging/discharging if BMS link fails; Uni: stop', faults: '' },
  { program: '41', name: 'Lithium battery protocol', options: '0–31; 0 = MUST lithium; restart after changing', faults: 'Wrong protocol: battery icon flashes, no SOC, may stop on 56 or 04.' },
];

// ── Limits used by the simulator and worked examples (PV1800 VHM 3–5.5 kW 48 V unless named) ──
export const VHM48 = {
  ratedW: 5500,
  overload: { s110to150: 10, s150plus: 5 },
  surgeFactor: 2, surgeSeconds: 5,
  lowDcWarning: { under20: 44.0, from20to50: 42.8, from50: 40.4 },
  lowDcCutoff: { under20: 42.0, from20to50: 40.8, from50: 38.4 },
  highDcCutoff: 60, highDcRecovery: 58,
  pvVocMax: 250, mpptMin: 60, mpptMax: 200, pvChargeMinBattery: 34,
  acApl: { low: 90, high: 280 }, acUps: { low: 170, high: 280 },
  freqLow: 40, freqHigh: 65,
  derate: { fullAtV: 170, halfAtV: 90 },
  internalTripC: 90,
} as const;

export const PV_VOC_MAX: { model: string; voc: number }[] = [
  { model: 'PV1800 VHM 2–5.5 kW', voc: 250 },
  { model: 'PV1800 PRO / PH1800 PRO 3–5.2 kW', voc: 450 },
  { model: 'PV1900 EXP 8–12 kW (single unit)', voc: 500 },
];

/** Cold-morning string Voc: n × Voc_stc × [1 + β (T − 25)], β in 1/°C (negative). */
export function stringVoc(n: number, vocStc: number, beta: number, tC: number): number {
  return +(n * vocStc * (1 + beta * (tC - 25))).toFixed(1);
}

/** PV1800 VHM low-DC thresholds by load fraction. */
export function lowDc(loadFrac: number): { warning: number; cutoff: number } {
  const k = loadFrac < 0.2 ? 'under20' : loadFrac < 0.5 ? 'from20to50' : 'from50';
  return { warning: VHM48.lowDcWarning[k], cutoff: VHM48.lowDcCutoff[k] };
}

/** Output power available on low AC input (PV1800 VHM derating curve: 50 % at 90 V, rated from 170 V). */
export function deratedPct(acV: number): number {
  if (acV >= VHM48.derate.fullAtV) return 100;
  if (acV < VHM48.derate.halfAtV) return 0;
  return +(50 + (50 * (acV - VHM48.derate.halfAtV)) / (VHM48.derate.fullAtV - VHM48.derate.halfAtV)).toFixed(1);
}

export interface SimInput { battV: number; loadPct: number; pvVoc: number; acV: number; acHz: number; tempC: number; acRange: 'APL' | 'UPS' }
export interface SimResult { codes: string[]; state: 'line' | 'battery' | 'fault'; notes: string[] }

/** What a 48 V PV1800 VHM shows for the given conditions, from the manual's limits. Faults win over warnings. */
export function simulateVhm(s: SimInput): SimResult {
  const codes: string[] = [];
  const notes: string[] = [];
  const range = s.acRange === 'APL' ? VHM48.acApl : VHM48.acUps;
  const acOk = s.acV >= range.low && s.acV <= range.high && s.acHz >= VHM48.freqLow && s.acHz <= VHM48.freqHigh;
  const lf = s.loadPct / 100;
  const dc = lowDc(lf);
  let fault = false;
  if (s.tempC > VHM48.internalTripC) { codes.push('02'); fault = true; notes.push(`Internal component above ${VHM48.internalTripC} °C: fault 02, output off until restart (program 08 default).`); }
  if (s.battV >= VHM48.highDcCutoff) { codes.push('03'); fault = true; notes.push(`Battery ${s.battV} V is at or above the ${VHM48.highDcCutoff} V high DC cut-off: fault 03.`); }
  if (!acOk && s.battV <= dc.cutoff) { codes.push('04'); fault = true; notes.push(`On battery at ${s.loadPct} % load the cut-off is ${dc.cutoff} V: fault 04.`); }
  if (s.loadPct >= 110) {
    const t = s.loadPct >= 150 ? VHM48.overload.s150plus : VHM48.overload.s110to150;
    if (!acOk) { codes.push('07'); fault = true; notes.push(`${s.loadPct} % load on battery: overload trips after ${t} s (fault 07).`); }
    else notes.push(`${s.loadPct} % load with mains present: overload bypass (program 06, enabled by default) carries it on mains; on battery it would trip after ${t} s.`);
  }
  if (!fault) {
    if (s.loadPct > 100) codes.push('67');
    if (!acOk && s.battV <= dc.warning) { codes.push('64'); notes.push(`Low DC warning at ${dc.warning} V for this load.`); }
    if (s.pvVoc > VHM48.pvVocMax) { codes.push('73'); notes.push(`PV ${s.pvVoc} V is above the ${VHM48.pvVocMax} V maximum: solar charging stops (73). Switch the PV isolator off.`); }
    else if (s.pvVoc > 0 && s.battV < VHM48.pvChargeMinBattery) { codes.push('72'); notes.push(`Battery below ${VHM48.pvChargeMinBattery} V: the solar charger will not start (72). Charge from mains or a generator first.`); }
    if (acOk && s.acV < VHM48.derate.fullAtV) { codes.push('70'); notes.push(`AC input ${s.acV} V: output derated to about ${deratedPct(s.acV)} % (70).`); }
  }
  if (!acOk && s.acV > 0) notes.push(`Mains ${s.acV} V / ${s.acHz} Hz is outside the ${s.acRange} window (${range.low}–${range.high} Vac, ${VHM48.freqLow}–${VHM48.freqHigh} Hz): the unit runs on battery and the green LED flashes.`);
  const state: SimResult['state'] = fault ? 'fault' : acOk ? 'line' : 'battery';
  return { codes, state, notes };
}
