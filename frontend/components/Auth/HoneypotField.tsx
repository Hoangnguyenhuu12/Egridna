import React from 'react';

// Egridna: a field people never see (off-screen, skipped by Tab and screen
// readers). Bots that fill in every input give themselves away; the server
// refuses the request when it is not empty (backend/middleware/honeypot.js).
interface HoneypotFieldProps {
    value: string;
    onChange: (value: string) => void;
}

const HoneypotField: React.FC<HoneypotFieldProps> = ({ value, onChange }) => (
    <div
        aria-hidden="true"
        style={{
            position: 'absolute',
            left: '-10000px',
            top: 'auto',
            width: 1,
            height: 1,
            overflow: 'hidden',
        }}
    >
        <label htmlFor="website-field">Website</label>
        <input
            id="website-field"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        />
    </div>
);

export default HoneypotField;
