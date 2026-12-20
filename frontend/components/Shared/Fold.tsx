import React, { useState } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

interface FoldProps {
    title: string;
    children: React.ReactNode;
    // Open from the start, e.g. because the chosen option is inside.
    startOpen?: boolean;
}

// Egridna: what most people never need, behind one line.
const Fold: React.FC<FoldProps> = ({ title, children, startOpen = false }) => {
    const [open, setOpen] = useState(startOpen);
    return (
        <div>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
                className="flex min-h-11 items-center gap-2 text-base font-bold text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            >
                {title}
                <ChevronDownIcon
                    className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>
            {open && <div className="mt-4">{children}</div>}
        </div>
    );
};

export default Fold;
