import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import AppearanceTab from '../AppearanceTab';
import type { ProfileFormData } from '../../types';
import { CONTENT_BACKGROUNDS } from '../../../../constants/contentBackgrounds';

jest.mock('react-i18next', () => {
    const t = (key: string, fallback?: any) =>
        typeof fallback === 'string' ? fallback : key;
    const value = { t };
    return { useTranslation: () => value };
});

// The uploaded-pictures row talks to the server; it has its own test.
jest.mock('../UploadedBackgroundsRow', () => ({
    __esModule: true,
    default: () => <div data-testid="uploaded-backgrounds" />,
}));

const renderTab = (contentBackground: string | null) => {
    const onContentBackgroundChange = jest.fn();
    render(
        <AppearanceTab
            isActive
            formData={{ appearance: 'light' } as ProfileFormData}
            onAppearanceChange={jest.fn()}
            contentBackground={contentBackground}
            onContentBackgroundChange={onContentBackgroundChange}
        />
    );
    return { onContentBackgroundChange };
};

const cards = () =>
    within(screen.getByTestId('content-background-cards')).getAllByRole(
        'button'
    );

const openMore = () =>
    fireEvent.click(screen.getByRole('button', { name: 'More photos' }));

describe('AppearanceTab background', () => {
    it('shows a card for None and for every photo, with None selected by default', () => {
        renderTab(null);

        openMore();
        // None and More photos are buttons too.
        expect(cards()).toHaveLength(CONTENT_BACKGROUNDS.length + 2);
        expect(screen.getByTestId('uploaded-backgrounds')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute(
            'aria-pressed',
            'true'
        );
    });

    it('shows each photo with its photographer and marks the chosen one', () => {
        renderTab('misty-forest');

        const card = screen.getByRole('button', { name: /Misty Forest/ });
        expect(card).toHaveAttribute('aria-pressed', 'true');
        expect(card).toHaveTextContent('Adrian Infernus');
        expect(card.querySelector('img')?.getAttribute('src')).toContain(
            'backgrounds/misty-forest-thumb.webp'
        );
        expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute(
            'aria-pressed',
            'false'
        );
    });

    it('reports the picked background, and null for None', () => {
        const { onContentBackgroundChange } = renderTab('misty-forest');

        openMore();
        fireEvent.click(screen.getByRole('button', { name: /Blue Ink/ }));
        expect(onContentBackgroundChange).toHaveBeenLastCalledWith('blue-ink');

        fireEvent.click(screen.getByRole('button', { name: 'None' }));
        expect(onContentBackgroundChange).toHaveBeenLastCalledWith(null);
    });
});

describe('AppearanceTab themes', () => {
    it('opens the folded photos when the chosen one is among them', () => {
        renderTab('blue-ink');

        expect(
            screen.getByRole('button', { name: /Blue Ink/ })
        ).toHaveAttribute('aria-pressed', 'true');
    });

    it('groups every photo under one of the four themes', () => {
        renderTab(null);
        openMore();

        for (const category of ['nature', 'city', 'minimal', 'abstract']) {
            expect(
                screen.getByTestId(`content-background-category-${category}`)
            ).toBeInTheDocument();
        }
        expect(
            within(
                screen.getByTestId('content-background-category-city')
            ).getByRole('button', { name: /Ha Long Bay/ })
        ).toBeInTheDocument();
    });
});
