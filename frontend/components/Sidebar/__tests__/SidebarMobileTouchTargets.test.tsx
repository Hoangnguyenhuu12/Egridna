import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import SidebarNav from '../SidebarNav';
import { useStore } from '../../../store/useStore';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: any) =>
            typeof fallback === 'string' ? fallback : key,
    }),
}));

jest.mock('../../../utils/inboxService', () => ({
    loadInboxItemsToStore: jest.fn().mockResolvedValue(undefined),
}));

const location = {
    pathname: '/today',
    search: '',
    hash: '',
    state: null,
    key: 'k',
} as any;

describe('Sidebar nav rows', () => {
    beforeEach(() => {
        act(() => {
            useStore.setState((state: any) => ({
                userSettingsStore: {
                    ...state.userSettingsStore,
                    sidebarVisibleSections: {},
                },
            }));
        });
    });

    it('gives every row a 52px minimum height and a large label', () => {
        render(
            <SidebarNav
                handleNavClick={jest.fn()}
                location={location}
                isDarkMode={false}
                openTaskModal={jest.fn()}
            />
        );

        const rows = screen.getAllByTestId(/^sidebar-nav-/);
        expect(rows.length).toBeGreaterThan(0);
        rows.forEach((row) => {
            expect(row).toHaveClass('min-h-[52px]');
            expect(row.querySelector('span.flex-1')).toHaveClass('text-[15px]');
        });
    });
});
