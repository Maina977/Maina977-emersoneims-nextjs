"""Drawings for the most-asked machine problems (2026-12-12): fuel bleeding after
running dry, track sag and adjuster, swing bearing rock test, DPF / DEF
aftertreatment, boom drift (cylinder or valve), loader transmission pressure test.
Original line art; values that differ by machine are pointed to the manual.
Run: python -I gen_faq.py <outdir>"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from svgkit import Svg, INK, DIM, AMBER, SKY, RED, GREEN, FUEL, AIR, HOT, COOL  # noqa: E402

OUT = sys.argv[1]
FIGS = {}


def fig(name):
    def deco(fn):
        FIGS[name] = fn
        return fn
    return deco


@fig('fuel-bleed-after-running-dry')
def bleed():
    s = Svg(920, 540, 'Bleeding air from a common-rail fuel system after running out of fuel',
            'Low-pressure side from the tank through the water separator, hand priming pump and main filter bleed screw to the supply pump inlet, where the air is bled; the high-pressure pump, rail and injector pipes are never opened. Numbered steps: refill, drain water, prime until bubble-free fuel, tighten, crank in short bursts with rests.')
    s.heading('Ran out of fuel? Bleed the low-pressure side only', 'Air is pushed out up to the supply pump inlet. The high-pressure side bleeds itself when the engine cranks.')
    y = 170
    # tank
    s.rect(30, y - 50, 110, 100, stroke=INK, rx=8); s.text(85, y + 70, 'Fuel tank', size=12, anchor='middle')
    s.rect(40, y, 90, 40, stroke=FUEL, fill='#3f3510', rx=4)
    s.text(85, y - 20, 'refill first', size=11, fill=AMBER, anchor='middle')
    # separator
    s.line(140, y + 20, 200, y + 20, stroke=FUEL, sw=4, arrow=True)
    s.rect(205, y - 30, 70, 90, stroke=INK, rx=10); s.rect(215, y + 32, 50, 22, stroke=SKY, rx=4)
    s.text(240, y + 82, 'Water separator', size=12, anchor='middle'); s.text(240, y + 98, 'drain the water', size=11, fill=SKY, anchor='middle')
    # priming pump
    s.line(275, y + 20, 335, y + 20, stroke=FUEL, sw=4, arrow=True)
    s.rect(340, y - 10, 70, 60, stroke=AMBER, rx=8); s.rect(360, y - 40, 30, 30, stroke=AMBER, rx=4)
    s.text(375, y + 82, 'Hand priming pump', size=12, anchor='middle'); s.text(375, y + 98, '(or electric lift pump)', size=11, fill=DIM, anchor='middle')
    # main filter with bleed screw
    s.line(410, y + 20, 470, y + 20, stroke=FUEL, sw=4, arrow=True)
    s.rect(475, y - 30, 80, 100, stroke=INK, rx=10); s.circle(540, y - 38, 8, stroke=AMBER, sw=3)
    s.label(540, y - 46, 'bleed screw: open, pump until fuel', 600, y - 88, fill=AMBER)
    s.text(604, y - 72, 'comes out with no bubbles, close', size=12, fill=AMBER)
    s.text(515, y + 92, 'Main fuel filter', size=12, anchor='middle')
    # supply pump
    s.line(555, y + 20, 615, y + 20, stroke=FUEL, sw=4, arrow=True)
    s.rect(620, y - 10, 90, 60, stroke=INK, rx=8); s.text(665, y + 25, 'supply pump', size=11, anchor='middle')
    s.text(665, y + 82, 'High-pressure pump', size=12, anchor='middle')
    # rail and injectors (danger)
    s.line(710, y + 20, 760, y + 20, stroke=RED, sw=4)
    s.rect(760, y - 20, 140, 24, stroke=RED, rx=6); s.text(830, y - 4, 'common rail', size=11, fill=RED, anchor='middle')
    for k in range(4):
        x = 775 + k * 34
        s.line(x, y + 4, x, y + 40, stroke=RED, sw=3); s.rect(x - 6, y + 40, 12, 26, stroke=RED, rx=3)
    s.text(830, y + 92, 'Never crack these pipes:', size=12, fill=RED, anchor='middle')
    s.text(830, y + 108, 'pressure can pierce skin', size=11, fill=RED, anchor='middle')
    s.rect(20, 300, 880, 1, stroke=DIM, sw=1)
    steps = [
        'Refill the tank. Fill well above the pick-up, and park level if the tank was run on a slope.',
        'Drain water and dirt from the separator bowl; check the bowl seal and the filter O-rings for air leaks.',
        'Open the bleed screw on the main filter (or the point the manual names). Pump the primer until fuel comes out with no bubbles.',
        'Close the screw while still pumping, then pump until the primer goes firm (the pump fills the line to the supply pump).',
        'Crank in short bursts (many manuals say about 20 seconds), then rest a minute or more so the starter cools.',
        'Still no start: re-bleed, check the lift pump runs (listen, or measure fuel at the filter), look for a sucking leak or a blocked tank vent.',
    ]
    for i, t in enumerate(steps):
        s.step(30, 336 + i * 30, i + 1, t)
    s.text(30, 524, 'Common-rail engines can take longer to start after bleeding while the rail builds pressure; do not keep cranking beyond the starter limit.', size=11, fill=DIM)
    return s


@fig('track-sag-and-adjuster')
def sag():
    s = Svg(920, 540, 'Measuring track sag and adjusting crawler track tension',
            'Side view of a crawler track raised off the ground showing where sag is measured between the carrier roller or track frame and the track shoe, and a cut-away of the track adjuster with the grease fitting, relief valve, grease cylinder and recoil spring. Too loose throws the track; too tight wears pins, bushings, sprockets and idlers and costs power.')
    s.heading('Track coming off? Measure the sag, then adjust with grease', 'Sag is measured the way the manual says, at the place it says, with the track cleaned of packed mud.')
    # undercarriage side view
    x0, x1, yb = 70, 610, 250
    s.path(f'M{x0 + 40} 140 L{x1 - 40} 140', stroke=INK, sw=3)
    s.circle(x0 + 40, 195, 55, stroke=INK)                    # idler
    s.circle(x1 - 40, 195, 55, stroke=INK)                    # sprocket
    for k in range(9):
        s.circle(x0 + 100 + k * 50, 255, 14, stroke=DIM, sw=1)   # track rollers
    s.circle(250, 140, 14, stroke=INK); s.circle(430, 140, 14, stroke=INK)  # carrier rollers
    # track chain with sag between carrier rollers
    s.path(f'M{x0 + 40} 140 L250 128 Q340 168 430 128 L{x1 - 40} 140', stroke=AMBER, sw=4)
    s.path(f'M{x0 - 15} 195 Q{x0 - 15} 270 {x0 + 40} 270 L{x1 - 40} 270 Q{x1 + 15} 270 {x1 + 15} 195', stroke=AMBER, sw=4)
    s.line(250, 110, 430, 110, stroke=SKY, sw=2, dash='6 4'); s.text(340, 102, 'straightedge (or the manual\'s reference)', size=11, fill=SKY, anchor='middle')
    s.line(340, 112, 340, 146, stroke=GREEN, sw=2, arrow=True); s.text(350, 180, 'sag', size=13, fill=GREEN, weight='bold')
    s.text(x0 + 40, 275 + 40, 'Idler', size=12, anchor='middle'); s.text(x1 - 40, 315, 'Sprocket', size=12, anchor='middle')
    s.text(340, 320, 'Raise or run the track as the manual says, then measure at the lowest point', size=11, fill=DIM, anchor='middle')
    # adjuster cut-away
    ax, ay = 650, 110
    s.rect(ax, ay, 240, 60, stroke=INK, rx=6)
    s.rect(ax + 10, ay + 12, 90, 36, stroke=SKY, fill='#0c2a3a', rx=4); s.text(ax + 55, ay + 35, 'grease', size=11, fill=SKY, anchor='middle')
    for k in range(7):
        s.path(f'M{ax + 110 + k * 17} {ay + 10} l8 40 l9 -40', stroke=AMBER, sw=2)
    s.text(ax + 175, ay + 80, 'recoil spring (huge stored force)', size=11, fill=RED, anchor='middle')
    s.circle(ax + 30, ay - 8, 7, stroke=AMBER, sw=3); s.label(ax + 30, ay - 15, 'grease fitting + relief valve', ax + 50, ay - 34, fill=AMBER)
    s.text(ax, ay + 112, 'Tighten: pump grease in.', size=12, fill=GREEN)
    s.text(ax, ay + 130, 'Loosen: open the relief valve slowly,', size=12, fill=GREEN)
    s.text(ax, ay + 146, 'a few turns only, stand to the side.', size=12, fill=GREEN)
    s.text(ax, ay + 168, 'Never remove the valve or the fitting.', size=12, fill=RED)
    s.text(ax, ay + 184, 'Never take the spring apart in the field.', size=12, fill=RED)
    s.rect(20, 350, 880, 1, stroke=DIM, sw=1)
    lines = [
        ('Too loose', 'track throws on turns and slopes, chain whips and wears sprocket teeth and the idler flanges.', RED),
        ('Too tight', 'pins, bushings, sprocket, idler and final drive bearings wear fast; the machine loses power and burns fuel.', RED),
        ('Will not tighten', 'grease leaks past the adjuster seal or the relief valve, or the cylinder is scored: grease comes back out.', AMBER),
        ('Keeps coming off at the right sag', 'check idler and sprocket alignment, broken guards, worn roller flanges and a bent track frame.', AMBER),
        ('Mud and stones', 'packed material tightens the track: set tension on the job site soil, clean the frame daily.', SKY),
    ]
    for i, (a, b, col) in enumerate(lines):
        s.text(30, 384 + i * 28, a + ':', size=12, fill=col, weight='bold'); s.text(260, 384 + i * 28, b, size=12)
    return s


@fig('swing-bearing-rock-test')
def swing():
    s = Svg(920, 540, 'Swing bearing rock (tilt) test with a dial indicator',
            'Excavator with the upper structure on the swing bearing. A dial indicator on a magnetic base is set on the undercarriage with its plunger on the bottom of the upper frame next to the bearing. The reading is taken with the bucket raised and again with the bucket pressing down so the front of the machine lifts slightly; the difference is the bearing play, compared with the limit in the manual. A table separates bearing play from swing motor, brake and gear faults.')
    s.heading('Swing knocking or loose? Measure the bearing before blaming the motor', 'Rock test: the change in the dial reading between the two positions is the bearing play.')
    # undercarriage
    s.rect(60, 330, 380, 50, stroke=INK, rx=24)
    # bearing
    s.rect(170, 300, 160, 30, stroke=AMBER, rx=4); s.text(250, 320, 'swing bearing', size=11, fill=AMBER, anchor='middle')
    # upper
    s.rect(90, 220, 330, 80, stroke=INK, rx=8); s.text(150, 262, 'upper structure', size=12, fill=DIM)
    # boom / arm / bucket
    s.path('M400 240 L590 205 L650 300', stroke=INK, sw=6)
    s.path('M640 300 l30 10 l-15 30 l-35 -10 z', stroke=INK)
    s.line(658, 345, 658, 385, stroke=GREEN, sw=2, arrow=True); s.text(668, 372, 'position 2: bucket presses down,', size=11, fill=GREEN)
    s.text(668, 388, 'front of the tracks just lifts', size=11, fill=GREEN)
    s.text(700, 230, 'position 1: bucket raised clear', size=11, fill=SKY)
    # dial indicator
    s.rect(300, 335, 30, 20, stroke=SKY, rx=3); s.line(315, 335, 315, 302, stroke=SKY, sw=2)
    s.circle(345, 330, 14, stroke=SKY); s.line(345, 330, 352, 322, stroke=SKY, sw=2)
    s.label(345, 344, 'dial indicator, magnetic base on the track frame,', 440, 430, fill=SKY)
    s.text(444, 446, 'plunger on the upper frame next to the bearing, front side', size=12, fill=SKY)
    steps = ['Clean and warm up; swing so the boom points over the idler (front) of the tracks.',
             'Bucket raised clear: set the dial to zero.',
             'Press the bucket down until the front of the tracks lifts slightly: read the dial.',
             'Raise the bucket again: the dial must come back to zero. Repeat 3 times; average.',
             'Repeat with the boom over each side if the manual says so. Compare with its limit.']
    for i, t in enumerate(steps):
        s.step(30, 80 + i * 26, i + 1, t)
    s.rect(20, 470, 880, 1, stroke=DIM, sw=1)
    s.text(30, 494, 'Play within the limit but still knocking: check swing gear teeth and pinion backlash, the swing motor mounting bolts and the bearing bolts.', size=11)
    s.text(30, 512, 'Swings slowly or coasts: measure swing relief and brake release pressure at the motor; drifts on a slope: holding brake, swing valve seal, motor leakage.', size=11)
    s.text(30, 530, 'Grease the bearing and the gear bath as the manual says; contaminated or dry grease is the usual reason a bearing wears early.', size=11, fill=DIM)
    return s


@fig('aftertreatment-dpf-scr')
def after():
    s = Svg(920, 540, 'Exhaust aftertreatment on Tier 4 and Stage V machines: DOC, DPF, DEF dosing and SCR',
            'Exhaust flows from the turbocharger through the diesel oxidation catalyst, the diesel particulate filter with a differential pressure sensor, the DEF dosing injector fed from the DEF tank and pump, and the SCR catalyst with NOx sensors before and after. Causes of derate: DEF level, DEF quality, frozen or crystallised lines, blocked DPF from short idling work, failed sensors.')
    s.heading('DPF and DEF (AdBlue): why the machine derates, and what to check', 'The controller derates the engine when it cannot keep emissions in limits. Find which part it does not trust.')
    y = 150
    s.rect(30, y - 25, 80, 50, stroke=INK, rx=8); s.text(70, y + 5, 'turbo', size=12, anchor='middle')
    s.line(110, y, 150, y, stroke=HOT, sw=5, arrow=True)
    s.rect(155, y - 35, 110, 70, stroke=INK, rx=10); s.text(210, y - 4, 'DOC', size=13, fill=AMBER, anchor='middle', weight='bold'); s.text(210, y + 14, 'oxidation cat.', size=10, fill=DIM, anchor='middle')
    s.line(265, y, 295, y, stroke=HOT, sw=5, arrow=True)
    s.rect(300, y - 35, 150, 70, stroke=INK, rx=10)
    for k in range(8):
        s.line(312 + k * 17, y - 28, 312 + k * 17, y + 28, stroke=DIM, sw=1)
    s.text(375, y + 52, 'DPF (soot filter)', size=12, fill=AMBER, anchor='middle')
    s.path(f'M300 {y - 45} L300 {y - 60} L450 {y - 60} L450 {y - 45}', stroke=SKY); s.text(375, y - 66, 'differential pressure sensor', size=11, fill=SKY, anchor='middle')
    s.line(450, y, 520, y, stroke=HOT, sw=5, arrow=True)
    s.poly([(500, y - 22), (515, y - 22), (507, y - 6)], stroke=COOL); s.text(490, y - 44, 'DEF injector', size=11, fill=COOL, anchor='middle')
    s.rect(525, y - 35, 150, 70, stroke=INK, rx=10); s.text(600, y + 5, 'SCR', size=13, fill=AMBER, anchor='middle', weight='bold')
    s.line(675, y, 760, y, stroke=HOT, sw=5, arrow=True); s.text(800, y + 4, 'tailpipe', size=12, fill=DIM, anchor='middle')
    s.circle(130, y + 40, 6, stroke=GREEN, sw=2); s.text(130, y + 60, 'NOx in', size=10, fill=GREEN, anchor='middle')
    s.circle(720, y + 40, 6, stroke=GREEN, sw=2); s.text(720, y + 60, 'NOx out', size=10, fill=GREEN, anchor='middle')
    # DEF supply
    s.rect(420, 260, 110, 80, stroke=COOL, rx=8); s.text(475, 296, 'DEF tank', size=12, fill=COOL, anchor='middle'); s.text(475, 312, '+ heater, level', size=10, fill=DIM, anchor='middle')
    s.rect(560, 275, 90, 50, stroke=COOL, rx=8); s.text(605, 304, 'DEF pump', size=11, fill=COOL, anchor='middle'); s.text(605, 340, 'filter inside', size=10, fill=DIM, anchor='middle')
    s.line(530, 300, 560, 300, stroke=COOL, sw=3, arrow=True)
    s.path('M605 275 L605 230 L507 230 L507 160', stroke=COOL, sw=3, arrow=True)
    cols = [
        ('DEF warnings and derate', ['Level low, or the wrong fluid (water, diesel,', 'urea of the wrong strength) in the tank.', 'Crystals on the dosing injector and lines.', 'Pump filter blocked; heater circuit faults.', 'Refill alone may not clear it: fix the', 'cause, then the controller re-checks.'], COOL),
        ('DPF full, regeneration requests', ['Long idling and light work never get the', 'exhaust hot enough to burn soot.', 'Allow the regeneration; run a parked', 'regeneration when the lamp asks.', 'Ignoring it leads to derate and a workshop', 'clean; too much oil or fuel makes ash.'], HOT),
        ('Sensors and the real cause', ['A failed NOx, temperature or pressure', 'sensor triggers the same derate:', 'check its plug, wiring and supply.', 'Upstream causes: leaking injectors, worn', 'turbo seals (oil), EGR faults, cheap', 'oil: fix them or the DPF blocks again.'], AMBER),
    ]
    for i, (t, ls, col) in enumerate(cols):
        x = 30 + i * 295
        s.text(x, 390, t, size=13, fill=col, weight='bold')
        for j, ln in enumerate(ls):
            s.text(x, 412 + j * 18, ln, size=11.5)
    s.text(30, 530, 'Never remove or bypass the DPF or SCR: it is unlawful in many markets and the controller will derate or stop the engine.', size=11, fill=RED)
    return s


@fig('boom-drift-cylinder-or-valve')
def drift():
    s = Svg(920, 540, 'Boom drifts down: is it the cylinder seals or the control valve?',
            'Excavator boom held up with a mark on the cylinder rod and a measurement of how far it moves in a set time with the engine off and the oil hot. A cylinder piston-seal leak lets oil pass inside the cylinder; a control valve spool, load-holding check or port relief leak lets oil pass back to the tank. Tests to separate them: the swap-and-compare method, holding valve check, and the safety rules for raised loads.')
    s.heading('Boom, arm or bucket drifting down by itself: cylinder or valve?', 'Measure the drift first; then find which part lets the oil escape.')
    # boom & cylinder
    s.rect(40, 395, 150, 20, stroke=DIM, rx=4); s.text(135, 410, 'upper frame', size=10, fill=DIM, anchor='middle')
    s.path('M80 395 L280 215 L400 235', stroke=INK, sw=8)          # boom then arm
    s.path('M400 235 L400 330', stroke=INK, sw=6)
    s.path('M385 330 l40 0 l-8 30 l-30 0 z', stroke=INK)            # bucket
    s.line(130, 400, 205, 320, stroke=SKY, sw=12)                    # cylinder barrel
    s.line(205, 320, 258, 262, stroke=INK, sw=5)                     # rod
    s.line(216, 298, 232, 312, stroke=AMBER, sw=3); s.text(250, 320, 'mark on the rod', size=11, fill=AMBER)
    s.text(110, 345, 'boom cylinder', size=12, fill=SKY, anchor='end')
    s.text(60, 430, 'Bucket loaded or empty as the manual says; oil at working temperature; engine off;', size=11, fill=DIM)
    s.text(60, 446, 'nobody under the boom. Measure the mark\'s movement over the time the manual sets.', size=11, fill=DIM)
    # cylinder cut-away
    cx, cy = 470, 110
    s.rect(cx, cy, 200, 60, stroke=INK, rx=6); s.rect(cx + 110, cy + 4, 16, 52, stroke=AMBER, fill='#3f3510', rx=2)
    s.line(cx + 126, cy + 30, cx + 260, cy + 30, stroke=INK, sw=6)
    s.path(f'M{cx + 100} {cy + 18} q10 12 0 24', stroke=RED, sw=2, arrow=True)
    s.text(cx, cy - 10, 'A. Piston seal leak (inside the cylinder)', size=12, fill=AMBER, weight='bold')
    s.text(cx, cy + 82, 'Oil passes the piston; the cylinder can feel warm', size=11)
    s.text(cx, cy + 98, 'at one end; drift is similar with the valve swapped.', size=11)
    # valve
    vx, vy = 470, 250
    s.rect(vx, vy, 200, 50, stroke=INK, rx=6)
    for k in range(3):
        s.rect(vx + 20 + k * 60, vy + 10, 40, 30, stroke=DIM, rx=3)
    s.path(f'M{vx + 100} {vy + 50} L{vx + 100} {vy + 80}', stroke=RED, sw=2, arrow=True); s.text(vx + 110, vy + 76, 'to tank', size=11, fill=RED)
    s.text(vx, vy - 10, 'B. Control valve leak (spool, check, port relief)', size=12, fill=AMBER, weight='bold')
    s.text(vx, vy + 104, 'Oil goes back to tank through a worn spool, a holding', size=11)
    s.text(vx, vy + 120, 'valve or a port relief that does not seat.', size=11)
    s.rect(20, 470, 880, 1, stroke=DIM, sw=1)
    s.text(30, 494, 'Separate them: swap the port relief with the one on a healthy circuit of the same setting (if the manual allows); if the drift moves, it was the relief.', size=11)
    s.text(30, 512, 'Cylinder test by a workshop: rod fully out, cap the rod-end line, pressurise the head end: oil from the open rod port means piston seals.', size=11)
    s.text(30, 530, 'Never work under a raised boom: lower it to the ground or support it on rated stands before opening any line.', size=11, fill=RED)
    return s


@fig('loader-transmission-pressure-test')
def trans():
    s = Svg(920, 540, 'Wheel loader and backhoe powershift transmission: pressure test points',
            'Powershift transmission schematic: suction screen in the sump, charge pump, filter, main regulator, torque converter and cooler, and solenoid valves feeding forward, reverse and speed clutches, each with a pressure test port. Readings tell apart a pump or filter problem (all pressures low), a leaking clutch (one pressure low) and an electrical fault (no pressure when selected).')
    s.heading('Will not drive, or slips in one direction: test the clutch pressures', 'Hot oil, engine at the speed the manual sets, park brake on, wheels chocked. Compare each port with the manual.')
    s.rect(30, 380, 220, 60, stroke=INK, rx=8); s.text(140, 415, 'sump + suction screen', size=12, anchor='middle')
    s.line(140, 380, 140, 330, stroke=AMBER, sw=4, arrow=True)
    s.rect(90, 280, 100, 46, stroke=INK, rx=8); s.text(140, 308, 'charge pump', size=12, anchor='middle')
    s.line(190, 303, 240, 303, stroke=AMBER, sw=4, arrow=True)
    s.rect(245, 280, 80, 46, stroke=INK, rx=8); s.text(285, 308, 'filter', size=12, anchor='middle')
    s.line(325, 303, 375, 303, stroke=AMBER, sw=4, arrow=True)
    s.rect(380, 280, 120, 46, stroke=INK, rx=8); s.text(440, 308, 'main regulator', size=12, anchor='middle')
    s.circle(440, 268, 8, stroke=GREEN, sw=3); s.text(452, 260, 'P main', size=11, fill=GREEN)
    s.line(440, 326, 440, 380, stroke=AMBER, sw=3, arrow=True)
    s.rect(380, 385, 120, 46, stroke=INK, rx=8); s.text(440, 413, 'converter + cooler', size=11, anchor='middle')
    s.line(500, 303, 560, 303, stroke=AMBER, sw=4)
    names = ['Forward', 'Reverse', '1st', '2nd', '3rd']
    for i, n in enumerate(names):
        y = 110 + i * 62
        s.line(560, 303, 560, y + 20, stroke=AMBER, sw=3)
        s.line(560, y + 20, 600, y + 20, stroke=AMBER, sw=3, arrow=True)
        s.rect(605, y, 70, 40, stroke=SKY, rx=6); s.text(640, y + 25, 'solenoid', size=10.5, fill=SKY, anchor='middle')
        s.line(675, y + 20, 725, y + 20, stroke=AMBER, sw=3, arrow=True)
        s.rect(730, y, 150, 40, stroke=INK, rx=6); s.text(805, y + 25, n + ' clutch', size=12, anchor='middle')
        s.circle(712, y + 6, 7, stroke=GREEN, sw=3)
    s.text(700, 440, 'test ports (green)', size=11, fill=GREEN)
    rows = [
        ('All pressures low', 'low oil, blocked suction screen or filter, worn pump, regulator stuck.', AMBER),
        ('One clutch low', 'leaking piston seals or sealing rings for that clutch; worn plates slip.', AMBER),
        ('No pressure when selected', 'solenoid not energised: check the selector, neutraliser and park-brake interlocks, fuse, wiring.', SKY),
        ('Pressures right but weak drive', 'torque converter, axle or brakes dragging: do the stall test and check brake release.', DIM),
    ]
    for i, (a, b, col) in enumerate(rows):
        s.text(30, 92 + i * 40, a, size=12, fill=col, weight='bold'); s.text(30, 108 + i * 40, b, size=11)
    s.text(30, 500, 'Before the gauges: read the transmission fault codes, check the oil level hot as the manual says, and confirm the tow / disconnect valve is not engaged.', size=11)
    s.text(30, 520, 'Fit gauges rated above the highest expected pressure; the machine must not be able to move while testing.', size=11, fill=RED)
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGS.items():
        with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as f:
            f.write(fn().render())
        print(name)
