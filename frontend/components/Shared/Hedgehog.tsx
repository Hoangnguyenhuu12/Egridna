import React from 'react';
import { BROWN, CREAM, DETAILS, SKIN, SPINES } from './hedgehogShape';

// Egridna: the mascot, the hedgehog of the logo. It only decorates the words
// next to it, so screen readers skip it.

export type HedgehogMood =
    | 'normal'
    | 'happy'
    | 'wink'
    | 'surprised'
    | 'sad'
    | 'angry'
    | 'sleepy'
    | 'love'
    | 'confused'
    | 'excited'
    | 'doubtful'
    | 'crying';

// The eyes sit at x 428 and 600, y 424.
const open = (x: number) => <ellipse cx={x} cy={424} rx={27} ry={37} />;
const line = (d: string, width = 20) => (
    <path
        d={d}
        fill="none"
        stroke={BROWN}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
    />
);
const smile = (x: number) => line(`M${x - 34} 440q34 -56 68 0`);
// Draws the left eye, then its mirror image.
const pair = (eye: React.ReactNode) => (
    <>
        {eye}
        <g transform="translate(1028 0) scale(-1 1)">{eye}</g>
    </>
);

const EYES: Record<HedgehogMood, React.ReactNode> = {
    normal: pair(open(428)),
    happy: pair(smile(428)),
    wink: (
        <>
            {open(428)}
            {smile(600)}
        </>
    ),
    surprised: pair(
        <circle
            cx={420}
            cy={422}
            r={36}
            fill="none"
            stroke={BROWN}
            strokeWidth={18}
        />
    ),
    sad: pair(
        <>
            <path d="M386 436L462 392Q472 462 432 464Q396 464 386 436Z" />
            <path d="M392 478q-20 30 0 36q20 -6 0 -36Z" />
        </>
    ),
    angry: pair(
        <>
            <path d="M390 406L466 440Q462 470 434 468Q394 462 390 406Z" />
            {line('M382 376L466 412', 16)}
        </>
    ),
    sleepy: (
        <>
            {pair(line('M392 422q34 34 68 0'))}
            <g
                fill="none"
                stroke={CREAM}
                strokeWidth={18}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M768 366h40l-40 46h40" />
                <path d="M816 280h54l-54 62h54" />
            </g>
        </>
    ),
    love: pair(
        <path d="M424 468C360 426 372 380 400 380C414 380 422 390 424 398C426 390 434 380 448 380C476 380 488 426 424 468Z" />
    ),
    confused: (
        <>
            {line(
                'M424 424c0 -10 14 -8 14 4c0 16 -26 18 -30 0c-4 -24 22 -36 38 -22c22 20 10 54 -20 56c-32 2 -50 -24 -44 -52',
                13
            )}
            {line('M576 400l48 48M624 400l-48 48', 18)}
        </>
    ),
    excited: pair(
        <path d="M424 368Q432 416 472 424Q432 432 424 480Q416 432 376 424Q416 416 424 368Z" />
    ),
    doubtful: pair(
        <>
            {line('M386 410H466', 18)}
            <path d="M402 410H462Q460 448 432 448Q404 448 402 410Z" />
        </>
    ),
    crying: pair(
        <>
            {line('M388 424q34 -34 72 -4')}
            {line('M402 452q-12 16 0 32t0 32t0 32', 14)}
        </>
    ),
};

const Hedgehog: React.FC<{ className?: string; mood?: HedgehogMood }> = ({
    className = 'h-16 w-16',
    mood = 'normal',
}) => (
    <svg
        viewBox="0 0 1028 1028"
        aria-hidden="true"
        data-mood={mood}
        fill={BROWN}
        className={`shrink-0 ${className}`}
    >
        <path d={SPINES} />
        <path d={SKIN} fill={CREAM} />
        <path d={DETAILS} />
        {/* A little larger than in the logo, to read at small sizes. */}
        <g transform="translate(514 424) scale(1.15) translate(-514 -424)">
            {EYES[mood]}
        </g>
    </svg>
);

export default Hedgehog;
