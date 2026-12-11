"""
GeoTIFF fixtures for tests/regression/flood-sources-2026-12-11.test.ts, written by tifffile (an independent
writer, not this repository's reader). Usage: python make-geotiff-fixtures.py tests/fixtures/geotiff
Each raster's value at (row, col) is a known function, so the test can predict every pixel.
"""
import json
import os
import sys

import numpy as np
import tifffile

out = sys.argv[1]
os.makedirs(out, exist_ok=True)


def geokeys(raster_type):
    # GeoKeyDirectory: version 1.1.0, 3 keys: GTModelType=2 (geographic), GTRasterType, GeographicType=4326.
    return (1, 1, 0, 3, 1024, 0, 1, 2, 1025, 0, 1, raster_type, 2048, 0, 1, 4326)


cases = []

# A: GloFAS-like. Classic TIFF, 256x256 tiles, Deflate, float32, nodata -9999, PixelIsArea.
h, w = 600, 520
a = np.full((h, w), -9999, dtype='<f4')
rows, cols = np.mgrid[0:h, 0:w]
wet = (rows + cols) % 7 == 0
a[wet] = (rows[wet] * 0.01 + cols[wet] * 0.001).astype('<f4')
scale = (0.0008333333333333334, 0.0008333333333333334, 0.0)
tie = (0.0, 0.0, 0.0, 39.981251, 0.0079, 0.0)
tifffile.imwrite(os.path.join(out, 'a-tiled-deflate-f32.tif'), a, tile=(256, 256), compression='zlib', byteorder='<',
                 extratags=[(33550, 12, 3, scale, False), (33922, 12, 6, tie, False), (34735, 3, 16, geokeys(1), False), (42113, 2, 6, '-9999', False)])
cases.append({'file': 'a-tiled-deflate-f32.tif', 'originX': tie[3], 'originY': tie[4], 'scale': scale[0], 'pixelIsPoint': False, 'nodata': -9999,
              'rule': 'value = row*0.01 + col*0.001 (float32) where (row+col)%7==0, else nodata', 'w': w, 'h': h})

# B: GSW-like. BigTIFF, one row per strip, LZW, uint8 with 255 as no data (no GDAL_NODATA tag), PixelIsArea.
h2, w2 = 300, 400
b = ((np.arange(h2)[:, None] * 3 + np.arange(w2)[None, :]) % 101).astype('u1')
b[::50, :] = 255
scale2 = (0.00025, 0.00025, 0.0)
tie2 = (0.0, 0.0, 0.0, 30.0, 0.0, 0.0)
tifffile.imwrite(os.path.join(out, 'b-bigtiff-strips-lzw-u8.tif'), b, bigtiff=True, rowsperstrip=1, compression='lzw', byteorder='<',
                 extratags=[(33550, 12, 3, scale2, False), (33922, 12, 6, tie2, False), (34735, 3, 16, geokeys(1), False)])
cases.append({'file': 'b-bigtiff-strips-lzw-u8.tif', 'originX': 30.0, 'originY': 0.0, 'scale': 0.00025, 'pixelIsPoint': False, 'nodata': None,
              'rule': 'value = (row*3 + col) % 101, rows divisible by 50 are 255', 'w': w2, 'h': h2})

# C: big-endian, uncompressed int16, PixelIsPoint (tiepoint at the centre of pixel 0,0).
h3, w3 = 40, 30
c = (np.arange(h3)[:, None] * 100 - np.arange(w3)[None, :]).astype('>i2')
scale3 = (0.5, 0.5, 0.0)
tie3 = (0.0, 0.0, 0.0, 10.25, 20.25, 0.0)
tifffile.imwrite(os.path.join(out, 'c-bigendian-i16-point.tif'), c, byteorder='>',
                 extratags=[(33550, 12, 3, scale3, False), (33922, 12, 6, tie3, False), (34735, 3, 16, geokeys(2), False)])
cases.append({'file': 'c-bigendian-i16-point.tif', 'originX': 10.0, 'originY': 20.5, 'scale': 0.5, 'pixelIsPoint': True, 'nodata': None,
              'rule': 'value = row*100 - col (int16); PixelIsPoint, so the corner origin is (10.0, 20.5)', 'w': w3, 'h': h3})

# D: GSW 2024-like. BigTIFF, one row per strip, LZW with horizontal predictor 2, uint8.
d = ((np.arange(h2)[:, None] * 7 + np.arange(w2)[None, :] * 13) % 256).astype('u1')
tifffile.imwrite(os.path.join(out, 'd-bigtiff-lzw-pred2-u8.tif'), d, bigtiff=True, rowsperstrip=1, compression='lzw', predictor=True, byteorder='<',
                 extratags=[(33550, 12, 3, scale2, False), (33922, 12, 6, tie2, False), (34735, 3, 16, geokeys(1), False)])
cases.append({'file': 'd-bigtiff-lzw-pred2-u8.tif', 'originX': 30.0, 'originY': 0.0, 'scale': 0.00025, 'pixelIsPoint': False, 'nodata': None,
              'rule': 'value = (row*7 + col*13) % 256 (uint8), predictor 2', 'w': w2, 'h': h2})

# E: tiled Deflate with predictor 2, big-endian uint16.
e = ((np.arange(h)[:, None] * 37 + np.arange(w)[None, :] * 1009) % 65536).astype('>u2')
tifffile.imwrite(os.path.join(out, 'e-tiled-deflate-pred2-u16-be.tif'), e, tile=(256, 256), compression='zlib', predictor=True, byteorder='>',
                 extratags=[(33550, 12, 3, scale, False), (33922, 12, 6, tie, False), (34735, 3, 16, geokeys(1), False)])
cases.append({'file': 'e-tiled-deflate-pred2-u16-be.tif', 'originX': tie[3], 'originY': tie[4], 'scale': scale[0], 'pixelIsPoint': False, 'nodata': None,
              'rule': 'value = (row*37 + col*1009) % 65536 (uint16, big-endian), predictor 2', 'w': w, 'h': h})

json.dump({'writer': f'tifffile {tifffile.__version__}', 'cases': cases}, open(os.path.join(out, 'expected.json'), 'w'), indent=1)
for k in cases:
    print(k['file'], os.path.getsize(os.path.join(out, k['file'])))
