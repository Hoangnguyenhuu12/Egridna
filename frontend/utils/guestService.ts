// Egridna: guest mode ("Try without an account").
import { getApiPath } from '../config/paths';
import { getCsrfToken } from './csrfService';

export class GuestAuthError extends Error {
    // 'email' | 'password' from POST /login, or emailTaken from convert.
    field?: 'email' | 'password';
    emailTaken?: boolean;
}

const errorFrom = async (response: Response, fallback: string) => {
    try {
        const body = await response.json();
        const error = new GuestAuthError(
            body.error || body.errors?.[0] || fallback
        );
        if (body.field === 'email' || body.field === 'password')
            error.field = body.field;
        if (body.email_taken) error.emailTaken = true;
        return error;
    } catch {
        return new GuestAuthError(fallback);
    }
};

// Bot checks sent with every guest request: the captcha token (when the
// server has a captcha) and the hidden honeypot field.
export interface BotCheck {
    captcha_token?: string | null;
    website?: string;
}

const botFields = (check?: BotCheck) => ({
    ...(check?.captcha_token ? { captcha_token: check.captcha_token } : {}),
    ...(check?.website ? { website: check.website } : {}),
});

// Opens a temporary account and signs this browser into it.
export const startGuest = async (
    language: string,
    check?: BotCheck
): Promise<{ user: any }> => {
    const response = await fetch(getApiPath('guest/start'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, ...botFields(check) }),
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not open a guest account');
    }
    return response.json();
};

export const convertGuest = async (
    email: string,
    password: string,
    check?: BotCheck
): Promise<{ user: any; email_sent: boolean }> => {
    const response = await fetch(getApiPath('guest/convert'), {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': await getCsrfToken(),
        },
        body: JSON.stringify({ email, password, ...botFields(check) }),
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not create the account');
    }
    return response.json();
};

// A guest signs in to an account they already have. The server starts a new
// session; the guest's sample data stays behind and is deleted when idle.
export const signInFromGuest = async (
    email: string,
    password: string,
    check?: BotCheck
): Promise<{ user?: any; mfa_required?: boolean }> => {
    const response = await fetch(getApiPath('login'), {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': await getCsrfToken(),
        },
        body: JSON.stringify({ email, password, ...botFields(check) }),
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not sign in');
    }
    return response.json();
};

// Ring colour around the avatar: red for a guest, yellow while the email
// waits to be verified, green once it is.
export const avatarRingClass = (user?: {
    is_guest?: boolean;
    email_verified?: boolean;
}): string => {
    if (user?.is_guest) return 'border-red-500';
    if (user?.email_verified === false) return 'border-yellow-400';
    return 'border-green-500';
};
