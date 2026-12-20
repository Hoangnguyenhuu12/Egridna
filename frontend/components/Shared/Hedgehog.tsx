import React, { useId, useRef } from 'react';
import {
    BROWN,
    BROWN_BACK,
    FACE,
    INK,
    QUILL_STROKE,
    TAN,
} from './hedgehogShape';
import {
    MARKS_PATH,
    phase,
    quillsAt,
    quillsBackAt,
    RING_PATH,
} from './hedgehogCurl';
import { useCurl } from '../../hooks/useCurl';
import { useGaze } from '../../hooks/useGaze';

// Egridna: the mascot, Spike the hedgehog: a flat drawing that breathes,
// blinks, hops and follows the pointer with his eyes (the spike-* rules in
// styles/tailwind.css) and curls into a ball under the pointer
// (hedgehogCurl.ts); he keeps still when the device asks for less motion. He
// only decorates the words next to him, so screen readers skip him.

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

// Closed eyes: round arches. A bend of 1 smiles, -1 sleeps and 0 is a straight
// line.
const lid = (x: number, bend: number) => {
    const middle = 268 - 28 * bend;
    const end = 268 + 6 * bend;
    return `M${x - 38} ${end}C${x - 28} ${middle} ${x + 28} ${middle} ${x + 38} ${end}`;
};

// Eyes squeezed shut, like > <. From 0, a flat line, to 1, fully pointed.
const squeezed = (x: number, amount: number) => {
    const side = x < 300 ? 1 : -1;
    const open = x - 32 * side;
    const point = x + 32 * side;
    const rise = 30 * amount;
    return `M${open} ${268 - rise}L${point} 268L${open} ${268 + rise}`;
};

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
                        d={lid(x, mood === 'done' ? 1 : -1)}
                    />
                ))}
            </>
        );
    }
    const { dx, dy, r } = look;
    return (
        <>
            {EYES_X.map((x) => {
                const inward = x < 300 ? 9 : -9;
                const pupil = x + inward + dx;
                return (
                    <g key={x} className="spike-blink">
                        <clipPath id={`${id}-${x}`}>
                            <ellipse cx={x} cy={262} rx={44} ry={51} />
                        </clipPath>
                        <ellipse cx={x} cy={262} rx={44} ry={51} fill="#fff" />
                        <g clipPath={`url(#${id}-${x})`}>
                            {/* Deep in thought he looks up, whatever the pointer does. */}
                            <g
                                className={
                                    mood === 'thinking'
                                        ? undefined
                                        : 'spike-gaze'
                                }
                                style={
                                    {
                                        '--inward': inward,
                                    } as React.CSSProperties
                                }
                            >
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

const Nose = () => <ellipse cx={300} cy={362} rx={29} ry={21} fill={INK} />;

const Drawing: React.FC<{
    mood: HedgehogMood;
    curl?: number;
    ground?: boolean;
}> = ({ mood, curl = 0, ground = true }) => {
    const clip = `${useId().replace(/:/g, '')}-chin`;
    const shape = phase(curl, 0, 1);
    // First he tucks his head in and to the side, then he falls squeeze, and
    // last the ball closes around his face.
    const tuck = phase(curl, 0, 0.4);
    const shut = phase(curl, 0.25, 0.48);
    const squeeze = phase(curl, 0.48, 0.7);
    const closed = phase(curl, 0.55, 1);
    const chin = 262 + 220 * (1 - closed);
    // The ball is drawn larger, so he takes up as much room as before, and
    // sits where he sat.
    const size = 0.9 * (1 + 0.15 * shape);
    const lean = TILT[mood] * (1 - tuck) + 9 * tuck;
    const faceX = 300 + 26 * tuck - 26 * closed;
    const faceY = 290 + 24 * tuck - 46 * closed;
    const faceSize = 0.94 - 0.06 * tuck - 0.36 * closed;
    // The quills roll the way he leans.
    const roll = `rotate(${-70 * (1 - shape)} 300 250)`;
    return (
        <svg
            viewBox="-30 -150 680 680"
            className="h-full w-full overflow-visible"
        >
            {/* The ground he sits on: a round patch behind him, lighter than
                the page in the dark theme. It stays put and shrinks as he
                hops. */}
            {ground && (
                <ellipse
                    key={`shadow-${mood}`}
                    className={`fill-black/10 dark:fill-white/20 ${mood === 'done' ? 'spike-shadow' : ''}`}
                    cx={300}
                    cy={400}
                    rx={180}
                    ry={124}
                />
            )}
            {/* A new mood starts its movement from the beginning. */}
            <g key={mood} className={mood === 'done' ? 'spike-hop' : undefined}>
                <g className="spike-breathe">
                    <g
                        transform={`translate(0 ${-40 * shape}) rotate(${lean} 300 300) translate(300 300) scale(${size}) translate(-300 -300)`}
                    >
                        <g strokeWidth={QUILL_STROKE} strokeLinejoin="round">
                            {curl > 0 && (
                                <path
                                    d={RING_PATH}
                                    fill={BROWN_BACK}
                                    stroke={BROWN_BACK}
                                    transform={`${roll} translate(300 250) scale(${0.6 + 0.4 * shape}) translate(-300 -250)`}
                                />
                            )}
                            <path
                                d={quillsBackAt(shape)}
                                fill={BROWN_BACK}
                                stroke={BROWN_BACK}
                            />
                            <path
                                d={quillsAt(shape)}
                                fill={BROWN}
                                stroke={BROWN}
                            />
                            {curl > 0 && (
                                <circle
                                    cx={300}
                                    cy={250}
                                    r={130 + 74 * shape}
                                    fill={BROWN}
                                />
                            )}
                        </g>
                        {curl > 0 && (
                            <g opacity={closed} transform={roll}>
                                <Line
                                    d={MARKS_PATH}
                                    width={11}
                                    color={BROWN_BACK}
                                />
                            </g>
                        )}
                        {/* The edge of the ball closes over his chin from below. */}
                        {closed > 0 && (
                            <clipPath id={clip}>
                                <path
                                    d={`M-100 -200H700V${chin}H404Q300 ${chin + 116} 196 ${chin}H-100Z`}
                                />
                            </clipPath>
                        )}
                        <g clipPath={closed > 0 ? `url(#${clip})` : undefined}>
                            <g
                                transform={`translate(${faceX} ${faceY}) scale(${faceSize}) translate(-300 -290)`}
                            >
                                <path d={FACE} fill={TAN} />
                                {/* The lids close to a line, which folds into > <. */}
                                {squeeze > 0 ? (
                                    EYES_X.map((x) => (
                                        <Line
                                            key={x}
                                            width={21}
                                            d={squeezed(x, squeeze)}
                                        />
                                    ))
                                ) : (
                                    <g
                                        transform={`translate(0 ${268 * shut * 0.85}) scale(1 ${1 - shut * 0.85})`}
                                    >
                                        <Eyes mood={mood} />
                                    </g>
                                )}
                                <Nose />
                            </g>
                        </g>
                    </g>
                </g>
                <g opacity={1 - phase(curl, 0, 0.35)}>
                    <Extras mood={mood} />
                </g>
            </g>
        </svg>
    );
};

const Hedgehog: React.FC<{ className?: string; mood?: HedgehogMood }> = ({
    className = 'h-16 w-16',
    mood = 'idle',
}) => {
    const [curl, setCurled] = useCurl();
    const box = useRef<HTMLDivElement>(null);
    useGaze(box);
    return (
        <div
            ref={box}
            aria-hidden="true"
            data-mood={mood}
            className={`spike aspect-square shrink-0 ${className}`}
            onPointerEnter={() => setCurled(true)}
            onPointerLeave={() => setCurled(false)}
        >
            <Drawing mood={mood} curl={curl} />
        </div>
    );
};

export { Drawing as HedgehogDrawing };
export default Hedgehog;
