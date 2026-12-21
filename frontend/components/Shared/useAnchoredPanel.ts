import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

// Egridna: a panel that opens under (or over) a button and is drawn on
// <body>, so a modal or a scrolling card cannot cut it off. Used by Select
// and TimeInput. The panel follows the button when the page scrolls, and
// closes on a click anywhere else.

const GAP = 6;

export function useAnchoredPanel<
    A extends HTMLElement = HTMLButtonElement,
    P extends HTMLElement = HTMLElement,
>(maxHeight: number) {
    const anchorRef = useRef<A>(null);
    const panelRef = useRef<P>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [style, setStyle] = useState<React.CSSProperties>({});

    const close = useCallback(() => setIsOpen(false), []);

    const place = useCallback(() => {
        const anchor = anchorRef.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom - GAP;
        const above = rect.top - GAP;
        const up = below < Math.min(maxHeight, 160) && above > below;
        setStyle({
            position: 'fixed',
            left: Math.max(8, Math.min(rect.left, window.innerWidth - 8 - 120)),
            minWidth: rect.width,
            maxWidth: Math.max(rect.width, window.innerWidth - rect.left - 8),
            maxHeight: Math.min(maxHeight, (up ? above : below) - 8),
            ...(up
                ? { bottom: window.innerHeight - rect.top + GAP }
                : { top: rect.bottom + GAP }),
        });
    }, [maxHeight]);

    useLayoutEffect(() => {
        if (isOpen) place();
    }, [isOpen, place]);

    useEffect(() => {
        if (!isOpen) return;
        const onMouseDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                !anchorRef.current?.contains(target) &&
                !panelRef.current?.contains(target)
            ) {
                close();
            }
        };
        // Scrolling inside the panel is fine; scrolling the page moves the
        // anchor, so the panel follows it.
        const onScroll = (event: Event) => {
            if (panelRef.current?.contains(event.target as Node)) return;
            place();
        };
        document.addEventListener('mousedown', onMouseDown);
        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', place);
        return () => {
            document.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('scroll', onScroll, true);
            window.removeEventListener('resize', place);
        };
    }, [isOpen, close, place]);

    // The panel sits on <body>, outside whatever popover or modal holds the
    // anchor. Keep its clicks from reaching their "clicked outside" handlers.
    const panelProps = {
        ref: panelRef,
        style,
        onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
        onClick: (e: React.MouseEvent) => e.stopPropagation(),
    };

    return { anchorRef, panelRef, isOpen, setIsOpen, close, panelProps };
}

// The look shared by every anchored panel: the site's card, raised over
// modals.
export const PANEL_CLASS =
    'z-[10050] overflow-auto rounded-xl border bg-white dark:bg-gray-800 shadow-lg p-1.5 [scrollbar-width:thin]';

// One row in a panel list.
export const panelOptionClass = ({
    selected,
    active,
    disabled = false,
}: {
    selected: boolean;
    active: boolean;
    disabled?: boolean;
}) =>
    `rounded-lg px-3 py-2 text-sm ${
        disabled
            ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
            : `cursor-pointer ${
                  selected
                      ? 'font-bold text-green-700 dark:text-green-400 bg-green-600/10 dark:bg-green-500/15'
                      : 'text-gray-900 dark:text-gray-100'
              } ${
                  active && !selected
                      ? 'bg-black/[0.05] dark:bg-white/[0.08]'
                      : ''
              }`
    }`;
