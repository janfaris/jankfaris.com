"""Builds the San Juan map behind the homepage from open data.

    python3 scripts/build_city.py fetch   <work-dir> [overture-release]   downloads the source tables (about 40 MB)
    python3 scripts/build_city.py map     <work-dir>                      writes public/city/san-juan*.bin
    python3 scripts/build_city.py letters <anybody.woff2>                 writes src/city/letters.json (the 3D name)

Needs: pip install pyarrow shapely numpy scipy pillow mapbox-earcut fonttools brotli

Sources: buildings, streets and coastline from the Overture Maps Foundation, which are built on OpenStreetMap (ODbL).
Ground height from the AWS terrain tiles. The page must keep crediting OpenStreetMap contributors and Overture Maps.

Coordinates are metres around 66.090 W, 18.450 N: x runs east, z runs south, y is up.
src/city/map.ts reads the files this writes, so change both together.
"""
import gzip
import io
import json
import math
import struct
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RELEASE = '2026-12-16.0'
LON, LAT = -66.090, 18.450
WEST, SOUTH, EAST, NORTH = -66.130, 18.408, -66.034, 18.476
PER_LON, PER_LAT = 111320 * math.cos(math.radians(LAT)), 110574  # metres in a degree here
GRID = 1024  # columns in the ground grid, about 10 m each
PHONE_BUILDINGS = 15000

TABLES = {
    'building': ('buildings', ['geometry', 'height', 'num_floors', 'names', 'bbox']),
    'segment': ('transportation', ['geometry', 'subtype', 'class', 'bbox']),
    'land': ('base', ['geometry', 'subtype', 'class', 'bbox']),
}
MAIN_STREETS = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary'}
SKIPPED_STREETS = {'footway', 'steps', 'path', 'cycleway', 'track', 'service', 'unknown'}


def fetch(work, release=RELEASE):
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs
    import pyarrow.parquet as pq
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
    box = lambda side: pc.field('bbox', side)
    inside = (box('xmin') < EAST + .004) & (box('xmax') > WEST) & (box('ymin') < NORTH) & (box('ymax') > SOUTH - .003)
    for kind, (theme, columns) in TABLES.items():
        source = ds.dataset(f'overturemaps-us-west-2/release/{release}/theme={theme}/type={kind}/', filesystem=s3, format='parquet')
        table = source.to_table(columns=columns, filter=inside)
        pq.write_table(table, work / f'{kind}.parquet')
        print(kind, table.num_rows, 'rows')


def terrain():
    """Ground height in metres at any x, z, from terrain tiles at zoom 14."""
    import numpy as np
    from PIL import Image
    zoom = 14
    n = 2 ** zoom
    column = lambda lon: (lon + 180) / 360 * n
    row = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    a0, a1, b0, b1 = int(column(WEST)), int(column(EAST)), int(row(NORTH)), int(row(SOUTH))

    def tile(at):
        url = f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{zoom}/{at[0]}/{at[1]}.png'
        return at, np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=30).read())).convert('RGB')).astype(float)

    dem = np.zeros(((b1 - b0 + 1) * 256, (a1 - a0 + 1) * 256))
    with ThreadPoolExecutor(8) as pool:
        for (i, j), im in pool.map(tile, [(i, j) for i in range(a0, a1 + 1) for j in range(b0, b1 + 1)]):
            dem[(j - b0) * 256:(j - b0 + 1) * 256, (i - a0) * 256:(i - a0 + 1) * 256] = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768

    def at(x, z):
        lon, lat = np.asarray(x) / PER_LON + LON, -np.asarray(z) / PER_LAT + LAT
        u = ((lon + 180) / 360 * n - a0) * 256
        v = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - b0) * 256
        return dem[np.clip(v.astype(int), 0, dem.shape[0] - 1), np.clip(u.astype(int), 0, dem.shape[1] - 1)]
    return at


def build(work):
    import mapbox_earcut as earcut
    import numpy as np
    import pyarrow.parquet as pq
    import shapely
    from PIL import Image, ImageDraw
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    from shapely import wkb
    from shapely.geometry import Polygon, box

    rows = lambda kind: pq.read_table(work / f'{kind}.parquet').to_pylist()
    metres = lambda a: np.c_[(a[:, 0] - LON) * PER_LON, -(a[:, 1] - LAT) * PER_LAT]
    x0, z0 = (WEST - LON) * PER_LON, -(NORTH - LAT) * PER_LAT
    x1, z1 = (EAST - LON) * PER_LON, -(SOUTH - LAT) * PER_LAT
    W, res = GRID, (x1 - x0) / GRID
    H = int(round((z1 - z0) / res))

    # Shore: metres to the waterline at every grid point, positive on land.
    around = box(WEST - .004, SOUTH - .004, EAST + .004, NORTH + .004)
    pieces = []
    for r in rows('land'):
        if r['subtype'] == 'land' and r['class'] in ('land', 'island', 'islet'):
            shape = wkb.loads(r['geometry'])
            if shape.geom_type in ('Polygon', 'MultiPolygon'):
                pieces.append(shapely.make_valid(shape).intersection(around))
    land = shapely.unary_union([p for p in pieces if not p.is_empty])
    fine = 2
    image = Image.new('1', (W * fine, H * fine))
    draw = ImageDraw.Draw(image)
    pixels = lambda c: [tuple(p) for p in ((metres(np.array(c)[:, :2]) - [x0, z0]) / res * fine)]
    for part in getattr(land, 'geoms', [land]):
        if part.geom_type != 'Polygon':
            continue
        draw.polygon(pixels(part.exterior.coords), fill=1)
        for hole in part.interiors:
            draw.polygon(pixels(hole.coords), fill=0)
    mask = np.asarray(image)
    shore = (distance_transform_edt(mask) - distance_transform_edt(~mask)) * res / fine
    shore = gaussian_filter(shore, 1.2)[::fine, ::fine]

    # Ground height, eased down to the water.
    gx, gz = np.meshgrid(x0 + (np.arange(W) + .5) * res, z0 + (np.arange(H) + .5) * res)
    ground = np.clip(gaussian_filter(terrain()(gx, gz), 1.5), 0., 60) * np.clip(shore / 18, 0, 1)
    ground = np.where(shore > 0, np.maximum(ground, 1.5), 0)

    def ground_at(points):
        i = np.clip(((points[:, 0] - x0) / res).astype(int), 0, W - 1)
        j = np.clip(((points[:, 1] - z0) / res).astype(int), 0, H - 1)
        return ground[j, i]

    # Buildings. Where nobody has mapped a height, a plausible one is drawn from a fixed random seed.
    rng = np.random.default_rng(7)
    buildings, mapped = [], 0
    for r in rows('building'):
        shape = wkb.loads(r['geometry'])
        if shape.geom_type == 'MultiPolygon':
            shape = max(shape.geoms, key=lambda g: g.area)
        c = shape.centroid
        if not (WEST + .001 < c.x < EAST - .001 and SOUTH + .001 < c.y < NORTH):
            continue
        outline = Polygon(metres(np.array(shape.exterior.coords)[:, :2])).simplify(.7)
        area, old_city = outline.area, c.x < -66.083 and c.y > 18.4585
        if area < (28 if old_city else 90) or outline.geom_type != 'Polygon':
            continue
        name = (r['names'] or {}).get('primary') or ''
        h = r['height'] or ((r['num_floors'] or 0) * 3.3) or 0
        if h:
            mapped += 1
        else:
            h = (7.5 + rng.random() * 4.5) if old_city else (5 + rng.random() * 3 + min(area / 900, 6))
        if 'Felipe del Morro' in name:
            h = 17
        if name == 'Capitolio de Puerto Rico':
            h = 26
        corners = np.array(outline.exterior.coords)[:-1]
        if len(corners) > 60:
            corners = np.array(outline.simplify(2.5).exterior.coords)[:-1]
        if Polygon(corners).exterior.is_ccw:
            corners = corners[::-1]
        if not 3 <= len(corners) <= 250:
            continue
        roof = earcut.triangulate_float64(corners, np.array([len(corners)], dtype=np.uint32)).astype(np.uint8)
        if len(roof) != (len(corners) - 2) * 3:
            continue
        buildings.append((corners, float(np.min(ground_at(corners))), h, roof, old_city, area))
    buildings.sort(key=lambda b: (not b[4], -b[5]))  # the old city, then the largest: what a phone keeps
    print('buildings', len(buildings), 'with a mapped height', mapped)

    # Streets, laid on the ground.
    streets = []
    for r in rows('segment'):
        if r['subtype'] != 'road' or r['class'] in SKIPPED_STREETS:
            continue
        line = wkb.loads(r['geometry']).intersection(box(WEST + .001, SOUTH + .001, EAST - .001, NORTH))
        for part in getattr(line, 'geoms', [line]):
            if part.geom_type != 'LineString':
                continue
            path = shapely.segmentize(shapely.LineString(metres(np.array(part.coords)[:, :2])).simplify(1.), 60)
            if path.length >= 15:
                points = np.array(path.coords)
                streets.append((r['class'] in MAIN_STREETS, points, ground_at(points)))
    print('streets', len(streets), 'km', round(sum(np.hypot(*np.diff(s[1], axis=0).T).sum() for s in streets) / 1000))

    fifths = lambda a: np.round(np.asarray(a) * 5).astype(np.int64)
    ground_file = {'W': W, 'H': H, 'x0': x0, 'z0': z0, 'res': res}
    for name, kept in (('san-juan', buildings), ('san-juan-phone', buildings[:PHONE_BUILDINGS])):
        kept = sorted(kept, key=lambda b: along(*fifths(b[0][0])))  # neighbours next to each other, so the file packs small
        corners = np.concatenate([fifths(b[0]) for b in kept])
        points = np.concatenate([np.c_[fifths(s[1]), fifths(s[2])] for s in streets])
        body = b''.join([
            halves(steps_2d(np.round(np.clip(shore, -1000, 200) * 4).astype(np.int64))),
            steps_2d(np.round(ground * 4).astype(np.int64)).astype(np.uint8).tobytes(),
            bytes(len(b[0]) for b in kept),
            halves(np.diff([int(b[1] * 10) for b in kept], prepend=0)),
            halves(np.array([int(b[2] * 10) for b in kept])),
            *(halves(np.diff(corners[:, j], prepend=0)) for j in range(2)),
            b''.join(b[3].tobytes() for b in kept),
            halves(np.array([len(s[1]) for s in streets])),
            bytes(int(s[0]) for s in streets),
            *(halves(np.diff(points[:, j], prepend=0)) for j in range(3)),
        ])
        head = json.dumps({**ground_file, 'buildings': len(kept), 'corners': len(corners), 'streets': len(streets), 'points': len(points)}).encode()
        packed = gzip.compress(struct.pack('<I', len(head)) + head + body, 9, mtime=0)
        out = ROOT / 'public' / 'city' / f'{name}.bin'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(packed)
        print(out.relative_to(ROOT), f'{len(kept):,} buildings, {len(packed) / 1024:.0f} KB')


def halves(values):
    """16-bit numbers as all their low bytes, then all their high bytes. Small steps leave the high half almost empty."""
    import numpy as np
    return np.asarray(values).astype('<i2').ravel().view(np.uint8).reshape(-1, 2).T.tobytes()


def steps_2d(grid):
    """Each value as its difference from what its left and upper neighbours predict."""
    import numpy as np
    out = np.array(grid)
    out[0, 1:] = grid[0, 1:] - grid[0, :-1]
    out[1:, 0] = grid[1:, 0] - grid[:-1, 0]
    out[1:, 1:] = grid[1:, 1:] - grid[1:, :-1] - grid[:-1, 1:] + grid[:-1, :-1]
    return out


def along(x, z):
    """Position on a Z-shaped curve that visits nearby places one after the other."""
    a, b = (int(x) + 32768) >> 5, (int(z) + 32768) >> 5
    return sum(((a >> i) & 1) << (2 * i) | ((b >> i) & 1) << (2 * i + 1) for i in range(12))


def letters(font_file):
    """The outlines of the name, set in Anybody at its widest."""
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from shapely.geometry import Polygon
    from shapely.geometry.polygon import orient
    from shapely.ops import unary_union
    font = instantiateVariableFont(TTFont(font_file), {'wght': 800, 'wdth': 150})
    glyphs, names, unit = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm

    def outline(name):
        pen, contours = DecomposingRecordingPen(glyphs), []
        glyphs[name].draw(pen)
        for op, points in pen.value:
            if op == 'moveTo':
                contours.append([points[0]])
            elif op == 'lineTo':
                contours[-1].append(points[0])
            elif op == 'qCurveTo':
                start = contours[-1][-1]
                for i in range(len(points) - 1):
                    c, end = points[i], points[i + 1]
                    if i < len(points) - 2:
                        end = ((c[0] + end[0]) / 2, (c[1] + end[1]) / 2)
                    for t in (k / 6 for k in range(1, 7)):
                        contours[-1].append(tuple((1 - t) ** 2 * start[j] + 2 * t * (1 - t) * c[j] + t * t * end[j] for j in (0, 1)))
                    start = end
            elif op == 'curveTo':
                raise ValueError('expected a font with quadratic curves')
        # Strokes overlap in a variable font. Merge them, so each letter is one clean outline.
        shapes = [Polygon(c) for c in contours if len(c) > 2]
        way = max(shapes, key=lambda p: p.area).exterior.is_ccw
        solid = unary_union([p.buffer(0) for p in shapes if p.exterior.is_ccw == way])
        gaps = [p.buffer(0) for p in shapes if p.exterior.is_ccw != way]
        if gaps:
            solid = solid.difference(unary_union(gaps))
        parts = [orient(p) for p in getattr(solid, 'geoms', [solid]) if p.area > 50]
        return [[list(p.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in p.interiors] for p in parts]

    words = []
    for word in ('Jan', 'Faris'):
        x, drawn = 0, []
        for character in word:
            name = names[ord(character)]
            drawn += [[[[round((px + x) / unit, 4), round(py / unit, 4)] for px, py in contour] for contour in part] for part in outline(name)]
            x += glyphs[name].width - .035 * unit
        words.append({'width': round(x / unit, 4), 'parts': drawn})
    out = ROOT / 'src' / 'city' / 'letters.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(words, separators=(',', ':')) + '\n')
    print(out.relative_to(ROOT), f'{out.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    jobs = {'fetch': lambda work, *rest: fetch(Path(work), *rest), 'map': lambda work: build(Path(work)), 'letters': letters}
    if len(sys.argv) < 3 or sys.argv[1] not in jobs:
        sys.exit(__doc__)
    jobs[sys.argv[1]](*sys.argv[2:])
