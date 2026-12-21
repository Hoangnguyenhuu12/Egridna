import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ClockIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import { FORM } from '../../constants/formClasses';
import {
    PANEL_CLASS,
    panelOptionClass,
    useAnchoredPanel,
} from './useAnchoredPanel';

// Egridna: a time field in the site's look, for the browser's
// <input type="time">. The value is "HH:MM" (24 hours) or "" for none. The
// panel has a column of hours and a column of minutes: picking an hour keeps
// the panel open, picking a minute closes it.

interface TimeInputProps {
    value: string;
    onChange: (value: string) => void;
    // Minutes between the choices in the minute column.
    step?: number;
    ariaLabel?: string;
    className?: string;
    size?: 'md' | 'sm';
    // Shows a "Clear" button in the panel.
    clearable?: boolean;
    disabled?: boolean;
    testId?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

const parse = (value: string): { hour: number; minute: number } | null => {
    const match = /^(\d{1,2}):(\d{2})/.exec(value || '');
    if (!match) return null;
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) return null;
    return { hour, minute };
};

const HOURS = Array.from({ length: 24 }, (_, h) => h);

const TimeInput: React.FC<TimeInputProps> = ({
    value,
    onChange,
    step = 5,
    ariaLabel,
    className = '',
    size = 'md',
    clearable = false,
    disabled = false,
    testId,
}) => {
    const { t } = useTranslation();
    const { anchorRef, isOpen, setIsOpen, close, panelProps } =
        useAnchoredPanel<HTMLButtonElement, HTMLDivElement>(300);
    const hourColumn = useRef<HTMLDivElement>(null);
    const minuteColumn = useRef<HTMLDivElement>(null);

    const time = parse(value);
    const minutes = Array.from(
        { length: Math.ceil(60 / step) },
        (_, i) => i * step
    );
    // A saved minute off the step stays pickable.
    if (time && !minutes.includes(time.minute)) {
        minutes.push(time.minute);
        minutes.sort((a, b) => a - b);
    }

    // Opens with the picked hour and minute in view. Waits a frame: the
    // panel only gets its height once it has been placed.
    useEffect(() => {
        if (!isOpen) return;
        const frame = requestAnimationFrame(() => {
            for (const column of [hourColumn.current, minuteColumn.current]) {
                // With no time yet, the hour column starts at this hour.
                const picked =
                    column?.querySelector<HTMLElement>(
                        '[aria-selected="true"]'
                    ) ??
                    (column === hourColumn.current
                        ? (column?.children[new Date().getHours()] as
                              HTMLElement | undefined)
                        : undefined);
                if (column && picked) {
                    column.scrollTop =
                        picked.offsetTop -
                        column.clientHeight / 2 +
                        picked.clientHeight / 2;
                }
            }
        });
        return () => cancelAnimationFrame(frame);
    }, [isOpen]);

    const set = (hour: number, minute: number) =>
        onChange(`${pad(hour)}:${pad(minute)}`);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            e.stopPropagation();
            close();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            // Steps the time without opening the panel, like a native field.
            e.preventDefault();
            const base = time ?? { hour: 9, minute: 0 };
            const total =
                (base.hour * 60 +
                    base.minute +
                    (e.key === 'ArrowUp' ? step : -step) +
                    24 * 60) %
                (24 * 60);
            set(Math.floor(total / 60), total % 60);
        } else if (e.key === 'Tab' && isOpen) {
            close();
        }
    };

    const small = size === 'sm';

    return (
        <>
            <button
                ref={anchorRef}
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                data-testid={testId}
                data-flat
                onClick={() => setIsOpen(!isOpen)}
                onKeyDown={onKeyDown}
                className={`${FORM.input} inline-flex items-center justify-between gap-2 tabular-nums ${
                    small ? '!py-1 !px-2 !text-xs h-8' : ''
                } ${isOpen ? '!ring-green-600 dark:!ring-green-500' : ''} ${className}`}
            >
                <span
                    className={time ? '' : 'text-gray-400 dark:text-gray-500'}
                >
                    {time ? `${pad(time.hour)}:${pad(time.minute)}` : '--:--'}
                </span>
                <ClockIcon
                    aria-hidden="true"
                    className={`${small ? 'w-3.5 h-3.5' : 'w-4 h-4'} flex-shrink-0 stroke-2 text-gray-500 dark:text-gray-400`}
                />
            </button>
            {isOpen &&
                createPortal(
                    <div
                        {...panelProps}
                        role="dialog"
                        aria-label={ariaLabel}
                        className={`${PANEL_CLASS} !overflow-hidden flex flex-col`}
                        style={{ ...panelProps.style, minWidth: 152 }}
                    >
                        <div className="flex min-h-0 flex-1 gap-1">
                            {[
                                {
                                    ref: hourColumn,
                                    label: t('ui.hours', 'Hours'),
                                    items: HOURS,
                                    picked: time?.hour,
                                    pick: (hour: number) =>
                                        set(hour, time?.minute ?? 0),
                                },
                                {
                                    ref: minuteColumn,
                                    label: t('ui.minutes', 'Minutes'),
                                    items: minutes,
                                    picked: time?.minute,
                                    pick: (minute: number) => {
                                        set(time?.hour ?? 9, minute);
                                        close();
                                        anchorRef.current?.focus();
                                    },
                                },
                            ].map((column) => (
                                <div
                                    key={column.label}
                                    ref={column.ref}
                                    role="listbox"
                                    aria-label={column.label}
                                    className="relative flex-1 overflow-y-auto space-y-0.5 pr-0.5 [scrollbar-width:thin]"
                                >
                                    {column.items.map((item) => (
                                        <div
                                            key={item}
                                            role="option"
                                            aria-selected={
                                                item === column.picked
                                            }
                                            onClick={() => column.pick(item)}
                                            className={`text-center tabular-nums ${panelOptionClass(
                                                {
                                                    selected:
                                                        item === column.picked,
                                                    active: false,
                                                }
                                            )} hover:bg-black/[0.05] dark:hover:bg-white/[0.08]`}
                                        >
                                            {pad(item)}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                        {clearable && time && (
                            <button
                                type="button"
                                data-flat
                                onClick={() => {
                                    onChange('');
                                    close();
                                }}
                                className="mt-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-500 hover:bg-black/[0.05] hover:text-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.08] dark:hover:text-gray-200"
                            >
                                {t('common.clear', 'Clear')}
                            </button>
                        )}
                    </div>,
                    document.body
                )}
        </>
    );
};

export default TimeInput;
