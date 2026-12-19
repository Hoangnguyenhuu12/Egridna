import React from 'react';
import fs from 'fs';
import path from 'path';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import * as outline from '../twemojiOutline';
import * as solid from '../twemojiSolid';

const pictureOf = (Icon: React.ElementType) => {
    const { container } = render(<Icon className="h-4 w-4" />);
    const href = container.querySelector('image')?.getAttribute('href');
    return { svg: container.querySelector('svg'), href };
};

describe('Twemoji icons', () => {
    it.each([
        ['outline', outline],
        ['solid', solid],
    ])('has a picture file behind every replaced %s icon', (_kind, icons) => {
        let pictures = 0;
        for (const Icon of Object.values(icons)) {
            const { svg, href } = pictureOf(Icon as React.ElementType);
            expect(svg).toHaveClass('h-4', 'w-4');
            if (!href) continue;
            pictures += 1;
            const file = path.join(process.cwd(), 'public', href);
            expect(fs.existsSync(file)).toBe(true);
        }
        expect(pictures).toBeGreaterThan(70);
    });

    it('keeps an "off" icon different from the "on" one', () => {
        for (const name of ['CheckCircleIcon', 'StarIcon'] as const) {
            expect(pictureOf(outline[name]).href).toBeUndefined();
            expect(pictureOf(solid[name]).href).toBeTruthy();
        }
    });
});
