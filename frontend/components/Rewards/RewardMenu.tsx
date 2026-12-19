import React, { useEffect, useRef, useState } from 'react';
import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';

interface RewardMenuProps {
    label: string;
    items: { label: string; onClick: () => void }[];
}

// Egridna: the "..." menu on a reward card, so the card itself only has the
// Buy button.
const RewardMenu: React.FC<RewardMenuProps> = ({ label, items }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) return;
        const onPointer = (event: MouseEvent) => {
            if (!ref.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div className="relative shrink-0" ref={ref}>
            <button
                type="button"
                aria-label={label}
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-gray-200"
            >
                <EllipsisHorizontalIcon className="h-5 w-5" />
            </button>
            {open && (
                <div className="absolute right-0 z-20 mt-1 flex w-56 flex-col rounded-lg bg-white p-1 text-sm shadow-lg ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-700">
                    {items.map((item) => (
                        <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                item.onClick();
                            }}
                            className="rounded-md px-3 py-2 text-left text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default RewardMenu;
