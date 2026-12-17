import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import GuestConvertModal from '../GuestConvertModal';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback ?? key,
    }),
}));
jest.mock('../../../utils/captcha', () => ({
    fetchCaptchaConfig: () => Promise.resolve(null),
}));
jest.mock('../../../utils/csrfService', () => ({
    getCsrfToken: () => Promise.resolve('token'),
    clearCsrfToken: jest.fn(),
}));

const reply = (ok: boolean, body: unknown, status = ok ? 200 : 400) =>
    Promise.resolve({ ok, status, json: () => Promise.resolve(body) });

const fill = (testId: string, value: string) =>
    fireEvent.change(screen.getByTestId(testId), { target: { value } });

describe('GuestConvertModal', () => {
    it('opens on the tab it is given and switches tabs', () => {
        render(
            <GuestConvertModal
                initialTab="signIn"
                onClose={jest.fn()}
                onConverted={jest.fn()}
            />
        );
        expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
        expect(
            screen.queryByTestId('guest-auth-confirm')
        ).not.toBeInTheDocument();

        fireEvent.click(screen.getByTestId('guest-auth-tab-sign-up'));
        expect(screen.getByText('Create your account')).toBeInTheDocument();
        expect(screen.getByTestId('guest-auth-confirm')).toBeInTheDocument();
    });

    it('offers Sign in when the email already has an account', async () => {
        global.fetch = jest.fn(() =>
            reply(false, { error: 'taken', email_taken: true })
        ) as unknown as typeof fetch;
        render(
            <GuestConvertModal onClose={jest.fn()} onConverted={jest.fn()} />
        );
        fill('guest-auth-email', 'a@example.com');
        fill('guest-auth-password', 'password123');
        fill('guest-auth-confirm', 'password123');
        fireEvent.click(screen.getByTestId('guest-auth-submit'));

        expect(
            await screen.findByTestId('guest-auth-email-error')
        ).toHaveTextContent('This email already has an account.');
        fireEvent.click(screen.getByTestId('guest-auth-go-sign-in'));
        expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
        expect(screen.getByTestId('guest-auth-email')).toHaveValue(
            'a@example.com'
        );
    });

    it('shows a wrong password under the password field', async () => {
        global.fetch = jest.fn(() =>
            reply(false, { errors: ['x'], field: 'password' }, 401)
        ) as unknown as typeof fetch;
        render(
            <GuestConvertModal
                initialTab="signIn"
                onClose={jest.fn()}
                onConverted={jest.fn()}
            />
        );
        fill('guest-auth-email', 'a@example.com');
        fill('guest-auth-password', 'wrong');
        fireEvent.click(screen.getByTestId('guest-auth-submit'));

        expect(
            await screen.findByTestId('guest-auth-password-error')
        ).toHaveTextContent('is incorrect');
        expect(screen.getByTestId('guest-auth-password')).toHaveAttribute(
            'aria-invalid',
            'true'
        );
    });
});
