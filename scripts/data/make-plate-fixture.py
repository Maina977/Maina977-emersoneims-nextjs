"""Writes the Plant Oracle plate-reader OCR fixture (TEST plate, invented serials).

machine-plate.png: a machine data plate on a grey metal-like background, with
the labels real plates use (MODEL, SERIAL NO, ENGINE MODEL, ENGINE NO, PIN).
Run: python -I scripts/data/make-plate-fixture.py tests/fixtures/ocr
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
big = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 56)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 40)
img = Image.new('L', (1300, 640), 205)
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, 1284, 624], radius=24, outline=40, width=5)
for x, y in [(44, 44), (1256, 44), (44, 596), (1256, 596)]:
    d.ellipse([x - 12, y - 12, x + 12, y + 12], outline=60, width=3)  # rivets
d.text((80, 60), 'KOMATSU', font=big, fill=20)
d.text((80, 170), 'MODEL', font=font, fill=20); d.text((520, 170), 'PC200LC-8M0', font=font, fill=20)
d.text((80, 250), 'SERIAL NO', font=font, fill=20); d.text((520, 250), '350123', font=font, fill=20)
d.text((80, 330), 'ENGINE MODEL', font=font, fill=20); d.text((520, 330), 'SAA6D107E-1', font=font, fill=20)
d.text((80, 410), 'ENGINE NO', font=font, fill=20); d.text((520, 410), '26999999', font=font, fill=20)
d.text((80, 490), 'PIN', font=font, fill=20); d.text((520, 490), 'KMTPC200C01350123', font=font, fill=20)
img.save(os.path.join(out, 'machine-plate.png'))
print('ok')
