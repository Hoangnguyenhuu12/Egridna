// Egridna: a guest keeps everything they made by adding an email and a
// password. The account then waits for its email to be verified (yellow
// ring) and turns green once it is.
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { convertGuest } from '../../utils/guestService';

interface GuestConvertModalProps {
    onClose: () => void;
    onConverted: (user: any, emailSent: boolean) => void;
}

const MIN_PASSWORD = 8;

const GuestConvertModal: React.FC<GuestConvertModalProps> = ({
    onClose,
    onConverted,
}) => {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState<null | { emailSent: boolean }>(null);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        if (password.length < MIN_PASSWORD) {
            setError(
                t(
                    'guest.passwordTooShort',
                    'The password needs at least 8 characters.'
                )
            );
            return;
        }
        if (password !== confirm) {
            setError(t('auth.passwords_not_match', 'Passwords do not match'));
            return;
        }
        setBusy(true);
        try {
            const result = await convertGuest(email, password);
            onConverted(result.user, result.email_sent);
            setDone({ emailSent: !!result.email_sent });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : t('auth.error_occurred', 'An error occurred.')
            );
        } finally {
            setBusy(false);
        }
    };

    const input =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="guest-convert-title"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {done ? (
                <div
                    className="w-full max-w-sm rounded-lg bg-white dark:bg-gray-800 p-5 shadow-xl"
                    data-testid="guest-convert-done"
                >
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-2">
                        {t('guest.convertDoneTitle', 'Your account is ready')}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                        {done.emailSent
                            ? t(
                                  'guest.convertDoneEmail',
                                  'We sent a link to {{email}}. Open it to verify the email; until then the ring around your picture stays yellow.',
                                  { email }
                              )
                            : t(
                                  'guest.convertDoneNoEmail',
                                  'Your data is saved. This server cannot send email yet, so ask the admin to verify your address; until then the ring around your picture stays yellow.'
                              )}
                    </p>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-md bg-gray-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-200"
                    >
                        {t('guest.convertDoneClose', 'Got it')}
                    </button>
                </div>
            ) : (
                <form
                    onSubmit={submit}
                    className="w-full max-w-sm rounded-lg bg-white dark:bg-gray-800 p-5 shadow-xl"
                    data-testid="guest-convert-form"
                >
                    <div className="flex items-start justify-between mb-1">
                        <h2
                            id="guest-convert-title"
                            className="text-base font-semibold text-gray-900 dark:text-white"
                        >
                            {t('guest.convertTitle', 'Keep your data')}
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t('common.close', 'Close')}
                            className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                            <XMarkIcon className="h-5 w-5" />
                        </button>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                        {t(
                            'guest.convertIntro',
                            'Add an email and a password. Everything you made as a guest stays, and we send you a link to verify the email.'
                        )}
                    </p>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('auth.email', 'Email')}
                    </label>
                    <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${input} mb-3`}
                        data-testid="guest-convert-email"
                    />
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('auth.password', 'Password')}
                    </label>
                    <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${input} mb-3`}
                        data-testid="guest-convert-password"
                    />
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('auth.confirm_password', 'Confirm Password')}
                    </label>
                    <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className={`${input} mb-3`}
                        data-testid="guest-convert-confirm"
                    />
                    {error && (
                        <p
                            className="mb-3 text-sm text-red-600 dark:text-red-400"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}
                    <button
                        type="submit"
                        disabled={busy}
                        className="w-full rounded-md bg-gray-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-200 disabled:opacity-50"
                    >
                        {busy
                            ? t('guest.converting', 'Creating…')
                            : t('guest.convertButton', 'Create my account')}
                    </button>
                </form>
            )}
        </div>
    );
};

export default GuestConvertModal;
