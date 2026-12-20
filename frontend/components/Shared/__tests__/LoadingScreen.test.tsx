import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoadingScreen from '../LoadingScreen';

jest.mock('i18next', () => ({
    __esModule: true,
    default: { t: (_key: string, fallback: string) => fallback },
}));

describe('LoadingScreen', () => {
    it('says it is loading, with the mascot rolling by', () => {
        const { container } = render(<LoadingScreen />);
        expect(screen.getByRole('status')).toHaveTextContent('Loading...');
        expect(container.querySelector('.spike-ball svg')).toBeInTheDocument();
        expect(container.innerHTML).not.toMatch(/NaN|undefined/);
    });
});
