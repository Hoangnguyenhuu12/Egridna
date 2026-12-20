import { QUILLS, QUILLS_BACK } from './hedgehogShape';

// Egridna: how Spike curls into a ball. Everything is drawn from one number,
// from 0 (looking at you) to 1 (a ball), so he can stop and turn back at any
// point without a jump: he tucks his head in, squeezes his eyes shut, and the
// quills roll closed around him.

type Point = [number, number];

// The middle of the ball.
const CX = 300;
const CY = 250;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where `t` is between `from` and `to`, from 0 to 1, with soft ends. */
export const phase = (t: number, from: number, to: number) => {
    const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return x * x * (3 - 2 * x);
};

const NUMBER = /-?\d+(?:\.\d+)?/g;

const pointsOf = (path: string): Point[] => {
    const n = (path.match(NUMBER) || []).map(Number);
    return n.reduce<Point[]>((all, x, i) => {
        if (i % 2 === 0) all.push([x, n[i + 1]]);
        return all;
    }, []);
};

/** Moves every point of `from` towards the same point of `to`. */
const morph = (from: string, to: Point[]) => {
    const start = pointsOf(from);
    return (t: number) => {
        let i = 0;
        return from.replace(NUMBER, () => {
            const point = i >> 1;
            const axis = i % 2;
            i += 1;
            return mix(start[point][axis], to[point][axis], t).toFixed(1);
        });
    };
};

// The same quills laid around a circle: nearly all of one length, swept down.
const fold = (path: string, radius: number, average: number): Point[] =>
    pointsOf(path).map(([x, y]) => {
        const dx = x - CX;
        const dy = y - CY;
        const r = radius + (Math.hypot(dx, dy) - average) * 0.08;
        const angle = Math.atan2(dx, -dy);
        const swept = angle + 0.16 * Math.sin(angle);
        return [CX + r * Math.sin(swept), CY - r * Math.cos(swept)];
    });

// Folded up, the quills around his face end inside the ball.
export const quillsBackAt = morph(QUILLS_BACK, fold(QUILLS_BACK, 196, 255));
export const quillsAt = morph(QUILLS, fold(QUILLS, 190, 205));

const around = (angle: number, r: number): string =>
    `${Math.round(CX + r * Math.sin(angle))} ${Math.round(CY - r * Math.cos(angle))}`;

// The quills all around the ball, which roll out from behind him.
const COUNT = 18;
export const RING_PATH = `M${Array.from({ length: COUNT * 2 }, (_, i) =>
    around((i * Math.PI) / COUNT, i % 2 ? 204 : 254)
).join('L')}Z`;

// A few quills drawn on the ball itself.
export const MARKS_PATH = Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) * Math.PI) / 4;
    return `M${around(angle - 0.13, 142)}L${around(angle, 172)}L${around(angle + 0.13, 142)}`;
}).join('');
