import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';

// Egridna: a number field in the site's style, with large − and + buttons in
// place of the browser's tiny arrows. It works two ways:
//   - controlled: pass onChange and the value you keep;
//   - draft: pass only onCommit, and it keeps what is typed until the field
//     loses focus or Enter is pressed, so typing "12" does not save "1" first.
// The buttons commit straight away in both.
interface NumberInputProps {
    value: string;
    onChange?: (value: string) => void;
    onCommit?: (value: string) => void;
    min?: number;
    max?: number;
    // How much a button press moves the number.
    step?: number;
    // Allow 2.5 and the like when typing.
    decimal?: boolean;
    ariaLabel: string;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    invalid?: boolean;
    size?: 'md' | 'sm';
    required?: boolean;
    testId?: string;
    inputRef?: React.Ref<HTMLInputElement>;
    onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

const clamp = (n: number, min?: number, max?: number) => {
    let next = n;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    return next;
};

const NumberInput: React.FC<NumberInputProps> = ({
    value,
    onChange,
    onCommit,
    min,
    max,
    step = 1,
    decimal = false,
    ariaLabel,
    placeholder,
    className = '',
    disabled = false,
    invalid = false,
    size = 'md',
    required,
    testId,
    inputRef,
    onKeyDown,
}) => {
    const { t } = useTranslation();
    const controlled = onChange !== undefined;
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);
    const current = controlled ? value : draft;

    const set = (next: string) => {
        if (controlled) onChange?.(next);
        else setDraft(next);
    };

    const numberOf = (text: string) => {
        const n = Number(text);
        return text.trim() !== '' && Number.isFinite(n) ? n : null;
    };

    // Start from what is typed, else the hint shown, else the lowest allowed.
    const base = numberOf(current) ?? numberOf(placeholder || '') ?? min ?? 0;
    const canDown = !disabled && (min === undefined || base > min);
    const canUp = !disabled && (max === undefined || base < max);

    const bump = (direction: 1 | -1) => {
        const raw = clamp(base + direction * step, min, max);
        const next = String(Math.round(raw * 1000) / 1000);
        set(next);
        onCommit?.(next);
    };

    const commit = () => {
        if (!onCommit) return;
        if (controlled || draft !== value) onCommit(current);
    };

    const tall = size === 'sm' ? 'h-8' : 'h-10';
    const buttonClass =
        'flex w-8 flex-shrink-0 items-center justify-center text-gray-500 transition-colors hover:bg-black/[0.06] hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-gray-400 dark:hover:bg-white/[0.1] dark:hover:text-white';

    return (
        <div
            className={`inline-flex ${tall} items-stretch overflow-hidden rounded-xl bg-black/[0.04] ring-2 ring-inset transition-colors focus-within:ring-green-600 dark:bg-white/[0.07] dark:focus-within:ring-green-500 ${
                invalid ? 'ring-red-500' : 'ring-gray-200 dark:ring-gray-700'
            } ${disabled ? 'opacity-50' : ''} ${className}`}
        >
            <button
                type="button"
                data-flat
                tabIndex={-1}
                // Keep focus in the field so a press does not also commit
                // the typed text through blur.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => bump(-1)}
                disabled={!canDown}
                aria-label={t('ui.decrease', 'Decrease')}
                data-testid={testId ? `${testId}-minus` : undefined}
                className={buttonClass}
            >
                <MinusIcon className="h-4 w-4" />
            </button>
            <input
                ref={inputRef}
                type="number"
                inputMode={decimal ? 'decimal' : 'numeric'}
                step={decimal ? 'any' : step}
                min={min}
                max={max}
                required={required}
                value={current}
                placeholder={placeholder}
                aria-label={ariaLabel}
                aria-invalid={invalid || undefined}
                disabled={disabled}
                data-testid={testId}
                onChange={(e) => set(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && onCommit) {
                        e.preventDefault();
                        commit();
                    } else if (e.key === 'Escape' && !controlled) {
                        setDraft(value);
                    }
                    onKeyDown?.(e);
                }}
                className="w-full min-w-0 bg-transparent px-1 text-center text-sm tabular-nums text-gray-900 placeholder-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder-gray-500"
            />
            <button
                type="button"
                data-flat
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => bump(1)}
                disabled={!canUp}
                aria-label={t('ui.increase', 'Increase')}
                data-testid={testId ? `${testId}-plus` : undefined}
                className={buttonClass}
            >
                <PlusIcon className="h-4 w-4" />
            </button>
        </div>
    );
};

export default NumberInput;
