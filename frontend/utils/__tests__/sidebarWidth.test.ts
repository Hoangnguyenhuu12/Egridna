import {
    SIDEBAR_DEFAULT_PERCENT,
    SIDEBAR_MAX_PERCENT,
    SIDEBAR_MIN_PERCENT,
    clampSidebarPercent,
    sidebarPercentToRem,
    sidebarPxToPercent,
} from '../sidebarWidth';

describe('sidebarWidth', () => {
    describe('clampSidebarPercent', () => {
        it('keeps a value inside the allowed range', () => {
            expect(clampSidebarPercent(95)).toBe(95);
        });

        it('limits the width to 10% narrower than the default', () => {
            expect(clampSidebarPercent(50)).toBe(SIDEBAR_MIN_PERCENT);
            expect(SIDEBAR_MIN_PERCENT).toBe(90);
        });

        it('limits the width to 10% wider than the default', () => {
            expect(clampSidebarPercent(140)).toBe(SIDEBAR_MAX_PERCENT);
            expect(SIDEBAR_MAX_PERCENT).toBe(110);
        });

        it('keeps 100% as the default width', () => {
            expect(SIDEBAR_DEFAULT_PERCENT).toBe(100);
        });

        it('rounds to a whole percent', () => {
            expect(clampSidebarPercent(93.6)).toBe(94);
        });

        it.each([undefined, null, '95', NaN, Infinity])(
            'falls back to the default for %p',
            (value) => {
                expect(clampSidebarPercent(value)).toBe(
                    SIDEBAR_DEFAULT_PERCENT
                );
            }
        );
    });

    describe('sidebarPercentToRem', () => {
        it('maps the default to 17rem', () => {
            expect(sidebarPercentToRem(100)).toBe(17);
        });

        it('maps the narrowest width to 15.3rem', () => {
            expect(sidebarPercentToRem(90)).toBeCloseTo(15.3);
        });

        it('maps the widest width to 18.7rem', () => {
            expect(sidebarPercentToRem(110)).toBeCloseTo(18.7);
        });
    });

    describe('sidebarPxToPercent', () => {
        it('turns a pointer position into a percentage of the default width', () => {
            expect(sidebarPxToPercent(255, 16)).toBe(94);
        });

        it('clamps a pointer far to the left or right', () => {
            expect(sidebarPxToPercent(10, 16)).toBe(90);
            expect(sidebarPxToPercent(900, 16)).toBe(110);
        });

        it('follows the root font size', () => {
            expect(sidebarPxToPercent(272, 16)).toBe(100);
            expect(sidebarPxToPercent(306, 18)).toBe(100);
            expect(sidebarPxToPercent(275, 18)).toBe(90);
            expect(sidebarPxToPercent(337, 18)).toBe(110);
        });
    });
});
