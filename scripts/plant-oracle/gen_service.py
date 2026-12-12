"""Greasing maps and repair-stage sequences. Run: python -I gen_service.py <outdir>"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from svgkit import Svg, INK, DIM, AMBER, SKY, RED, GREEN  # noqa: E402

OUT = sys.argv[1]
FIGS = {}


def fig(name):
    def deco(fn):
        FIGS[name] = fn
        return fn
    return deco


def grease_dot(s, x, y, n):
    s.circle(x, y, 9, stroke=AMBER, fill=AMBER, sw=1)
    s.text(x, y + 4, str(n), size=10, fill='#0b1220', anchor='middle', weight='bold')


def excavator(s, ox, oy, k=1.0):
    """Side view of a crawler excavator, simple line art. Returns key points."""
    X = lambda v: ox + v * k  # noqa: E731
    Y = lambda v: oy + v * k  # noqa: E731
    # track frame with idler (left) and sprocket (right)
    s.path(f'M{X(20)} {Y(260)} Q{X(0)} {Y(260)} {X(0)} {Y(240)} Q{X(0)} {Y(220)} {X(20)} {Y(220)} L{X(250)} {Y(220)} Q{X(270)} {Y(220)} {X(270)} {Y(240)} Q{X(270)} {Y(260)} {X(250)} {Y(260)} Z', stroke=INK, sw=3)
    s.circle(X(22), Y(240), 14 * k, stroke=DIM, sw=2)
    s.circle(X(248), Y(240), 14 * k, stroke=DIM, sw=2)
    for rx in (70, 115, 160, 205):
        s.circle(X(rx), Y(252), 6 * k, stroke=DIM, sw=1)
    # swing ring between undercarriage and upper
    s.rect(X(80), Y(206), X(170) - X(80), Y(218) - Y(206), stroke=DIM, rx=3, sw=2)
    # upper structure, cab, counterweight
    s.rect(X(40), Y(150), X(200) - X(40), Y(204) - Y(150), stroke=INK, rx=6)
    s.rect(X(170), Y(100), X(240) - X(170), Y(150) - Y(100), stroke=INK, rx=6)
    pts = {'boomfoot': (X(160), Y(150)), 'boomcyl_low': (X(150), Y(185)), 'armcyl_foot': (X(262), Y(64)),
           'armtop': (X(385), Y(38)), 'boomtip': (X(400), Y(72)), 'link': (X(455), Y(190)), 'bucketpin': (X(430), Y(215)),
           'swingbrg': (X(95), Y(212)), 'swinggear': (X(155), Y(212))}
    # boom (bent) and arm
    s.path(f'M{X(160)} {Y(150)} L{X(300)} {Y(52)} L{X(400)} {Y(72)}', stroke=INK, sw=8)
    s.line(X(385), Y(38), X(430), Y(215), stroke=INK, sw=7)
    # cylinders: boom, arm (on boom top), bucket (along arm)
    s.line(X(150), Y(185), X(248), Y(92), stroke=SKY, sw=5)
    s.line(X(262), Y(64), X(385), Y(38), stroke=SKY, sw=5)
    s.line(X(410), Y(60), X(455), Y(190), stroke=SKY, sw=5)
    s.line(X(455), Y(190), X(430), Y(200), stroke=INK, sw=3)
    s.path(f'M{X(430)} {Y(215)} Q{X(500)} {Y(220)} {X(480)} {Y(270)} L{X(420)} {Y(250)} Z', stroke=INK, sw=3)
    return pts


@fig('grease-excavator')
def grease_exc():
    s = Svg(920, 500, 'Excavator greasing points',
            'Side view of a crawler excavator with numbered greasing points: boom foot, boom cylinder ends, arm cylinder ends, boom to arm pin, bucket cylinder ends, bucket link pins and bucket pin; plus swing bearing and swing gear.')
    s.heading('Excavator greasing points', 'Grease with the bucket on the ground and the pins unloaded, until clean grease shows at the joint.')
    p = excavator(s, 40, 70, 1.0)
    pts = [('boomfoot', 'Boom foot pin'), ('boomcyl_low', 'Boom cylinder foot and rod end'), ('armcyl_foot', 'Arm cylinder foot (on the boom)'),
           ('armtop', 'Arm cylinder rod end'), ('boomtip', 'Boom to arm pin, bucket cylinder foot'),
           ('link', 'Bucket links and bucket cylinder rod end'), ('bucketpin', 'Bucket pin and arm nose'),
           ('swingbrg', 'Swing bearing (several nipples, swing as you grease)'), ('swinggear', 'Swing gear (grease bath or pack)')]
    for i, (key, nm) in enumerate(pts):
        x, y = p[key]
        grease_dot(s, x, y, i + 1)
        s.text(600, 110 + i * 24, f'{i + 1}  {nm}', size=12, fill=INK)
    s.text(40, 400, 'How often: manuals differ. Some require the bucket linkage every 10 hours (daily) in wet, muddy or severe work or with non-original pins;', size=11, fill=DIM)
    s.text(40, 418, 'standard intervals elsewhere run from 50 to 250 hours depending on the maker and the bushing type. Follow your machine\'s manual.', size=11, fill=DIM)
    s.text(40, 440, 'A joint that will not take grease: clean the nipple, try again, then replace the nipple; never just skip it, the pin will seize.', size=11, fill=INK)
    s.text(40, 462, 'Use the grease the manual specifies (often lithium-complex with extreme-pressure additives; some joints need molybdenum).', size=11, fill=INK)
    s.text(40, 486, 'DANGER: lower everything to the ground, engine off, safety lever locked before you reach between the arm and the boom.', size=11, fill=RED)
    return s


@fig('grease-loader-backhoe')
def grease_loader():
    s = Svg(920, 460, 'Wheel loader and backhoe loader greasing points',
            'Wheel loader: lift arm pins, bucket pins, tilt linkage, cylinder ends, articulation joint and steering cylinders, drive shaft joints. Backhoe loader: loader arms and bucket, swing post, boom, dipper and bucket pins, stabilisers, front axle pivot.')
    s.heading('Wheel loader and backhoe loader greasing points')
    # wheel loader: bucket (left), lift arm, front frame, articulation, rear frame
    s.text(40, 80, 'Wheel loader', size=14, fill=AMBER, weight='bold')
    s.circle(120, 260, 38, stroke=INK, sw=3); s.circle(330, 260, 38, stroke=INK, sw=3)
    s.rect(80, 190, 110, 40, stroke=INK, rx=6)
    s.rect(230, 150, 140, 80, stroke=INK, rx=6)
    s.rect(250, 115, 60, 35, stroke=INK, rx=4)
    s.line(210, 195, 210, 235, stroke=AMBER, sw=3)
    s.line(150, 195, 60, 160, stroke=INK, sw=7)
    s.path('M60 150 L30 150 L22 200 L66 200 Z', stroke=INK, sw=3)
    s.line(140, 175, 75, 150, stroke=SKY, sw=4)
    s.line(180, 222, 240, 222, stroke=SKY, sw=4)
    s.line(120, 262, 330, 262, stroke=DIM, sw=3, dash='6 4')
    for i, (x, y, nm) in enumerate([(150, 195, 'Lift arm pins (frame end)'), (60, 196, 'Bucket hinge pins'), (75, 150, 'Tilt linkage and tilt cylinder'),
                                    (210, 200, 'Articulation joint (upper and lower)'), (240, 222, 'Steering cylinder ends'), (225, 262, 'Drive shaft joints and centre bearing')]):
        grease_dot(s, x, y, i + 1)
        s.text(40, 320 + i * 20, f'{i + 1}  {nm}', size=12)
    # backhoe loader: loader end (left), backhoe end (right)
    s.text(480, 80, 'Backhoe loader', size=14, fill=AMBER, weight='bold')
    s.circle(570, 255, 34, stroke=INK, sw=3); s.circle(750, 250, 42, stroke=INK, sw=3)
    s.rect(540, 180, 250, 45, stroke=INK, rx=6)
    s.rect(680, 120, 70, 60, stroke=INK, rx=4)
    s.line(590, 190, 510, 220, stroke=INK, sw=6)
    s.path('M510 205 L485 205 L480 245 L515 245 Z', stroke=INK, sw=3)
    s.line(790, 200, 805, 200, stroke=INK, sw=4)
    s.line(805, 200, 850, 110, stroke=INK, sw=7); s.line(850, 110, 885, 190, stroke=INK, sw=6)
    s.path('M885 190 L905 210 L880 230 L865 205 Z', stroke=INK, sw=3)
    s.line(790, 215, 815, 285, stroke=INK, sw=5); s.rect(805, 283, 24, 6, stroke=INK, rx=1)
    for i, (x, y, nm) in enumerate([(590, 190, 'Loader arm and bucket pins'), (805, 200, 'Swing post (kingpost) pins'), (850, 110, 'Boom to dipper pin'),
                                    (885, 190, 'Bucket pin and links'), (800, 240, 'Stabiliser leg pins'), (570, 255, 'Front axle pivot')]):
        grease_dot(s, x, y, i + 1)
        s.text(480, 320 + i * 20, f'{i + 1}  {nm}', size=12)
    s.text(40, 448, 'Articulated loaders: fit the frame lock bar before working in the articulation area. Intervals: see your machine\'s manual.', size=11, fill=RED)
    return s


def panels(s, steps, cols=3, top=70, h=170, draw=None):
    w = (s.w - 40 - (cols - 1) * 14) / cols
    for i, (title, lines) in enumerate(steps):
        r, c = divmod(i, cols)
        x = 20 + c * (w + 14)
        y = top + r * (h + 14)
        s.rect(x, y, w, h, stroke=DIM, rx=10, sw=1)
        s.step(x + 10, y + 24, i + 1, title)
        if draw:
            draw(s, i, x, y, w, h)
        for j, ln in enumerate(lines):
            s.text(x + 14, y + h - 14 - (len(lines) - 1 - j) * 16, ln, size=11, fill=DIM)


@fig('stages-bucket-removal')
def bucket_removal():
    s = Svg(920, 470, 'Removing and fitting an excavator bucket, stage by stage',
            'Six stages: park and make safe, unload the pins, remove the link pin, remove the arm pin, inspect pins bushings and seals, refit with shims and grease.')
    s.heading('Removing an excavator bucket: stage by stage', 'Pins are heavy and can fall: support them, never use a finger to line up a bore.')

    def d(s, i, x, y, w, h):
        cx, cy = x + w / 2, y + 60
        s.line(cx - 60, cy - 14, cx - 10, cy + 10, stroke=INK, sw=6)
        s.path(f'M{cx - 10} {cy + 10} Q{cx + 40} {cy + 10} {cx + 30} {cy + 50} L{cx - 20} {cy + 40} Z', stroke=INK, sw=2)
        s.line(cx - 110, cy + 47, cx + 110, cy + 47, stroke=DIM, sw=2)
        if i == 2:
            s.circle(cx + 22, cy + 8, 7, stroke=RED, sw=3); s.line(cx + 22, cy + 8, cx + 70, cy - 10, stroke=RED, sw=2, arrow=True)
        if i == 3:
            s.circle(cx - 10, cy + 10, 7, stroke=RED, sw=3); s.line(cx - 10, cy + 10, cx + 50, cy - 20, stroke=RED, sw=2, arrow=True)
        if i == 5:
            s.circle(cx - 10, cy + 10, 7, stroke=GREEN, sw=3); s.circle(cx + 22, cy + 8, 7, stroke=GREEN, sw=3)
    steps = [
        ('Park and make safe', ['Firm level ground, bucket flat on the ground.', 'Engine off, relieve pressure (cycle levers),', 'safety lever locked, wheel chocks if wheeled.']),
        ('Unload the pins', ['Curl the bucket slightly so it rests on its', 'back and the pins turn freely by hand.', 'Stop the engine again before the next step.']),
        ('Remove the link pin', ['Take out the retainer (bolt, lock pin or clip).', 'Drift the link pin out with a soft bar,', 'supporting its weight. Swing the link clear.']),
        ('Remove the arm pin', ['Retainer out, support the pin, drift it out.', 'Raise the arm slowly away from the bucket.', 'Keep shims and dust-seal O-rings in order.']),
        ('Inspect', ['Pins: scoring, ovality. Bushings: play.', 'Seals and O-rings: replace if cut.', 'Ears: cracks around the bores.']),
        ('Refit', ['Arm pin first, then link pin. Shim out side play', 'to the manual figure. Refit retainers.', 'Grease both joints until clean grease shows.']),
    ]
    panels(s, steps, draw=d)
    s.text(20, 456, 'Quick couplers: follow the coupler maker\'s locking check every time, and test the lock by pressing the bucket on the ground before lifting.', size=11, fill=RED)
    return s


@fig('stages-track-separation')
def track():
    s = Svg(920, 470, 'Separating and refitting an excavator track chain, stage by stage',
            'Six stages: position the master link, release track tension through the grease valve, block and support, remove the master pin or master link bolts, roll the track off, refit and re-tension.')
    s.heading('Splitting a track chain: stage by stage', 'The track adjuster holds grease at very high pressure: this is the step that injures people.')

    def d(s, i, x, y, w, h):
        cx, cy = x + w / 2, y + 66
        # track loop: idler left, sprocket right, shoes as ticks
        s.path(f'M{cx - 100} {cy + 26} Q{cx - 122} {cy + 26} {cx - 122} {cy + 6} Q{cx - 122} {cy - 14} {cx - 100} {cy - 14} L{cx + 100} {cy - 14} Q{cx + 122} {cy - 14} {cx + 122} {cy + 6} Q{cx + 122} {cy + 26} {cx + 100} {cy + 26} Z', stroke=INK, sw=4)
        for k in range(-90, 100, 20):
            s.line(cx + k, cy - 14, cx + k, cy - 20, stroke=DIM, sw=2)
            s.line(cx + k, cy + 26, cx + k, cy + 32, stroke=DIM, sw=2)
        s.circle(cx - 100, cy + 6, 15, stroke=AMBER, sw=2)
        s.circle(cx + 100, cy + 6, 15, stroke=DIM, sw=2)
        s.text(cx - 100, cy + 10, 'idler', size=8, fill=DIM, anchor='middle')
        s.text(cx + 100, cy + 10, 'sprocket', size=6.5, fill=DIM, anchor='middle')
        if i == 0:
            s.rect(cx - 82, cy - 22, 18, 14, stroke=RED, sw=2, rx=2)
            s.label(cx - 73, cy - 22, 'master link', cx + 4, cy - 28, fill=RED, size=10)
        if i == 1:
            s.rect(cx - 82, cy, 60, 12, stroke=DIM, rx=2, sw=2)
            s.circle(cx - 22, cy + 6, 5, stroke=RED, fill=RED)
            s.label(cx - 22, cy + 6, 'grease valve: max 1 turn', cx + 10, cy - 34, fill=RED, size=10)
        if i == 2:
            s.rect(cx - 70, cy + 34, 30, 7, stroke=GREEN, sw=2); s.rect(cx - 30, cy + 34, 30, 7, stroke=GREEN, sw=2)
            s.text(cx + 6, cy + 41, 'stands', size=9, fill=GREEN)
        if i == 3:
            s.line(cx - 72, cy - 30, cx - 72, cy - 12, stroke=RED, sw=2)
            s.line(cx - 74, cy - 32, cx - 92, cy - 32, stroke=RED, sw=2, arrow=True)
            s.line(cx - 70, cy - 32, cx - 52, cy - 32, stroke=RED, sw=2, arrow=True)
        if i == 4:
            s.line(cx + 30, cy - 32, cx - 50, cy - 32, stroke=SKY, sw=3, arrow=True)
        if i == 5:
            s.line(cx, cy + 26, cx, cy + 40, stroke=GREEN, sw=2)
            s.text(cx + 6, cy + 41, 'measure sag', size=9, fill=GREEN)
    steps = [
        ('Find the master link', ['Travel slowly until the master link (or', 'master pin) sits just above the front idler.', 'Clean it and the area around it.']),
        ('Release tension', ['Loosen the grease valve slowly, one turn at', 'most, and let grease escape. Stand to the side.', 'Never remove the valve or the adjuster body.']),
        ('Block and support', ['Engine off, safety lever locked. Support the', 'chain each side of the joint so it cannot', 'spring apart.']),
        ('Open the joint', ['Split master link: remove the bolts.', 'Master pin: press or drive it out with the', 'correct tool, eye protection on.']),
        ('Roll the track off', ['Raise that side with the boom (blocked) and', 'travel slowly, or pull the chain off with', 'a lifting device. Keep clear of the chain.']),
        ('Refit and tension', ['Reverse the steps; new bolts or pin if the', 'manual says so. Pump grease to the manual', 'sag, run the machine, check sag again.']),
    ]
    panels(s, steps, draw=d)
    s.text(20, 456, 'If the grease will not come out, the adjuster may be seized under spring load: stop and get a workshop, do not dismantle it.', size=11, fill=RED)
    return s


@fig('stages-breaker-chisel')
def breaker():
    s = Svg(920, 470, 'Changing a hydraulic breaker chisel (tool), stage by stage',
            'Six stages: lay the breaker flat and make safe, remove the stop pin retainers, drive out the tool retaining pins, withdraw the chisel and inspect bushings, fit the new chisel, grease with the chisel pressed in.')
    s.heading('Changing a breaker chisel: stage by stage', 'Steel chips fly when driving retaining pins: eye protection and gloves for everyone near.')

    def d(s, i, x, y, w, h):
        cx, cy = x + w / 2, y + 70
        s.rect(cx - 90, cy - 18, 130, 36, stroke=INK, rx=6, sw=2)
        s.poly([(cx + 40, cy - 10), (cx + 100, cy - 10), (cx + 118, cy), (cx + 100, cy + 10), (cx + 40, cy + 10)], stroke=AMBER, sw=2)
        s.rect(cx - 100, cy + 22, 220, 8, stroke=DIM, rx=2)
        if i in (1, 2):
            s.circle(cx + 20, cy, 6, stroke=RED, sw=3); s.line(cx + 20, cy - 8, cx + 20, cy - 40, stroke=RED, sw=2, arrow=True)
        if i == 3:
            s.line(cx + 80, cy - 26, cx + 130, cy - 26, stroke=SKY, sw=2, arrow=True)
        if i == 5:
            s.line(cx + 118, cy, cx + 60, cy, stroke=GREEN, sw=2, arrow=True); s.circle(cx - 10, cy - 18, 5, stroke=AMBER, fill=AMBER)
    steps = [
        ('Lay it down, make safe', ['Breaker flat on wooden blocks, engine off,', 'pressure relieved. Some breakers hold gas', 'pressure: never open the back head.']),
        ('Stop pin retainers', ['Remove the retaining plugs, rubber plugs or', 'lock pins that hold the tool pins in.', 'Keep them: they are model-specific.']),
        ('Tool retaining pins', ['Drive the tool (stop) pins out with a drift', 'from the correct side. Check them for', 'flats and cracks.']),
        ('Withdraw and inspect', ['Slide the chisel out. Measure the lower', 'bushing for oval wear against the manual', 'limit: a worn bushing breaks chisels.']),
        ('Fit the new chisel', ['Clean the bore, coat the shank with chisel', 'paste, line up the flats and slide it in.', 'Refit pins and retainers.']),
        ('Grease, pressed in', ['Stand the breaker upright so the chisel is', 'pushed fully in, then grease. Greasing with', 'the tool out fills the impact area.']),
    ]
    panels(s, steps, draw=d)
    s.text(20, 456, 'Never blank-fire (run the breaker without the chisel on the work): it damages the piston and retaining pins.', size=11, fill=RED)
    return s


@fig('stages-teeth-filters-hoses')
def misc():
    s = Svg(920, 360, 'Bucket teeth, fuel filter and hydraulic hose replacement, in stages',
            'Three short procedures: changing a pin-on bucket tooth, changing fuel filters and bleeding the system, and replacing a hydraulic hose.')
    s.heading('Three jobs done most often in the field')
    blocks = [
        ('Bucket tooth (pin-on)', ['1  Bucket raised slightly and blocked, engine off.', '2  Eye protection. Drive the retaining pin out', '    sideways with a drift; remove the tooth.', '3  Clean the adapter nose, check it for wear.', '4  Fit the new tooth and the retainer, drive', '    the pin home flush. Hammerless: turn the lock.']),
        ('Fuel filters and bleeding', ['1  Engine off and cool. Drain water from the', '    separator into a container.', '2  New elements: oil the seal with clean fuel,', '    tighten as printed on the filter.', '3  Do not pre-fill the clean side with unfiltered', '    fuel (common-rail engines). Prime with the', '    hand or electric primer until firm.', '4  Crank in short bursts as the manual allows;', '    check for leaks with the engine running.']),
        ('Hydraulic hose', ['1  Lower everything, engine off, relieve', '    pressure (cycle levers, key on for pilot).', '2  Photograph the routing. Clean around ends.', '3  Hold the fitting body with a second spanner', '    while undoing; cap the open ports.', '4  Same size, rating and ends. Torque to the', '    manual, no twist (layflat line straight).', '5  Bleed by cycling slowly; top up the oil;', '    leak-check with cardboard, never a hand.']),
    ]
    for i, (t, lines) in enumerate(blocks):
        x = 20 + i * 300
        s.rect(x, 60, 286, 260, stroke=DIM, rx=10, sw=1)
        s.text(x + 14, 86, t, size=14, fill=AMBER, weight='bold')
        for j, ln in enumerate(lines):
            if ln[0].isdigit():
                s.text(x + 14, 112 + j * 22, ln[0], size=11, fill=AMBER, weight='bold')
                s.text(x + 28, 112 + j * 22, ln[1:].strip(), size=11, fill=INK)
            else:
                s.text(x + 28, 112 + j * 22, ln.strip(), size=11, fill=INK)
    s.text(20, 346, 'Dispose of used filters, oil and hoses as hazardous waste; never pour fuel or oil on the ground.', size=11, fill=DIM)
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGS.items():
        svg = fn().render()
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8').write(svg)
        print(name, len(svg))
