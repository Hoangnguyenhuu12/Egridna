import { useCallback, useEffect, useRef, useState } from 'react';

// A soft spring: quick to start, no bounce to speak of.
const STIFFNESS = 46;
const DAMPING = 12.5;

const stillMotion = () =>
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

/**
 * Egridna: how far the mascot is curled up, from 0 to 1, moving smoothly to
 * wherever it was last sent, also when it turns back halfway.
 */
export const useCurl = (): [number, (curled: boolean) => void] => {
    const [value, setValue] = useState(0);
    const frame = useRef(0);
    const state = useRef({ at: 0, speed: 0, target: 0 });

    const curl = useCallback((curled: boolean) => {
        const s = state.current;
        s.target = curled ? 1 : 0;
        cancelAnimationFrame(frame.current);
        if (stillMotion()) {
            s.at = s.target;
            s.speed = 0;
            setValue(s.at);
            return;
        }
        let last: number | null = null;
        const step = (now: number) => {
            // A long gap (a busy or hidden page) counts as one short step.
            let left =
                last === null ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
            last = now;
            while (left > 0) {
                const dt = Math.min(left, 1 / 120);
                s.speed +=
                    (STIFFNESS * (s.target - s.at) - DAMPING * s.speed) * dt;
                s.at += s.speed * dt;
                left -= dt;
            }
            if (Math.abs(s.target - s.at) < 0.002 && Math.abs(s.speed) < 0.01) {
                s.at = s.target;
                s.speed = 0;
                setValue(s.at);
                return;
            }
            setValue(s.at);
            frame.current = requestAnimationFrame(step);
        };
        frame.current = requestAnimationFrame(step);
    }, []);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    return [value, curl];
};
