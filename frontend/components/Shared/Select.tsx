import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import {
    PANEL_CLASS,
    panelOptionClass,
    useAnchoredPanel,
} from './useAnchoredPanel';

// Egridna: a drop-in for a native <select> that opens a list in the site's
// own look instead of the browser's. Write it like a <select>, with <option>
// children, value and onChange(e). A hidden native <select> stays behind it
// and carries the value, name, id and data-testid, so forms, e.target.name and
// tests that fire change events keep working; the visible part is a button.

interface OptionItem {
    value: string;
    label: React.ReactNode;
    text: string;
    disabled: boolean;
}

type NativeSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
    'data-testid'?: string;
};

const textOf = (node: React.ReactNode): string => {
    if (node == null || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
    }
    if (Array.isArray(node)) return node.map(textOf).join('');
    if (React.isValidElement(node)) {
        return textOf((node.props as { children?: React.ReactNode }).children);
    }
    return '';
};

// Every <option> among the children, including ones inside fragments and
// arrays from .map().
const collectOptions = (children: React.ReactNode): OptionItem[] => {
    const out: OptionItem[] = [];
    React.Children.forEach(children, (child) => {
        if (!React.isValidElement(child)) return;
        const props = child.props as {
            value?: string | number;
            disabled?: boolean;
            children?: React.ReactNode;
        };
        if (child.type === 'option') {
            const text = textOf(props.children);
            out.push({
                value: props.value !== undefined ? String(props.value) : text,
                label: props.children,
                text,
                disabled: !!props.disabled,
            });
        } else if (props.children) {
            out.push(...collectOptions(props.children));
        }
    });
    return out;
};

// Classes that place the control rather than paint it go on the wrapper.
const LAYOUT =
    /^(?:[a-z]+:)?(?:w-|min-w-|max-w-|m[trblxy]?-|-m[trblxy]?-|block$|inline-block$|flex-|grow|shrink|self-|col-|row-|order-|hidden$)/;

const splitClasses = (className = '') => {
    const layout: string[] = [];
    const look: string[] = [];
    for (const name of className.split(/\s+/).filter(Boolean)) {
        // The native arrow's room is replaced by the chevron below.
        if (name === 'appearance-none' || /^pr-/.test(name)) continue;
        (LAYOUT.test(name) ? layout : look).push(name);
    }
    return { layout: layout.join(' '), look: look.join(' ') };
};

const LIST_MAX = 320;

const Select: React.FC<NativeSelectProps> = ({
    children,
    className,
    value,
    defaultValue,
    onChange,
    disabled,
    id,
    name,
    style,
    title,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'data-testid': testId,
    ...rest
}) => {
    const options = collectOptions(children);
    const nativeRef = useRef<HTMLSelectElement>(null);
    const {
        anchorRef: buttonRef,
        panelRef: listRef,
        isOpen,
        setIsOpen,
        close,
        panelProps,
    } = useAnchoredPanel<HTMLButtonElement, HTMLUListElement>(LIST_MAX);
    const [activeIndex, setActiveIndex] = useState(-1);
    // Only read when the parent leaves the value to the select itself.
    const [ownValue, setOwnValue] = useState(
        defaultValue !== undefined ? String(defaultValue) : options[0]?.value
    );

    const current = value !== undefined ? String(value) : (ownValue ?? '');
    const selected =
        options.find((o) => o.value === current) ||
        (value === undefined ? options[0] : undefined);

    useEffect(() => {
        if (!isOpen || activeIndex < 0) return;
        const item = listRef.current?.children[activeIndex] as
            HTMLElement | undefined;
        item?.scrollIntoView?.({ block: 'nearest' });
    }, [isOpen, activeIndex]);

    const open = () => {
        if (disabled) return;
        setActiveIndex(options.findIndex((o) => o.value === current));
        setIsOpen(true);
    };

    const pick = (option: OptionItem) => {
        if (option.disabled) return;
        setIsOpen(false);
        buttonRef.current?.focus();
        if (option.value === current) return;
        if (value === undefined) setOwnValue(option.value);
        const native = nativeRef.current;
        if (native && onChange) {
            // The parent reads e.target like a real change: value, name and
            // selectedOptions all come from the native select.
            native.value = option.value;
            onChange({
                target: native,
                currentTarget: native,
            } as React.ChangeEvent<HTMLSelectElement>);
        }
    };

    const step = (direction: 1 | -1) => {
        let next = activeIndex;
        for (let i = 0; i < options.length; i++) {
            next = (next + direction + options.length) % options.length;
            if (!options[next].disabled) break;
        }
        setActiveIndex(next);
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            e.stopPropagation();
            close();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!isOpen) open();
            else step(e.key === 'ArrowDown' ? 1 : -1);
        } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
            e.preventDefault();
            if (options[activeIndex]) pick(options[activeIndex]);
        } else if (e.key === 'Tab' && isOpen) {
            close();
        }
    };

    const { layout, look } = splitClasses(className);
    const listId = id ? `${id}-list` : undefined;

    return (
        <div className={`relative ${layout || 'inline-block'}`} style={style}>
            <select
                ref={nativeRef}
                id={id}
                name={name}
                value={current}
                onChange={(e) => {
                    if (value === undefined) setOwnValue(e.target.value);
                    onChange?.(e);
                }}
                disabled={disabled}
                data-testid={testId}
                aria-hidden="true"
                tabIndex={-1}
                className="sr-only"
                {...rest}
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.disabled}>
                        {o.text}
                    </option>
                ))}
            </select>
            <button
                ref={buttonRef}
                type="button"
                disabled={disabled}
                title={title}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={isOpen ? listId : undefined}
                data-testid={testId ? `${testId}-button` : undefined}
                data-flat
                onClick={() => (isOpen ? close() : open())}
                onKeyDown={onKeyDown}
                className={`${look} w-full inline-flex items-center justify-between gap-2 text-left pr-3 ${
                    isOpen ? 'ring-green-600 dark:ring-green-500' : ''
                }`}
            >
                {/* Every label sits in one grid cell, so the button is as wide
                    as the longest option, as a native select is. */}
                <span className="grid min-w-0">
                    {options.map((o) => (
                        <span
                            key={o.value}
                            aria-hidden={o !== selected}
                            className={`col-start-1 row-start-1 truncate ${
                                o === selected ? '' : 'invisible'
                            }`}
                        >
                            {o.label}
                        </span>
                    ))}
                </span>
                <ChevronDownIcon
                    aria-hidden="true"
                    className={`w-4 h-4 flex-shrink-0 stroke-2 text-gray-500 dark:text-gray-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                />
            </button>
            {isOpen &&
                createPortal(
                    <ul
                        {...panelProps}
                        id={listId}
                        role="listbox"
                        aria-label={ariaLabel}
                        className={`${PANEL_CLASS} space-y-0.5`}
                    >
                        {options.map((option, index) => {
                            const isSelected = option === selected;
                            const isActive = index === activeIndex;
                            return (
                                <li
                                    key={option.value}
                                    role="option"
                                    aria-selected={isSelected}
                                    aria-disabled={option.disabled || undefined}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => pick(option)}
                                    className={`flex items-center justify-between gap-3 ${panelOptionClass(
                                        {
                                            selected: isSelected,
                                            active: isActive,
                                            disabled: option.disabled,
                                        }
                                    )}`}
                                >
                                    <span className="whitespace-nowrap">
                                        {option.label}
                                    </span>
                                    {isSelected && (
                                        <CheckIcon className="w-4 h-4 flex-shrink-0 stroke-2" />
                                    )}
                                </li>
                            );
                        })}
                    </ul>,
                    document.body
                )}
        </div>
    );
};

export default Select;
