import { gazeAt } from '../useGaze';

describe('gazeAt', () => {
    it('looks towards the pointer without leaving the eye', () => {
        const far = gazeAt(5000, -5000, 100);
        expect(far.x).toBeGreaterThan(0);
        expect(far.y).toBeLessThan(0);
        expect(Math.hypot(far.x, far.y)).toBeCloseTo(15);
        expect(gazeAt(-5000, 0, 100).x).toBeCloseTo(-15);
    });

    it('looks less to the side when the pointer is close', () => {
        expect(gazeAt(20, 0, 100).x).toBeLessThan(gazeAt(80, 0, 100).x);
        expect(gazeAt(0, 0, 100)).toEqual({ x: 0, y: 0, strength: 0 });
        expect(gazeAt(10, 10, 0)).toEqual({ x: 0, y: 0, strength: 0 });
    });
});
