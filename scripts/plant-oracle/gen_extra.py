"""Attachments, troubleshooting flow, exploded parts view, auger change. Run: python -I gen_extra.py <outdir>"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from svgkit import Svg, INK, DIM, AMBER, SKY, RED, GREEN  # noqa: E402
from gen_service import panels  # noqa: E402

OUT = sys.argv[1]
FIGS = {}


def fig(name):
    def deco(fn):
        FIGS[name] = fn
        return fn
    return deco


@fig('attachments-accessories')
def attachments():
    s = Svg(920, 520, 'Excavator and loader attachments and what each needs from the machine',
            'Quick coupler, hydraulic breaker, earth auger, ripper, grapple and plate compactor, each with the hydraulic supply it needs: none, one-way flow with a free return, or two-way flow, and the checks before first use.')
    s.heading('Attachments (accessories): what each one needs from the machine', 'Match the attachment to the machine: weight, auxiliary flow (L/min), relief pressure and the type of circuit.')
    cards = [
        ('Quick coupler', 'Mechanical or hydraulic lock.', ['Lock indicator visible from the cab.', 'Test the lock every change: press the', 'bucket on the ground before lifting.'], DIM),
        ('Hydraulic breaker', 'One-way flow, free return.', ['Return straight to tank or the return', 'filter as the breaker maker specifies.', 'Grease often; never blank-fire.'], SKY),
        ('Earth auger (drill)', 'Two-way flow to a motor.', ['Flow and pressure within the drive', 'rating. Some drives need a case drain.', 'Locate buried services first.'], SKY),
        ('Ripper', 'No hydraulics.', ['Pin-on like a bucket. Check the tip and', 'shank for cracks; rip in straight lines,', 'do not twist the arm.'], DIM),
        ('Grapple / rotator', 'Two-way flow (rotator: extra line).', ['Check hose routing through the full', 'arm movement. Lower the load before', 'leaving the seat.'], SKY),
        ('Plate compactor', 'One-way flow to a motor.', ['Downforce from the arm, not the tracks', 'off the ground. Check the rubber mounts', 'and the motor case drain if fitted.'], SKY),
    ]
    w, h = 286, 190
    for i, (t, need, lines, col) in enumerate(cards):
        r, c = divmod(i, 3)
        x, y = 20 + c * (w + 11), 70 + r * (h + 14)
        s.rect(x, y, w, h, stroke=DIM, rx=10, sw=1)
        s.text(x + 14, y + 26, t, size=14, fill=AMBER, weight='bold')
        s.line(x + 14, y + 44, x + 40, y + 44, stroke=col, sw=4)
        s.text(x + 48, y + 48, need, size=11, fill=INK)
        # small icon
        cx, cy = x + w - 50, y + 90
        if i == 0:
            s.rect(cx - 25, cy - 12, 50, 24, stroke=INK, rx=4); s.circle(cx - 12, cy, 5, stroke=AMBER); s.circle(cx + 12, cy, 5, stroke=AMBER)
        elif i == 1:
            s.rect(cx - 12, cy - 30, 24, 44, stroke=INK, rx=4); s.poly([(cx - 5, cy + 14), (cx + 5, cy + 14), (cx, cy + 32)], stroke=AMBER)
        elif i == 2:
            s.line(cx, cy - 30, cx, cy + 30, stroke=INK, sw=4)
            for k in range(-20, 30, 12):
                s.line(cx - 14, k + cy, cx + 14, k + cy + 6, stroke=AMBER, sw=2)
        elif i == 3:
            s.path(f'M{cx - 6} {cy - 30} L{cx + 6} {cy - 30} L{cx + 10} {cy + 18} L{cx} {cy + 32} L{cx - 4} {cy + 18} Z', stroke=INK)
        elif i == 4:
            s.path(f'M{cx} {cy - 25} L{cx - 22} {cy + 20} M{cx} {cy - 25} L{cx + 22} {cy + 20}', stroke=INK, sw=3)
        else:
            s.rect(cx - 28, cy + 8, 56, 14, stroke=INK, rx=2); s.rect(cx - 12, cy - 18, 24, 26, stroke=INK, rx=3)
        for j, ln in enumerate(lines):
            s.text(x + 14, y + 132 + j * 17, ln, size=11, fill=DIM)
    s.text(20, 506, 'First use: connect with the engine off and pressure relieved, clean couplings, check for leaks at low speed, and set the auxiliary flow to the attachment plate.', size=11, fill=RED)
    return s


@fig('troubleshooting-flow')
def flow():
    s = Svg(920, 520, 'Troubleshooting flow for plant and machinery faults',
            'Flowchart: start from the symptom; if a fault code is shown, decode it and test the named circuit with a meter; if there is no code, measure the system with gauges; isolate the cause by substitution or blocking; repair; verify under load and clear the code.')
    s.heading('Troubleshooting flow: from symptom to verified repair', 'The code tells you where to look; the measurement tells you what failed.')

    def box(x, y, w, h, t1, t2='', col=INK):
        s.rect(x, y, w, h, stroke=col, rx=8)
        s.text(x + w / 2, y + (h / 2 if not t2 else h / 2 - 4), t1, size=12, fill=col, anchor='middle', weight='bold')
        if t2:
            s.text(x + w / 2, y + h / 2 + 13, t2, size=10.5, fill=DIM, anchor='middle')

    box(330, 64, 260, 46, '1  Symptom', 'what, when, hot or cold, under load?', AMBER)
    s.line(460, 110, 460, 136, arrow=True)
    s.poly([(460, 138), (560, 172), (460, 206), (360, 172)], stroke=AMBER)
    s.text(460, 176, 'Fault code shown?', size=12, fill=AMBER, anchor='middle')
    s.line(360, 172, 230, 172, arrow=True); s.text(300, 164, 'yes', size=11, fill=GREEN, anchor='middle')
    s.line(560, 172, 690, 172, arrow=True); s.text(620, 164, 'no', size=11, fill=RED, anchor='middle')
    box(30, 146, 200, 56, '2a  Decode it', 'SPN/FMI, maker code, blink count')
    box(690, 146, 200, 56, '2b  Measure the system', 'pressure, flow, cycle time, boost')
    s.line(130, 202, 130, 240, arrow=True); s.line(790, 202, 790, 240, arrow=True)
    box(30, 242, 200, 70, '3a  Test the circuit', 'supply, ground, signal,', SKY)
    s.text(130, 302, 'wiring to the controller', size=10.5, fill=DIM, anchor='middle')
    box(690, 242, 200, 70, '3b  Compare with the manual', 'normal, watch or fault,', SKY)
    s.text(790, 302, 'using the diagnostic console', size=10.5, fill=DIM, anchor='middle')
    s.line(230, 277, 330, 350, arrow=True); s.line(690, 277, 590, 350, arrow=True)
    box(330, 340, 260, 56, '4  Isolate the cause', 'block a port, swap a sensor, split the circuit', AMBER)
    s.line(460, 396, 460, 420, arrow=True)
    box(330, 422, 260, 40, '5  Repair, then verify under load', '', GREEN)
    s.line(460, 462, 460, 476, arrow=True)
    s.text(460, 492, '6  Clear the code, run it again, record what was found', size=12, fill=GREEN, anchor='middle')
    s.text(30, 380, 'Never replace a part on the', size=11, fill=RED)
    s.text(30, 396, 'code alone: confirm with a', size=11, fill=RED)
    s.text(30, 412, 'measurement first.', size=11, fill=RED)
    s.text(690, 380, 'Mechanical faults store no code:', size=11, fill=DIM)
    s.text(690, 396, 'slow, weak, hot, noisy or drifting', size=11, fill=DIM)
    s.text(690, 412, 'means measure, not scan.', size=11, fill=DIM)
    return s


@fig('exploded-parts-cylinder')
def exploded():
    s = Svg(920, 500, 'Exploded view of a hydraulic cylinder with item numbers, and how to read a parts book',
            'A double-acting hydraulic cylinder drawn apart along its axis with numbered items: barrel, rod, piston, piston nut, piston seal, wear rings, gland, rod seal, buffer seal, wiper, static O-ring with back-up ring, and pin bushes; beside it a parts-list table showing item, description, quantity and where the part number comes from.')
    s.heading('Parts and part numbers: reading an exploded view', 'The drawing gives the item number; the parts list for your machine serial number gives the part number.')
    y = 150
    items = [
        (40, 'Barrel', lambda x: s.rect(x, y - 22, 150, 44, stroke=INK, rx=4)),
        (220, 'Piston seal', lambda x: s.rect(x, y - 18, 10, 36, stroke=AMBER, rx=2)),
        (245, 'Wear rings', lambda x: (s.rect(x, y - 18, 6, 36, stroke=AMBER, rx=1), s.rect(x + 12, y - 18, 6, 36, stroke=AMBER, rx=1))),
        (285, 'Piston', lambda x: s.rect(x, y - 20, 34, 40, stroke=INK, rx=3)),
        (335, 'Piston nut', lambda x: s.poly([(x, y - 10), (x + 12, y - 16), (x + 24, y - 10), (x + 24, y + 10), (x + 12, y + 16), (x, y + 10)], stroke=INK)),
        (380, 'Rod', lambda x: s.rect(x, y - 9, 170, 18, stroke=INK, rx=3)),
        (575, 'O-ring + back-up', lambda x: s.circle(x + 8, y, 16, stroke=AMBER)),
        (615, 'Gland', lambda x: s.rect(x, y - 20, 50, 40, stroke=INK, rx=3)),
        (685, 'Buffer seal', lambda x: s.rect(x, y - 14, 8, 28, stroke=AMBER, rx=2)),
        (708, 'Rod seal', lambda x: s.rect(x, y - 14, 8, 28, stroke=AMBER, rx=2)),
        (731, 'Wiper', lambda x: s.rect(x, y - 14, 8, 28, stroke=AMBER, rx=2)),
        (770, 'Pin bushes', lambda x: (s.circle(x + 14, y, 14, stroke=INK), s.circle(x + 14, y, 7, stroke=DIM))),
    ]
    s.line(30, y, 820, y, stroke=DIM, sw=1, dash='6 4')
    for n, (x, name, draw) in enumerate(items, 1):
        draw(x)
        lx = x + 10
        ly = y + 50 + (n % 2) * 20
        s.line(lx, y + 24, lx, ly - 12, stroke=DIM, sw=1)
        s.circle(lx, ly - 4, 9, stroke=AMBER, fill='#0b1220')
        s.text(lx, ly, str(n), size=10, fill=AMBER, anchor='middle', weight='bold')
    # parts list: every item, numbered as on the drawing
    tx, ty = 40, 262
    s.text(tx, ty, 'Parts list (laid out as in a parts book)', size=12, fill=AMBER, weight='bold')
    names = [(name, '2' if name == 'Wear rings' else ('1 set' if name == 'Pin bushes' else '1')) for _, name, _ in items]
    for half in (0, 1):
        x0 = tx + half * 290
        for x, h in ((x0, 'Item'), (x0 + 40, 'Description'), (x0 + 200, 'Qty')):
            s.text(x, ty + 24, h, size=11, fill=DIM, weight='bold')
        s.line(x0, ty + 31, x0 + 250, ty + 31, stroke=DIM, sw=1)
        for k in range(6):
            n = half * 6 + k
            yy = ty + 50 + k * 20
            s.text(x0, yy, str(n + 1), size=11, fill=AMBER)
            s.text(x0 + 40, yy, names[n][0], size=11)
            s.text(x0 + 200, yy, names[n][1], size=11)
    s.text(tx, ty + 180, 'Seal kit: items 2, 3, 7, 9, 10 and 11, sold as one kit.', size=11, fill=INK)
    s.text(tx, ty + 198, 'Part number column: read it from the parts list for your machine serial number.', size=11, fill=DIM)
    nx = 640
    for i, ln in enumerate(['How to order the right part:', '1  Read the machine serial (frame plate).', '2  Open the parts book for that serial range.', '3  Find the drawing, read the item number.', '4  Read the part number from the list.', '5  Seals: order the seal kit, and measure', '    the rod and bore to confirm the size.']):
        s.text(nx, 280 + i * 22, ln, size=11, fill=AMBER if i == 0 else INK, weight='bold' if i == 0 else 'normal')
    s.text(40, 486, 'Item numbers belong to the drawing, not to the part: the same item number means a different part in another book.', size=11, fill=RED)
    return s


@fig('stages-auger-drill')
def auger():
    s = Svg(920, 470, 'Changing an excavator or loader earth auger (drill), stage by stage',
            'Six stages: lower and make safe, support the auger level, remove the drive pin, change the teeth and pilot point, inspect the drive shaft and hub, refit and test at low speed.')
    s.heading('Earth auger (drill): changing the auger, teeth and pilot', 'Locate buried cables, water and gas pipes before drilling. Keep everyone clear of a turning auger.')

    def d(s, i, x, y, w, h):
        cx, cy = x + w / 2, y + 66
        s.rect(cx - 120, cy - 14, 44, 28, stroke=INK, rx=4)
        s.line(cx - 76, cy, cx + 90, cy, stroke=INK, sw=4)
        for k in range(-60, 90, 18):
            s.line(cx + k, cy - 14, cx + k + 10, cy + 14, stroke=AMBER, sw=2)
        s.poly([(cx + 90, cy - 6), (cx + 110, cy), (cx + 90, cy + 6)], stroke=AMBER)
        s.line(cx - 130, cy + 30, cx + 120, cy + 30, stroke=DIM, sw=2)
        if i == 2:
            s.circle(cx - 70, cy, 6, stroke=RED, sw=3); s.line(cx - 70, cy - 8, cx - 70, cy - 34, stroke=RED, sw=2, arrow=True)
        if i == 3:
            s.circle(cx + 100, cy, 10, stroke=RED, sw=2)
        if i == 4:
            s.rect(cx - 82, cy - 10, 14, 20, stroke=SKY, sw=2)
        if i == 5:
            s.circle(cx - 70, cy, 6, stroke=GREEN, sw=3)
    steps = [
        ('Lower and make safe', ['Auger on the ground, engine off, relieve', 'auxiliary pressure (move the switch or', 'pedal with the key on, engine off).']),
        ('Support it level', ['Lay the auger flat on blocks so it cannot', 'roll, with the pin holes reachable.', 'Augers are heavy: use lifting gear.']),
        ('Remove the drive pin', ['Take out the retaining clip, then drive', 'out the pin joining the auger to the', 'drive shaft. Slide the auger off.']),
        ('Teeth and pilot', ['Worn teeth and pilot point slow drilling', 'and overload the drive. Change them as a', 'set, with new bolts or pins.']),
        ('Inspect the drive', ['Check the shaft (often hex or round with', 'a cross pin) for wear and the gearbox for', 'leaks. Check the oil level as specified.']),
        ('Refit and test', ['New retaining clip. Test at low speed,', 'clear of people. Drill with steady down', 'pressure; reverse to free a stuck auger.']),
    ]
    panels(s, steps, draw=d)
    s.text(20, 456, 'Never stand near or touch a turning auger, and never clear soil from it while it can turn.', size=11, fill=RED)
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGS.items():
        svg = fn().render()
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8').write(svg)
        print(name, len(svg))
