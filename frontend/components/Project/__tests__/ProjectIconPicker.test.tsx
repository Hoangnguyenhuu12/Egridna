import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import ProjectIconPicker from '../ProjectIconPicker';
import { Project } from '../../../entities/Project';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

const setup = (name: string) => {
    const onPick = jest.fn();
    const onClose = jest.fn();
    render(
        <ProjectIconPicker
            project={{ name } as Project}
            onPick={onPick}
            onClose={onClose}
        />
    );
    return { onPick, onClose };
};

describe('ProjectIconPicker', () => {
    it('puts what fits the project first and picks with one tap', () => {
        const { onPick } = setup('Du lịch Trung Quốc');
        const suggested = within(screen.getByTestId('project-icon-suggested'));
        const flag = suggested.getByRole('button', { name: '🇨🇳' });
        expect(flag).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(suggested.getByRole('button', { name: '✈' }));
        expect(onPick).toHaveBeenCalledWith('2708');
    });

    it('shows only the full list when nothing fits, and Escape closes it', () => {
        const { onClose } = setup('Linh tinh');
        expect(
            screen.queryByTestId('project-icon-suggested')
        ).not.toBeInTheDocument();
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalled();
    });
});
