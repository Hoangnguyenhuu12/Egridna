import { RefObject, useEffect } from 'react';

// How far the pupils move, in units of the drawing: they stay in the eye.
const REACH_X = 15;
const REACH_Y = 15;
// Nobody moves the mouse: he looks ahead again.
const REST_MS = 3000;

/** Where the pupils go for a pointer this far from the middle of his face,
 * and how hard he looks (0 to 1). `size` is how wide he is on the page. */
export const gazeAt = (dx: number, dy: number, size: number) => {
    const distance = Math.hypot(dx, dy);
    if (!distance || !size) return { x: 0, y: 0, strength: 0 };
    const strength = Math.min(1, distance / (size * 1.2));
    return {
        x: (dx / distance) * REACH_X * strength,
        y: (dy / distance) * REACH_Y * strength,
        strength,
    };
};

/**
 * Egridna: the mascot's eyes follow the pointer, or look at where the screen
 * was touched. It only sets CSS variables (the spike-gaze rule in
 * styles/tailwind.css), so nothing is drawn again by React.
 */
export const useGaze = (ref: RefObject<HTMLElement>) => {
    useEffect(() => {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
            return;
        }
        let frame = 0;
        let rest = 0;
        let at = { x: 0, y: 0 };

        const set = (x: number, y: number, strength: number) => {
            const style = ref.current?.style;
            if (!style) return;
            style.setProperty('--gaze-x', x.toFixed(1));
            style.setProperty('--gaze-y', y.toFixed(1));
            style.setProperty('--gaze-strength', strength.toFixed(2));
        };
        const lookAhead = () => {
            ref.current?.style.setProperty('--gaze-time', '0.7s');
            set(0, 0, 0);
        };
        const look = () => {
            frame = 0;
            const box = ref.current?.getBoundingClientRect();
            if (!box?.width) return;
            const { x, y, strength } = gazeAt(
                at.x - (box.left + box.width / 2),
                at.y - (box.top + box.height * 0.6),
                box.width
            );
            ref.current?.style.setProperty('--gaze-time', '0.15s');
            set(x, y, strength);
        };
        const follow = (event: PointerEvent) => {
            at = { x: event.clientX, y: event.clientY };
            if (!frame) frame = requestAnimationFrame(look);
            window.clearTimeout(rest);
            rest = window.setTimeout(lookAhead, REST_MS);
        };

        window.addEventListener('pointermove', follow, { passive: true });
        window.addEventListener('pointerdown', follow, { passive: true });
        return () => {
            window.removeEventListener('pointermove', follow);
            window.removeEventListener('pointerdown', follow);
            window.clearTimeout(rest);
            cancelAnimationFrame(frame);
        };
    }, [ref]);
};
