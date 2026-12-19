import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

interface MoreOptionsProps {
    children: React.ReactNode;
    // How many of the folded fields already hold something, so a value is
    // never out of sight without a hint.
    filled?: number;
    label?: string;
    className?: string;
}

// Egridna: forms show only the fields used every day. The rest sit in here,
// folded until asked for.
const MoreOptions: React.FC<MoreOptionsProps> = ({
    children,
    filled = 0,
    label,
    className = 'space-y-5',
}) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <div>
            <button
                type="button"
                aria-expanded={open}
                data-testid="more-options"
                onClick={() => setOpen((value) => !value)}
                className="flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            >
                <ChevronDownIcon
                    className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
                />
                {label || t('egridna.moreOptions', 'More options')}
                {!open && filled > 0 && (
                    <span className="rounded-full bg-gray-100 px-1.5 text-xs tabular-nums text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                        {filled}
                    </span>
                )}
            </button>
            {open && <div className={`mt-4 ${className}`}>{children}</div>}
        </div>
    );
};

export default MoreOptions;
