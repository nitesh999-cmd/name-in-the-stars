"""Draws earth.webp: the night Earth the game flies over. You only need this to change the map.

The top half is city light and the bottom half is land. Both come from open data:
  land    Natural Earth 1:50m, public domain, from the npm package world-atlas
  cities  GeoNames, CC BY 4.0, from the npm package all-the-cities

Usage: python3 make-earth.py land-50m.json cities.pbf ../earth.webp   (needs Pillow and numpy)
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw

W, H, S = 2048, 1024, 3
land_file, cities_file, out = sys.argv[1:4]

# Land: undo TopoJSON's delta coding, then fill the outlines.
topo = json.load(open(land_file))
(sx, sy), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']
arcs = []
for arc in topo['arcs']:
    x = y = 0
    line = []
    for dx, dy in arc:
        x += dx; y += dy
        line.append((x * sx + tx, y * sy + ty))
    arcs.append(line)

def ring(ids):
    pts = []
    for i in ids:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts += a[1:] if pts else a
    # Outlines that cross the date line jump from 180 to -180. Unroll them, then draw three copies side by side.
    out, turn, last = [], 0, pts[0][0]
    for lon, lat in pts:
        if lon - last > 180: turn -= 360
        if lon - last < -180: turn += 360
        last = lon
        out.append((lon + turn, lat))
    if turn:                                   # Antarctica goes all the way round, so close it at the pole
        out += [(out[-1][0], -90), (out[0][0], -90)]
    return out

land = Image.new('L', (W * S, H * S), 0)
draw = ImageDraw.Draw(land)
for shape in topo['objects']['land']['geometries']:
    for poly in shape['arcs'] if shape['type'] == 'MultiPolygon' else [shape['arcs']]:
        for k, ids in enumerate(poly):
            p = ring(ids)
            for off in (-360, 0, 360):
                draw.polygon([((lon + off + 180) / 360 * W * S, (90 - lat) / 180 * H * S) for lon, lat in p], fill=0 if k else 255)
draw.rectangle([0, int(174 / 180 * H * S), W * S, H * S], fill=255)
land = np.asarray(land.resize((W, H), Image.LANCZOS)).astype(float) / 255

# Cities: a small protobuf file. Field 9 is population, 10 and 11 are longitude and latitude steps.
buf = open(cities_file, 'rb').read()
pos = 0
def varint():
    global pos
    n = shift = 0
    while True:
        b = buf[pos]; pos += 1
        n |= (b & 127) << shift; shift += 7
        if b < 128:
            return n
zig = lambda n: (n >> 1) ^ -(n & 1)
lights = np.zeros((H, W))
lon = lat = count = 0
while pos < len(buf):
    end = varint() + pos
    people = 0
    while pos < end:
        key = varint(); field, kind = key >> 3, key & 7
        if kind == 2:
            n = varint(); pos += n; continue
        v = varint()
        if field == 9: people = v
        elif field == 10: lon += zig(v)
        elif field == 11: lat += zig(v)
    px, py = (lon / 1e5 + 180) / 360 * W, (90 - lat / 1e5) / 180 * H
    x0, y0 = int(np.floor(px - .5)), int(np.floor(py - .5))
    fx, fy = px - .5 - x0, py - .5 - y0
    for ix, wx in ((x0, 1 - fx), (x0 + 1, fx)):          # share each light between its four nearest pixels
        for iy, wy in ((y0, 1 - fy), (y0 + 1, fy)):
            lights[iy % H, ix % W] += max(people, 300) ** .72 * wx * wy
    count += 1

def blur(a, r):
    n = int(r * 3) + 1
    k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r)); k /= k.sum()
    for axis in (0, 1):
        a = sum(np.roll(a, i - n, axis) * w for i, w in enumerate(k))
    return a
glow = blur(lights, .8) * 1.1 + blur(lights, 2.2) * 1.6
glow = np.clip((glow / 9000) ** .8, 0, 1)
glow[glow < .035] = 0

# A little relief in the land, so continents are not flat shapes.
rng = np.random.default_rng(27)
relief = sum(blur(rng.standard_normal((H, W)), r) * r * w for r, w in ((2, .5), (6, .8), (18, 1)))
relief = (relief - relief.mean()) / relief.std()
shape = land * np.clip(105 + 24 * relief, 60, 180) + (1 - land) * 6

# Two grey pictures in one file, lights above land. Grey keeps every row sharp; colour WebP would blur them into stripes.
both = np.concatenate([glow * 255, shape]).clip(0, 255).astype('uint8')
Image.fromarray(both).convert('RGB').save(out, 'WEBP', quality=62, method=6)
print(count, 'cities')
