// Harness routes and component locations per machine type (side view, local box 1260 x 690, ground at y 640).
// Items: [x, y, type, label, typeText?, check?]. Positions are typical, not one maker's machine.
'use strict';
const H = (k, pts) => ({ k, pts });
const C = (id, x, y, dx, dy) => ({ id, x, y, dx, dy });
const HEATER = ['Heater element', 'Resistance against the maker\'s figure; current draw on the feed.'];

const L = {};

L.excavator = { mid: 360,
  outline: [
    ['path', 'M300 560 H900 A40 40 0 0 1 900 640 H300 A40 40 0 0 1 300 560 Z', 'dark'],
    ['path', 'M340 380 H860 Q960 380 960 460 V550 H340 Z'],
    ['rect', 340, 250, 140, 140, 8, 'glass'], ['rect', 600, 330, 300, 52, 6, 'metal'],
    ['path', 'M430 430 L380 380 L230 150 L170 130 L150 160 L330 430 Z'],
    ['path', 'M175 125 L205 145 L95 480 L68 468 Z'],
    ['path', 'M62 455 Q18 520 80 565 L135 545 L100 470 Z', 'metal'],
  ],
  harness: [H('engine', '620,410 860,410 860,520 620,520 620,410'), H('main', '470,420 600,455 900,455'), H('main', '600,455 640,530'), H('main', '440,420 330,300 245,170'), H('cab', '360,300 465,300 465,420'), H('battery', '890,525 640,525')],
  connectors: [C('X1', 425, 300, -4, -10), C('X2', 610, 452, 8, -10), C('X3', 465, 420, 10, 16), C('X4', 330, 300, -30, 0)],
  items: [
    [700, 370, 'ECU', 'Engine ECU, on the engine block'], [420, 330, 'ECU', 'Machine controller, behind the seat'], [455, 355, 'F', 'Fuse and relay box, cab rear wall'],
    [370, 280, 'ECU', 'Monitor panel, right front pillar'], [675, 505, 'HALL', 'Crankshaft sensor, flywheel housing'], [640, 395, 'HALL', 'Camshaft sensor, front of the head'],
    [790, 400, 'NTC', 'Coolant temperature, thermostat housing'], [725, 392, 'P3', 'Boost pressure and temperature, intake'], [720, 485, 'P3', 'Oil pressure, main gallery'],
    [765, 430, 'P3', 'Fuel rail pressure, end of the rail'], [560, 520, 'SW', 'Water-in-fuel sensor, separator bowl'], [620, 535, 'P3', 'Pump 1 and 2 delivery pressure sensors'],
    [520, 495, 'PSW', 'Pilot pressure switches, under the cab'], [545, 465, 'Y', 'Solenoid valve block: pilot cut-off, swing brake, 2-speed, boost'], [600, 545, 'Y', 'Pump torque proportional solenoid, on the pump'],
    [395, 358, 'SW', 'Lock lever switch, left console'], [405, 362, 'POS3', 'Engine speed dial, right console'], [570, 410, 'NTC', 'Hydraulic oil temperature, tank'],
    [500, 520, 'SEND', 'Fuel level sender, top of the tank'], [870, 405, 'LSW', 'Coolant level switch, expansion tank'], [830, 372, 'PSW', 'Air filter restriction switch'],
    [935, 540, 'H', 'Travel alarm, counterweight'], [250, 175, 'H', 'Boom work light'], [895, 525, 'G', 'Batteries, right rear compartment'],
    [640, 528, 'M', 'Starter motor'], [835, 445, 'G', 'Alternator'],
  ] };

L['wheel-loader'] = { mid: 380,
  outline: [
    ['circ', 880, 560, 80, 'dark'], ['circ', 380, 560, 80, 'dark'],
    ['path', 'M640 400 H1040 Q1080 400 1080 440 V560 H960 A80 80 0 0 0 800 560 H640 Z'],
    ['path', 'M300 470 H640 V560 H460 A80 80 0 0 0 300 560 Z'], ['rect', 560, 200, 160, 200, 8, 'glass'], ['rect', 760, 330, 300, 70, 6, 'metal'],
    ['path', 'M560 360 L180 430 L190 460 L570 395 Z'], ['path', 'M190 420 L110 420 Q80 520 140 570 L230 570 L220 470 Z', 'metal'],
  ],
  harness: [H('engine', '800,415 1030,415 1030,520 800,520 800,415'), H('main', '640,430 980,430'), H('main', '640,470 330,470 225,440'), H('cab', '585,260 700,260 700,400'), H('lights', '1000,430 1062,440 1062,500'), H('battery', '1005,540 830,540')],
  connectors: [C('X1', 600, 300), C('X2', 800, 430, 8, -10), C('X3', 640, 470, 8, 18)],
  items: [
    [880, 380, 'ECU', 'Engine ECU, on the engine'], [605, 370, 'ECU', 'Transmission controller, behind the seat'], [690, 372, 'F', 'Fuse and relay box, cab'],
    [585, 245, 'ECU', 'Monitor / instrument panel'], [845, 518, 'HALL', 'Crankshaft sensor, flywheel housing'], [965, 410, 'NTC', 'Coolant temperature'],
    [905, 405, 'P3', 'Boost pressure and temperature'], [905, 500, 'P3', 'Oil pressure'], [945, 452, 'P3', 'Fuel rail pressure'],
    [700, 562, 'IND', 'Transmission output speed, transfer case'], [760, 545, 'NTC', 'Transmission oil temperature'], [735, 505, 'Y', 'Transmission control valve solenoids'],
    [680, 540, 'Y', 'Parking brake release solenoid'], [655, 518, 'PSW', 'Parking brake pressure switch'], [470, 425, 'PROX', 'Boom kick-out proximity switch, arm pivot'],
    [330, 452, 'PROX', 'Bucket positioner switch, tilt cylinder'], [598, 335, 'Y', 'Detent coils, in the loader lever'], [620, 482, 'PSW', 'Brake light pressure switch'],
    [525, 482, 'Y', 'Ride control solenoid'], [1062, 500, 'H', 'Reverse alarm, rear frame'], [1010, 540, 'G', 'Batteries, rear compartment'],
    [825, 540, 'M', 'Starter motor'], [1000, 380, 'G', 'Alternator'], [1045, 465, 'SEND', 'Fuel level sender'],
  ] };

L['backhoe-loader'] = { mid: 380,
  outline: [
    ['circ', 330, 570, 65, 'dark'], ['circ', 760, 550, 90, 'dark'],
    ['path', 'M220 430 H900 V520 H850 A90 90 0 0 0 670 520 H395 A65 65 0 0 0 265 520 H220 Z'], ['rect', 220, 360, 300, 70, 6, 'metal'], ['rect', 560, 170, 240, 260, 8, 'glass'],
    ['path', 'M520 380 L150 420 L155 445 L520 410 Z'], ['path', 'M160 410 L90 415 Q70 500 120 540 L190 540 L185 450 Z', 'metal'],
    ['rect', 900, 360, 40, 140, 4], ['path', 'M930 380 Q1010 200 1120 220 L1125 245 Q1030 240 950 400 Z'], ['path', 'M1110 215 L1135 215 L1200 500 L1175 505 Z'],
    ['path', 'M1175 500 Q1180 560 1230 565 L1250 545 L1205 495 Z', 'metal'], ['rect', 880, 500, 30, 130, 4],
  ],
  harness: [H('engine', '240,385 500,385 500,500 240,500 240,385'), H('main', '520,450 890,450'), H('cab', '580,250 780,250 780,430'), H('lights', '232,378 180,402'), H('lights', '890,420 925,378'), H('battery', '630,485 440,515')],
  connectors: [C('X1', 600, 300), C('X2', 520, 450, -8, 20), C('X3', 780, 430, 8, 16)],
  items: [
    [400, 378, 'ECU', 'Engine ECU, on the engine'], [760, 400, 'F', 'Fuse and relay box, cab'], [600, 330, 'ECU', 'Instrument panel'],
    [425, 500, 'HALL', 'Crankshaft sensor'], [300, 400, 'NTC', 'Coolant temperature'], [360, 395, 'P3', 'Boost pressure and temperature'],
    [385, 482, 'P3', 'Oil pressure'], [335, 425, 'P3', 'Fuel rail pressure'], [485, 520, 'SW', 'Water-in-fuel sensor'],
    [565, 522, 'Y', 'Forward / reverse solenoids, transmission'], [645, 360, 'SW', 'Shuttle lever neutral switch, column'], [700, 355, 'SW', 'Transmission dump button, loader lever'],
    [525, 545, 'Y', '4WD engage solenoid, transfer box'], [760, 590, 'Y', 'Diff lock solenoid, rear axle'], [945, 430, 'Y', 'Auxiliary diverter solenoid, rear valve'],
    [920, 372, 'Y', 'Boom / swing lock solenoid'], [680, 400, 'SW', 'Parking brake lever switch'], [893, 472, 'H', 'Reverse alarm'],
    [640, 470, 'G', 'Battery, under the cab step'], [445, 522, 'M', 'Starter motor'], [258, 422, 'G', 'Alternator'],
    [850, 478, 'SEND', 'Fuel level sender'], [228, 372, 'H', 'Front head and work lights'], [790, 190, 'H', 'Rear work lights, cab roof'],
  ] };

L.dozer = { mid: 380,
  outline: [
    ['path', 'M260 560 H940 A45 45 0 0 1 940 650 H260 A45 45 0 0 1 260 560 Z', 'dark'], ['rect', 300, 380, 600, 180, 6], ['rect', 300, 330, 320, 60, 6, 'metal'],
    ['rect', 660, 180, 200, 200, 8, 'glass'], ['path', 'M120 380 L170 380 L180 640 L110 640 Q90 510 120 380 Z', 'metal'],
    ['path', 'M170 560 L420 560 L420 580 L170 600 Z'], ['path', 'M900 420 L1000 420 L1040 640 L1010 645 L960 460 L900 470 Z', 'metal'],
  ],
  harness: [H('engine', '320,400 600,400 600,520 320,520 320,400'), H('main', '620,450 900,450'), H('cab', '680,250 840,250 840,380'), H('lights', '330,400 318,345'), H('lights', '900,430 950,420'), H('battery', '865,515 560,535')],
  connectors: [C('X1', 700, 300), C('X2', 620, 450, -8, 20), C('X3', 840, 380, 8, 16)],
  items: [
    [450, 378, 'ECU', 'Engine ECU'], [705, 402, 'ECU', 'Power train controller, under the seat'], [820, 402, 'F', 'Fuse and relay box'],
    [692, 245, 'ECU', 'Monitor panel'], [565, 518, 'HALL', 'Crankshaft sensor'], [380, 402, 'NTC', 'Coolant temperature'],
    [470, 395, 'P3', 'Boost pressure and temperature'], [505, 500, 'P3', 'Oil pressure'], [420, 432, 'P3', 'Fuel rail pressure'],
    [602, 540, 'SW', 'Water-in-fuel sensor'], [722, 372, 'POS3', 'Decelerator pedal sensor'], [760, 542, 'IND', 'Transmission output speed'],
    [800, 530, 'NTC', 'Power train oil temperature'], [722, 512, 'Y', 'Transmission control valve solenoids'], [662, 522, 'Y', 'Work equipment lock solenoid'],
    [842, 545, 'P3', 'Steering / brake oil pressure'], [962, 470, 'H', 'Backup alarm'], [872, 500, 'G', 'Batteries'],
    [555, 540, 'M', 'Starter motor'], [342, 432, 'G', 'Alternator'], [318, 340, 'H', 'Front work lights'], [905, 420, 'H', 'Ripper work lights'], [880, 432, 'SEND', 'Fuel level sender'],
  ] };

L.grader = { mid: 400,
  outline: [
    ['circ', 160, 580, 60, 'dark'], ['circ', 880, 580, 60, 'dark'], ['circ', 1030, 580, 60, 'dark'],
    ['rect', 140, 430, 560, 30, 4], ['rect', 760, 400, 330, 140, 6], ['rect', 640, 200, 180, 240, 8, 'glass'], ['rect', 830, 330, 260, 70, 6, 'metal'],
    ['path', 'M420 560 Q470 520 560 540 L560 580 L420 600 Z', 'metal'], ['path', 'M170 470 L500 540 L500 555 L170 490 Z'], ['rect', 140, 460, 40, 90, 4],
  ],
  harness: [H('engine', '850,410 1080,410 1080,520 850,520 850,410'), H('main', '700,450 1060,450'), H('main', '700,440 180,440 160,470'), H('cab', '660,260 800,260 800,440'), H('lights', '1060,450 1082,460 1082,480'), H('battery', '1055,520 915,540')],
  connectors: [C('X1', 680, 300), C('X2', 850, 450, 8, -10), C('X3', 700, 440, -8, -12)],
  items: [
    [950, 390, 'ECU', 'Engine ECU'], [705, 402, 'ECU', 'Transmission controller, cab floor'], [790, 420, 'F', 'Fuse and relay box'],
    [672, 255, 'ECU', 'Instrument cluster'], [905, 520, 'HALL', 'Crankshaft sensor'], [1040, 412, 'NTC', 'Coolant temperature'],
    [985, 402, 'P3', 'Boost pressure and temperature'], [965, 500, 'P3', 'Oil pressure'], [1012, 452, 'P3', 'Fuel rail pressure'],
    [872, 532, 'SW', 'Water-in-fuel sensor'], [682, 425, 'POS3', 'Inching pedal sensor'], [722, 360, 'SW', 'Gear lever (coded switches)'],
    [822, 552, 'IND', 'Transmission output speed'], [862, 562, 'NTC', 'Transmission oil temperature'], [962, 560, 'Y', 'Diff lock solenoid, rear axle'],
    [452, 458, 'Y', 'Blade float lock solenoids'], [782, 540, 'Y', 'Parking brake release solenoid'], [1082, 480, 'H', 'Reverse alarm'],
    [1060, 522, 'G', 'Batteries'], [922, 540, 'M', 'Starter motor'], [1060, 382, 'G', 'Alternator'], [152, 432, 'H', 'Front head and indicator lamps'],
  ] };

L['skid-steer'] = { mid: 420, view: [120, 170, 1.4],
  outline: [
    ['circ', 320, 580, 60, 'dark'], ['circ', 560, 580, 60, 'dark'], ['rect', 260, 380, 400, 200, 20], ['rect', 330, 180, 200, 220, 8, 'glass'],
    ['path', 'M610 300 L645 318 L300 470 L260 450 Z'], ['path', 'M260 400 L170 400 Q150 520 200 560 L290 560 L280 450 Z', 'metal'],
  ],
  harness: [H('engine', '560,470 650,470 650,560 560,560 560,470'), H('main', '380,500 620,500'), H('main', '380,500 290,450 230,430'), H('cab', '350,250 520,250 520,400'), H('lights', '520,240 520,212'), H('battery', '618,540 565,558')],
  connectors: [C('X1', 470, 300), C('X2', 560, 500, -8, 20)],
  items: [
    [600, 480, 'ECU', 'Engine ECU, engine compartment'], [440, 452, 'ECU', 'Interlock controller, under the seat'], [480, 420, 'F', 'Fuse and relay panel'],
    [422, 380, 'SW', 'Seat switch'], [350, 300, 'SW', 'Seat bar switch, bar pivot'], [402, 560, 'Y', 'Traction lock (brake) solenoid, drive motor'],
    [502, 522, 'Y', 'Lift and tilt lockout solenoid, loader valve'], [362, 560, 'Y', 'Two-speed solenoid, drive motors'], [290, 452, 'Y', 'Auxiliary hydraulics solenoids, front'],
    [232, 432, 'Y', 'Quick coupler solenoid'], [602, 560, 'HALL', 'Crankshaft sensor'], [632, 470, 'NTC', 'Coolant temperature'],
    [582, 540, 'P3', 'Oil pressure'], [522, 552, 'SW', 'Water-in-fuel sensor'], [642, 522, 'NTC', 'Hydraulic oil temperature'],
    [622, 540, 'G', 'Battery'], [562, 562, 'M', 'Starter motor'], [642, 460, 'G', 'Alternator'], [520, 212, 'H', 'Work lights, cab roof'],
  ] };

L.compactor = { mid: 400,
  outline: [
    ['circ', 230, 540, 100, 'metal'], ['rect', 150, 420, 180, 40, 4], ['rect', 330, 428, 70, 26, 4, 'dark'], ['text', 318, 482, 'ARTICULATION'], ['circ', 820, 560, 80, 'dark'],
    ['path', 'M400 400 H980 V520 H900 A80 80 0 0 0 740 520 H400 Z'], ['rect', 520, 200, 180, 200, 8, 'light'], ['rect', 700, 340, 280, 60, 6, 'metal'],
  ],
  harness: [H('engine', '720,420 960,420 960,500 720,500 720,420'), H('main', '520,440 700,440'), H('main', '520,450 330,440 250,450'), H('cab', '540,260 680,260 680,400'), H('battery', '945,505 765,500')],
  connectors: [C('X1', 560, 350), C('X2', 720, 440, 8, -10), C('X3', 520, 450, -10, 20)],
  items: [
    [782, 470, 'Y', 'Fuel shut-off solenoid, injection pump'], [900, 420, 'SEND', 'Coolant temperature sender'], [822, 500, 'PSW', 'Oil pressure switch'],
    [845, 500, 'SEND', 'Oil pressure sender'], [925, 432, 'TSW', 'Coolant temperature switch'], [600, 480, 'SEND', 'Fuel level sender'],
    [600, 380, 'SW', 'Propel lever neutral switch'], [620, 358, 'SW', 'Vibration button, propel lever'], [645, 330, 'SW', 'Amplitude selector, dash'],
    [330, 452, 'Y', 'Vibration solenoids (high / low), front frame'], [560, 500, 'Y', 'Brake release solenoid'], [612, 298, 'SW', 'Seat switch (operator present)'],
    [520, 502, 'PSW', 'Brake pressure switch'], [968, 480, 'H', 'Reverse alarm'], [950, 502, 'G', 'Battery'],
    [762, 502, 'M', 'Starter motor'], [962, 420, 'G', 'Alternator'], [560, 352, 'F', 'Fuse and relay box, console'], [612, 202, 'H', 'Beacon'],
  ] };

L['dump-truck'] = { mid: 440,
  outline: [
    ['circ', 230, 570, 70, 'dark'], ['circ', 820, 570, 70, 'dark'], ['circ', 990, 570, 70, 'dark'], ['rect', 150, 470, 960, 40, 4],
    ['rect', 110, 260, 240, 210, 8], ['rect', 130, 280, 180, 80, 4, 'glass'], ['path', 'M400 280 H1110 V460 H420 Z'], ['path', 'M470 460 L520 300 L540 300 L490 460 Z', 'metal'],
  ],
  harness: [H('engine', '160,480 340,480'), H('main', '340,490 1080,490'), H('cab', '140,300 330,300 330,470'), H('lights', '1080,490 1100,470'), H('lights', '130,450 112,468'), H('battery', '600,500 320,515')],
  connectors: [C('X1', 300, 400), C('X2', 340, 490, 8, 18), C('X3', 1080, 490, -10, 18)],
  items: [
    [262, 470, 'ECU', 'Engine ECU, under the cab'], [300, 360, 'ECU', 'Transmission controller, cab'], [322, 330, 'F', 'Fuse and relay box, cab'],
    [162, 330, 'ECU', 'Instrument cluster'], [302, 500, 'HALL', 'Crankshaft sensor'], [200, 470, 'NTC', 'Coolant temperature'],
    [240, 460, 'P3', 'Boost pressure and temperature'], [282, 500, 'P3', 'Oil pressure'], [362, 510, 'SW', 'Water-in-fuel sensor'],
    [422, 500, 'IND', 'Transmission output speed'], [382, 512, 'NTC', 'Transmission oil temperature'], [402, 522, 'Y', 'Transmission shift solenoids'],
    [562, 500, 'Y', 'Hoist valve solenoids, at the pump'], [642, 472, 'PROX', 'Body-down switch, chassis under the body'], [362, 470, 'Y', 'Exhaust brake solenoid valve'],
    [1100, 502, 'H', 'Reverse alarm'], [600, 522, 'G', 'Battery box, chassis side'], [322, 522, 'M', 'Starter motor'],
    [200, 502, 'G', 'Alternator'], [115, 440, 'H', 'Front lamps'], [1100, 470, 'H', 'Rear lamps'], [702, 520, 'SEND', 'Fuel level sender'],
  ] };

L.forklift = { mid: 420,
  outline: [
    ['circ', 380, 580, 60, 'dark'], ['circ', 780, 590, 50, 'dark'], ['rect', 250, 150, 40, 490, 4, 'metal'], ['path', 'M290 620 H120 V640 H300 Z', 'metal'],
    ['rect', 230, 420, 60, 120, 4, 'metal'], ['rect', 290, 470, 50, 14, 3, 'dark'], ['rect', 290, 580, 50, 14, 3, 'dark'], ['path', 'M320 450 H760 Q840 450 840 520 V590 H330 Z'], ['path', 'M760 420 H860 Q900 430 900 500 V600 H760 Z', 'dark'],
    ['path', 'M380 450 L420 200 H700 L730 420', 'none'], ['rect', 600, 360, 60, 90, 6, 'dark'],
  ],
  harness: [H('engine', '580,470 760,470 760,560 580,560 580,470'), H('main', '400,470 600,470'), H('lights', '420,450 425,210 700,210'), H('battery', '700,540 605,560')],
  connectors: [C('X1', 470, 440), C('X2', 580, 470, -8, -12)],
  items: [
    [642, 500, 'Y', 'Fuel shut-off solenoid, injection pump'], [702, 540, 'PSW', 'Oil pressure switch'], [622, 480, 'SEND', 'Coolant temperature sender'],
    [652, 470, 'TSW', 'Coolant temperature switch'], [482, 520, 'SEND', 'Fuel level sender'], [440, 400, 'SW', 'Direction lever switches, column'],
    [622, 380, 'SW', 'Seat switch (operator present)'], [470, 560, 'Y', 'Forward / reverse solenoids, transmission'], [522, 540, 'Y', 'Hydraulic lockout solenoid, control valve'],
    [862, 422, 'Y', 'LPG lock-off solenoid (LPG trucks)'], [432, 560, 'PSW', 'Brake light switch'], [882, 520, 'H', 'Reverse alarm'],
    [702, 520, 'G', 'Battery, under the floor plate'], [602, 562, 'M', 'Starter motor'], [742, 480, 'G', 'Alternator'],
    [422, 218, 'H', 'Head and work lights, overhead guard'], [522, 432, 'F', 'Fuse and relay box'],
  ] };

L.tractor = { mid: 420,
  outline: [
    ['circ', 320, 590, 55, 'dark'], ['circ', 880, 540, 110, 'dark'], ['path', 'M150 420 H600 V540 H150 Z'], ['rect', 600, 200, 260, 320, 8, 'glass'],
    ['rect', 600, 500, 280, 60, 4], ['path', 'M980 520 L1080 560 L1085 570 L975 535 Z', 'metal'], ['rect', 100, 430, 50, 110, 4, 'dark'],
  ],
  harness: [H('engine', '180,450 560,450 560,530 180,530 180,450'), H('main', '560,500 900,500'), H('cab', '620,260 840,260 840,480'), H('impl', '900,480 1000,500 1060,500'), H('lights', '200,450 162,428')],
  connectors: [C('X1', 700, 300), C('X2', 560, 500, -8, 20), C('X3', 1000, 500, 0, -12)],
  items: [
    [382, 470, 'Y', 'Fuel shut-off solenoid, injection pump'], [422, 520, 'PSW', 'Oil pressure switch'], [232, 450, 'SEND', 'Coolant temperature sender'],
    [262, 462, 'TSW', 'Coolant temperature switch'], [642, 540, 'SEND', 'Fuel level sender, under the cab step'], [662, 470, 'SW', 'Clutch pedal switch'],
    [702, 458, 'SW', 'Gear lever neutral switch'], [922, 520, 'Y', 'PTO clutch solenoid, rear housing'], [792, 380, 'SW', 'PTO switch'],
    [622, 562, 'Y', '4WD solenoid, transfer housing'], [862, 562, 'Y', 'Diff lock solenoid'], [962, 460, 'POS3', 'Hitch position sensor, rock shaft'],
    [1042, 552, 'POS3', 'Draft sensing pins, lower links'], [942, 490, 'Y', 'Hitch control valve solenoids'], [1060, 500, 'H', '7-pin trailer socket'],
    [180, 480, 'G', 'Battery, front of the bonnet'], [522, 522, 'M', 'Starter motor'], [262, 502, 'G', 'Alternator'], [160, 425, 'H', 'Head lamps'],
    [742, 300, 'ECU', 'Hitch controller (where fitted)'],
  ] };

const PIEZO = ['Impact (piezo) pad', 'Tap the pad: the loss count on the monitor must rise.'];
L.combine = { mid: 420,
  outline: [
    ['path', 'M40 560 L270 560 L290 450 L260 430 L90 480 Z', 'metal'], ['path', 'M270 550 L470 440 L490 480 L290 580 Z'], ['rect', 470, 300, 620, 300, 6],
    ['rect', 640, 180, 300, 120, 4, 'light'], ['rect', 470, 150, 170, 150, 8, 'glass'], ['circ', 560, 600, 80, 'dark'], ['circ', 1010, 620, 50, 'dark'],
    ['path', 'M940 220 L1200 200 L1200 215 L940 235 Z'], ['rect', 960, 230, 120, 70, 6, 'metal'],
  ],
  harness: [H('engine', '960,262 1080,262 1080,300'), H('main', '640,320 1060,320'), H('main', '520,590 1060,590'), H('impl', '480,320 470,440 300,520'), H('cab', '490,200 620,200 620,300'), H('battery', '1010,335 1040,300')],
  connectors: [C('X1', 560, 260), C('X2', 480, 320, -10, -10), C('X3', 960, 320, 8, -10)],
  items: [
    [1002, 270, 'ECU', 'Engine ECU'], [600, 280, 'ECU', 'Machine controller, behind the seat'], [630, 302, 'F', 'Fuse and relay box'], [500, 200, 'ECU', 'Cab display / monitor'],
    [1042, 300, 'HALL', 'Crankshaft sensor'], [1070, 250, 'NTC', 'Coolant temperature'], [600, 430, 'IND', 'Drum / rotor speed'], [600, 560, 'IND', 'Cleaning fan speed'],
    [760, 400, 'IND', 'Clean grain elevator speed'], [900, 560, 'IND', 'Returns elevator speed'], [200, 558, 'POS3', 'Header height sensor'],
    [330, 500, 'Y', 'Reel drive valve'], [420, 470, 'Y', 'Header engage, feeder drive'], [700, 330, 'Y', 'Separator engage (belt tensioner)'], [930, 240, 'Y', 'Unload auger engage'],
    [800, 202, 'LSW', 'Grain tank full sensor', 'Level sensor (paddle or proximity)', 'Cover the sensor face: the tank-full warning must come on.'], [1060, 572, 'SEND', 'Grain loss sensors, sieve and walkers', ...PIEZO], [640, 500, 'M', 'Concave adjust motor'],
    [820, 540, 'M', 'Sieve adjust motor'], [1010, 335, 'G', 'Batteries, platform below the engine'], [990, 300, 'G', 'Alternator'], [480, 160, 'H', 'Cab roof and header lights'],
  ] };

const CT = ['Current transformer', 'Never open-circuit while loaded: short S1-S2 first.'];
L['generator-set'] = { mid: 420,
  outline: [
    ['rect', 80, 560, 1100, 40, 4, 'dark'], ['rect', 520, 330, 360, 230, 8], ['rect', 220, 360, 300, 200, 8, 'metal'], ['rect', 900, 280, 90, 280, 4, 'light'],
    ['rect', 300, 200, 160, 130, 6], ['rect', 560, 200, 260, 60, 20, 'metal'], ['rect', 1000, 520, 100, 40, 4, 'dark'],
    ['text', 650, 460, 'ENGINE'], ['text', 300, 470, 'ALTERNATOR'], ['rect', 360, 330, 40, 30, 2, 'dark'], ['text', 600, 190, 'SILENCER'], ['text', 905, 270, 'RADIATOR'], ['text', 1005, 510, 'BATTERIES'], ['text', 315, 193, 'CONTROL PANEL'],
  ],
  harness: [H('engine', '540,350 860,350 860,540 540,540 540,350'), H('main', '380,330 380,370 540,380'), H('main', '300,330 300,365'), H('battery', '1000,540 570,545')],
  connectors: [C('X1', 380, 345, 10, 0), C('X2', 540, 380, -26, -6)],
  items: [
    [380, 262, 'ECU', 'Genset controller, panel door'], [440, 225, 'SW', 'Emergency stop button'], [330, 300, 'F', 'Fuse and relay board (crank, fuel), panel'],
    [262, 380, 'ECU', 'AVR, alternator terminal box'], [232, 452, 'SEND', 'Current transformers, output cables', ...CT], [480, 290, 'K', 'Output breaker and its coils', 'Breaker (motorised / shunt trip)', 'Coil resistance per the maker; set stopped and isolated, check each pole.'],
    [565, 502, 'IND', 'Magnetic pick-up, flywheel housing'], [700, 522, 'SEND', 'Oil pressure sender'], [725, 532, 'PSW', 'Low oil pressure switch'],
    [860, 322, 'SEND', 'Coolant temperature sender'], [880, 335, 'TSW', 'High coolant temperature switch'], [950, 285, 'LSW', 'Low coolant level switch, radiator top'],
    [650, 402, 'Y', 'Fuel solenoid (stop), injection pump'], [700, 580, 'SEND', 'Fuel level sender, base tank'], [565, 545, 'M', 'Starter motor'],
    [860, 422, 'G', 'Charge alternator'], [1040, 522, 'G', 'Batteries'], [420, 320, 'G', 'Battery charger, in the panel', 'Battery charger', 'Mains present: float voltage at the battery with the set stopped.'], [802, 552, 'H', 'Coolant jacket heater (mains)', ...HEATER],
  ] };

L['marine-inboard'] = { mid: 400,
  outline: [
    ['path', 'M30 330 L70 600 Q600 720 1230 580 L1250 330', 'light'], ['text', 1080, 560, 'HULL'], ['rect', 400, 330, 380, 220, 8], ['rect', 780, 380, 120, 140, 6, 'metal'],
    ['rect', 900, 500, 300, 12, 2, 'metal'], ['rect', 420, 280, 300, 50, 6, 'metal'], ['rect', 100, 200, 180, 100, 6], ['rect', 200, 520, 120, 60, 4, 'dark'],
    ['rect', 735, 285, 80, 45, 10, 'metal'], ['text', 820, 300, 'EXHAUST ELBOW'], ['text', 540, 460, 'ENGINE'], ['text', 110, 190, 'HELM PANEL'], ['text', 795, 470, 'GEARBOX'], ['text', 205, 600, 'BATTERIES'], ['text', 1000, 495, 'PROPELLER SHAFT'],
  ],
  harness: [H('engine', '420,340 770,340 770,540 420,540 420,340'), H('main', '420,420 300,420 190,300'), H('battery', '320,540 470,530')],
  connectors: [C('X1', 300, 420, 0, -12), C('X2', 420, 420, 10, 16)],
  items: [
    [190, 250, 'ECU', 'Instrument and alarm panel, helm'], [150, 272, 'SW', 'Key switch, helm'], [232, 282, 'H', 'Alarm buzzer, helm panel'],
    [442, 420, 'F', 'Engine fuse and relay box (glow, start)'], [600, 532, 'SEND', 'Oil pressure sender'], [632, 538, 'PSW', 'Low oil pressure switch'],
    [702, 352, 'SEND', 'Coolant temperature sender'], [732, 358, 'TSW', 'High coolant temperature switch'], [762, 300, 'TSW', 'Exhaust elbow temperature switch (raw-water flow)'],
    [522, 452, 'Y', 'Stop solenoid, injection pump'], [562, 362, 'H', 'Glow plugs', ...HEATER], [832, 372, 'SW', 'Neutral safety switch, gearbox'],
    [452, 382, 'G', 'Alternator (W terminal to the tachometer)'], [472, 522, 'M', 'Starter motor'], [262, 552, 'G', 'Batteries'],
    [700, 615, 'M', 'Bilge pump, lowest point'], [740, 612, 'LSW', 'Bilge float switch'],
  ] };

L.outboard = { mid: 300,
  outline: [
    ['rect', 120, 250, 60, 320, 4, 'light'], ['path', 'M230 120 Q230 90 260 90 H560 Q600 90 600 130 V340 H230 Z'], ['path', 'M300 340 H520 L500 600 H330 Z', 'metal'],
    ['path', 'M300 600 H540 Q620 620 600 660 H320 Q260 640 300 600 Z', 'metal'], ['path', 'M610 630 L650 570 L665 635 L650 680 Z', 'metal'], ['rect', 180, 300, 60, 120, 4, 'metal'],
    ['rect', 900, 200, 140, 120, 6], ['rect', 1080, 220, 100, 70, 6], ['rect', 950, 560, 140, 70, 4, 'dark'], ['text', 905, 190, 'CONTROL BOX'], ['text', 1080, 210, 'KEY PANEL'], ['text', 955, 650, 'BATTERY'], ['text', 112, 600, 'TRANSOM'], ['text', 250, 82, 'COWL'], ['text', 350, 470, 'MIDSECTION'], ['text', 380, 650, 'GEARCASE'],
  ],
  harness: [H('engine', '260,150 560,150 560,320 260,320 260,150'), H('main', '260,300 200,300 200,250 900,250'), H('main', '1040,250 1080,250'), H('battery', '950,580 640,580 640,330 560,320')],
  connectors: [C('X1', 200, 250, -30, -6), C('X2', 900, 250, -8, -12)],
  items: [
    [402, 200, 'ECU', 'Engine control unit, under the cowl'], [332, 130, 'HALL', 'Crankshaft position, under the flywheel'], [502, 140, 'HALL', 'Camshaft position'],
    [462, 252, 'P3', 'Manifold absolute pressure'], [422, 262, 'NTC', 'Intake air temperature'], [522, 232, 'NTC', 'Cylinder head temperature'],
    [302, 262, 'POS3', 'Throttle position, throttle body'], [482, 302, 'PSW', 'Oil pressure switch'], [282, 302, 'SW', 'Water-in-fuel, fuel filter'],
    [382, 242, 'INJ', 'Injectors'], [532, 182, 'Y', 'Ignition coils, one per cylinder', 'Ignition coil', 'Primary and secondary resistance per the maker; spark test.'],
    [302, 190, 'M', 'Electric fuel pump, vapour separator'], [562, 282, 'G', 'Rectifier / regulator'], [542, 210, 'K', 'Starter relay'],
    [222, 332, 'K', 'Trim UP and DOWN relays'], [212, 412, 'M', 'Trim and tilt motor'], [242, 382, 'SEND', 'Trim sender, swivel bracket'],
    [952, 242, 'SW', 'Neutral start switch, control box'], [1122, 252, 'SW', 'Key switch and lanyard stop, helm'], [1002, 592, 'G', 'Battery'],
  ] };

module.exports = { LAYOUTS: L };
