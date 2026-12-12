"""Hydraulic, hose, gear and undercarriage illustrations. Run: python -I gen_mech.py <outdir>"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from svgkit import Svg, INK, DIM, AMBER, SKY, RED, GREEN, OIL  # noqa: E402

OUT = sys.argv[1]
FIGS = {}


def fig(name):
    def deco(fn):
        FIGS[name] = fn
        return fn
    return deco


@fig('hose-construction-fittings')
def hose():
    s = Svg(920, 520, 'Hydraulic hose construction and the common end-fitting types',
            'Cutaway of a hydraulic hose showing inner tube, reinforcement and cover, and the sealing method of JIC 37 degree flare, ORFS O-ring face seal, BSPP with bonded seal, metric 24 degree cone and SAE code 61 and 62 four-bolt flange fittings.')
    s.heading('Hydraulic hose: layers and end fittings', 'Replace a hose with one of the same pressure rating, size and fitting ends. Identify the seal type before ordering.')
    # cutaway layers
    y0 = 80
    s.rect(40, y0 + 40, 560, 70, stroke=INK, rx=35, sw=2)
    s.rect(140, y0 + 50, 460, 50, stroke=AMBER, rx=25, sw=2)
    s.rect(240, y0 + 58, 360, 34, stroke=SKY, rx=17, sw=2)
    for i in range(16):
        x = 150 + i * 28
        s.line(x, y0 + 52, x + 14, y0 + 98, stroke=AMBER, sw=1)
    s.label(90, y0 + 75, 'Outer cover: abrasion and weather', 40, y0 + 20)
    s.label(190, y0 + 60, 'Reinforcement: textile braid, wire braid or wire spiral (higher pressure)', 200, y0 + 140, fill=AMBER)
    s.label(400, y0 + 75, 'Inner tube: carries the oil', 470, y0 + 20, fill=SKY)
    s.text(620, y0 + 70, 'Layflat line printed on the cover', size=11, fill=DIM)
    s.text(620, y0 + 86, 'shows twist after fitting.', size=11, fill=DIM)
    s.text(620, y0 + 102, 'The printed brand line also carries', size=11, fill=DIM)
    s.text(620, y0 + 118, 'size, standard and working pressure.', size=11, fill=DIM)
    # fittings row
    names = [
        ('JIC 37 flare', 'metal cone on 37 flare (SAE J514)'),
        ('ORFS', 'O-ring in a flat face (SAE J1453)'),
        ('BSPP', 'parallel thread + bonded seal'),
        ('Metric 24 cone', 'cutting ring or O-ring cone (ISO 8434-1)'),
        ('4-bolt flange', 'O-ring, code 61 or 62 (code 62 = higher pressure)'),
    ]
    for i, (nm, how) in enumerate(names):
        x = 40 + i * 176
        y = 280
        s.rect(x, y, 160, 150, stroke=DIM, rx=8, sw=1)
        s.text(x + 80, y + 22, nm, size=13, fill=AMBER, anchor='middle', weight='bold')
        cx, cy = x + 80, y + 80
        if i == 0:
            s.poly([(cx - 40, cy - 20), (cx + 10, cy - 20), (cx + 30, cy), (cx + 10, cy + 20), (cx - 40, cy + 20)], stroke=INK)
            s.line(cx + 10, cy - 20, cx + 30, cy, stroke=AMBER, sw=3); s.line(cx + 10, cy + 20, cx + 30, cy, stroke=AMBER, sw=3)
        elif i == 1:
            s.rect(cx - 40, cy - 20, 60, 40, stroke=INK, rx=2); s.line(cx + 20, cy - 20, cx + 20, cy + 20, stroke=INK, sw=3)
            s.circle(cx + 20, cy, 6, stroke=RED, sw=3)
        elif i == 2:
            s.rect(cx - 40, cy - 16, 50, 32, stroke=INK, rx=2)
            for k in range(5):
                s.line(cx - 36 + k * 9, cy - 16, cx - 31 + k * 9, cy + 16, stroke=DIM, sw=1)
            s.rect(cx + 10, cy - 22, 10, 44, stroke=RED, rx=2)
        elif i == 3:
            s.poly([(cx - 40, cy - 18), (cx, cy - 18), (cx + 24, cy - 6), (cx + 24, cy + 6), (cx, cy + 18), (cx - 40, cy + 18)], stroke=INK)
            s.line(cx, cy - 18, cx + 24, cy - 6, stroke=AMBER, sw=3)
        else:
            s.rect(cx - 45, cy - 30, 90, 60, stroke=INK, rx=4)
            for dx, dy in ((-32, -18), (32, -18), (-32, 18), (32, 18)):
                s.circle(cx + dx, cy + dy, 5, stroke=DIM)
            s.circle(cx, cy, 14, stroke=RED, sw=3)
        words = how.split(' ')
        line1, line2 = ' '.join(words[:4]), ' '.join(words[4:])
        s.text(x + 80, y + 128, line1, size=10, fill=DIM, anchor='middle')
        s.text(x + 80, y + 142, line2, size=10, fill=DIM, anchor='middle')
    s.text(40, 460, 'Do not mix look-alikes: a JIC 37 and a 45 flare, or BSPP and NPT threads, can start to engage and then leak or blow off.', size=11, fill=INK)
    s.text(40, 480, 'O-ring fittings: use a new O-ring of the right material every time, lightly oiled. Tighten to the manual torque, not by feel.', size=11, fill=INK)
    s.text(40, 504, 'DANGER: never feel for a pinhole leak with your hand. Oil at working pressure penetrates skin: use cardboard, and get medical help at once if injected.', size=11, fill=RED)
    return s


@fig('hose-routing-rules')
def routing():
    s = Svg(920, 500, 'Hydraulic hose routing: wrong and right installations',
            'Pairs of drawings showing hose installation rules: no twist, allow slack for length change under pressure, keep the minimum bend radius away from the fitting, avoid rubbing with clamps and guards.')
    s.heading('Hose routing: most hose failures are installation faults', 'Each pair: WRONG on the left (red), RIGHT on the right (green).')
    pairs = [
        ('Twisted hose', 'A twist of a few degrees shortens hose life a lot. Line up the layflat stripe.'),
        ('No slack', 'Hose length changes under pressure (about +2 % to -4 %). Leave a small loop.'),
        ('Bend at the fitting', 'Keep a straight length after the fitting before the bend starts.'),
        ('Rubbing', 'Clamp so hoses cannot touch each other or edges. Use a sleeve where they must cross.'),
    ]
    for i, (nm, rule) in enumerate(pairs):
        x = 30 + (i % 2) * 450
        y = 70 + (i // 2) * 200
        s.rect(x, y, 430, 180, stroke=DIM, rx=10, sw=1)
        s.text(x + 15, y + 22, nm, size=13, fill=AMBER, weight='bold')
        # wrong
        bx, by = x + 20, y + 40
        s.rect(bx, by + 30, 18, 40, stroke=INK, rx=2)
        s.rect(bx + 172, by + 30, 18, 40, stroke=INK, rx=2)
        if i == 0:
            s.path(f'M{bx + 18} {by + 50} C{bx + 70} {by + 10}, {bx + 120} {by + 90}, {bx + 172} {by + 50}', stroke=RED, sw=6)
            for k in range(5):
                s.line(bx + 40 + k * 26, by + 30 + (k % 2) * 30, bx + 52 + k * 26, by + 70 - (k % 2) * 30, stroke=RED, sw=1)
        elif i == 1:
            s.line(bx + 18, by + 50, bx + 172, by + 50, stroke=RED, sw=6)
        elif i == 2:
            s.path(f'M{bx + 18} {by + 50} Q{bx + 30} {by + 50} {bx + 34} {by + 100}', stroke=RED, sw=6)
        else:
            s.line(bx + 18, by + 45, bx + 172, by + 45, stroke=RED, sw=6); s.line(bx + 18, by + 58, bx + 172, by + 58, stroke=RED, sw=6)
            s.text(bx + 95, by + 85, 'touching', size=10, fill=RED, anchor='middle')
        # right
        gx = x + 230
        s.rect(gx, by + 30, 18, 40, stroke=INK, rx=2)
        s.rect(gx + 172, by + 30, 18, 40, stroke=INK, rx=2)
        if i == 0:
            s.path(f'M{gx + 18} {by + 50} C{gx + 70} {by + 20}, {gx + 120} {by + 80}, {gx + 172} {by + 50}', stroke=GREEN, sw=6)
            s.path(f'M{gx + 18} {by + 50} C{gx + 70} {by + 20}, {gx + 120} {by + 80}, {gx + 172} {by + 50}', stroke=INK, sw=1, dash='4 4')
        elif i == 1:
            s.path(f'M{gx + 18} {by + 50} Q{gx + 95} {by + 100} {gx + 172} {by + 50}', stroke=GREEN, sw=6)
        elif i == 2:
            s.path(f'M{gx + 18} {by + 50} L{gx + 50} {by + 50} Q{gx + 90} {by + 50} {gx + 90} {by + 100}', stroke=GREEN, sw=6)
        else:
            s.line(gx + 18, by + 40, gx + 172, by + 40, stroke=GREEN, sw=6); s.line(gx + 18, by + 66, gx + 172, by + 66, stroke=GREEN, sw=6)
            s.rect(gx + 85, by + 30, 20, 46, stroke=INK, rx=3); s.text(gx + 95, by + 92, 'clamp', size=10, fill=GREEN, anchor='middle')
        s.text(x + 15, y + 160, rule, size=11, fill=DIM)
    s.text(30, 488, 'After any hose change: bleed air by cycling the function slowly, check the oil level, and look for leaks under pressure from a safe distance.', size=11, fill=INK)
    return s


@fig('cylinder-cutaway')
def cylinder():
    s = Svg(920, 420, 'Hydraulic cylinder cutaway: parts and seals',
            'Cutaway of a double-acting hydraulic cylinder showing barrel, piston with piston seal and wear rings, rod, gland with rod seal, buffer seal and wiper, cushion, and the cap and rod end ports.')
    s.heading('Double-acting cylinder', 'Drift with the lever in neutral is usually the piston seal (or the valve). Oil on the rod is the rod seal or wiper.')
    s.rect(80, 120, 560, 140, stroke=INK, rx=8, sw=3)
    s.text(360, 112, 'Barrel (tube)', size=12, fill=DIM, anchor='middle')
    s.rect(60, 110, 30, 160, stroke=INK, rx=4, sw=2); s.text(75, 290, 'Cap end', size=11, fill=DIM, anchor='middle')
    s.rect(330, 126, 50, 128, stroke=AMBER, rx=4, sw=3); s.text(355, 280, 'Piston', size=11, fill=AMBER, anchor='middle')
    for x in (338, 362):
        s.rect(x, 126, 8, 128, stroke=RED, rx=2, sw=1)
    s.rect(350, 126, 6, 128, stroke=GREEN, rx=2, sw=1)
    s.rect(380, 170, 470, 40, stroke=INK, rx=4, sw=2); s.text(720, 230, 'Rod (chromed)', size=11, fill=DIM, anchor='middle')
    s.rect(600, 140, 60, 100, stroke=INK, rx=4, sw=2); s.text(630, 300, 'Gland (head)', size=11, fill=DIM, anchor='middle')
    for x, col in ((606, GREEN), (618, RED), (632, RED), (648, AMBER)):
        s.rect(x, 160, 6, 10, stroke=col, rx=1, sw=1); s.rect(x, 210, 6, 10, stroke=col, rx=1, sw=1)
    s.rect(110, 160, 40, 60, stroke=DIM, rx=4, dash='4 3'); s.text(130, 150, 'cushion', size=10, fill=DIM, anchor='middle')
    s.rect(160, 100, 24, 20, stroke=SKY, rx=2, sw=2); s.text(172, 92, 'Port A (cap side)', size=10, fill=SKY, anchor='middle')
    s.rect(560, 100, 24, 20, stroke=SKY, rx=2, sw=2); s.text(572, 92, 'Port B (rod side)', size=10, fill=SKY, anchor='middle')
    s.legend(690, 120, [(RED, 'Seals (piston, rod, buffer)'), (GREEN, 'Wear rings (guide, not seal)'), (AMBER, 'Wiper (keeps dirt out)')])
    s.text(40, 340, 'Force = pressure x area. Cap side area = pi x D^2 / 4; rod side area = pi x (D^2 - d^2) / 4. At the same pressure the cylinder pushes harder than it pulls,', size=11, fill=INK)
    s.text(40, 358, 'and retracts faster for the same flow. Use the hydraulic simulator on this page to calculate both for your cylinder.', size=11, fill=INK)
    s.text(40, 380, 'Scored rod = new seals fail fast: inspect the chrome for pits and scratches whenever seals are changed.', size=11, fill=DIM)
    s.text(40, 404, 'DANGER: support the boom or attachment mechanically before opening any cylinder line; a load can drop when pressure is released.', size=11, fill=RED)
    return s


@fig('control-valve-spool')
def spool():
    s = Svg(920, 440, 'Directional control valve spool in neutral, extend and retract positions',
            'Three positions of an open-centre spool valve: neutral with pump flow to tank and ports A and B blocked; extend with pump to A and B to tank; retract with pump to B and A to tank. Load check valve and port relief valve are shown.')
    s.heading('Control valve spool: how one lever moves one cylinder', 'P = pump, T = tank, A and B = cylinder ports. Open-centre valve shown (most older excavators and loaders).')
    for k, (nm, a, b) in enumerate([('Neutral', 'blocked', 'blocked'), ('Extend (lever forward)', 'P to A', 'B to T'), ('Retract (lever back)', 'P to B', 'A to T')]):
        y = 80 + k * 110
        s.text(40, y + 20, nm, size=13, fill=AMBER, weight='bold')
        s.rect(220, y, 420, 70, stroke=INK, rx=6, sw=2)
        off = (0, 30, -30)[k]
        for j in range(4):
            s.rect(250 + j * 100 + off, y + 8, 40, 54, stroke=AMBER, rx=3, sw=2)
        s.line(250 + off, y + 35, 590 + off, y + 35, stroke=AMBER, sw=3)
        for j, port in enumerate(['T', 'A', 'P', 'B', 'T']):
            x = 240 + j * 90
            s.text(x, y + 88, port, size=12, fill=SKY if port == 'P' else (DIM if port == 'T' else INK), anchor='middle', weight='bold')
            s.line(x, y + 70, x, y + 76, stroke=DIM, sw=2)
        s.text(660, y + 30, f'Port A: {a}', size=12, fill=INK)
        s.text(660, y + 50, f'Port B: {b}', size=12, fill=INK)
        if k == 0:
            s.text(660, y + 70, 'Pump flow: centre passage to tank', size=11, fill=DIM)
    s.text(40, 410, 'Load check valve: stops the load dropping when the spool first opens. Port relief: limits pressure in one circuit (and lets oil in to stop cavitation).', size=11, fill=DIM)
    s.text(40, 428, 'A sticking spool (dirt, varnish, bent linkage) gives a function that keeps moving or will not centre: stop and isolate the machine.', size=11, fill=RED)
    return s


@fig('planetary-final-drive')
def planetary():
    s = Svg(920, 460, 'Planetary gear set in a final drive or swing drive',
            'Sun gear driven by the hydraulic motor, planet gears on a carrier, and a fixed ring gear. With the ring held, the carrier turns slower than the sun by the ratio 1 + ring teeth / sun teeth.')
    s.heading('Planetary reduction: final drives and swing drives', 'A hydraulic motor spins fast with low torque; the planetary set turns that into slow, high torque at the sprocket or swing pinion.')
    cx, cy = 260, 260
    s.circle(cx, cy, 150, stroke=INK, sw=3); s.circle(cx, cy, 136, stroke=DIM, sw=1, )
    for t in range(48):
        a = t * 2 * math.pi / 48
        s.line(cx + 136 * math.cos(a), cy + 136 * math.sin(a), cx + 146 * math.cos(a), cy + 146 * math.sin(a), stroke=DIM, sw=1)
    s.circle(cx, cy, 40, stroke=AMBER, sw=3); s.text(cx, cy + 4, 'Sun', size=12, fill=AMBER, anchor='middle', weight='bold')
    for k in range(3):
        a = k * 2 * math.pi / 3 - math.pi / 2
        px, py = cx + 88 * math.cos(a), cy + 88 * math.sin(a)
        s.circle(px, py, 46, stroke=SKY, sw=3); s.text(px, py + 4, 'Planet', size=11, fill=SKY, anchor='middle')
        s.circle(px, py, 6, stroke=GREEN, fill=GREEN, sw=1)
    s.path(f'M{cx} {cy - 88} L{cx + 76} {cy + 44} L{cx - 76} {cy + 44} Z', stroke=GREEN, sw=2, dash='6 4')
    s.text(cx, cy + 180, 'Ring gear (fixed in the housing)', size=12, fill=INK, anchor='middle')
    s.text(cx + 100, cy - 30, 'carrier', size=11, fill=GREEN)
    s.text(470, 120, 'With the ring held:', size=13, fill=AMBER, weight='bold')
    s.text(470, 145, 'Input = sun (from the motor)', size=12)
    s.text(470, 165, 'Output = carrier (to the next stage or the hub)', size=12)
    s.text(470, 190, 'Ratio i = 1 + Zring / Zsun', size=14, fill=AMBER, weight='bold')
    s.text(470, 214, 'Example: ring 84 teeth, sun 21 teeth: i = 1 + 84/21 = 5.', size=12)
    s.text(470, 234, 'Two stages in series multiply: 5 x 5 = 25.', size=12)
    s.text(470, 254, 'Output torque = input torque x i x efficiency.', size=12)
    s.text(470, 290, 'Service and faults', size=13, fill=AMBER, weight='bold')
    s.text(470, 312, 'Oil level by the plug at the stated position; change interval in the manual.', size=11, fill=DIM)
    s.text(470, 330, 'Metal flakes on the magnetic plug: bearing or gear wear. Milky oil: water', size=11, fill=DIM)
    s.text(470, 348, 'past the floating (duo-cone) seal. Oil on the hub face: floating seal.', size=11, fill=DIM)
    s.text(470, 366, 'Noise that changes with travel direction: planet bearings.', size=11, fill=DIM)
    s.text(470, 400, 'DANGER: a final drive can be hot and pressurised. Let it cool and', size=11, fill=RED)
    s.text(470, 418, 'crack the plug slowly with the plug turned to the side, never facing you.', size=11, fill=RED)
    return s


@fig('gear-types')
def gears():
    s = Svg(920, 360, 'Gear types used in plant machinery',
            'Spur, helical, bevel, worm and rack and pinion gears with where each is found on construction machines.')
    s.heading('Gear types on plant machinery', 'Know the gear to know the noise, the wear pattern and the oil it needs.')
    items = [('Spur', 'Pumps, transmissions. Simple, noisy at speed.'), ('Helical', 'Transmissions. Quieter, thrust load on bearings.'),
             ('Bevel / spiral bevel', 'Axle differentials. Turns drive 90 degrees.'), ('Worm', 'Slow-turning drives. High ratio, self-locking.'),
             ('Planetary', 'Final drives, swing drives, powershift boxes.')]
    for i, (nm, use) in enumerate(items):
        x = 30 + i * 178
        s.rect(x, 70, 166, 240, stroke=DIM, rx=8, sw=1)
        s.text(x + 83, 92, nm, size=13, fill=AMBER, anchor='middle', weight='bold')
        cx, cy = x + 83, 170
        if i == 0:
            s.circle(cx, cy, 44, stroke=INK)
            for t in range(16):
                a = t * 2 * math.pi / 16
                s.line(cx + 44 * math.cos(a), cy + 44 * math.sin(a), cx + 54 * math.cos(a), cy + 54 * math.sin(a), stroke=INK, sw=3)
        elif i == 1:
            s.rect(cx - 45, cy - 40, 90, 80, stroke=INK, rx=6)
            for t in range(7):
                s.line(cx - 40 + t * 13, cy - 40, cx - 52 + t * 13 + 20, cy + 40, stroke=INK, sw=2)
        elif i == 2:
            s.poly([(cx - 50, cy + 30), (cx + 50, cy + 30), (cx + 20, cy - 20), (cx - 20, cy - 20)], stroke=INK)
            s.poly([(cx + 20, cy - 20), (cx + 50, cy - 50), (cx + 60, cy + 10), (cx + 50, cy + 30)], stroke=SKY)
        elif i == 3:
            s.rect(cx - 50, cy - 12, 100, 24, stroke=INK, rx=12)
            for t in range(8):
                s.line(cx - 44 + t * 12, cy - 12, cx - 38 + t * 12, cy + 12, stroke=INK, sw=2)
            s.circle(cx, cy + 50, 30, stroke=SKY)
        else:
            s.circle(cx, cy, 50, stroke=INK); s.circle(cx, cy, 16, stroke=AMBER)
            for k in range(3):
                a = k * 2 * math.pi / 3
                s.circle(cx + 32 * math.cos(a), cy + 32 * math.sin(a), 15, stroke=SKY)
        words = use.split(' ')
        s.text(x + 83, 262, ' '.join(words[:3]), size=11, fill=DIM, anchor='middle')
        s.text(x + 83, 278, ' '.join(words[3:6]), size=11, fill=DIM, anchor='middle')
        s.text(x + 83, 294, ' '.join(words[6:]), size=11, fill=DIM, anchor='middle')
    s.text(30, 344, 'Gear oil is not engine oil: use the grade and viscosity the manual gives for each box (some need limited-slip or wet-brake additives).', size=11, fill=INK)
    return s


@fig('undercarriage')
def undercarriage():
    s = Svg(920, 440, 'Crawler undercarriage parts and track tension',
            'Side view of an excavator track frame: front idler with recoil spring and grease track adjuster, carrier rollers, track rollers, drive sprocket with final drive, and the track chain with links, pins, bushings and shoes. Track sag measurement is shown.')
    s.heading('Crawler undercarriage', 'Correct track tension is the cheapest undercarriage life you can buy: too tight wears pins, bushings and sprocket fast.')
    s.path('M120 300 Q60 300 60 240 Q60 180 120 180 L760 180 Q820 180 820 240 Q820 300 760 300 Z', stroke=INK, sw=6)
    s.circle(120, 240, 52, stroke=AMBER, sw=3); s.text(120, 244, 'Idler', size=12, fill=AMBER, anchor='middle')
    s.circle(760, 240, 56, stroke=AMBER, sw=3); s.text(760, 236, 'Sprocket', size=12, fill=AMBER, anchor='middle'); s.text(760, 252, '(final drive)', size=10, fill=DIM, anchor='middle')
    for k in range(7):
        x = 220 + k * 72
        s.circle(x, 284, 18, stroke=SKY, sw=2)
    s.text(440, 330, 'Track rollers (carry the machine)', size=11, fill=SKY, anchor='middle')
    for x in (330, 560):
        s.circle(x, 186, 14, stroke=SKY, sw=2)
    s.text(445, 164, 'Carrier rollers (hold up the top run)', size=11, fill=SKY, anchor='middle')
    s.line(172, 240, 182, 240, stroke=INK, sw=4)
    s.rect(182, 230, 100, 20, stroke=RED, rx=4, sw=2); s.text(232, 245, 'Adjuster', size=10, fill=RED, anchor='middle')
    s.path('M286 240 ' + ' '.join(f'L{290 + k * 12} {232 if k % 2 == 0 else 248}' for k in range(13)) + ' L450 240', stroke=GREEN, sw=2)
    s.text(370, 222, 'Recoil spring', size=11, fill=GREEN, anchor='middle')
    s.circle(205, 230, 5, stroke=RED, fill=RED)
    s.label(205, 230, 'Grease valve: adds or releases tension', 230, 140, fill=RED)
    s.text(40, 112, 'Idler is pushed forward by the grease adjuster; the recoil spring behind it absorbs shocks (a rock in the chain).', size=11, fill=DIM)
    s.path('M400 180 Q460 205 520 180', stroke=AMBER, sw=2, dash='4 3')
    s.line(460, 178, 460, 196, stroke=AMBER, sw=2)
    s.text(470, 205, 'sag', size=11, fill=AMBER)
    s.text(40, 370, 'Measure sag the way the manual says (machine position, which rollers, and the allowed range): values differ between machines.', size=11, fill=INK)
    s.text(40, 388, 'Tension in the conditions you work in: mud packs the chain and tightens it, so check on site after cleaning.', size=11, fill=DIM)
    s.text(40, 406, 'Wear to measure: pin and bushing (chain pitch over 4 links), roller and idler tread, sprocket teeth hooking, shoe grouser height.', size=11, fill=DIM)
    s.text(40, 428, 'DANGER: the adjuster holds grease at very high pressure behind a strong spring. Loosen the valve slowly, a turn at most, and never stand in front of it.', size=11, fill=RED)
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGS.items():
        svg = fn().render()
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8').write(svg)
        print(name, len(svg))
