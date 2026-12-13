"""
Animate the flow arrows in the Plant Oracle circuit drawings (2026-12-13).

The owner asked for the engine, fuel, cooling and hydraulic drawings to be animated. In the circuit
drawings every flow line is drawn with an arrow head (marker-end="url(#ah)"); this script gives those
lines moving dashes in the direction of flow, using CSS inside the SVG (it runs when the SVG is shown
as an <img>). Visitors who ask for reduced motion see still lines.

Run after the gen_*.py scripts (they write the SVGs without animation). Idempotent: a file that
already has the style is left alone.

Usage: python scripts/plant-oracle/animate_flows.py
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, '..', '..', 'public', 'images', 'plant-oracle')
# Circuit drawings only: arrows there are flows. Flow charts and repair stages keep still arrows.
FILES = [
    'engine-systems', 'common-rail-fuel', 'turbo-air-path', 'cooling-circuit', 'lubrication-circuit',
    'aftertreatment-dpf-scr', 'fuel-bleed-after-running-dry', 'loader-transmission-pressure-test',
    'boom-drift-cylinder-or-valve',
]
# Solid flow lines get dashes to move; lines already drawn dashed (return lines) keep their own dash
# pattern, which moves too. With reduced motion everything is still and looks as first drawn.
# Offset 495 = a whole number of every dash period in use (15, 9 and 11), so the loop has no jump;
# 495 px in 19.8 s = 25 px/s.
STYLE = ('<style>.flow{animation:flow 19.8s linear infinite}.flow:not([stroke-dasharray]){stroke-dasharray:9 6}'
         '@keyframes flow{to{stroke-dashoffset:-495}}'
         '@media (prefers-reduced-motion:reduce){.flow{animation:none}.flow:not([stroke-dasharray]){stroke-dasharray:none}}</style>')
OLD_STYLES = ['<style>.flow{animation:flow 1.2s linear infinite}.flow:not([stroke-dasharray]){stroke-dasharray:9 6}'
              '@keyframes flow{to{stroke-dashoffset:-30}}'
              '@media (prefers-reduced-motion:reduce){.flow{animation:none}.flow:not([stroke-dasharray]){stroke-dasharray:none}}</style>',
              '<style>.flow{stroke-dasharray:9 6;animation:flow 1.2s linear infinite}'
              '@keyframes flow{to{stroke-dashoffset:-30}}'
              '@media (prefers-reduced-motion:reduce){.flow{animation:none;stroke-dasharray:none}}</style>']
ARROW = re.compile(r'<(line|path)\b([^>]*?) marker-end="url\(#ah\)"')


def main():
    changed = 0
    for name in FILES:
        fn = os.path.join(DIR, name + '.svg')
        s = open(fn, encoding='utf-8').read()
        for old in OLD_STYLES:  # first version of the style (same day): replace it
            if old in s:
                s = s.replace(old, STYLE)
                open(fn, 'w', encoding='utf-8', newline='').write(s)
                changed += 1
                print(f'{name}: style updated')
        if '@keyframes flow' in s:
            continue
        n = len(ARROW.findall(s))
        if n == 0:
            sys.exit(f'{name}: no flow arrows found')
        if 'class=' in ''.join(m.group(0) for m in ARROW.finditer(s)):
            sys.exit(f'{name}: an arrow already has a class attribute')
        s = ARROW.sub(lambda m: f'<{m.group(1)} class="flow"{m.group(2)} marker-end="url(#ah)"', s)
        s = s.replace('</defs>', STYLE + '</defs>', 1)
        if STYLE not in s:
            sys.exit(f'{name}: no <defs> to hold the style')
        open(fn, 'w', encoding='utf-8', newline='').write(s)
        changed += 1
        print(f'{name}: {n} flow lines animated')
    print(f'{changed} files changed')


if __name__ == '__main__':
    main()
