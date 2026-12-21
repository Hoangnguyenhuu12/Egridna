import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Select from '../Select';
import TimeInput from '../TimeInput';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (_key: string, fallback?: string) => fallback ?? _key,
    }),
}));

describe('Select', () => {
    const Picker = ({
        onPicked,
    }: {
        onPicked: (name: string, value: string) => void;
    }) => {
        const [value, setValue] = useState('morning');
        return (
            <Select
                name="time_of_day"
                aria-label="Time of day"
                data-testid="tod"
                value={value}
                onChange={(e) => {
                    setValue(e.target.value);
                    onPicked(e.target.name, e.target.value);
                }}
            >
                <option value="">Anytime</option>
                <option value="morning">Morning</option>
                {['afternoon', 'evening'].map((v) => (
                    <option key={v} value={v}>
                        {v[0].toUpperCase() + v.slice(1)}
                    </option>
                ))}
            </Select>
        );
    };

    it('opens a styled list and reports the pick like a native change', () => {
        const onPicked = jest.fn();
        render(<Picker onPicked={onPicked} />);
        const button = screen.getByRole('button', { name: 'Time of day' });
        fireEvent.click(button);

        const list = screen.getByRole('listbox');
        expect(list.parentElement).toBe(document.body);
        expect(screen.getByRole('option', { name: 'Morning' })).toHaveAttribute(
            'aria-selected',
            'true'
        );

        fireEvent.click(screen.getByRole('option', { name: 'Evening' }));
        expect(onPicked).toHaveBeenCalledWith('time_of_day', 'evening');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(screen.getByTestId('tod')).toHaveValue('evening');
    });

    it('moves with the arrow keys and picks with Enter', () => {
        const onPicked = jest.fn();
        render(<Picker onPicked={onPicked} />);
        const button = screen.getByRole('button', { name: 'Time of day' });
        fireEvent.keyDown(button, { key: 'ArrowDown' });
        fireEvent.keyDown(button, { key: 'ArrowDown' });
        fireEvent.keyDown(button, { key: 'Enter' });
        expect(onPicked).toHaveBeenCalledWith('time_of_day', 'afternoon');
    });

    it('still answers a change fired on the native select', () => {
        const onPicked = jest.fn();
        render(<Picker onPicked={onPicked} />);
        fireEvent.change(screen.getByTestId('tod'), {
            target: { value: '' },
        });
        expect(onPicked).toHaveBeenCalledWith('time_of_day', '');
    });

    it('keeps clicks in the list from reaching outside handlers', () => {
        const outside = jest.fn();
        document.addEventListener('mousedown', outside);
        render(<Picker onPicked={jest.fn()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Time of day' }));
        outside.mockClear();
        fireEvent.mouseDown(screen.getByRole('option', { name: 'Evening' }));
        expect(outside).not.toHaveBeenCalled();
        document.removeEventListener('mousedown', outside);
    });
});

describe('TimeInput', () => {
    it('picks an hour, then a minute, and closes', () => {
        const onChange = jest.fn();
        const { rerender } = render(
            <TimeInput value="" onChange={onChange} ariaLabel="Reminder" />
        );
        expect(
            screen.getByRole('button', { name: 'Reminder' })
        ).toHaveTextContent('--:--');
        fireEvent.click(screen.getByRole('button', { name: 'Reminder' }));
        const [hours, minutes] = screen.getAllByRole('listbox');

        fireEvent.click(
            Array.from(hours.children).find((c) => c.textContent === '21')!
        );
        expect(onChange).toHaveBeenLastCalledWith('21:00');
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        rerender(
            <TimeInput value="21:00" onChange={onChange} ariaLabel="Reminder" />
        );
        fireEvent.click(
            Array.from(minutes.children).find((c) => c.textContent === '30')!
        );
        expect(onChange).toHaveBeenLastCalledWith('21:30');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps a saved minute that is off the step', () => {
        render(
            <TimeInput value="07:07" onChange={jest.fn()} ariaLabel="Start" />
        );
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        const [, minutes] = screen.getAllByRole('listbox');
        const picked = Array.from(minutes.children).find(
            (c) => c.getAttribute('aria-selected') === 'true'
        );
        expect(picked?.textContent).toBe('07');
    });

    it('steps with the arrow keys and clears when allowed', () => {
        const onChange = jest.fn();
        render(
            <TimeInput
                value="23:55"
                step={5}
                clearable
                onChange={onChange}
                ariaLabel="Start"
            />
        );
        const button = screen.getByRole('button', { name: 'Start' });
        fireEvent.keyDown(button, { key: 'ArrowUp' });
        expect(onChange).toHaveBeenLastCalledWith('00:00');
        fireEvent.click(button);
        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        expect(onChange).toHaveBeenLastCalledWith('');
    });
});
