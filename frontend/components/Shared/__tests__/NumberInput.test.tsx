import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import NumberInput from '../NumberInput';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback || key,
    }),
}));

describe('NumberInput', () => {
    it('steps with the buttons inside min and max and commits each press', () => {
        const onCommit = jest.fn();
        render(
            <NumberInput
                ariaLabel="Times"
                value="2"
                min={1}
                max={3}
                onCommit={onCommit}
                testId="n"
            />
        );
        fireEvent.click(screen.getByTestId('n-plus'));
        expect(screen.getByLabelText('Times')).toHaveValue(3);
        expect(onCommit).toHaveBeenLastCalledWith('3');
        expect(screen.getByTestId('n-plus')).toBeDisabled();

        fireEvent.click(screen.getByTestId('n-minus'));
        fireEvent.click(screen.getByTestId('n-minus'));
        expect(onCommit).toHaveBeenLastCalledWith('1');
        expect(screen.getByTestId('n-minus')).toBeDisabled();
    });

    it('keeps typing as a draft and commits on Enter', () => {
        const onCommit = jest.fn();
        render(<NumberInput ariaLabel="Days" value="2" onCommit={onCommit} />);
        const input = screen.getByLabelText('Days');
        fireEvent.change(input, { target: { value: '1' } });
        fireEvent.change(input, { target: { value: '12' } });
        expect(onCommit).not.toHaveBeenCalled();
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(onCommit).toHaveBeenCalledWith('12');
    });

    it('starts from the hint when empty in controlled mode', () => {
        const Wrapper = () => {
            const [value, setValue] = useState('');
            return (
                <NumberInput
                    ariaLabel="Coins"
                    value={value}
                    onChange={setValue}
                    placeholder="3"
                    min={0}
                    max={5}
                    testId="c"
                />
            );
        };
        render(<Wrapper />);
        fireEvent.click(screen.getByTestId('c-plus'));
        expect(screen.getByLabelText('Coins')).toHaveValue(4);
    });
});
