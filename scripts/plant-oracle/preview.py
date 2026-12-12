"""Render SVG drawings to PNG for a visual check. Usage: python -I preview.py <outdir> <svg> [<svg> ...]"""
import os
import sys

import pymupdf

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for f in sys.argv[2:]:
    doc = pymupdf.open(f)
    pix = doc[0].get_pixmap(dpi=96)
    p = os.path.join(out, os.path.basename(f).replace('.svg', '.png'))
    pix.save(p)
    print(p)
