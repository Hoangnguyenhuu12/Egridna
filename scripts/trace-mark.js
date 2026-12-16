// Egridna: turns the black parts of a picture into SVG outlines, so the
// vector logo follows the original drawing exactly instead of being
// redrawn by eye. Marching squares at half darkness, then the points are
// thinned (Douglas-Peucker) and written as one path with even-odd fill.
const fs = require('fs');
const { PNG } = require('pngjs');

function darkness(png) {
    const { width: w, height: h, data } = png;
    // One pixel of empty border so every outline closes.
    const W = w + 2;
    const H = h + 2;
    const f = new Float32Array(W * H);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const lum =
                (0.2126 * data[i] +
                    0.7152 * data[i + 1] +
                    0.0722 * data[i + 2]) /
                255;
            f[(y + 1) * W + x + 1] = (data[i + 3] / 255) * (1 - lum);
        }
    }
    return { f, W, H };
}

function contours({ f, W, H }, level = 0.5) {
    const v = (x, y) => f[y * W + x];
    const inside = (x, y) => v(x, y) >= level;
    const cross = (x0, y0, x1, y1) => {
        const a = v(x0, y0);
        const b = v(x1, y1);
        const t = (level - a) / (b - a);
        return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    };
    const next = new Map(); // edge key -> { to: edge key, point }
    for (let y = 0; y < H - 1; y++) {
        for (let x = 0; x < W - 1; x++) {
            // The cell's sides, clockwise: top, right, bottom, left.
            const sides = [
                [x, y, x + 1, y, `h${x},${y}`],
                [x + 1, y, x + 1, y + 1, `v${x + 1},${y}`],
                [x + 1, y + 1, x, y + 1, `h${x},${y + 1}`],
                [x, y + 1, x, y, `v${x},${y}`],
            ];
            const hits = [];
            for (const [x0, y0, x1, y1, key] of sides) {
                const a = inside(x0, y0);
                if (a !== inside(x1, y1)) {
                    hits.push({
                        exit: a,
                        key,
                        point: cross(x0, y0, x1, y1),
                    });
                }
            }
            if (!hits.length) continue;
            const center =
                (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 >=
                level;
            const n = hits.length;
            for (let i = 0; i < n; i++) {
                if (!hits[i].exit) continue;
                // Pair each exit with the entry that closes its piece.
                const j = n === 4 && center ? (i + 1) % n : (i - 1 + n) % n;
                next.set(hits[i].key, {
                    to: hits[j].key,
                    point: hits[i].point,
                });
            }
        }
    }
    const loops = [];
    const seen = new Set();
    for (const start of next.keys()) {
        if (seen.has(start)) continue;
        const loop = [];
        let key = start;
        while (!seen.has(key) && next.has(key)) {
            seen.add(key);
            const step = next.get(key);
            loop.push([step.point[0] - 1 + 0.5, step.point[1] - 1 + 0.5]);
            key = step.to;
        }
        if (loop.length > 8) loops.push(loop);
    }
    return loops;
}

function simplify(points, tolerance) {
    if (points.length < 3) return points;
    const dist = ([px, py], [ax, ay], [bx, by]) => {
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        return Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
    };
    const keep = new Uint8Array(points.length);
    keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
        const [a, b] = stack.pop();
        let far = -1;
        let best = tolerance;
        for (let i = a + 1; i < b; i++) {
            const d = dist(points[i], points[a], points[b]);
            if (d > best) {
                best = d;
                far = i;
            }
        }
        if (far >= 0) {
            keep[far] = 1;
            stack.push([a, far], [far, b]);
        }
    }
    return points.filter((_, i) => keep[i]);
}

function area(loop) {
    let s = 0;
    for (let i = 0; i < loop.length; i++) {
        const [x0, y0] = loop[i];
        const [x1, y1] = loop[(i + 1) % loop.length];
        s += x0 * y1 - x1 * y0;
    }
    return s / 2;
}

const toPath = (loops) =>
    loops
        .map(
            (loop) =>
                'M' +
                loop
                    .map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`)
                    .join('L') +
                'Z'
        )
        .join('');

// Returns { size, outline, shape }: outline is the outer edge (for the
// background colour behind the mark), shape every edge (even-odd fill).
function traceMark(file, tolerance = 0.9) {
    const png = PNG.sync.read(fs.readFileSync(file));
    // Starting each loop at a sharp corner keeps it from being rounded.
    const loops = contours(darkness(png))
        .map((loop) => {
            // Rotate so the loop starts at its leftmost-topmost point.
            let k = 0;
            loop.forEach(([x, y], i) => {
                if (x + y < loop[k][0] + loop[k][1]) k = i;
            });
            const r = loop.slice(k).concat(loop.slice(0, k));
            // Split at the point farthest from the start, thin both halves.
            let m = 0;
            let best = -1;
            r.forEach(([x, y], i) => {
                const d = (x - r[0][0]) ** 2 + (y - r[0][1]) ** 2;
                if (d > best) {
                    best = d;
                    m = i;
                }
            });
            const first = simplify(r.slice(0, m + 1), tolerance);
            const second = simplify(r.slice(m).concat([r[0]]), tolerance);
            return first.concat(second.slice(1, -1));
        })
        .filter((loop) => Math.abs(area(loop)) > 20);
    const outer = loops.reduce((a, b) =>
        Math.abs(area(b)) > Math.abs(area(a)) ? b : a
    );
    return {
        size: png.width,
        outline: toPath([outer]),
        shape: toPath(loops),
    };
}

module.exports = { traceMark };
