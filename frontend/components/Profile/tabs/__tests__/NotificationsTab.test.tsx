import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import NotificationsTab from '../NotificationsTab';

jest.mock('react-i18next', () => {
    const value = { t: (key: string, fallback?: string) => fallback ?? key };
    return { useTranslation: () => value };
});
jest.mock('../../../../utils/csrfService', () => ({ getCsrfToken: jest.fn() }));
jest.mock('../../../../utils/pushService', () => ({
    countPushDevices: jest.fn().mockResolvedValue(0),
}));
let setPush: (state: string) => void;
jest.mock('../PushDeviceCard', () => ({
    __esModule: true,
    default: ({ onStateChange }: any) => {
        setPush = onStateChange;
        return null;
    },
}));

const on = {
    inApp: true,
    email: false,
    push: false,
    telegram: false,
    apprise: false,
};
const off = { ...on, inApp: false };

const renderTab = async (preferences: any = {}) => {
    const onChange = jest.fn();
    await act(async () => {
        render(
            <NotificationsTab
                isActive
                notificationPreferences={preferences}
                onChange={onChange}
            />
        );
    });
    return onChange;
};

describe('NotificationsTab', () => {
    beforeEach(() => {
        global.fetch = jest
            .fn()
            .mockResolvedValue({ json: async () => ({}) }) as any;
    });

    it('turns a whole group off and on with one switch', async () => {
        const onChange = await renderTab({ habitReminders: off });

        fireEvent.click(screen.getByRole('switch', { name: 'Tasks' }));
        expect(onChange.mock.lastCall[0]).toMatchObject({
            dueTasks: off,
            overdueTasks: off,
            deferUntil: off,
            dueProjects: on,
        });

        const habits = screen.getByRole('switch', { name: 'Habits' });
        expect(habits).toHaveAttribute('aria-checked', 'false');
        fireEvent.click(habits);
        expect(onChange.mock.lastCall[0].habitReminders).toMatchObject({
            inApp: true,
            push: true,
        });
    });

    it('keeps the choice per kind behind one line', async () => {
        await renderTab();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        fireEvent.click(
            screen.getByRole('button', { name: 'Choose for each kind' })
        );
        expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('sends to a device just turned on what is on in the app', async () => {
        const onChange = await renderTab({ habitReminders: off });
        await act(async () => setPush('default'));
        expect(onChange).not.toHaveBeenCalled();
        await act(async () => setPush('subscribed'));

        const next = onChange.mock.lastCall[0];
        expect(next.dueTasks.push).toBe(true);
        expect(next.habitReminders.push).toBe(false);
    });
});
