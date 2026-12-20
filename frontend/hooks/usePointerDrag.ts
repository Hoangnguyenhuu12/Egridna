import React, { useCallback, useEffect, useRef } from 'react';

export interface DragPoint {
    x: number;
    y: number;
}

interface DragHandlers<T> {
    onMove: (item: T, point: DragPoint) => void;
    onEnd: (item: T, point: DragPoint) => void;
    onCancel: () => void;
}

const MOUSE_SLOP = 4;
const TOUCH_SLOP = 10;
const HOLD_MS = 300;

/**
 * Egridna: dragging with a mouse or a finger. A mouse drags as soon as it
 * moves; a finger has to hold first, so a swipe still scrolls. Escape puts the
 * thing back. `wasDragged` is true for the click that ends a drag.
 */
export const usePointerDrag = <T>(handlers: DragHandlers<T>) => {
    const latest = useRef(handlers);
    latest.current = handlers;
    const stop = useRef<(() => void) | null>(null);
    const dragged = useRef(false);

    useEffect(() => () => stop.current?.(), []);

    const start = useCallback(
        (event: React.PointerEvent, item: T, instantly = false) => {
            if (event.button !== 0 || event.isPrimary === false) return;
            stop.current?.();
            const from = { x: event.clientX, y: event.clientY };
            const pointer = event.pointerId;
            const touch = event.pointerType === 'touch' && !instantly;
            let active = false;
            let hold = 0;
            dragged.current = false;

            const begin = (point: DragPoint) => {
                active = true;
                dragged.current = true;
                document.body.style.userSelect = 'none';
                if (!instantly) document.body.classList.add('grabbing');
                latest.current.onMove(item, point);
            };
            const finish = () => {
                window.clearTimeout(hold);
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', cancel);
                window.removeEventListener('keydown', key);
                window.removeEventListener('touchmove', still);
                document.body.style.userSelect = '';
                document.body.classList.remove('grabbing');
                stop.current = null;
            };
            const cancel = () => {
                const wasActive = active;
                finish();
                if (wasActive) latest.current.onCancel();
            };
            const move = (next: PointerEvent) => {
                if (next.pointerId !== pointer) return;
                const point = { x: next.clientX, y: next.clientY };
                if (active) {
                    latest.current.onMove(item, point);
                    return;
                }
                const far = Math.hypot(point.x - from.x, point.y - from.y);
                if (touch) {
                    if (far > TOUCH_SLOP) finish();
                } else if (far > MOUSE_SLOP) {
                    begin(point);
                }
            };
            const up = (next: PointerEvent) => {
                if (next.pointerId !== pointer) return;
                const wasActive = active;
                finish();
                if (!wasActive) return;
                latest.current.onEnd(item, {
                    x: next.clientX,
                    y: next.clientY,
                });
                // The click comes right after; later ones are real.
                window.setTimeout(() => (dragged.current = false), 0);
            };
            const key = (next: KeyboardEvent) => {
                if (next.key === 'Escape') cancel();
            };
            // Held by a finger: the page must not scroll along.
            const still = (next: TouchEvent) => {
                if (active) next.preventDefault();
            };

            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', cancel);
            window.addEventListener('keydown', key);
            window.addEventListener('touchmove', still, { passive: false });
            if (touch) hold = window.setTimeout(() => begin(from), HOLD_MS);
            stop.current = cancel;
        },
        []
    );

    const wasDragged = useCallback(() => dragged.current, []);
    return { start, wasDragged };
};
