import React, { useState } from 'react';
import { HedgehogDrawing } from './Hedgehog';

// Egridna: what shows while something loads: the mascot, curled into a ball,
// rolls to the right and comes back in on the left (the spike-roll rules in
// styles/tailwind.css). With less motion asked for, the ball sits still.

// As long as one trip in styles/tailwind.css.
const TRIP_MS = 2600;

const RollingHedgehog: React.FC = () => {
    // One loading screen often takes over from another: each starts where the
    // clock says the ball is, so he never jumps back to the start.
    const [animationDelay] = useState(() => `-${Date.now() % TRIP_MS}ms`);
    return (
        <div className="spike-track" aria-hidden="true">
            <div className="spike-roll" style={{ animationDelay }}>
                <div className="spike-ground bg-black/15 dark:bg-white/20" />
                <div className="spike-ball" style={{ animationDelay }}>
                    <HedgehogDrawing mood="idle" curl={1} ground={false} />
                </div>
            </div>
        </div>
    );
};

export default RollingHedgehog;
