import React, { useId } from 'react';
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
                            stroke={INK}
                            strokeWidth={15}
                        />
                    ))}
                    <Line d="M276 254Q300 242 324 254" width={15} color={INK} />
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

const polar = (x: number, y: number, r: number, angle: number) =>
    `${Math.round(x + r * Math.sin(angle))} ${Math.round(y - r * Math.cos(angle))}`;

// A circle of quills.
const ring = (count: number, outer: number, inner: number) =>
    `M${Array.from({ length: count * 2 }, (_, i) =>
        polar(300, 258, i % 2 ? inner : outer, (i * Math.PI) / count)
    ).join('L')}Z`;

const BALL_BACK = ring(17, 226, 182);
const BALL = ring(17, 186, 168);
// Short quills on his back, pointing away from the face.
const BALL_QUILLS = [
    { r: 118, count: 11 },
    { r: 168, count: 15 },
    { r: 218, count: 19 },
]
    .flatMap(({ r, count }, row) =>
        Array.from({ length: count }, (_, i) => {
            const angle = (((i + (row % 2) / 2) * 2) / count) * Math.PI;
            return { angle, r };
        })
    )
    // Only those that land on the ball.
    .filter(
        ({ angle, r }) =>
            Math.hypot(r * Math.sin(angle), 82 - r * Math.cos(angle)) < 158
    )
    .map(
        ({ angle, r }) =>
            `M${polar(300, 340, r - 13, angle)}L${polar(300, 340, r + 13, angle)}`
    )
    .join('');

// Curled up, as hedgehogs do when something comes near: under the pointer.
const Ball: React.FC = () => (
    <g className="spike-ball">
        <g>
            <g strokeWidth={QUILL_STROKE} strokeLinejoin="round">
                <path d={BALL_BACK} fill={BROWN_BACK} stroke={BROWN_BACK} />
                <path d={BALL} fill={BROWN} stroke={BROWN} />
            </g>
            <Line d={BALL_QUILLS} width={13} color={BROWN_BACK} />
            <ellipse cx={300} cy={340} rx={84} ry={64} fill={TAN} />
            <Line d="M246 314L272 328L246 342" width={13} />
            <Line d="M354 314L328 328L354 342" width={13} />
            <ellipse cx={300} cy={364} rx={21} ry={15} fill={INK} />
        </g>
    </g>
);

const Drawing: React.FC<{ mood: HedgehogMood }> = ({ mood }) => (
    <svg viewBox="-30 -150 680 680" className="h-full w-full overflow-visible">
        {/* The ground he sits on: a round patch behind him, lighter than the
            page in the dark theme. It stays put and shrinks as he hops. */}
        <ellipse
            key={`shadow-${mood}`}
            className={`fill-black/10 dark:fill-white/20 ${mood === 'done' ? 'spike-shadow' : ''}`}
            cx={300}
            cy={400}
            rx={180}
            ry={124}
        />
        {/* A new mood starts its movement from the beginning. */}
        <g key={mood} className={mood === 'done' ? 'spike-hop' : undefined}>
            <g className="spike-breathe">
                <g className="spike-head">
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
                            <ellipse
                                cx={300}
                                cy={362}
                                rx={29}
                                ry={21}
                                fill={INK}
                            />
                        </g>
                    </g>
                </g>
                <Ball />
            </g>
            <g className="spike-extras">
                <Extras mood={mood} />
            </g>
        </g>
    </svg>
);

const Hedgehog: React.FC<{ className?: string; mood?: HedgehogMood }> = ({
    className = 'h-16 w-16',
    mood = 'idle',
}) => (
    <div
        aria-hidden="true"
        data-mood={mood}
        className={`spike aspect-square shrink-0 ${className}`}
    >
        <Drawing mood={mood} />
    </div>
);

export default Hedgehog;
