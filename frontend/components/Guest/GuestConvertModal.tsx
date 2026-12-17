// Egridna: the guest's way out, laid out like the sign-in page. "Sign up"
// turns the guest account into a real one and keeps everything made so far
// (the ring then goes yellow until the email is verified, green after).
// "Sign in" switches to an account the person already has; the guest's
// sample data stays behind and is deleted after 24 idle hours.
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    XMarkIcon,
    ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import {
    convertGuest,
    signInFromGuest,
    GuestAuthError,
} from '../../utils/guestService';
import { clearCsrfToken } from '../../utils/csrfService';
import { notifySwClearCache } from '../../utils/swUtils';
import { getBasePath } from '../../config/paths';
import CaptchaWidget from '../Auth/CaptchaWidget';
import HoneypotField from '../Auth/HoneypotField';
import { fetchCaptchaConfig, CaptchaConfig } from '../../utils/captcha';

export type GuestAuthTab = 'signIn' | 'signUp';

interface GuestConvertModalProps {
    initialTab?: GuestAuthTab;
    onClose: () => void;
    onConverted: (user: any, emailSent: boolean) => void;
}

const MIN_PASSWORD = 8;

type FieldName = 'email' | 'password' | 'confirm';
type FieldErrors = Partial<Record<FieldName, string>>;

const inputClass = (invalid: boolean) =>
    `block w-full h-11 pl-3.5 ${invalid ? 'pr-10' : 'pr-3.5'} rounded-lg border bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:border-transparent ${
        invalid
            ? 'border-red-500 focus:ring-red-500'
            : 'border-gray-300 dark:border-gray-700 focus:ring-gray-900 dark:focus:ring-white'
    }`;

const GuestConvertModal: React.FC<GuestConvertModalProps> = ({
    initialTab = 'signUp',
    onClose,
    onConverted,
}) => {
    const { t } = useTranslation();
    const [tab, setTab] = useState<GuestAuthTab>(initialTab);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [emailTaken, setEmailTaken] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState<null | { emailSent: boolean }>(null);
    const [captcha, setCaptcha] = useState<CaptchaConfig | null>(null);
    const [captchaToken, setCaptchaToken] = useState<string | null>(null);
    const [captchaReset, setCaptchaReset] = useState(0);
    const [website, setWebsite] = useState('');

    useEffect(() => {
        fetchCaptchaConfig().then(setCaptcha);
    }, []);

    // A captcha token works once; every attempt gets a fresh challenge.
    const renewCaptcha = () => {
        if (!captcha) return;
        setCaptchaToken(null);
        setCaptchaReset((k) => k + 1);
    };
    const botCheck = () => ({ captcha_token: captchaToken, website });

    const switchTab = (next: GuestAuthTab) => {
        setTab(next);
        setFieldErrors({});
        setEmailTaken(false);
        setError(null);
        setPassword('');
        setConfirm('');
    };

    const clearField = (field: FieldName) => {
        if (fieldErrors[field])
            setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
        if (field === 'email') setEmailTaken(false);
    };

    const generalError = (err: unknown) =>
        err instanceof Error && err.message
            ? err.message
            : t('auth.error_occurred', 'An error occurred. Please try again.');

    const submitSignUp = async () => {
        if (password.length < MIN_PASSWORD) {
            setFieldErrors({
                password: t(
                    'guest.passwordTooShort',
                    'The password needs at least 8 characters.'
                ),
            });
            return;
        }
        if (password !== confirm) {
            setFieldErrors({
                confirm: t(
                    'auth.passwords_not_match',
                    'Passwords do not match'
                ),
            });
            return;
        }
        try {
            const result = await convertGuest(email, password, botCheck());
            onConverted(result.user, result.email_sent);
            setDone({ emailSent: !!result.email_sent });
        } catch (err) {
            if (err instanceof GuestAuthError && err.emailTaken) {
                setEmailTaken(true);
                setFieldErrors({
                    email: t(
                        'guest.emailTaken',
                        'This email already has an account.'
                    ),
                });
            } else {
                setError(generalError(err));
            }
            renewCaptcha();
        }
    };

    const submitSignIn = async () => {
        try {
            const result = await signInFromGuest(email, password, botCheck());
            clearCsrfToken();
            notifySwClearCache();
            // A full reload drops everything cached from the guest session.
            // With two-factor sign-in on, the login page asks for the code.
            window.location.assign(
                `${getBasePath()}${result.mfa_required ? '/login' : '/today'}`
            );
        } catch (err) {
            if (err instanceof GuestAuthError && err.field === 'email') {
                setFieldErrors({
                    email: t(
                        'auth.login_email_not_found',
                        "The email address you entered isn't connected to an account."
                    ),
                });
            } else if (
                err instanceof GuestAuthError &&
                err.field === 'password'
            ) {
                setFieldErrors({
                    password: t(
                        'auth.login_wrong_password',
                        "The password that you've entered is incorrect."
                    ),
                });
            } else {
                setError(generalError(err));
            }
            renewCaptcha();
            setBusy(false);
        }
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        setFieldErrors({});
        setEmailTaken(false);
        setBusy(true);
        if (tab === 'signUp') {
            await submitSignUp();
            setBusy(false);
        } else {
            // On success the page reloads, so busy stays on until then.
            await submitSignIn();
        }
    };

    const renderField = (
        field: FieldName,
        label: string,
        value: string,
        onChange: (value: string) => void,
        type: string,
        autoComplete: string
    ) => {
        const message = fieldErrors[field];
        return (
            <div className="mb-4">
                <label
                    htmlFor={`guest-auth-${field}`}
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                    {label}
                </label>
                <div className="relative">
                    <input
                        id={`guest-auth-${field}`}
                        type={type}
                        required
                        autoComplete={autoComplete}
                        value={value}
                        onChange={(e) => {
                            onChange(e.target.value);
                            clearField(field);
                        }}
                        aria-invalid={!!message}
                        aria-describedby={
                            message ? `guest-auth-${field}-error` : undefined
                        }
                        className={inputClass(!!message)}
                        data-testid={`guest-auth-${field}`}
                    />
                    {message && (
                        <ExclamationTriangleIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-red-500 pointer-events-none" />
                    )}
                </div>
                {message && (
                    <p
                        id={`guest-auth-${field}-error`}
                        className="mt-1.5 text-sm text-red-600 dark:text-red-400"
                        data-testid={`guest-auth-${field}-error`}
                    >
                        {message}
                        {field === 'email' && emailTaken && (
                            <>
                                {' '}
                                <button
                                    type="button"
                                    onClick={() => switchTab('signIn')}
                                    className="font-semibold hover:underline underline-offset-4"
                                    data-testid="guest-auth-go-sign-in"
                                >
                                    {t(
                                        'guest.signInInstead',
                                        'Sign in with it instead.'
                                    )}
                                </button>
                            </>
                        )}
                    </p>
                )}
            </div>
        );
    };

    const tabClass = (active: boolean) =>
        `flex-1 h-9 rounded-md text-sm font-medium transition-colors ${
            active
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
        }`;

    const primaryButton =
        'w-full h-11 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 transition-colors disabled:opacity-60';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="guest-auth-title"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="relative w-full max-w-sm rounded-xl bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('common.close', 'Close')}
                    className="absolute right-3 top-3 rounded-md p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                    <XMarkIcon className="h-5 w-5" />
                </button>

                {done ? (
                    <div data-testid="guest-convert-done" className="pt-2">
                        <h2
                            id="guest-auth-title"
                            className="text-xl font-semibold text-gray-900 dark:text-white mb-2 text-center"
                        >
                            {t(
                                'guest.convertDoneTitle',
                                'Your account is ready'
                            )}
                        </h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 text-center">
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
                            className={primaryButton}
                        >
                            {t('guest.convertDoneClose', 'Got it')}
                        </button>
                    </div>
                ) : (
                    <form onSubmit={submit} data-testid="guest-convert-form">
                        <div
                            className="mt-6 mb-6 flex gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                            role="tablist"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'signIn'}
                                onClick={() => switchTab('signIn')}
                                className={tabClass(tab === 'signIn')}
                                data-testid="guest-auth-tab-sign-in"
                            >
                                {t('auth.sign_in_title', 'Sign in')}
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'signUp'}
                                onClick={() => switchTab('signUp')}
                                className={tabClass(tab === 'signUp')}
                                data-testid="guest-auth-tab-sign-up"
                            >
                                {t('auth.sign_up', 'Sign up')}
                            </button>
                        </div>

                        <div className="mb-6 text-center">
                            <h2
                                id="guest-auth-title"
                                className="text-xl font-semibold text-gray-900 dark:text-white"
                            >
                                {tab === 'signUp'
                                    ? t(
                                          'guest.signUpTitle',
                                          'Create your account'
                                      )
                                    : t(
                                          'guest.signInTitle',
                                          'Sign in to your account'
                                      )}
                            </h2>
                            <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
                                {tab === 'signUp'
                                    ? t(
                                          'guest.signUpHint',
                                          'Everything you made while trying Egridna moves into your new account.'
                                      )
                                    : t(
                                          'guest.signInHint',
                                          'Your trial data is not moved into this account; it is deleted after 24 hours without use.'
                                      )}
                            </p>
                        </div>

                        {renderField(
                            'email',
                            t('auth.email', 'Email'),
                            email,
                            setEmail,
                            'email',
                            'email'
                        )}
                        {renderField(
                            'password',
                            t('auth.password', 'Password'),
                            password,
                            setPassword,
                            'password',
                            tab === 'signUp'
                                ? 'new-password'
                                : 'current-password'
                        )}
                        {tab === 'signUp' &&
                            renderField(
                                'confirm',
                                t('auth.confirm_password', 'Confirm Password'),
                                confirm,
                                setConfirm,
                                'password',
                                'new-password'
                            )}

                        <HoneypotField value={website} onChange={setWebsite} />
                        {captcha && (
                            <div className="mb-4 flex justify-center">
                                <CaptchaWidget
                                    siteKey={captcha.site_key}
                                    onToken={setCaptchaToken}
                                    resetKey={captchaReset}
                                />
                            </div>
                        )}
                        {error && (
                            <p
                                className="mb-4 text-sm text-red-600 dark:text-red-400"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={busy || (!!captcha && !captchaToken)}
                            className={`${primaryButton} mt-2`}
                            data-testid="guest-auth-submit"
                        >
                            {tab === 'signUp'
                                ? busy
                                    ? t('guest.converting', 'Creating…')
                                    : t(
                                          'guest.convertButton',
                                          'Create my account'
                                      )
                                : busy
                                  ? t('guest.signingIn', 'Signing in…')
                                  : t('auth.sign_in_button', 'Sign in')}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default GuestConvertModal;
