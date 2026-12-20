import React from 'react';

// Egridna: a small sign with a pointer, hopping over the one thing to press.
const StartBubble: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span
        data-testid="start-bubble"
        className="start-bubble relative inline-block whitespace-nowrap rounded-xl border-2 border-gray-300 bg-white px-4 py-2 text-base font-extrabold uppercase tracking-wide text-green-600 dark:border-gray-500 dark:bg-gray-800 dark:text-green-400"
    >
        {children}
        <span
            aria-hidden="true"
            className="absolute -bottom-[8px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 rounded-br-[3px] border-b-2 border-r-2 border-gray-300 bg-white dark:border-gray-500 dark:bg-gray-800"
        />
    </span>
);

export default StartBubble;
