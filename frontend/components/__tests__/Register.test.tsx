import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import Register from '../Register';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string | { defaultValue?: string }) =>
            typeof fallback === 'string'
                ? fallback
                : (fallback?.defaultValue ?? key),
        i18n: { language: 'vi' },
    }),
}));

const okJson = (body: unknown) =>
    Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(body),
    });

const mockFetch = (registerReply?: () => Promise<unknown>) => {
    global.fetch = jest.fn((url: string) => {
        const path = String(url);
        if (path.endsWith('/register') && registerReply) return registerReply();
        if (path.includes('oidc/providers')) return okJson({ providers: [] });
        if (path.includes('/config')) return okJson({ captcha: null });
        return okJson({ enabled: true });
    }) as unknown as typeof fetch;
};

const renderPage = () =>
    render(
        <MemoryRouter>
            <Register />
        </MemoryRouter>
    );

const fill = (testId: string, value: string) =>
    fireEvent.change(screen.getByTestId(testId), { target: { value } });

describe('Register', () => {
    beforeEach(() => {
        window.matchMedia = jest.fn().mockReturnValue({
            matches: false,
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
        }) as unknown as typeof window.matchMedia;
    });

    it('shows the tabs, the form and a hidden honeypot field', async () => {
        mockFetch();
        renderPage();
        expect(await screen.findByTestId('register-email')).toBeInTheDocument();
        expect(screen.getByTestId('auth-tabs')).toBeInTheDocument();
        expect(document.querySelector('input[name="website"]')).toHaveAttribute(
            'tabindex',
            '-1'
        );
    });

    it('shows a password mismatch under the confirm field', async () => {
        mockFetch();
        renderPage();
        await screen.findByTestId('register-email');
        fill('register-email', 'a@example.com');
        fill('register-password', 'password123');
        fill('register-confirm-password', 'password456');
        fireEvent.click(screen.getByTestId('register-submit'));

        expect(
            await screen.findByTestId('register-confirm-password-error')
        ).toHaveTextContent('Passwords do not match');
        expect(global.fetch).not.toHaveBeenCalledWith(
            expect.stringMatching(/\/register$/),
            expect.anything()
        );
    });

    it('shows a taken email under the email field with a sign-in link', async () => {
        mockFetch(() =>
            Promise.resolve({
                ok: false,
                status: 400,
                json: () =>
                    Promise.resolve({
                        error: 'Email already registered',
                        field: 'email',
                        email_taken: true,
                    }),
            })
        );
        renderPage();
        await screen.findByTestId('register-email');
        fill('register-email', 'a@example.com');
        fill('register-password', 'password123');
        fill('register-confirm-password', 'password123');
        fireEvent.click(screen.getByTestId('register-submit'));

        const message = await screen.findByTestId('register-email-error');
        expect(message).toHaveTextContent('This email already has an account.');
        expect(
            screen.getByRole('link', { name: 'Sign in instead.' })
        ).toHaveAttribute('href', '/login');
    });
});
