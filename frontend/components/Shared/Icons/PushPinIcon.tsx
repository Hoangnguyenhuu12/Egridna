import React from 'react';
import { twemoji } from './twemoji';

const TwemojiPin = twemoji('1f4cc', 'TwemojiPin');

interface PushPinIconProps {
    className?: string;
    filled?: boolean;
}

const PushPinIcon: React.FC<PushPinIconProps> = ({
    className,
    filled = false,
}) => {
    // Egridna: a Twemoji pin when on, the line pin when off.
    if (filled) return <TwemojiPin className={className} />;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <line x1="12" y1="17" x2="12" y2="22" />
            <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V5h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v5.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17z" />
        </svg>
    );
};

export default PushPinIcon;
