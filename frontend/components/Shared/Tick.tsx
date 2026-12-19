import React from 'react';
import { CheckIcon } from '@heroicons/react/24/outline';

// Egridna: the round box that marks a task or habit as done in one tap.
const Tick: React.FC<{
    done: boolean;
    label: string;
    disabled?: boolean;
    onClick: () => void;
}> = ({ done, label, disabled, onClick }) => (
    <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center disabled:cursor-default"
    >
        <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                done
                    ? 'border-green-600 bg-green-600 text-white dark:border-green-500 dark:bg-green-500'
                    : 'border-gray-300 hover:border-green-600 dark:border-gray-500 dark:hover:border-green-400'
            }`}
        >
            {done && <CheckIcon className="h-4 w-4" strokeWidth={3} />}
        </span>
    </button>
);

export default Tick;
