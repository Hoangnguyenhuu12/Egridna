import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { SURFACE } from '../../constants/colorPalette';
import {
    BROWN,
    BROWN_BACK,
    FACE,
    FACE_TRANSFORM,
    INK,
    QUILL_STROKE,
    QUILLS,
    QUILLS_BACK,
    TAN,
} from './hedgehogShape';

// Egridna: the mascot, Spike the hedgehog: a flat drawing that breathes,
// blinks and hops (the spike-* rules in styles/tailwind.css; he keeps still
// when the device asks for less motion). He only decorates the words next to
// him, so screen readers skip him.

export type HedgehogMood =
    'idle' | 'thinking' | 'working' | 'done' | 'limit' | 'sleepy';

const GOLD = '#ffcc4d';
const GOLD_EDGE = '#f0a92e';
const BLUE = '#6cc5f5';
const GLASSES = '#26262b';
const EYES_X = [204, 396];

// How far his head leans, in degrees.
const TILT: Record<HedgehogMood, number> = {
    idle: -5,
    working: 4,
    done: -9,
    limit: 0,
    thinking: 8,
    sleepy: -10,
};

const Line: React.FC<{ d: string; width: number; color?: string }> = ({
    d,
    width,
    color = INK,
}) => (
    <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
    />
);

// Where the pupils look and how large they are, in the moods with open eyes.
const LOOK: Partial<
    Record<HedgehogMood, { dx: number; dy: number; r: number }>
> = {
    idle: { dx: 0, dy: 0, r: 27 },
    working: { dx: 0, dy: 7, r: 26 },
    limit: { dx: 0, dy: -4, r: 13 },
    thinking: { dx: 13, dy: -16, r: 26 },
};

const Eyes: React.FC<{ mood: HedgehogMood }> = ({ mood }) => {
    const id = useId().replace(/:/g, '');
    const look = LOOK[mood];
    if (!look) {
        return (
            <>
                {EYES_X.map((x) => (
                    <Line
                        key={x}
                        width={21}
                        d={
                            mood === 'done'
                                ? `M${x - 36} 280Q${x} 214 ${x + 36} 280`
                                : `M${x - 36} 260Q${x} 304 ${x + 36} 260`
                        }
                    />
                ))}
            </>
        );
    }
    const { dx, dy, r } = look;
    return (
        <>
            {EYES_X.map((x) => {
                const pupil = x + (x < 300 ? 9 : -9) + dx;
                return (
                    <g key={x} className="spike-blink">
                        <clipPath id={`${id}-${x}`}>
                            <ellipse cx={x} cy={262} rx={44} ry={51} />
                        </clipPath>
                        <ellipse cx={x} cy={262} rx={44} ry={51} fill="#fff" />
                        <g clipPath={`url(#${id}-${x})`}>
                            <ellipse
                                cx={pupil}
                                cy={268 + dy}
                                rx={r}
                                ry={r * 1.18}
                                fill={INK}
                            />
                            {r > 20 && (
                                <circle
                                    cx={pupil + 11}
                                    cy={254 + dy}
                                    r={9}
                                    fill="#fff"
                                />
                            )}
                        </g>
                    </g>
                );
            })}
            {mood === 'working' && (
                <>
                    {EYES_X.map((x) => (
                        <ellipse
                            key={x}
                            cx={x}
                            cy={262}
                            rx={71}
                            ry={73}
                            fill="none"
                            stroke={GLASSES}
                            strokeWidth={15}
                        />
                    ))}
                    <Line
                        d="M276 254Q300 242 324 254"
                        width={15}
                        color={GLASSES}
                    />
                </>
            )}
        </>
    );
};

const Star: React.FC<{ x: number; y: number; r: number; delay: string }> = ({
    x,
    y,
    r,
    delay,
}) => {
    const n = r * 0.18;
    return (
        <path
            className="spike-twinkle"
            style={{ animationDelay: delay }}
            d={`M${x} ${y - r}Q${x + n} ${y - n} ${x + r} ${y}Q${x + n} ${y + n} ${x} ${y + r}Q${x - n} ${y + n} ${x - r} ${y}Q${x - n} ${y - n} ${x} ${y - r}Z`}
            fill={GOLD}
            stroke={GOLD}
            strokeWidth={8}
            strokeLinejoin="round"
        />
    );
};

// What goes on around him.
const Extras: React.FC<{ mood: HedgehogMood }> = ({ mood }) => {
    switch (mood) {
        case 'done':
            return (
                <>
                    <circle cx={508} cy={432} r={54} fill={GOLD_EDGE} />
                    <circle cx={508} cy={422} r={54} fill={GOLD} />
                    <rect
                        x={498}
                        y={396}
                        width={20}
                        height={52}
                        rx={10}
                        fill={GOLD_EDGE}
                    />
                    <Star x={22} y={120} r={30} delay="0s" />
                    <Star x={512} y={38} r={34} delay="0.5s" />
                    <Star x={572} y={78} r={15} delay="0.9s" />
                </>
            );
        case 'limit':
            return (
                <g className="spike-drip">
                    <path
                        d="M488 128C488 128 526 180 526 208A38 38 0 0 1 450 208C450 180 488 128 488 128Z"
                        fill={BLUE}
                    />
                    <Line
                        d="M470 208A18 18 0 0 0 484 226"
                        width={8}
                        color="#fff"
                    />
                </g>
            );
        case 'thinking':
            return (
                <>
                    {[548, 588, 628].map((x, i) => (
                        <circle
                            key={x}
                            className="spike-dot"
                            style={{ animationDelay: `${i * 0.2}s` }}
                            cx={x}
                            cy={88}
                            r={14}
                            fill="#9fb0ba"
                        />
                    ))}
                </>
            );
        case 'sleepy':
            return (
                <>
                    <g className="spike-snore">
                        <Line
                            d="M488 14H534L488 66H534"
                            width={16}
                            color={BLUE}
                        />
                    </g>
                    <g
                        className="spike-snore"
                        style={{ animationDelay: '0.6s' }}
                    >
                        <Line
                            d="M562 -42H594L562 -6H594"
                            width={12}
                            color={BLUE}
                        />
                    </g>
                </>
            );
        default:
            return null;
    }
};

const Drawing: React.FC<{ mood: HedgehogMood }> = ({ mood }) => (
    <svg viewBox="-30 -150 680 680" className="h-full w-full overflow-visible">
        {/* A new mood starts its movement from the beginning. */}
        <g key={mood} className={mood === 'done' ? 'spike-hop' : undefined}>
            <g className="spike-breathe">
                <g
                    transform={`rotate(${TILT[mood]} 300 300) translate(300 300) scale(0.9) translate(-300 -300)`}
                >
                    <g strokeWidth={QUILL_STROKE} strokeLinejoin="round">
                        <path
                            d={QUILLS_BACK}
                            fill={BROWN_BACK}
                            stroke={BROWN_BACK}
                        />
                        <path d={QUILLS} fill={BROWN} stroke={BROWN} />
                    </g>
                    <g transform={FACE_TRANSFORM}>
                        <path d={FACE} fill={TAN} />
                        <Eyes mood={mood} />
                        <ellipse cx={300} cy={362} rx={29} ry={21} fill={INK} />
                    </g>
                </g>
            </g>
            <Extras mood={mood} />
        </g>
    </svg>
);

// What his name tag says he is up to; in the other moods, his name only.
const STATUS: Partial<Record<HedgehogMood, string>> = {
    thinking: 'Thinking…',
    working: 'Working…',
};

const Hedgehog: React.FC<{
    className?: string;
    mood?: HedgehogMood;
    /** A tag with his name under him, for the places where he is large. */
    showName?: boolean;
}> = ({ className = 'h-16 w-16', mood = 'idle', showName = false }) => {
    const { t } = useTranslation();
    const status = STATUS[mood];
    const him = (
        <div
            aria-hidden="true"
            data-mood={mood}
            className={`aspect-square shrink-0 ${className}`}
        >
            <Drawing mood={mood} />
        </div>
    );
    if (!showName) return him;
    return (
        <div className="flex w-full flex-col items-center">
            {him}
            <div
                aria-hidden="true"
                className={`${SURFACE.card} -mt-2 rounded-xl px-4 py-1.5 text-center`}
            >
                <span className="block text-base font-bold text-gray-900 dark:text-gray-100">
                    Spike
                </span>
                {status && (
                    <span className="block text-sm text-gray-500 dark:text-gray-400">
                        {t(`egridna.spike.${mood}`, status)}
                    </span>
                )}
            </div>
        </div>
    );
};

export default Hedgehog;
