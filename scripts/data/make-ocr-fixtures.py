"""Writes the OCR / scan-correction test fixtures (TEST text only).

title-block.png: a clean title block with known words.
title-block-skew3.png: the same block rotated 3 degrees counter-clockwise
(PIL positive angle), white fill: a stand-in for a crooked scan.
Run: python scripts/data/make-ocr-fixtures.py tests/fixtures/ocr
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 44)
small = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 34)
img = Image.new('L', (1400, 520), 255)
d = ImageDraw.Draw(img)
d.rectangle([20, 20, 1380, 500], outline=0, width=4)
d.line([20, 260, 1380, 260], fill=0, width=3)
d.text((60, 60), 'GROUND FLOOR PLAN', font=font, fill=0)
d.text((60, 150), 'TEST RESIDENCE, PLOT 12', font=small, fill=0)
d.text((60, 300), 'DRAWING NO: A-101', font=font, fill=0)
d.text((760, 300), 'SCALE 1:100', font=font, fill=0)
d.text((60, 400), 'REV C', font=font, fill=0)
d.text((760, 400), 'DATE 2026-12-11', font=small, fill=0)
img.save(os.path.join(out, 'title-block.png'))
img.rotate(3, resample=Image.BICUBIC, expand=True, fillcolor=255).save(os.path.join(out, 'title-block-skew3.png'))
print('ok')
