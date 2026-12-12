"""Small SVG drawing kit for the Plant Oracle technical illustrations.

Every drawing is original line art in one house style: dark panel, light
strokes, amber for the part being discussed, sky for oil/fluid, red for
danger. Text is real SVG text (readable by screen readers and search).
"""
from xml.sax.saxutils import escape

BG = '#0b1220'
INK = '#e2e8f0'
DIM = '#94a3b8'
AMBER = '#fbbf24'
SKY = '#38bdf8'
RED = '#f87171'
GREEN = '#4ade80'
FUEL = '#facc15'
AIR = '#a5b4fc'
HOT = '#fb923c'
OIL = '#d97706'
COOL = '#22d3ee'


class Svg:
    def __init__(self, w, h, title, desc):
        self.w, self.h = w, h
        self.title, self.desc = title, desc
        self.parts = []
        self.parts.append(f'<rect x="0" y="0" width="{w}" height="{h}" rx="14" fill="{BG}"/>')

    def add(self, s):
        self.parts.append(s)
        return self

    def rect(self, x, y, w, h, stroke=INK, fill='none', rx=6, sw=2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        return self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def circle(self, cx, cy, r, stroke=INK, fill='none', sw=2):
        return self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def line(self, x1, y1, x2, y2, stroke=INK, sw=2, dash=None, arrow=False):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        m = ' marker-end="url(#ah)"' if arrow else ''
        return self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"{d}{m}/>')

    def path(self, d, stroke=INK, fill='none', sw=2, dash=None, arrow=False):
        da = f' stroke-dasharray="{dash}"' if dash else ''
        m = ' marker-end="url(#ah)"' if arrow else ''
        return self.add(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"{da}{m}/>')

    def poly(self, pts, stroke=INK, fill='none', sw=2):
        p = ' '.join(f'{x},{y}' for x, y in pts)
        return self.add(f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')

    def text(self, x, y, s, size=13, fill=INK, anchor='start', weight='normal'):
        return self.add(f'<text x="{x}" y="{y}" font-family="Arial, Helvetica, sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{escape(s)}</text>')

    def label(self, x, y, s, tx, ty, fill=INK, size=12, anchor='start'):
        """Leader line from a point on the drawing (x, y) to a text label at (tx, ty)."""
        self.line(x, y, tx, ty - 4, stroke=DIM, sw=1)
        self.circle(x, y, 2.5, stroke=DIM, fill=DIM, sw=1)
        return self.text(tx + (4 if anchor == 'start' else -4), ty, s, size=size, fill=fill, anchor=anchor)

    def heading(self, s, sub=None):
        self.text(20, 30, s, size=17, fill=AMBER, weight='bold')
        if sub:
            self.text(20, 50, sub, size=12, fill=DIM)
        return self

    def step(self, x, y, n, s, w=None):
        self.circle(x + 11, y - 4, 11, stroke=AMBER, fill=BG)
        self.text(x + 11, y + 1, str(n), size=12, fill=AMBER, anchor='middle', weight='bold')
        return self.text(x + 28, y, s, size=12)

    def legend(self, x, y, items):
        for i, (col, name) in enumerate(items):
            self.line(x, y + i * 18 - 4, x + 22, y + i * 18 - 4, stroke=col, sw=4)
            self.text(x + 30, y + i * 18, name, size=11, fill=DIM)
        return self

    def render(self):
        head = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-labelledby="t d">'
            f'<title id="t">{escape(self.title)}</title><desc id="d">{escape(self.desc)}</desc>'
            f'<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{INK}"/></marker></defs>'
        )
        return head + ''.join(self.parts) + '</svg>\n'
