import React, { useState, useEffect } from 'react';
import Hedgehog from './Shared/Hedgehog';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@heroicons/react/24/solid';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { getApiPath, getAssetPath } from '../config/paths';
import { PASSWORD_MIN_LENGTH } from '../utils/passwordPolicy';
import CaptchaWidget from './Auth/CaptchaWidget';
import HoneypotField from './Auth/HoneypotField';
import AuthTabs, {
    authMascotClass,
    authPageClass,
    authRowClass,
    backToLoginClass,
} from './Auth/AuthTabs';
import OIDCProviderButtons from './Auth/OIDCProviderButtons';
import { fetchCaptchaConfig, CaptchaConfig } from '../utils/captcha';
import { clearCsrfToken } from '../utils/csrfService';
import { usernameProblem } from '../utils/username';

type FieldName = 'username' | 'email' | 'password' | 'confirm';
type FieldErrors = Partial<Record<FieldName, string>>;

const USERNAME_MESSAGES: Record<string, string> = {
    too_short: 'Username must be at least 3 characters.',
    too_long: 'Username can be at most 20 characters.',
    letter_first: 'Username must start with a letter.',
    characters: 'Username can only use letters (a-z) and numbers.',
};

// Egridna: same field look as the sign-in page; red with a warning icon
// when that field is wrong.
const fieldInputClass = (invalid: boolean) =>
    `block w-full h-11 pl-3.5 ${invalid ? 'pr-10' : 'pr-3.5'} rounded-lg border bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:border-transparent ${
        invalid
            ? 'border-red-500 focus:ring-red-500'
            : 'border-gray-300 dark:border-gray-700 focus:ring-gray-900 dark:focus:ring-white'
    }`;

const primaryButton =
    'w-full h-11 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-900 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black';

// Logo bar, narrow column on the left, the mark on wide screens: the same
// frame as the sign-in page.
const RegisterFrame: React.FC<{
    isDarkMode: boolean;
    children: React.ReactNode;
}> = ({ isDarkMode, children }) => (
    <>
        <nav className="fixed top-0 left-0 right-0 z-50 text-gray-900 dark:text-white">
            <div className="h-16 flex items-center px-4 sm:px-6 lg:px-8">
                <a href="/">
                    <img
                        src={getAssetPath(
                            isDarkMode
                                ? 'wide-logo-light.svg'
                                : 'wide-logo-dark.svg'
                        )}
                        alt="Egridna"
                        className="h-9 w-auto"
                    />
                </a>
            </div>
        </nav>
        <div className={authPageClass}>
            <div className={authRowClass}>
                <div className="w-full lg:w-auto flex flex-col items-center">
                    <div className="w-full max-w-sm sm:w-96 px-2 py-10">
                        {children}
                    </div>
                </div>
                <div className={authMascotClass}>
                    <Hedgehog mood="idle" className="max-w-xs w-full" />
                </div>
            </div>
        </div>
    </>
);

const Register: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [website, setWebsite] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [emailTaken, setEmailTaken] = useState(false);
    const [usernameTaken, setUsernameTaken] = useState(false);
    const [busy, setBusy] = useState(false);
    const [success, setSuccess] = useState(false);
    const [passwordAuthEnabled, setPasswordAuthEnabled] = useState(true);
    const [registrationEnabled, setRegistrationEnabled] = useState(true);
    const [loading, setLoading] = useState(true);
    const [captcha, setCaptcha] = useState<CaptchaConfig | null>(null);
    const [captchaToken, setCaptchaToken] = useState<string | null>(null);
    const [captchaReset, setCaptchaReset] = useState(0);
    const [oidcProviders, setOidcProviders] = useState<
        { slug: string; name: string }[]
    >([]);
    const [isDarkMode] = useState<boolean>(() => {
        const storedPreference = localStorage.getItem('isDarkMode');
        return storedPreference !== null
            ? storedPreference === 'true'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    useEffect(() => {
        fetchCaptchaConfig().then(setCaptcha);
    }, []);

    useEffect(() => {
        fetch(getApiPath('oidc/providers'), { credentials: 'include' })
            .then((response) => (response.ok ? response.json() : null))
            .then((data) => setOidcProviders(data?.providers || []))
            .catch((err) =>
                console.error('Error fetching OIDC providers:', err)
            );
    }, []);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const [passwordAuthRes, registrationRes] = await Promise.all([
                    fetch(getApiPath('password-auth-status'), {
                        credentials: 'include',
                    }),
                    fetch(getApiPath('registration-status'), {
                        credentials: 'include',
                    }),
                ]);
                if (passwordAuthRes.ok) {
                    const data = await passwordAuthRes.json();
                    setPasswordAuthEnabled(data.enabled);
                }
                if (registrationRes.ok) {
                    const data = await registrationRes.json();
                    setRegistrationEnabled(data.enabled);
                }
            } catch (err) {
                console.error('Error checking registration status:', err);
            } finally {
                setLoading(false);
            }
        };
        checkStatus();
    }, []);

    const clearField = (field: FieldName) => {
        if (fieldErrors[field])
            setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
        if (field === 'email') setEmailTaken(false);
        if (field === 'username') setUsernameTaken(false);
    };

    const renewCaptcha = () => {
        if (!captcha) return;
        setCaptchaToken(null);
        setCaptchaReset((k) => k + 1);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setFieldErrors({});
        setEmailTaken(false);
        setUsernameTaken(false);

        // Egridna: a username is required; the email is optional.
        const usernameIssue = usernameProblem(username);
        if (usernameIssue) {
            setFieldErrors({
                username: t(
                    `auth.username_${usernameIssue}`,
                    USERNAME_MESSAGES[usernameIssue]
                ),
            });
            return;
        }
        if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setFieldErrors({
                email: t(
                    'auth.register_email_invalid',
                    'Please enter a valid email address.'
                ),
            });
            return;
        }
        if (password.length < PASSWORD_MIN_LENGTH) {
            setFieldErrors({
                password: t('auth.password_too_short', {
                    defaultValue:
                        'Password must be at least {{count}} characters long',
                    count: PASSWORD_MIN_LENGTH,
                }),
            });
            return;
        }
        if (password !== confirmPassword) {
            setFieldErrors({
                confirm: t(
                    'auth.passwords_not_match',
                    'Passwords do not match'
                ),
            });
            return;
        }
        if (captcha && !captchaToken) {
            setError(
                t(
                    'auth.captcha_required',
                    'Please complete the verification and try again.'
                )
            );
            return;
        }

        setBusy(true);
        try {
            const response = await fetch(getApiPath('register'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: username.trim(),
                    email: email.trim(),
                    password,
                    // The first emails go out in the language of this form.
                    language: i18n.language,
                    ...(captchaToken ? { captcha_token: captchaToken } : {}),
                    ...(website ? { website } : {}),
                }),
                credentials: 'include',
            });
            const data = await response.json().catch(() => ({}));

            if (response.ok && data.signed_in) {
                // No email to verify: the account is signed in already.
                clearCsrfToken();
                if (data.user?.language) {
                    await i18n.changeLanguage(data.user.language);
                }
                window.dispatchEvent(
                    new CustomEvent('userLoggedIn', { detail: data.user })
                );
                navigate('/today');
                return;
            }
            if (response.ok) {
                setSuccess(true);
                return;
            }
            renewCaptcha();
            if (data.username_taken) {
                setUsernameTaken(true);
                setFieldErrors({
                    username: t(
                        'auth.register_username_taken',
                        'This username is already taken.'
                    ),
                });
            } else if (data.field === 'username') {
                setFieldErrors({ username: data.error });
            } else if (data.email_taken) {
                setEmailTaken(true);
                setFieldErrors({
                    email: t(
                        'auth.register_email_taken',
                        'This email already has an account.'
                    ),
                });
            } else if (data.field === 'email') {
                setFieldErrors({
                    email: t(
                        'auth.register_email_invalid',
                        'Please enter a valid email address.'
                    ),
                });
            } else if (data.field === 'password') {
                setFieldErrors({ password: data.error });
            } else {
                setError(
                    data.error ||
                        t(
                            'auth.registration_failed',
                            'Registration failed. Please try again.'
                        )
                );
            }
        } catch (err) {
            renewCaptcha();
            setError(
                t('auth.error_occurred', 'An error occurred. Please try again.')
            );
            console.error('Error during registration:', err);
        } finally {
            setBusy(false);
        }
    };

    const renderField = (
        field: FieldName,
        label: string,
        value: string,
        onChange: (value: string) => void,
        autoComplete: string,
        testId: string,
        hint?: string
    ) => {
        const message = fieldErrors[field];
        return (
            <div className="mb-4">
                <label
                    htmlFor={`register-${field}`}
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                    {label}
                </label>
                <div className="relative">
                    <input
                        id={`register-${field}`}
                        type={
                            field === 'email'
                                ? 'email'
                                : field === 'username'
                                  ? 'text'
                                  : 'password'
                        }
                        autoCapitalize={
                            field === 'username' ? 'none' : undefined
                        }
                        spellCheck={field === 'username' ? false : undefined}
                        maxLength={field === 'username' ? 20 : undefined}
                        name={field}
                        autoComplete={autoComplete}
                        value={value}
                        onChange={(e) => {
                            onChange(e.target.value);
                            clearField(field);
                        }}
                        aria-invalid={!!message}
                        aria-describedby={
                            message
                                ? `${testId}-error`
                                : hint
                                  ? `${testId}-hint`
                                  : undefined
                        }
                        className={fieldInputClass(!!message)}
                        data-testid={testId}
                        required={field !== 'email'}
                        minLength={
                            field === 'password' || field === 'confirm'
                                ? PASSWORD_MIN_LENGTH
                                : undefined
                        }
                    />
                    {message && (
                        <ExclamationTriangleIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-red-500 pointer-events-none" />
                    )}
                </div>
                {message ? (
                    <p
                        id={`${testId}-error`}
                        className="mt-1.5 text-sm text-red-600 dark:text-red-400"
                        data-testid={`${testId}-error`}
                    >
                        {message}
                        {((field === 'email' && emailTaken) ||
                            (field === 'username' && usernameTaken)) && (
                            <>
                                {' '}
                                <Link
                                    to="/login"
                                    className="font-semibold hover:underline underline-offset-4"
                                >
                                    {t(
                                        'auth.register_sign_in_instead',
                                        'Sign in instead.'
                                    )}
                                </Link>
                            </>
                        )}
                    </p>
                ) : (
                    hint && (
                        <p
                            id={`${testId}-hint`}
                            className="mt-1.5 text-xs text-gray-500 dark:text-gray-400"
                        >
                            {hint}
                        </p>
                    )
                )}
            </div>
        );
    };

    if (loading) {
        // Same shape as the form, so the page does not jump when it loads.
        return (
            <RegisterFrame isDarkMode={isDarkMode}>
                <AuthTabs />
                <div className="animate-pulse" aria-busy="true">
                    <div className="mx-auto mb-3 h-7 w-40 rounded bg-gray-100 dark:bg-gray-900" />
                    <div className="mx-auto mb-8 h-4 w-60 rounded bg-gray-100 dark:bg-gray-900" />
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="mb-4">
                            <div className="mb-2 h-4 w-24 rounded bg-gray-100 dark:bg-gray-900" />
                            <div className="h-11 rounded-lg bg-gray-100 dark:bg-gray-900" />
                        </div>
                    ))}
                    <div className="mt-6 h-11 rounded-lg bg-gray-100 dark:bg-gray-900" />
                </div>
            </RegisterFrame>
        );
    }

    if (!passwordAuthEnabled || !registrationEnabled) {
        return (
            <RegisterFrame isDarkMode={isDarkMode}>
                <AuthTabs />
                <div className="text-center" data-testid="register-closed">
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">
                        {!passwordAuthEnabled
                            ? t(
                                  'auth.password_registration_disabled',
                                  'Password Registration Disabled'
                              )
                            : t(
                                  'auth.registration_closed_title',
                                  'Registration Closed'
                              )}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
                        {!passwordAuthEnabled
                            ? t(
                                  'auth.password_registration_disabled_message',
                                  'Password-based registration is not available. Please use SSO to sign in.'
                              )
                            : t(
                                  'auth.registration_closed_message',
                                  'New account registration is currently disabled. Contact your administrator for access.'
                              )}
                    </p>
                    <Link to="/login" className={backToLoginClass}>
                        {t('auth.back_to_login', 'Back to Login')}
                    </Link>
                </div>
            </RegisterFrame>
        );
    }

    if (success) {
        return (
            <RegisterFrame isDarkMode={isDarkMode}>
                <div className="text-center">
                    <CheckCircleIcon className="mx-auto mb-4 h-12 w-12 text-green-500" />
                    <h2
                        className="text-2xl font-semibold mb-3 text-gray-900 dark:text-white"
                        data-testid="register-success-heading"
                    >
                        {t(
                            'auth.registration_successful',
                            'Verify your email address'
                        )}
                    </h2>
                    <p
                        className="text-sm text-gray-500 dark:text-gray-400 mb-8"
                        data-testid="register-success-message"
                    >
                        {t(
                            'auth.registration_email_sent',
                            'Verify your email address to activate your account. We have sent you a link, check your inbox.'
                        )}
                    </p>
                    <Link
                        to="/login"
                        className={backToLoginClass}
                        data-testid="register-success-back-link"
                    >
                        {t('auth.back_to_login', 'Back to Login')}
                    </Link>
                </div>
            </RegisterFrame>
        );
    }

    return (
        <RegisterFrame isDarkMode={isDarkMode}>
            <AuthTabs />
            <div className="mb-8 text-center">
                <h2
                    className="text-2xl font-semibold text-gray-900 dark:text-white"
                    data-testid="register-heading"
                >
                    {t('auth.sign_up_title', 'Create an account')}
                </h2>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'auth.sign_up_subtitle',
                        'Sign up to start organising your days.'
                    )}
                </p>
            </div>
            {error && (
                <div
                    className="mb-4 text-center text-sm text-red-600 dark:text-red-400"
                    role="alert"
                    data-testid="register-error"
                >
                    {error}
                </div>
            )}
            <OIDCProviderButtons providers={oidcProviders} mode="signUp" />
            {oidcProviders.length > 0 && (
                <div className="relative mb-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white dark:bg-black text-gray-500 dark:text-gray-400">
                            {t(
                                'auth.or_continue_with_email',
                                'Or continue with email'
                            )}
                        </span>
                    </div>
                </div>
            )}
            <form onSubmit={handleSubmit} noValidate>
                {renderField(
                    'username',
                    t('auth.username', 'Username'),
                    username,
                    setUsername,
                    'username',
                    'register-username',
                    t(
                        'auth.username_hint',
                        '3–20 letters and numbers, starting with a letter.'
                    )
                )}
                {renderField(
                    'email',
                    t('auth.email_optional', 'Email (optional)'),
                    email,
                    setEmail,
                    'email',
                    'register-email',
                    t(
                        'auth.email_optional_hint',
                        'Without an email, a forgotten password can only be reset by an admin.'
                    )
                )}
                {renderField(
                    'password',
                    t('auth.password', 'Password'),
                    password,
                    setPassword,
                    'new-password',
                    'register-password',
                    t('auth.password_hint', {
                        defaultValue: 'At least {{count}} characters.',
                        count: PASSWORD_MIN_LENGTH,
                    })
                )}
                {renderField(
                    'confirm',
                    t('auth.confirm_password', 'Confirm Password'),
                    confirmPassword,
                    setConfirmPassword,
                    'new-password',
                    'register-confirm-password'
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
                <button
                    type="submit"
                    disabled={busy || (!!captcha && !captchaToken)}
                    className={`${primaryButton} mt-2`}
                    data-testid="register-submit"
                >
                    {busy
                        ? t('auth.signing_up', 'Creating account…')
                        : t('auth.sign_up_button', 'Create account')}
                </button>
            </form>
            <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
                {t('auth.already_have_account', 'Already have an account?')}{' '}
                <Link
                    to="/login"
                    className="font-medium text-gray-900 dark:text-white hover:underline underline-offset-4"
                    data-testid="register-login-link"
                >
                    {t('auth.sign_in_title', 'Sign in')}
                </Link>
            </div>
        </RegisterFrame>
    );
};

export default Register;
