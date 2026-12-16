// ═══════════════════════════════════════════════════════════════════════════════
// Solar inverter fault-code reference (2026-12-16, owner: "the upgrade should help in reading and
// erasing fault codes, their meaning and how to go about them").
//
// Every code below was read from the manufacturer's own document named in `manual` (copies kept in
// EmersonEIMS-proposals/fault-code-research-2026-12-16/raw). Meanings follow the manual; the
// "what to do" lines are our own wording of the manual's corrective steps. `clears` is how the code
// goes away, taken from the manual where it says so (e.g. Victron "Recovery", Huawei "automatically
// recovers", Fronius "confirm the status"):
//   auto    - the inverter clears it by itself once the condition is gone (grid back in range, cooled down)
//   restart - a full power-down and restart clears it (the manual's restart steps are in `howToClear`)
//   fix     - the cause must be found and fixed first; restarting without the fix brings the code back
// Codes differ by model and firmware even within one make: the tables name the exact manual used.
// ═══════════════════════════════════════════════════════════════════════════════

export type FaultFamily = 'grid' | 'pv' | 'insulation' | 'battery' | 'load' | 'temperature' | 'internal' | 'comms' | 'parallel';
export type Clears = 'auto' | 'restart' | 'fix';

export interface RefCode {
  code: string;
  name: string;
  meaning: string;
  action: string;
  family: FaultFamily;
  clears: Clears;
}

export interface BrandReference {
  id: string;
  brand: string;
  models: string;
  manual: string;
  howToRead: string[];
  howToClear: string[];
  codes: RefCode[];
}

export const FAMILY_LABEL: Record<FaultFamily, string> = {
  grid: 'Grid / utility',
  pv: 'PV array (DC input)',
  insulation: 'Insulation & earth leakage',
  battery: 'Battery & BMS',
  load: 'Output & overload',
  temperature: 'Temperature & fans',
  internal: 'Internal hardware',
  comms: 'Communication & settings',
  parallel: 'Parallel systems',
};

export const CLEARS_LABEL: Record<Clears, string> = {
  auto: 'Clears itself',
  restart: 'Restart clears it',
  fix: 'Fix the cause first',
};

const ISOLATE = 'Switch off the PV (DC) isolator, the battery breaker and the AC breaker, then wait 5 minutes before touching any terminal.';

export const BRAND_REFERENCES: BrandReference[] = [
  {
    id: 'deye',
    brand: 'Deye',
    models: 'Deye single-phase hybrid inverters (SUN-…-SG01LP1 family)',
    manual: 'Deye Hybrid Inverter SUN-7.6K/8K-SG01LP1 user manual (instructions_sun-7.6-8k-sg01lp1-au_240611), section 7 "Fault information and processing", Chart 7-1',
    howToRead: [
      'Active faults show as "F" plus a number on the main LCD screen.',
      'Past faults: open the Device Info page (tap the inverter icon / system setup → Device Info); it lists the inverter ID, firmware versions and the alarm codes with the time each occurred.',
      'With a Wi-Fi/GPRS logger fitted, the same alarms appear in the monitoring app.',
    ],
    howToClear: [
      'Grid faults (F35, F42, F47, F48) clear by themselves when the grid returns to range.',
      'For other faults the manual says: if the fault is still there after restarting, contact the dealer. To restart, switch off the AC breaker, the battery breaker and the PV isolator (the manual requires AC and DC to be disconnected separately and a 5-minute wait for the inverter to discharge), then switch them back on and power the inverter on.',
      'F58 (BMS communication) will keep stopping the inverter while "BMS_Err-Stop" is enabled on the LCD; fix the cable or protocol rather than disabling the protection.',
    ],
    codes: [
      { code: 'F08', name: 'GFDI relay failure', meaning: 'The earth-fault (GFDI) relay check failed.', action: 'In split-phase or three-phase systems the backup-load port N must be bonded to earth. Check the N–PE link, then restart.', family: 'insulation', clears: 'fix' },
      { code: 'F13', name: 'Working mode change', meaning: 'Grid type/frequency or battery mode was changed.', action: 'Usually disappears by itself; if not, power the inverter off and on.', family: 'comms', clears: 'auto' },
      { code: 'F18', name: 'AC over-current (hardware)', meaning: 'AC-side over-current.', action: 'Check the backup and on-grid load power is within rating; restart. If it repeats, call a technician.', family: 'load', clears: 'restart' },
      { code: 'F20', name: 'DC over-current (hardware)', meaning: 'DC-side over-current.', action: `${ISOLATE} Check PV and battery connections, then restart.`, family: 'pv', clears: 'restart' },
      { code: 'F22', name: 'Emergency stop fault', meaning: 'Emergency-stop circuit fault.', action: 'Contact your installer.', family: 'internal', clears: 'fix' },
      { code: 'F23', name: 'Leakage current (transient)', meaning: 'Earth leakage current exceeded the limit.', action: 'Check the PV-side earth (PE) connection and cables for damage; restart.', family: 'insulation', clears: 'fix' },
      { code: 'F24', name: 'DC insulation impedance failure', meaning: 'PV insulation resistance to earth is too low.', action: 'Check PV connectors and cables for water ingress or damage; check the inverter PE connection.', family: 'insulation', clears: 'fix' },
      { code: 'F26', name: 'DC busbar unbalanced', meaning: 'Internal DC bus imbalance.', action: 'Wait and check; in split-phase systems a large L1/L2 load difference causes it.', family: 'internal', clears: 'auto' },
      { code: 'F29', name: 'Parallel CAN bus fault', meaning: 'Parallel communication lost.', action: 'Check the parallel cable and address settings; normal for a short time during parallel start-up.', family: 'parallel', clears: 'auto' },
      { code: 'F34', name: 'AC over-current', meaning: 'Backup load too high.', action: 'Reduce the backup load to within rating.', family: 'load', clears: 'auto' },
      { code: 'F35', name: 'No AC grid', meaning: 'No utility supply detected.', action: 'Confirm the grid is present and the AC breaker is on.', family: 'grid', clears: 'auto' },
      { code: 'F41', name: 'Parallel system stop', meaning: 'Another inverter in the parallel set is off.', action: 'Check every inverter in the parallel set is switched on.', family: 'parallel', clears: 'auto' },
      { code: 'F42', name: 'AC line low voltage', meaning: 'Grid voltage below range.', action: 'Measure the grid voltage; it clears when the grid is back in range.', family: 'grid', clears: 'auto' },
      { code: 'F47', name: 'AC over-frequency', meaning: 'Grid frequency above range.', action: 'Check grid or generator frequency.', family: 'grid', clears: 'auto' },
      { code: 'F48', name: 'AC under-frequency', meaning: 'Grid frequency below range.', action: 'Check grid or generator frequency (a loaded generator often runs slow).', family: 'grid', clears: 'auto' },
      { code: 'F56', name: 'DC busbar voltage too low', meaning: 'Battery voltage low.', action: 'Check battery voltage and state of charge; recharge.', family: 'battery', clears: 'auto' },
      { code: 'F58', name: 'BMS communication fault', meaning: 'Lost communication with the lithium battery BMS while BMS_Err-Stop is active.', action: 'Check the BMS cable, the port used and the battery protocol setting.', family: 'battery', clears: 'fix' },
      { code: 'F63', name: 'Arc fault', meaning: 'DC arc detected (AFCI, US-market function).', action: `${ISOLATE} Check PV connectors, then clear the fault.`, family: 'pv', clears: 'fix' },
      { code: 'F64', name: 'Heat-sink over-temperature', meaning: 'Heat sink too hot.', action: 'Improve ventilation; keep the inverter out of direct sun.', family: 'temperature', clears: 'auto' },
    ],
  },
  {
    id: 'growatt-spf',
    brand: 'Growatt',
    models: 'Growatt SPF 3500 ES / SPF 5000 ES off-grid inverters',
    manual: 'Growatt SPF 3500-5000 ES user manual (EN, 2021-09), "Fault Reference Code", "Warning Indicator" and "Trouble Shooting"',
    howToRead: [
      'Fault: the red LED is on steadily, the buzzer sounds continuously and the LCD shows the fault code with the fault icon.',
      'Warning: the red LED flashes, the buzzer beeps (for most warnings once a second) and the LCD shows the warning code; the inverter keeps running.',
      'Warning 07 (overload) beeps every 0.5 s; warning 01 (fan locked) beeps 3 times a second.',
    ],
    howToClear: [
      'Warnings clear when the condition goes away (load reduced, battery recharged, BMS reconnected).',
      'Faults latch. The manual\'s restart: disconnect all power sources (PV, mains and battery); after the LCD goes dark, reconnect the battery only and switch the unit on; then reconnect PV and mains.',
      'If the same fault returns after the restart, the manual says to return the unit for repair (codes 09, 51, 52, 53, 57 are internal failures).',
    ],
    codes: [
      { code: '01', name: 'Fan locked', meaning: 'A cooling fan has stopped.', action: 'Check the fans turn freely; replace the fan.', family: 'temperature', clears: 'fix' },
      { code: '02', name: 'Over temperature', meaning: 'Internal component above about 100 °C.', action: 'Clear blocked air flow, lower the room temperature, check the thermistor plug.', family: 'temperature', clears: 'restart' },
      { code: '03', name: 'Battery voltage too high', meaning: 'Battery over-charged or too many cells.', action: 'Check battery type and number match the inverter; restart. Repeats: repair.', family: 'battery', clears: 'restart' },
      { code: '04', name: 'Battery voltage too low', meaning: 'Battery voltage or SOC too low.', action: 'Measure battery voltage at the inverter; recharge.', family: 'battery', clears: 'auto' },
      { code: '05', name: 'Output short circuit', meaning: 'Short on the AC output.', action: 'Check output wiring; remove the faulty load.', family: 'load', clears: 'fix' },
      { code: '06', name: 'Output voltage too high', meaning: 'Inverter output above 280 V AC.', action: 'Reduce load; restart. Repeats: repair.', family: 'load', clears: 'restart' },
      { code: '07', name: 'Overload time-out', meaning: 'More than 110% load for too long.', action: 'Switch off some equipment.', family: 'load', clears: 'restart' },
      { code: '08', name: 'Bus voltage too high', meaning: 'Internal DC bus over-voltage.', action: 'With a lithium battery and no BMS link, check programs 19 and 21 are not set too high; restart.', family: 'internal', clears: 'restart' },
      { code: '09', name: 'Bus soft start failed', meaning: 'Internal component failure.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '51', name: 'Over-current or surge', meaning: 'Output over-current or surge.', action: 'Restart; if it returns, repair.', family: 'load', clears: 'restart' },
      { code: '52', name: 'Bus voltage too low', meaning: 'Internal DC bus under-voltage.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '53', name: 'Inverter soft start failed', meaning: 'Internal component failure.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '55', name: 'DC voltage on AC output', meaning: 'Over DC voltage in the AC output.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '56', name: 'Battery connection open', meaning: 'Battery not connected well or its fuse has blown.', action: 'Check battery cables, lugs and fuse; restart.', family: 'battery', clears: 'fix' },
      { code: '57', name: 'Current sensor failed', meaning: 'Internal component failure.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '58', name: 'Output voltage too low', meaning: 'Inverter output below 80 V AC.', action: 'Reduce load; restart. Repeats: repair.', family: 'load', clears: 'restart' },
      { code: '60', name: 'Negative power fault', meaning: 'Power flowing back into the output (parallel set).', action: 'Check AC output is not wired to grid input; program 8 equal on all units; current-sharing and neutral links.', family: 'parallel', clears: 'fix' },
      { code: '61', name: 'PV voltage too high', meaning: 'PV input above the inverter maximum.', action: 'Check string open-circuit voltage; remove modules from the string if needed.', family: 'pv', clears: 'fix' },
      { code: '62', name: 'Internal communication error', meaning: 'Internal boards not talking.', action: 'Restart; if it returns, repair.', family: 'internal', clears: 'restart' },
      { code: '80', name: 'CAN fault', meaning: 'Parallel communication fault.', action: 'Check parallel cables and program 23.', family: 'parallel', clears: 'fix' },
      { code: '81', name: 'Host loss', meaning: 'Parallel master lost.', action: 'Check parallel cables and program 23.', family: 'parallel', clears: 'fix' },
      { code: 'W04', name: 'Low battery (warning)', meaning: 'Battery low; beeps once a second.', action: 'Recharge; check SOC for lithium.', family: 'battery', clears: 'auto' },
      { code: 'W10', name: 'Output power derating (warning)', meaning: 'The inverter is reducing its output; beeps twice every 3 s.', action: 'Reduce load and check ventilation around the unit.', family: 'load', clears: 'auto' },
      { code: 'W13', name: 'Charger stopped: PV voltage high (warning)', meaning: 'Solar charging stopped because PV voltage is too high.', action: 'Check string Voc.', family: 'pv', clears: 'auto' },
      { code: 'W20', name: 'BMS communication error (warning)', meaning: 'Lithium battery cannot talk to the inverter.', action: 'Check the cable and that the BMS protocol setting matches the battery.', family: 'battery', clears: 'fix' },
      { code: 'W21', name: 'PV power insufficient (warning)', meaning: 'Not enough PV power.', action: 'Normal in low sun; check for shade or dirty modules.', family: 'pv', clears: 'auto' },
    ],
  },
  {
    id: 'victron',
    brand: 'Victron Energy',
    models: 'MultiPlus / Quattro (VE.Bus errors) and SmartSolar / BlueSolar MPPT charge controllers (Err codes)',
    manual: 'Victron Energy "VE.Bus Error Codes" and "MPPT Solar Charger Error Codes" pages (Victron documentation), with each code\'s "Recovery" note',
    howToRead: [
      'MultiPlus / Quattro: a VE.Bus error is present when the "inverter on" LED flashes; the LED pattern gives the code (Victron\'s Toolkit app decodes it). A GX device or the VRM portal shows the error number in words.',
      'MPPT controllers: the number shows as "Err" plus a number in the VictronConnect app, on a MPPT Control display or on a GX device.',
    ],
    howToClear: [
      'Many Victron errors auto-reset once the cause is gone (Victron marks these "auto-restart").',
      'Others stay off until restarted: switch all equipment off and on again (VE.Bus Error 26). For MPPT over-current that does not reset, disconnect the controller from all power sources, wait 3 minutes and power up again.',
      'Update firmware on all units first when the manual says so (VE.Bus errors 6, 15, 25; MPPT Err 38/39).',
    ],
    codes: [
      { code: 'VE.Bus 1', name: 'Phase switched off', meaning: 'This unit stopped because another phase in the system switched off (often low battery, overload or temperature on that phase).', action: 'Read the LEDs on the unit that shut down first and fix that cause.', family: 'parallel', clears: 'fix' },
      { code: 'VE.Bus 3', name: 'Devices missing', meaning: 'Not all expected units were found on VE.Bus.', action: 'Check VE.Bus cables; often follows Error 1.', family: 'parallel', clears: 'fix' },
      { code: 'VE.Bus 5', name: 'Overvoltage on AC out', meaning: 'AC wiring of a slave unit not connected properly.', action: 'Check the AC wiring. Recovery: auto-restart once gone.', family: 'load', clears: 'auto' },
      { code: 'VE.Bus 8', name: 'Ground relay test failed', meaning: 'Self-test of the internal ground (earth) relay failed.', action: 'Check earth and neutral wiring; read the detailed report on the GX device.', family: 'insulation', clears: 'fix' },
      { code: 'VE.Bus 11', name: 'Relay test fault', meaning: 'Automatic relay self-test failed; usually installation or wiring, sometimes a hardware fault.', action: 'Check the installation wiring; with a grid code set, line and neutral must not be swapped. The GX device shows which test step failed.', family: 'internal', clears: 'fix' },
      { code: 'VE.Bus 17', name: 'Phase master missing', meaning: 'Slaves lost communication with the phase master.', action: 'Check VE.Bus cables and that the master is on.', family: 'parallel', clears: 'fix' },
      { code: 'VE.Bus 24', name: 'Switch-over protection', meaning: 'Current through the back-feed relay when it should be open.', action: 'Reduce load at switch-over; check generator voltage does not sag slowly.', family: 'load', clears: 'fix' },
      { code: 'VE.Bus 25', name: 'Incompatible configuration', meaning: 'Firmware or compatibility IDs differ between units.', action: 'Use the same firmware on all units; check compatibility IDs on the labels.', family: 'comms', clears: 'fix' },
      { code: 'VE.Bus 26', name: 'Internal error', meaning: 'Internal error.', action: 'Switch all equipment off and on; contact Victron if it persists.', family: 'internal', clears: 'restart' },
      { code: 'Err 2', name: 'Battery voltage too high', meaning: 'Battery voltage above limit (other chargers, or battery voltage set lower than the battery).', action: 'Check system voltage setting and other chargers. Auto-resets when voltage drops.', family: 'battery', clears: 'auto' },
      { code: 'Err 17', name: 'Controller overheated', meaning: 'Overheated despite reduced current.', action: 'Check ambient temperature and heat-sink clearance. Auto-resets after cooling.', family: 'temperature', clears: 'auto' },
      { code: 'Err 18', name: 'Controller over-current', meaning: 'Over-current at the battery terminals (e.g. a very large load switched).', action: 'Auto-resets; if not, disconnect all sources, wait 3 minutes, power up.', family: 'load', clears: 'restart' },
      { code: 'Err 33', name: 'PV over-voltage', meaning: 'PV voltage above the controller limit.', action: 'Re-check string Voc against the controller rating; re-arrange panels. Auto-resets when PV voltage drops.', family: 'pv', clears: 'fix' },
      { code: 'Err 34', name: 'PV over-current', meaning: 'PV current above the rated limit.', action: 'Disconnect all sources, wait 3 minutes, power up; if it stays, the controller is probably faulty.', family: 'pv', clears: 'restart' },
      { code: 'Err 38/39', name: 'PV input shutdown', meaning: 'PV input shorted internally to protect the battery from over-charge.', action: 'Update firmware first, then check battery settings.', family: 'battery', clears: 'fix' },
      { code: 'Err 41', name: 'PV isolation failure', meaning: 'PV panel isolation resistance too low.', action: 'Check PV cabling and panel insulation.', family: 'insulation', clears: 'fix' },
      { code: 'Err 67', name: 'BMS connection lost', meaning: 'Controller set for BMS control receives no BMS messages; it drops to base voltage.', action: 'Check the BMS link; appears in the morning and clears at night if permanent.', family: 'battery', clears: 'fix' },
    ],
  },
  {
    id: 'huawei',
    brand: 'Huawei',
    models: 'Huawei SUN2000-(2KTL-6KTL)-L1 residential inverters',
    manual: 'Huawei SUN2000-(2KTL-6KTL)-L1 user manual, Issue 04 (2021-04-01), Table 8-2 "Common alarms and troubleshooting measures"',
    howToRead: [
      'The inverter has LED indicators only; the alarm name, alarm ID and cause ID are read in the FusionSolar app (local commissioning screen or the cloud account).',
      'Write down the alarm ID and the cause ID: the same alarm ID has several causes (e.g. 2001 cause 1 = PV1, cause 2 = PV2).',
    ],
    howToClear: [
      'Grid alarms (2032–2038) and output alarms (2039, 2040) recover automatically when conditions return to normal.',
      'For device-level alarms the manual\'s reset: turn off the AC output switch and the DC input switch, wait 5 minutes, then turn them on again. With a battery: send a shutdown command in the app, turn off AC, DC and battery switches, and after 5 minutes switch on the battery, AC and DC in that order.',
      'Protection thresholds (grid voltage, insulation resistance) may only be changed in the app with the agreement of the power utility.',
    ],
    codes: [
      { code: '2001', name: 'High string input voltage', meaning: 'Too many modules in series: string open-circuit voltage above the inverter maximum.', action: 'Re-configure the string; the alarm goes once Voc is within limit.', family: 'pv', clears: 'fix' },
      { code: '2002', name: 'DC arc fault', meaning: 'String cables arcing or in poor contact.', action: 'Check string cables and connectors.', family: 'pv', clears: 'fix' },
      { code: '2011', name: 'String reversed', meaning: 'PV string connected with reversed polarity.', action: 'Wait until string current is below 0.5 A, switch the DC switch off, correct polarity.', family: 'pv', clears: 'fix' },
      { code: '2021', name: 'AFCI check failure', meaning: 'Arc-fault detector self-check failed.', action: 'AC and DC switches off, on again after 5 minutes.', family: 'internal', clears: 'restart' },
      { code: '2032', name: 'Grid failure', meaning: 'Grid outage, or AC circuit open / breaker off.', action: 'Check AC voltage and the AC breaker.', family: 'grid', clears: 'auto' },
      { code: '2033', name: 'Grid undervoltage', meaning: 'Grid voltage below the lower limit.', action: 'Occasional: wait. Frequent: measure grid voltage; contact the utility.', family: 'grid', clears: 'auto' },
      { code: '2034', name: 'Grid overvoltage', meaning: 'Grid voltage above the upper limit.', action: 'Occasional: wait. Frequent: check grid voltage and its peaks; contact the utility.', family: 'grid', clears: 'auto' },
      { code: '2036', name: 'Grid overfrequency', meaning: 'Grid frequency above the local standard.', action: 'Occasional: wait. Frequent: check frequency; contact the utility.', family: 'grid', clears: 'auto' },
      { code: '2037', name: 'Grid underfrequency', meaning: 'Grid frequency below the local standard.', action: 'Occasional: wait. Frequent: check frequency; contact the utility.', family: 'grid', clears: 'auto' },
      { code: '2038', name: 'Unstable grid frequency', meaning: 'Grid frequency changing too fast.', action: 'Occasional: wait. Frequent: contact the utility.', family: 'grid', clears: 'auto' },
      { code: '2039', name: 'Output overcurrent', meaning: 'Grid voltage dropped sharply or short circuit on the grid side.', action: 'Recovers automatically; if frequent, check the output for a short.', family: 'load', clears: 'auto' },
      { code: '2040', name: 'Output DC component high', meaning: 'DC component of output current above limit.', action: 'Recovers automatically; if frequent, call service.', family: 'internal', clears: 'auto' },
      { code: '2051', name: 'Abnormal residual current', meaning: 'Insulation to PE dropped while running.', action: 'Occasional: recovers. Frequent: check PV string impedance to earth.', family: 'insulation', clears: 'fix' },
      { code: '2062', name: 'Low insulation resistance', meaning: 'PV array short to earth, or damp air reducing insulation.', action: 'Measure PV array impedance to earth; check the inverter PE cable; the app shows the estimated short position for a single string.', family: 'insulation', clears: 'fix' },
      { code: '2063', name: 'Overtemperature', meaning: 'Poor ventilation or ambient too hot.', action: 'Improve ventilation and shade.', family: 'temperature', clears: 'auto' },
      { code: '2064', name: 'Device fault', meaning: 'Unrecoverable internal circuit fault (cause IDs 1–12: boost, control, relay, sensors, bus).', action: 'AC and DC off, on after 5 minutes; if it persists, service.', family: 'internal', clears: 'restart' },
      { code: '2065', name: 'Upgrade failed / version mismatch', meaning: 'Firmware upgrade did not complete or versions do not match.', action: 'Upgrade again.', family: 'comms', clears: 'fix' },
      { code: '2067', name: 'Faulty power collector', meaning: 'Smart power sensor (meter) disconnected.', action: 'Check meter model setting, RS485 settings, meter power and cable.', family: 'comms', clears: 'fix' },
      { code: '2068', name: 'Battery abnormal', meaning: 'Battery faulty, disconnected or its breaker off.', action: 'Check battery cables and RS485 settings, battery auxiliary switch; then the battery restart sequence.', family: 'battery', clears: 'fix' },
      { code: '2070', name: 'Active islanding', meaning: 'Inverter detected a grid outage (islanding).', action: 'Check grid voltage at the inverter.', family: 'grid', clears: 'auto' },
      { code: '2077', name: 'Off-grid output overload', meaning: 'Backup output overloaded or short-circuited.', action: 'Check for a short; reduce backup load.', family: 'load', clears: 'fix' },
      { code: '2080', name: 'Abnormal PV module configuration', meaning: 'Optimizer count, string power or polarity not as required.', action: 'Check strings and optimizers against the design.', family: 'pv', clears: 'fix' },
      { code: '61440', name: 'Monitoring unit faulty', meaning: 'Flash memory full or bad sectors.', action: 'AC and DC off, on after 5 minutes; if it persists, replace the monitoring board.', family: 'internal', clears: 'restart' },
    ],
  },
  {
    id: 'sungrow',
    brand: 'Sungrow',
    models: 'Sungrow SH3.0RS–SH6.0RS single-phase hybrid inverters',
    manual: 'Sungrow SH3.0-6.0RS & SH5.0-6.0RS-20 user manual, UEN Ver19 (2024-11), section 10.1 "Troubleshooting"',
    howToRead: [
      'In an error state the LED panel shows an error code; touch the LED indicator to step through several codes.',
      'The iSolarCloud app shows the same alarm ID with its name and history.',
      'Sungrow groups several alarm IDs under one name (for example IDs 2, 3, 14 and 15 are all "Grid Overvoltage").',
    ],
    howToClear: [
      'Grid alarms clear when the grid returns to normal and the inverter reconnects.',
      'Battery alarms generally recover by themselves; if they persist, follow the battery steps.',
      'For faults that persist, the manual\'s steps lead to checking wiring and then contacting the service centre; before any terminal work isolate AC, battery and PV and wait for the inverter to discharge.',
    ],
    codes: [
      { code: '2, 3, 14, 15', name: 'Grid overvoltage', meaning: 'Grid voltage above the protection value.', action: 'Clears when the grid is normal; if repeated, measure the actual grid voltage and contact the utility if it is above the setting.', family: 'grid', clears: 'auto' },
      { code: '4, 5', name: 'Grid undervoltage', meaning: 'Grid voltage below the protection value.', action: 'Clears when the grid is normal; if repeated, measure grid voltage.', family: 'grid', clears: 'auto' },
      { code: '8', name: 'Grid overfrequency', meaning: 'Grid frequency too high.', action: 'Clears when the grid is normal.', family: 'grid', clears: 'auto' },
      { code: '9', name: 'Grid underfrequency', meaning: 'Grid frequency too low.', action: 'Clears when the grid is normal.', family: 'grid', clears: 'auto' },
      { code: '10', name: 'Grid power outage', meaning: 'No grid.', action: 'Check grid supply and AC breaker.', family: 'grid', clears: 'auto' },
      { code: '12', name: 'Excess leakage current', meaning: 'Leakage current too high (poor sun or damp).', action: 'Usually reconnects when conditions improve; if not, check AC and DC cable insulation.', family: 'insulation', clears: 'fix' },
      { code: '13', name: 'Grid abnormal', meaning: 'Grid outside normal conditions.', action: 'Clears when the grid is normal.', family: 'grid', clears: 'auto' },
      { code: '17', name: 'Grid voltage imbalance', meaning: 'Grid phases unbalanced.', action: 'Clears when the grid is normal.', family: 'grid', clears: 'auto' },
      { code: '28, 29, 208, 212, 448–479', name: 'PV reverse connection fault', meaning: 'A string is connected with reversed polarity.', action: 'Switch DC off when string current is low and correct polarity.', family: 'pv', clears: 'fix' },
      { code: '37', name: 'Excessively high ambient temperature', meaning: 'Internal or module temperature too high.', action: 'Resumes when temperature is normal; improve ventilation.', family: 'temperature', clears: 'auto' },
      { code: '39', name: 'Low system insulation resistance', meaning: 'Insulation resistance to earth too low.', action: 'Wait; if repeated, check string and DC cable resistance to earth, and battery cables. On rainy days re-check in fine weather.', family: 'insulation', clears: 'fix' },
      { code: '43', name: 'Excessively low ambient temperature', meaning: 'Below operating temperature.', action: 'Restart when ambient is within range.', family: 'temperature', clears: 'restart' },
      { code: '51', name: 'Off-grid load over-power', meaning: 'Backup (off-grid) load too high.', action: 'Reduce backup load.', family: 'load', clears: 'auto' },
      { code: '75', name: 'Parallel communication alarm', meaning: 'Inverter parallel link fault.', action: 'Check communication cable and terminals.', family: 'parallel', clears: 'fix' },
      { code: '84', name: 'Meter/CT reverse connection', meaning: 'Energy meter or CT wired backwards.', action: 'Check meter wiring and CT direction.', family: 'comms', clears: 'fix' },
      { code: '932–935, 937, 939–943, 964, 840', name: 'Battery alarm', meaning: 'Battery warning (temperature, voltage, communication).', action: 'Generally recovers; if not, check battery temperature, cables and communication.', family: 'battery', clears: 'auto' },
      { code: '703, 707, 708, 711, 712, 715, 717, 732–737, 739–747, 832–837, 839, 841, 844, 864, 866–868, 870, 1000, 1001', name: 'Battery fault', meaning: 'Battery fault (voltage, connection, BMS).', action: 'Check battery power cable (polarity, tightness) and communication; then contact service.', family: 'battery', clears: 'fix' },
    ],
  },
  {
    id: 'solis',
    brand: 'Solis',
    models: 'Solis S6-EH1P(3-6)K-L single-phase hybrid inverters',
    manual: 'Solis S6 Series hybrid inverter user manual S6-EH1P(3-6)K-L-EU, V1.2, section 8 "Troubleshooting", Table 8.1',
    howToRead: [
      'Alarm messages show by name on the inverter LCD and in the SolisCloud app; many carry an internal number such as "1020 DATA:0001".',
      'Messages beginning "LmtBy…" are power limits, not faults (export limit, temperature, frequency, volt-watt).',
    ],
    howToClear: [
      'The manual\'s reset for any alarm in Table 8.1: turn off the inverter and wait 5 minutes before restarting it. If the failure persists, contact service.',
      'Grid alarms clear when the grid recovers.',
    ],
    codes: [
      { code: 'OV-G-V01 / OV-G-V04', name: 'Grid overvoltage', meaning: 'Grid voltage above the upper limit.', action: 'Check grid and AC cable connection; restart.', family: 'grid', clears: 'auto' },
      { code: 'UN-G-V01 / UN-G-V02', name: 'Grid undervoltage', meaning: 'Grid voltage below the lower limit.', action: 'Check grid and AC cable; restart.', family: 'grid', clears: 'auto' },
      { code: 'OV-G-F01 / OV-G-F02', name: 'Grid overfrequency', meaning: 'Grid frequency above the upper limit.', action: 'Check grid; restart.', family: 'grid', clears: 'auto' },
      { code: 'UN-G-F01 / UN-G-F02', name: 'Grid underfrequency', meaning: 'Grid frequency below the lower limit.', action: 'Check grid; restart.', family: 'grid', clears: 'auto' },
      { code: 'NO-Grid', name: 'No grid', meaning: 'No grid detected.', action: 'Check grid supply and AC breaker.', family: 'grid', clears: 'auto' },
      { code: 'G-PHASE', name: 'Unbalanced grid voltage', meaning: 'Grid voltage unbalanced.', action: 'Check grid.', family: 'grid', clears: 'auto' },
      { code: 'OV-G-V02 / OV-G-V03', name: 'Grid transient overvoltage', meaning: 'Short grid voltage spike.', action: 'Restart; check if it continues.', family: 'grid', clears: 'restart' },
      { code: 'Surge Alarm', name: 'Grid surge', meaning: 'On-site grid surge.', action: 'Restart; check surge protection.', family: 'grid', clears: 'restart' },
      { code: 'NO-Battery', name: 'Battery not connected', meaning: 'Battery not detected.', action: 'Check battery voltage at the plug and on the information page.', family: 'battery', clears: 'fix' },
      { code: 'Over-Load', name: 'Backup overload', meaning: 'Backup load too large or a motor start too heavy.', action: 'Remove some backup load or the inductive load.', family: 'load', clears: 'fix' },
      { code: 'BatName-FAIL', name: 'Wrong battery brand', meaning: 'Battery model setting does not match the battery.', action: 'Select the correct battery model.', family: 'battery', clears: 'fix' },
      { code: 'CAN Fail', name: 'Battery CAN failure', meaning: 'No communication between inverter and battery.', action: 'Check the cable is on the CAN ports and is the correct type for the battery.', family: 'battery', clears: 'fix' },
      { code: 'OV-Vbatt', name: 'Battery overvoltage', meaning: 'Battery voltage too high.', action: 'Measure battery voltage at the inverter; contact the battery maker.', family: 'battery', clears: 'fix' },
      { code: 'UN-Vbatt', name: 'Battery undervoltage', meaning: 'Battery voltage too low.', action: 'Restart; recharge the battery.', family: 'battery', clears: 'restart' },
      { code: 'Fan Alarm', name: 'Fan alarm', meaning: 'Fan fault.', action: 'Check the fan runs and is not jammed.', family: 'temperature', clears: 'fix' },
      { code: 'OV-DC01 / OV-DC02 (1020)', name: 'DC input overvoltage', meaning: 'PV input 1 or 2 above maximum.', action: 'Check PV string voltage; restart.', family: 'pv', clears: 'fix' },
      { code: 'OV-BUS (1021)', name: 'DC bus overvoltage', meaning: 'Internal DC bus too high.', action: 'Restart.', family: 'internal', clears: 'restart' },
      { code: 'UN-BUS01 (1023)', name: 'DC bus undervoltage', meaning: 'Internal DC bus too low.', action: 'Check DC wiring is tight; restart.', family: 'internal', clears: 'restart' },
      { code: 'OV-TEM (1032)', name: 'Module over-temperature', meaning: 'Internal module too hot.', action: 'Check heat dissipation and installation clearances.', family: 'temperature', clears: 'auto' },
      { code: 'RelayChk-FAIL (1035)', name: 'Relay failure', meaning: 'Grid relay check failed.', action: 'Restart; if it continues, service.', family: 'internal', clears: 'restart' },
      { code: 'PV ISO-PRO01 / 02 (1033)', name: 'PV ground fault', meaning: 'PV negative (01) or positive (02) ground fault.', action: 'Check strings for insulation problems and damaged cable.', family: 'insulation', clears: 'fix' },
      { code: 'ILeak-PRO01–04 (1034)', name: 'Leakage current', meaning: 'Leakage current 30 / 60 / 150 mA levels.', action: 'Check earth connections and that no wire leaks to earth.', family: 'insulation', clears: 'fix' },
      { code: 'DCInj-FAULT (1037)', name: 'DC injection', meaning: 'DC component of output current over limit.', action: 'Check grid and AC cable; restart.', family: 'internal', clears: 'restart' },
      { code: 'GRID-INTF02 (1046)', name: 'Grid disturbance', meaning: 'Grid seriously distorted.', action: 'Check grid quality and AC cable.', family: 'grid', clears: 'auto' },
      { code: 'ARC-FAULT (1041)', name: 'Arc fault', meaning: 'Arc detected in the DC circuit.', action: 'Check every PV connection is tight.', family: 'pv', clears: 'fix' },
      { code: 'DSP-B-FAULT (1036)', name: 'DSP communication', meaning: 'Master/slave processor communication abnormal.', action: 'Restart; if it continues, service.', family: 'internal', clears: 'restart' },
    ],
  },
  {
    id: 'sma',
    brand: 'SMA',
    models: 'SMA Sunny Boy 1.5 / 2.0 / 2.5 (SBxx-1VL-40)',
    manual: 'SMA Sunny Boy 1.5/2.0/2.5 operating manual (SBxx-1VL-40), "Event Messages"',
    howToRead: [
      'Events are numbered; read them in the inverter user interface (event list) or in Sunny Portal.',
      'DC overvoltage (3401) is also signalled by rapid flashing of the LEDs.',
    ],
    howToClear: [
      'Grid events clear when the grid returns to the permitted range.',
      'Leakage-current trips (3601) reconnect automatically once the fault is gone.',
      'For DC overvoltage, disconnect the inverter from all voltage sources immediately, check the DC voltage, and only reconnect when it is below the inverter maximum.',
    ],
    codes: [
      { code: '101–105', name: 'Grid incident (voltage)', meaning: 'Grid voltage or impedance at the connection point too high.', action: 'Check grid voltage stays in range; talk to the utility if not.', family: 'grid', clears: 'auto' },
      { code: '202–206', name: 'Grid incident (disconnected)', meaning: 'Grid lost, AC cable damaged or voltage too low.', action: 'Check the breaker, the AC cable and the country data set.', family: 'grid', clears: 'auto' },
      { code: '301 / 302', name: 'Grid voltage / power limit', meaning: 'Power reduced because grid voltage is high.', action: 'Observe how often; utility approval needed to change settings.', family: 'grid', clears: 'auto' },
      { code: '501', name: 'Grid incident (frequency)', meaning: 'Power frequency out of range.', action: 'Check frequency; utility approval needed to change limits.', family: 'grid', clears: 'auto' },
      { code: '601', name: 'Grid incident (DC)', meaning: 'Too much direct current in the grid current.', action: 'Check the grid connection for DC.', family: 'grid', clears: 'auto' },
      { code: '901', name: 'Grounding connection missing', meaning: 'Earth conductor not connected correctly.', action: 'Connect the grounding conductor correctly.', family: 'insulation', clears: 'fix' },
      { code: '1001', name: 'L / N swapped', meaning: 'Line and neutral swapped.', action: 'Correct L and N.', family: 'grid', clears: 'fix' },
      { code: '1302', name: 'Installation failure grid connection', meaning: 'L or N not connected.', action: 'Check L, N, breaker and AC cable.', family: 'grid', clears: 'fix' },
      { code: '3302–3303', name: 'Unstable operation', meaning: 'Not enough DC power for stable operation.', action: 'Check array design, shade and faults.', family: 'pv', clears: 'auto' },
      { code: '3401', name: 'DC overvoltage', meaning: 'DC input overvoltage; can destroy the inverter.', action: 'Disconnect immediately; check string voltage against the maximum.', family: 'pv', clears: 'fix' },
      { code: '3501', name: 'Insulation failure', meaning: 'Ground fault in the PV array.', action: 'Check the PV system for ground faults.', family: 'insulation', clears: 'fix' },
      { code: '3601', name: 'High leakage current', meaning: 'Leakage current too high (ground fault or residual current).', action: 'Check the PV system for ground faults; reconnects when cleared.', family: 'insulation', clears: 'auto' },
      { code: '3801', name: 'DC overcurrent', meaning: 'Overcurrent at the DC input.', action: 'If frequent, check array rating and wiring.', family: 'pv', clears: 'auto' },
      { code: '3901 / 3902', name: 'Waiting for DC start conditions', meaning: 'Not enough PV voltage to start feeding in.', action: 'Normal in the morning; if at medium sun, check array design.', family: 'pv', clears: 'auto' },
      { code: '6001–6438', name: 'Self-diagnosis / device disturbance', meaning: 'Internal fault found by self-test.', action: 'Contact service with the event number.', family: 'internal', clears: 'fix' },
    ],
  },
  {
    id: 'goodwe-es',
    brand: 'GoodWe',
    models: 'GoodWe ES series hybrid inverters',
    manual: 'GoodWe ES series user manual, section 4.1 "Error message and troubleshooting"',
    howToRead: [
      'Errors show by name in the PV Master app and can be sent by e-mail.',
      'Battery errors only appear with a lithium battery that has BMS communication.',
    ],
    howToClear: [
      'For grid loss: turn the AC breaker off and on again after 5 minutes.',
      'For temperature and leakage-type errors the manual says to shut the inverter down for 15 minutes, then start it again.',
      'Internal errors (DC injection, EEPROM, SPI, DC bus): restart; if it repeats, contact service.',
    ],
    codes: [
      { code: 'Utility Loss', name: 'Grid loss', meaning: 'No grid detected.', action: 'Measure AC voltage; check AC cables; breaker off/on after 5 minutes.', family: 'grid', clears: 'auto' },
      { code: 'VAC Failure', name: 'Grid voltage out of range', meaning: 'AC voltage outside the safety-country range.', action: 'Check safety country; measure L–N; check AC cable size, length and terminal.', family: 'grid', clears: 'auto' },
      { code: 'FAC Failure', name: 'Grid frequency out of range', meaning: 'Grid frequency outside range.', action: 'Check safety country and Fac on the display.', family: 'grid', clears: 'auto' },
      { code: 'PV Over Voltage', name: 'PV voltage too high', meaning: 'String voltage above the inverter maximum.', action: 'Reduce panels per string so Voc is within the maximum.', family: 'pv', clears: 'fix' },
      { code: 'Over Temperature', name: 'Over-temperature', meaning: 'Inside temperature too high.', action: 'Lower ambient temperature; check installation; off 15 minutes, restart.', family: 'temperature', clears: 'restart' },
      { code: 'Isolation Failure', name: 'Isolation failure', meaning: 'PV insulation to earth too low (poor grounding, broken DC cable, aged panels, humidity).', action: 'Check panel earthing and DC cables; off 15 minutes, restart.', family: 'insulation', clears: 'fix' },
      { code: 'Ground I Failure', name: 'Ground current failure', meaning: 'Earth leakage current too high.', action: 'Measure earth-to-frame voltage (should be near 0 V); fix the N–PE connection.', family: 'insulation', clears: 'fix' },
      { code: 'Relay Check Failure', name: 'Relay check failure', meaning: 'Relay self-check failed.', action: 'Measure N–PE voltage (should be below 10 V); fix N–PE wiring; restart.', family: 'insulation', clears: 'fix' },
      { code: 'DC Injection High', name: 'DC injection', meaning: 'High DC component in the AC output.', action: 'Restart; if it repeats, service.', family: 'internal', clears: 'restart' },
      { code: 'EEPROM R/W Failure', name: 'Memory failure', meaning: 'EEPROM read/write failed.', action: 'Restart; if it repeats, service.', family: 'internal', clears: 'restart' },
      { code: 'SPI Failure', name: 'Internal communication', meaning: 'Internal communication failed.', action: 'Restart; if it repeats, service.', family: 'internal', clears: 'restart' },
      { code: 'DC Bus High', name: 'DC bus high', meaning: 'Bus voltage too high.', action: 'Restart; if it repeats, service.', family: 'internal', clears: 'restart' },
      { code: 'Back-Up Over Load', name: 'Backup overload', meaning: 'Backup load above rated output.', action: 'Reduce backup load.', family: 'load', clears: 'auto' },
    ],
  },
  {
    id: 'fronius-gen24',
    brand: 'Fronius',
    models: 'Fronius Primo GEN24 3–6 kW (and Plus)',
    manual: 'Fronius Primo GEN24 3–6 kW operating instructions, appendix "Status codes and remedy"',
    howToRead: [
      'Status codes appear in the inverter user interface under System → Event Log, in the user menu under Notifications, and in Fronius Solar.web.',
      'The operating LED colour tells you how serious it is: flashing yellow = information, flashing red = fault.',
    ],
    howToClear: [
      'Code 1173 must be acknowledged: press the sensor on the inverter for 3 seconds (no more than 6), or confirm the status in System → Event Log or Notifications. Check the PV system for damage first.',
      'Code 1006 restarts feed-in automatically after 5 minutes.',
    ],
    codes: [
      { code: '1006', name: 'Arc detected', meaning: 'An electric arc was identified on the PV system.', action: 'No action; feed-in restarts after 5 minutes.', family: 'pv', clears: 'auto' },
      { code: '1030', name: 'WSD open', meaning: 'Wired-shutdown chain interrupted (e.g. surge protection tripped or bypass removed).', action: 'If the surge protector tripped, it must be repaired by authorised staff; otherwise refit the bypass or set the WSD switch.', family: 'internal', clears: 'fix' },
      { code: '1173', name: 'Arc continuous fault', meaning: 'Arcs detected and the daily limit of automatic reconnections reached.', action: 'Inspect the PV system for damage, then acknowledge the code (sensor 3 s or Event Log).', family: 'pv', clears: 'fix' },
      { code: '1191', name: 'AFCI data transfer', meaning: 'Arc identified (information).', action: 'No action required.', family: 'pv', clears: 'auto' },
    ],
  },
];

export const TOTAL_REFERENCE_CODES = BRAND_REFERENCES.reduce((n, b) => n + b.codes.length, 0);
