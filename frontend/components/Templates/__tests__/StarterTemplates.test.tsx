import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StarterTemplates from '../StarterTemplates';
import {
    STARTER_TEMPLATES,
    dayAfter,
    starterTaskDay,
} from '../../../constants/starterTemplates';
import { startFromTemplate } from '../../../utils/templatesService';
import vi from '../../../../public/locales/vi/translation.json';
import en from '../../../../public/locales/en/translation.json';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key, i18n: {} }),
}));
jest.mock('../../../utils/templatesService');
jest.mock('../../Shared/ToastContext', () => ({
    useToast: () => ({
        showSuccessToast: jest.fn(),
        showErrorToast: jest.fn(),
    }),
}));
jest.mock('../../Shared/DatePicker', () => () => null);

describe('StarterTemplates', () => {
    it('has words for every template in both languages', () => {
        for (const locale of [vi, en]) {
            const starters = locale.templates.starters as Record<string, any>;
            for (const { key, tasks } of STARTER_TEMPLATES) {
                expect(starters[key].name).toBeTruthy();
                expect(starters[key].date).toBeTruthy();
                for (const { id } of tasks) {
                    expect(starters[key].tasks[id]).toBeTruthy();
                }
            }
        }
    });

    it('starts a project from the picked template', async () => {
        (startFromTemplate as jest.Mock).mockResolvedValue({
            uid: 'abcdefghijkmnpq',
            name: 'Exam',
        });
        render(
            <MemoryRouter>
                <StarterTemplates />
            </MemoryRouter>
        );
        fireEvent.click(screen.getByTestId('starter-exam'));
        fireEvent.click(screen.getByText('templates.createProject'));
        await waitFor(() => expect(startFromTemplate).toHaveBeenCalled());
        const sent = (startFromTemplate as jest.Mock).mock.calls[0][0];
        expect(sent.date).toBe(dayAfter(14));
        expect(sent.tasks).toHaveLength(6);
        expect(sent.tasks[5]).toEqual({
            name: 'templates.starters.exam.tasks.exam',
            day: 0,
            minutes: undefined,
        });
    });

    it('never puts a task on a day that has gone by', () => {
        expect(starterTaskDay(dayAfter(5), -15)).toBe(dayAfter(0));
        expect(starterTaskDay(dayAfter(5), -2)).toBe(dayAfter(3));
        expect(dayAfter(1, '2026-12-31')).toBe('2027-01-01');
    });
});
