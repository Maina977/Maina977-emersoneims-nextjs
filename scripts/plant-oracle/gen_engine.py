"""Engine illustrations for the Plant Oracle. Run: python -I gen_engine.py <outdir>"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from svgkit import Svg, INK, DIM, AMBER, SKY, RED, GREEN, FUEL, AIR, HOT, OIL, COOL  # noqa: E402

OUT = sys.argv[1]
FIGS = {}


def fig(name):
    def deco(fn):
        FIGS[name] = fn
        return fn
    return deco


@fig('engine-systems')
def engine_systems():
    s = Svg(920, 560, 'The five systems of a diesel engine on plant and machinery',
            'Schematic of a turbocharged common-rail diesel engine showing the fuel, air, exhaust, cooling and lubrication circuits, with the sensors whose SPN numbers appear in fault codes.')
    s.heading('A diesel engine is five systems around one block', 'Follow the colour of a circuit to trace a fault from the code to the part. SPN numbers are the J1939 sensor numbers.')
    # block
    s.rect(330, 170, 260, 210, stroke=INK, rx=10, sw=3)
    for i in range(6):
        s.rect(348 + i * 40, 200, 30, 70, stroke=DIM, rx=4)
        s.circle(363 + i * 40, 290, 12, stroke=DIM)
    s.text(460, 350, 'Cylinder block and head', size=12, fill=DIM, anchor='middle')
    s.path('M340 380 L580 380 L560 420 L360 420 Z', stroke=OIL)
    s.text(460, 410, 'Sump', size=11, fill=OIL, anchor='middle')
    # FUEL (left bottom)
    s.rect(40, 450, 110, 50, stroke=FUEL); s.text(95, 480, 'Fuel tank', size=12, anchor='middle')
    s.rect(40, 360, 110, 46, stroke=FUEL); s.text(95, 380, 'Water separator', size=11, anchor='middle'); s.text(95, 396, '+ pre-filter', size=11, anchor='middle')
    s.rect(180, 360, 110, 46, stroke=FUEL); s.text(235, 380, 'Feed pump', size=11, anchor='middle'); s.text(235, 396, '+ main filter', size=11, anchor='middle')
    s.rect(180, 270, 110, 50, stroke=FUEL); s.text(235, 292, 'High-pressure', size=11, anchor='middle'); s.text(235, 308, 'pump', size=11, anchor='middle')
    s.line(95, 450, 95, 408, stroke=FUEL, sw=3, arrow=True)
    s.line(150, 383, 178, 383, stroke=FUEL, sw=3, arrow=True)
    s.line(235, 360, 235, 322, stroke=FUEL, sw=3, arrow=True)
    s.path('M235 270 L235 150 L330 150', stroke=FUEL, sw=3, arrow=True)
    s.rect(330, 136, 260, 22, stroke=FUEL, rx=11, sw=3); s.text(460, 152, 'Common rail', size=11, fill=FUEL, anchor='middle')
    for i in range(6):
        s.line(363 + i * 40, 158, 363 + i * 40, 200, stroke=FUEL, sw=2)
    s.path('M330 158 L165 158 L165 470 L152 470', stroke=FUEL, sw=1.5, dash='6 5', arrow=True)
    s.text(172, 232, 'Return', size=10, fill=FUEL)
    s.label(330, 147, 'Rail pressure SPN 157', 250, 120, fill=FUEL)
    s.label(290, 383, 'Fuel supply pressure SPN 94', 300, 440, fill=FUEL)
    s.label(40, 370, 'Water in fuel SPN 97', 30, 340, fill=FUEL)
    # AIR (top)
    s.rect(40, 70, 120, 44, stroke=AIR); s.text(100, 97, 'Air filter', size=12, anchor='middle')
    s.circle(720, 92, 26, stroke=AIR, sw=3); s.text(720, 96, 'C', size=13, fill=AIR, anchor='middle', weight='bold')
    s.circle(790, 92, 26, stroke=HOT, sw=3); s.text(790, 96, 'T', size=13, fill=HOT, anchor='middle', weight='bold')
    s.line(746, 92, 764, 92, stroke=INK, sw=4)
    s.text(800, 58, 'Turbocharger', size=12, anchor='middle')
    s.path('M160 92 L300 92 L300 70 L694 70 L694 84', stroke=AIR, sw=3, arrow=True)
    s.rect(820, 170, 70, 150, stroke=AIR, sw=2); s.text(855, 236, 'Charge', size=11, anchor='middle'); s.text(855, 252, 'air', size=11, anchor='middle'); s.text(855, 268, 'cooler', size=11, anchor='middle')
    s.path('M720 118 L720 150 L855 150 L855 168', stroke=AIR, sw=3, arrow=True)
    s.path('M820 300 L660 300 L660 230 L592 230', stroke=AIR, sw=3, arrow=True)
    s.text(668, 222, 'Intake manifold', size=11, fill=AIR)
    s.label(660, 265, 'Boost pressure SPN 102', 680, 334, fill=AIR)
    s.label(720, 300, 'Intake air temperature SPN 105', 680, 352, fill=AIR)
    # EXHAUST
    s.path('M592 190 L790 190 L790 118', stroke=HOT, sw=3, arrow=True)
    s.text(668, 184, 'Exhaust manifold', size=11, fill=HOT)
    s.path('M816 92 L880 92 L880 66', stroke=HOT, sw=3, arrow=True)
    s.rect(850, 40, 60, 24, stroke=HOT, rx=8); s.text(880, 57, 'DOC/DPF', size=10, fill=HOT, anchor='middle')
    # COOLING (right bottom)
    s.rect(720, 400, 170, 110, stroke=COOL, sw=2)
    for i in range(7):
        s.line(735 + i * 22, 410, 735 + i * 22, 500, stroke=COOL, sw=1)
    s.text(805, 528, 'Radiator', size=12, fill=COOL, anchor='middle')
    s.path('M590 260 L620 260 L620 410 L718 410', stroke=COOL, sw=3, arrow=True)
    s.rect(606, 300, 28, 22, stroke=COOL, rx=4); s.text(600, 318, 'Thermostat', size=10, fill=COOL, anchor='end')
    s.path('M720 495 L600 495 L600 400 L586 380', stroke=COOL, sw=3, arrow=True)
    s.text(604, 512, 'Water pump', size=10, fill=COOL)
    s.label(620, 280, 'Coolant temperature SPN 110', 680, 370, fill=COOL)
    # LUBE
    s.path('M420 420 L420 445 L520 445 L520 420', stroke=OIL, sw=3)
    s.text(460, 462, 'Oil: pump > cooler > filter > gallery > bearings, turbo', size=10, fill=OIL, anchor='middle')
    s.label(500, 445, 'Oil pressure SPN 100', 380, 500, fill=OIL)
    s.legend(30, 160, [(FUEL, 'Fuel'), (AIR, 'Intake air'), (HOT, 'Exhaust'), (COOL, 'Coolant'), (OIL, 'Lubricating oil')])
    return s


@fig('common-rail-fuel')
def common_rail():
    s = Svg(920, 560, 'Common-rail fuel system: low-pressure and high-pressure sides',
            'Fuel flows from the tank through a water separator, hand primer, feed pump and main filter to the high-pressure pump, the rail and the injectors, with return lines. Test points for fuel supply pressure and injector leak-off are marked.')
    s.heading('Common-rail fuel system', 'Most no-start and low-power faults are on the LOW-pressure side: check it first, it needs only a gauge.')
    s.rect(30, 370, 120, 60, stroke=FUEL); s.text(90, 404, 'Tank', size=13, anchor='middle')
    s.rect(30, 240, 120, 80, stroke=FUEL); s.text(90, 268, 'Pre-filter and', size=11, anchor='middle'); s.text(90, 284, 'water separator', size=11, anchor='middle'); s.text(90, 306, 'drain tap', size=10, fill=DIM, anchor='middle')
    s.rect(190, 250, 90, 60, stroke=FUEL); s.text(235, 278, 'Hand', size=11, anchor='middle'); s.text(235, 294, 'primer', size=11, anchor='middle')
    s.rect(320, 250, 100, 60, stroke=FUEL); s.text(370, 278, 'Feed', size=11, anchor='middle'); s.text(370, 294, '(lift) pump', size=11, anchor='middle')
    s.rect(460, 250, 100, 60, stroke=FUEL); s.text(510, 278, 'Main', size=11, anchor='middle'); s.text(510, 294, 'filter', size=11, anchor='middle')
    s.rect(600, 240, 130, 80, stroke=AMBER, sw=3); s.text(665, 270, 'High-pressure', size=11, anchor='middle'); s.text(665, 286, 'pump', size=11, anchor='middle'); s.text(665, 306, 'inlet metering valve', size=10, fill=DIM, anchor='middle')
    s.line(90, 370, 90, 322, stroke=FUEL, sw=3, arrow=True)
    for a, b in ((150, 188), (280, 318), (420, 458), (560, 598)):
        s.line(a, 280, b, 280, stroke=FUEL, sw=3, arrow=True)
    s.rect(560, 90, 330, 26, stroke=RED, rx=13, sw=3); s.text(725, 108, 'Rail (high pressure)', size=12, fill=RED, anchor='middle')
    s.path('M665 240 L665 118', stroke=RED, sw=4, arrow=True)
    for i in range(4):
        x = 600 + i * 80
        s.line(x, 116, x, 160, stroke=RED, sw=3)
        s.rect(x - 10, 160, 20, 46, stroke=INK, rx=4)
        s.text(x, 222, f'Inj {i + 1}', size=10, fill=DIM, anchor='middle')
    s.path('M590 184 L560 184 L560 200 L30 200 L30 230', stroke=FUEL, sw=1.5, dash='6 5')
    s.text(200, 194, 'Injector leak-off and pump return to tank', size=11, fill=FUEL)
    s.label(890, 103, 'Rail pressure sensor (SPN 157)', 900, 70, fill=RED, anchor='end')
    s.label(560, 103, 'Pressure limiting valve', 380, 70, fill=RED)
    s.label(90, 250, 'Water-in-fuel sensor (SPN 97)', 160, 360, fill=FUEL)
    # test points
    s.circle(580, 280, 9, stroke=GREEN, sw=3); s.text(580, 284, 'G', size=10, fill=GREEN, anchor='middle', weight='bold')
    s.text(30, 466, 'G = gauge point: fuel supply pressure after the main filter (engine test "Fuel supply")', size=11, fill=GREEN)
    s.text(30, 484, 'Restriction before the feed pump (blocked pre-filter, collapsed hose, tank pickup) shows as low supply pressure.', size=11, fill=DIM)
    s.text(30, 502, 'Leak-off: excessive return from one injector robs rail pressure; compare the injectors with each other.', size=11, fill=DIM)
    s.text(30, 520, 'Bleed after any filter change: hand primer until firm, then crank in short bursts.', size=11, fill=DIM)
    s.text(30, 540, 'DANGER: rail pressure can exceed 1,000 bar. Never loosen a high-pressure line with the engine running;', size=11, fill=RED)
    s.text(30, 556, 'a fuel jet penetrates skin. Wait for the pressure to fall after shutdown (the manual gives the time).', size=11, fill=RED)
    return s


@fig('cooling-circuit')
def cooling():
    s = Svg(920, 420, 'Engine cooling circuit with thermostat closed and open',
            'Left: cold engine, thermostat closed, coolant recirculates through the bypass. Right: hot engine, thermostat open, coolant flows through the radiator. Common causes of overheating are listed.')
    s.heading('Cooling circuit: cold and hot', 'The thermostat decides the path. Overheating is usually air flow, coolant flow or a stuck thermostat.')
    for ox, hot in ((30, False), (480, True)):
        s.text(ox + 200, 80, 'Hot engine: thermostat OPEN' if hot else 'Cold engine: thermostat CLOSED', size=13, fill=HOT if hot else COOL, anchor='middle', weight='bold')
        s.rect(ox + 20, 110, 170, 150, stroke=INK, rx=8, sw=2); s.text(ox + 105, 190, 'Block and head', size=12, anchor='middle')
        s.rect(ox + 280, 110, 120, 200, stroke=COOL, sw=2)
        for i in range(6):
            s.line(ox + 292 + i * 18, 118, ox + 292 + i * 18, 302, stroke=COOL, sw=1)
        s.text(ox + 340, 330, 'Radiator', size=12, fill=COOL, anchor='middle')
        s.rect(ox + 205, 120, 40, 26, stroke=AMBER, rx=4); s.text(ox + 225, 112, 'Thermostat', size=10, fill=AMBER, anchor='middle')
        s.circle(ox + 105, 300, 22, stroke=COOL, sw=2); s.text(ox + 105, 304, 'Pump', size=10, fill=COOL, anchor='middle')
        s.line(ox + 190, 133, ox + 205, 133, stroke=COOL, sw=3)
        if hot:
            s.path(f'M{ox + 245} 133 L{ox + 278} 133', stroke=COOL, sw=3, arrow=True)
            s.path(f'M{ox + 280} 290 L{ox + 230} 290 L{ox + 230} 300 L{ox + 128} 300', stroke=COOL, sw=3, arrow=True)
            s.path(f'M{ox + 225} 146 L{ox + 225} 220', stroke=DIM, sw=1.5, dash='4 4')
        else:
            s.path(f'M{ox + 225} 146 L{ox + 225} 300 L{ox + 128} 300', stroke=COOL, sw=3, arrow=True)
            s.text(ox + 232, 230, 'bypass', size=10, fill=COOL)
            s.path(f'M{ox + 245} 133 L{ox + 278} 133', stroke=DIM, sw=1.5, dash='4 4')
        s.path(f'M{ox + 83} 300 L{ox + 60} 300 L{ox + 60} 262', stroke=COOL, sw=3, arrow=True)
        s.line(ox + 400, 210, ox + 440, 210, stroke=AIR, sw=2, arrow=True)
        s.text(ox + 405, 200, 'fan air', size=10, fill=AIR)
    s.text(30, 370, 'Overheating checklist, in order: coolant level (cold engine only) > radiator and oil-cooler fins clean (dust packs them on site) > fan belt or', size=11, fill=DIM)
    s.text(30, 388, 'fan drive > thermostat opens (top hose gets hot quickly once open) > water pump flow > head gasket (bubbles in the header tank, oil in coolant).', size=11, fill=DIM)
    s.text(30, 408, 'DANGER: never open a hot radiator cap. Pressurised coolant above 100 C flashes to steam and scalds.', size=11, fill=RED)
    return s


@fig('lubrication-circuit')
def lube():
    s = Svg(920, 420, 'Engine lubrication circuit and where oil pressure is lost',
            'Oil is drawn from the sump through a strainer by the oil pump, past the relief valve, through the oil cooler and filter with its bypass valve, into the main gallery and on to crank and camshaft bearings, the turbocharger and the piston cooling jets.')
    s.heading('Lubrication circuit', 'Low oil pressure (SPN 100) is either not enough oil reaching the pump, or oil escaping through worn clearances.')
    s.path('M40 340 L300 340 L280 390 L60 390 Z', stroke=OIL, sw=2); s.text(170, 375, 'Sump', size=12, fill=OIL, anchor='middle')
    s.circle(110, 330, 10, stroke=OIL); s.text(110, 316, 'Strainer', size=10, fill=OIL, anchor='middle')
    s.rect(160, 230, 90, 50, stroke=OIL, sw=2); s.text(205, 260, 'Oil pump', size=11, anchor='middle')
    s.rect(290, 230, 110, 50, stroke=AMBER, sw=2); s.text(345, 252, 'Relief valve', size=11, anchor='middle'); s.text(345, 268, '(back to sump)', size=10, fill=DIM, anchor='middle')
    s.rect(440, 230, 100, 50, stroke=OIL, sw=2); s.text(490, 260, 'Oil cooler', size=11, anchor='middle')
    s.rect(580, 230, 110, 50, stroke=OIL, sw=2); s.text(635, 252, 'Filter', size=11, anchor='middle'); s.text(635, 268, '+ bypass valve', size=10, fill=DIM, anchor='middle')
    s.path('M110 320 L110 255 L158 255', stroke=OIL, sw=3, arrow=True)
    for a, b in ((250, 288), (400, 438), (540, 578)):
        s.line(a, 255, b, 255, stroke=OIL, sw=3, arrow=True)
    s.path('M345 282 L345 338', stroke=OIL, sw=1.5, dash='5 4', arrow=True)
    s.rect(730, 120, 160, 40, stroke=OIL, sw=3); s.text(810, 145, 'Main oil gallery', size=12, anchor='middle')
    s.path('M690 255 L760 255 L760 162', stroke=OIL, sw=3, arrow=True)
    for i, nm in enumerate(['Crank bearings', 'Cam bearings', 'Turbocharger', 'Piston cooling jets', 'Rocker gear']):
        y = 190 + i * 30
        s.line(890, 140, 905, 140, stroke=OIL, sw=2)
        s.text(800, y, nm, size=11, fill=INK)
        s.line(780, y - 4, 795, y - 4, stroke=OIL, sw=2)
    s.label(760, 140, 'Oil pressure sensor SPN 100', 560, 110, fill=OIL)
    s.text(30, 80, 'Pressure LOW, causes in order to check:', size=12, fill=AMBER, weight='bold')
    s.text(30, 100, '1. Oil level and grade (fuel dilution thins oil: smell it)', size=11, fill=INK)
    s.text(30, 118, '2. Confirm with a mechanical gauge (a failed sensor is common)', size=11, fill=INK)
    s.text(30, 136, '3. Blocked strainer or filter (bypass opens, dirty oil flows)', size=11, fill=INK)
    s.text(30, 154, '4. Relief valve stuck open', size=11, fill=INK)
    s.text(30, 172, '5. Worn bearings: pressure low when hot at idle', size=11, fill=INK)
    s.text(30, 410, 'Stop the engine at once on a low oil pressure warning: running on even a few seconds of low pressure can spin a bearing.', size=11, fill=RED)
    return s


@fig('sensor-circuits')
def sensors():
    s = Svg(920, 500, 'Testing engine sensors with a multimeter: three common circuit types',
            'Three-wire pressure sensor with 5 volt reference, signal and ground; two-wire temperature sensor (NTC thermistor) fed through a resistor in the controller; two-wire magnetic speed sensor producing an AC voltage. Test points and what the readings mean.')
    s.heading('No scan tool? Test the sensor circuit with a multimeter', 'The controller sets a code when the voltage it sees is impossible or out of range. Measure the same thing it measures.')
    cols = [(30, 'Pressure sensor (3 wires)'), (330, 'Temperature sensor (2 wires)'), (630, 'Speed sensor (2 wires)')]
    for x, t in cols:
        s.rect(x, 70, 270, 320, stroke=DIM, rx=10, sw=1)
        s.text(x + 135, 96, t, size=13, fill=AMBER, anchor='middle', weight='bold')
        s.rect(x + 175, 120, 80, 130, stroke=INK, rx=6); s.text(x + 215, 190, 'ECU', size=13, anchor='middle')
    # pressure
    s.rect(50, 130, 70, 110, stroke=SKY, rx=8); s.text(85, 190, 'Sensor', size=11, fill=SKY, anchor='middle')
    for i, (nm, col) in enumerate([('5 V ref', RED), ('Signal', AMBER), ('Ground', DIM)]):
        y = 150 + i * 35
        s.line(120, y, 205, y, stroke=col, sw=3)
        s.text(125, y - 6, nm, size=10, fill=col)
    s.text(45, 280, 'Key ON, engine OFF, back-probe:', size=11, fill=INK)
    s.text(45, 298, 'ref to ground: about 5 V (typical)', size=11, fill=DIM)
    s.text(45, 316, 'signal: inside its range, often about', size=11, fill=DIM)
    s.text(45, 334, '0.5 to 4.5 V (confirm in manual)', size=11, fill=DIM)
    s.text(45, 352, 'signal = 5 V: open signal or ground (FMI 3)', size=11, fill=DIM)
    s.text(45, 370, 'signal = 0 V: short to ground (FMI 4)', size=11, fill=DIM)
    # temperature
    s.rect(350, 140, 70, 90, stroke=COOL, rx=8); s.text(385, 190, 'NTC', size=11, fill=COOL, anchor='middle')
    s.line(420, 160, 505, 160, stroke=AMBER, sw=3); s.text(425, 154, 'Signal', size=10, fill=AMBER)
    s.line(420, 210, 505, 210, stroke=DIM, sw=3); s.text(425, 204, 'Ground', size=10, fill=DIM)
    s.rect(515, 130, 30, 14, stroke=RED, rx=2); s.text(530, 126, 'pull-up R', size=9, fill=RED, anchor='middle')
    s.text(345, 280, 'NTC: resistance FALLS as it heats.', size=11, fill=INK)
    s.text(345, 298, 'Unplugged, measure resistance and', size=11, fill=DIM)
    s.text(345, 316, 'compare with the manual table at the', size=11, fill=DIM)
    s.text(345, 334, 'present temperature.', size=11, fill=DIM)
    s.text(345, 352, 'Open circuit reads as very cold (FMI 3)', size=11, fill=DIM)
    s.text(345, 370, 'Short reads as very hot (FMI 4)', size=11, fill=DIM)
    # speed
    s.rect(650, 140, 70, 90, stroke=GREEN, rx=8); s.text(685, 190, 'Magnet', size=11, fill=GREEN, anchor='middle')
    s.path('M650 250 q12 -18 24 0 t24 0 t24 0', stroke=GREEN, sw=2)
    s.text(650, 270, 'tone wheel', size=10, fill=DIM)
    s.line(720, 160, 805, 160, stroke=AMBER, sw=3); s.line(720, 210, 805, 210, stroke=DIM, sw=3)
    s.text(645, 298, 'Unplugged: coil resistance vs manual.', size=11, fill=DIM)
    s.text(645, 316, 'Cranking: AC volts rise with speed', size=11, fill=DIM)
    s.text(645, 334, '(meter on AC). No output: air gap,', size=11, fill=DIM)
    s.text(645, 352, 'metal debris on the tip, broken wheel.', size=11, fill=DIM)
    s.text(645, 370, 'Hall-type sensors have 3 wires instead.', size=11, fill=DIM)
    s.text(30, 420, 'Rules: back-probe, do not pierce insulation (water gets in and corrodes the wire later). Unplug controllers only with the key off.', size=11, fill=INK)
    s.text(30, 440, 'A good sensor on a bad wire still sets a code: always test the wire (end to end close to 0 ohm, to ground very high) before buying a sensor.', size=11, fill=INK)
    s.text(30, 466, 'Values marked typical are common designs, not universal: the engine manual gives the exact figures.', size=11, fill=DIM)
    return s


@fig('turbo-air-path')
def turbo():
    s = Svg(920, 400, 'Turbocharger and charge-air path with the boost test and common faults',
            'Air filter, turbo compressor, charge air cooler and intake manifold; exhaust drives the turbine. Boost is measured at the intake manifold. Common causes of low boost are listed.')
    s.heading('Turbocharger and charge-air path', 'Low boost means low power and black smoke. Most causes are outside the turbo itself.')
    s.rect(30, 140, 120, 60, stroke=AIR); s.text(90, 175, 'Air filter', size=12, anchor='middle')
    s.label(150, 150, 'Restriction indicator', 120, 120, fill=AIR)
    s.circle(300, 170, 40, stroke=AIR, sw=3); s.text(300, 175, 'Compressor', size=11, fill=AIR, anchor='middle')
    s.circle(420, 170, 40, stroke=HOT, sw=3); s.text(420, 175, 'Turbine', size=11, fill=HOT, anchor='middle')
    s.line(340, 170, 380, 170, stroke=INK, sw=5); s.text(360, 230, 'common shaft (oil fed)', size=10, fill=DIM, anchor='middle')
    s.line(150, 170, 258, 170, stroke=AIR, sw=3, arrow=True)
    s.rect(560, 90, 90, 160, stroke=AIR, sw=2); s.text(605, 165, 'Charge', size=11, anchor='middle'); s.text(605, 181, 'air cooler', size=11, anchor='middle')
    s.path('M300 130 L300 70 L605 70 L605 88', stroke=AIR, sw=3, arrow=True)
    s.rect(720, 120, 170, 100, stroke=INK, sw=2, rx=8); s.text(805, 175, 'Intake manifold', size=12, anchor='middle')
    s.path('M650 230 L690 230 L690 170 L718 170', stroke=AIR, sw=3, arrow=True)
    s.path('M805 220 L805 300 L420 300 L420 212', stroke=HOT, sw=3, arrow=True)
    s.text(600, 318, 'exhaust from the cylinders', size=11, fill=HOT, anchor='middle')
    s.circle(860, 120, 9, stroke=GREEN, sw=3); s.text(860, 124, 'G', size=10, fill=GREEN, anchor='middle', weight='bold')
    s.text(730, 100, 'Boost gauge here (SPN 102)', size=11, fill=GREEN)
    s.text(30, 350, 'Low boost, check in order: air filter restriction > split or loose charge-air hoses and clamps (listen for a hiss under load) >', size=11, fill=DIM)
    s.text(30, 368, 'charge-air cooler leaks > exhaust leaks before the turbine > wastegate or VGT actuator > turbo shaft play and blade damage.', size=11, fill=DIM)
    s.text(30, 388, 'Blue smoke plus oil in the intake pipe points to turbo seals or a blocked oil drain. Never run the engine with the intake open.', size=11, fill=RED)
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGS.items():
        svg = fn().render()
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8').write(svg)
        print(name, len(svg))
