import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import Hedgehog, { HedgehogDrawing } from '../Hedgehog';

const shapes = (node: React.ReactElement) =>
    render(node).container.querySelectorAll('path').length;

describe('Hedgehog', () => {
    it('draws every step of the curl without broken numbers', () => {
        for (const curl of [0, 0.2, 0.48, 0.6, 0.9, 1, 1.01]) {
            const { container, unmount } = render(
                <HedgehogDrawing mood="idle" curl={curl} />
            );
            expect(container.innerHTML).not.toMatch(/NaN|undefined/);
            unmount();
        }
    });

    it('is only the plain drawing until it curls', () => {
        expect(
            shapes(<HedgehogDrawing mood="idle" curl={1} />)
        ).toBeGreaterThan(shapes(<HedgehogDrawing mood="idle" />));
    });

    it('curls up under the pointer and comes back out', () => {
        jest.useFakeTimers();
        const { container } = render(<Hedgehog />);
        const spike = container.firstElementChild as HTMLElement;
        const count = () => spike.querySelectorAll('path').length;
        const plain = count();

        fireEvent.pointerEnter(spike);
        act(() => {
            jest.advanceTimersByTime(3000);
        });
        expect(count()).toBeGreaterThan(plain);

        fireEvent.pointerLeave(spike);
        act(() => {
            jest.advanceTimersByTime(3000);
        });
        expect(count()).toBe(plain);
        jest.useRealTimers();
    });
});
