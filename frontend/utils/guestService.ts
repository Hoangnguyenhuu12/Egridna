// Egridna: guest mode ("Try without an account").
import { getApiPath } from '../config/paths';
import { getCsrfToken } from './csrfService';

const errorFrom = async (response: Response, fallback: string) => {
    try {
        const body = await response.json();
        return new Error(body.error || fallback);
    } catch {
        return new Error(fallback);
    }
};

// Opens a temporary account and signs this browser into it.
export const startGuest = async (language: string): Promise<{ user: any }> => {
    const response = await fetch(getApiPath('guest/start'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not open a guest account');
    }
    return response.json();
};

export const convertGuest = async (
    email: string,
    password: string
): Promise<{ user: any; email_sent: boolean }> => {
    const response = await fetch(getApiPath('guest/convert'), {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': await getCsrfToken(),
        },
        body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not create the account');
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
