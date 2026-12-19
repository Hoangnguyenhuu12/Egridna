import React from 'react';
import { getAssetPath } from '../../config/paths';

// Egridna: the mascot, the hedgehog of the logo. It only decorates the words
// next to it, so screen readers skip it. Its file has a white outline, so it reads on
// any background without turning its face black.
const Hedgehog: React.FC<{ className?: string }> = ({
    className = 'h-16 w-16',
}) => (
    <img
        src={getAssetPath('brand/egridna-mark.svg')}
        alt=""
        draggable={false}
        className={`shrink-0 ${className}`}
    />
);

export default Hedgehog;
