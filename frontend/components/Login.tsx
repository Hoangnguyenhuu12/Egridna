import React, { useState, useEffect, useCallback } from 'react';
import Hedgehog from './Shared/Hedgehog';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { startGuest } from '../utils/guestService';
import { getApiPath, getAssetPath } from '../config/paths';
import OIDCProviderButtons from './Auth/OIDCProviderButtons';
import CaptchaWidget from './Auth/CaptchaWidget';
import { fetchCaptchaConfig, CaptchaConfig } from '../utils/captcha';
import { clearCsrfToken } from '../utils/csrfService';
import MfaCodeForm from './Auth/MfaCodeForm';
import AuthTabs, {
    authMascotClass,
    authPageClass,
    authRowClass,
} from './Auth/AuthTabs';
import HoneypotField from './Auth/HoneypotField';
import { ExclamationTriangleIcon } from '@heroicons/react/24/solid';

// Egridna: inputs turn red (with a warning icon) when that field is wrong.
const fieldInputClass = (invalid: boolean) =>
    `block w-full h-11 pl-3.5 ${invalid ? 'pr-10' : 'pr-3.5'} rounded-lg border bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 ${
        invalid
            ? 'border-red-500 focus:ring-red-500 focus:border-transparent'
            : 'border-gray-300 dark:border-gray-700 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent'
    }`;

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    // Egridna: a wrong email or password is shown under that field.
    const [fieldError, setFieldError] = useState<'email' | 'password' | null>(
        null
    );
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [registrationEnabled, setRegistrationEnabled] = useState(false);
    const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
    const [resendState, setResendState] = useState<'idle' | 'sent'>('idle');
    const [captcha, setCaptcha] = useState<CaptchaConfig | null>(null);
    const [captchaToken, setCaptchaToken] = useState<string | null>(null);
    // A Turnstile token works once: after each attempt the widget is reset.
    const [captchaReset, setCaptchaReset] = useState(0);
    const [website, setWebsite] = useState('');
    const [passwordAuthEnabled, setPasswordAuthEnabled] = useState(true);
    const [authMethods, setAuthMethods] = useState<
        'loading' | 'ready' | 'unavailable'
    >('loading');
    // Password (or SSO) accepted, the 2FA code still to come.
    const [mfaStep, setMfaStep] = useState(false);
    // Egridna: "Try without an account" (modules/guest)
    const [guestAvailable, setGuestAvailable] = useState(false);
    const [guestBusy, setGuestBusy] = useState(false);
    const [oidcProviders, setOidcProviders] = useState<
        Array<{ slug: string; name: string }>
    >([]);
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [isDarkMode] = useState<boolean>(() => {
        const storedPreference = localStorage.getItem('isDarkMode');
        return storedPreference !== null
            ? storedPreference === 'true'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    // Check for verification status and OIDC errors in URL params
    useEffect(() => {
        const verified = searchParams.get('verified');
        const verifyError = searchParams.get('error');
        const oidcError = searchParams.get('error');

        if (oidcError && !verified) {
            setError(oidcError);
        } else if (verified === 'true') {
            setSuccessMessage(
                t(
                    'auth.email_verified',
                    'Your email has been verified! You can now log in.'
                )
            );
        } else if (verified === 'false') {
            if (verifyError === 'expired') {
                setError(
                    t(
                        'auth.verification_expired',
                        'Verification link has expired. Please register again.'
                    )
                );
            } else if (verifyError === 'already_verified') {
                setSuccessMessage(
                    t(
                        'auth.already_verified',
                        'Your email is already verified. You can log in.'
                    )
                );
            } else {
                setError(
                    t(
                        'auth.verification_failed',
                        'Email verification failed. Please try again.'
                    )
                );
            }
        }
    }, [searchParams, t]);

    // Back from SSO on an account with 2FA (?mfa=1), or a reload halfway
    // through a sign-in: pick up at the code prompt.
    useEffect(() => {
        if (searchParams.get('mfa') === '1') {
            setMfaStep(true);
            return;
        }
        fetch(getApiPath('current_user'), { credentials: 'include' })
            .then((response) => (response.ok ? response.json() : null))
            .then((data) => {
                if (data?.mfa_pending) setMfaStep(true);
            })
            .catch(() => {});
    }, [searchParams]);

    // Check if registration is enabled
    useEffect(() => {
        const checkRegistration = async () => {
            try {
                const response = await fetch(
                    getApiPath('registration-status'),
                    {
                        credentials: 'include',
                    }
                );
                if (response.ok) {
                    const data = await response.json();
                    setRegistrationEnabled(data.enabled);
                }
            } catch (err) {
                console.error('Error checking registration status:', err);
            }
        };
        checkRegistration();
    }, []);

    // Which ways of signing in the server offers. Until both answers are in
    // nothing is drawn: guessing "password" on a failed request would show a
    // form the server has turned off.
    const loadAuthMethods = useCallback(async () => {
        setAuthMethods('loading');
        const readJson = async (path: string) => {
            const response = await fetch(getApiPath(path), {
                credentials: 'include',
            });
            if (!response.ok) throw new Error(`${path}: ${response.status}`);
            return response.json();
        };
        const [passwordAuth, providers] = await Promise.allSettled([
            readJson('password-auth-status'),
            readJson('oidc/providers'),
        ]);
        const passwordEnabled =
            passwordAuth.status === 'fulfilled' &&
            typeof passwordAuth.value?.enabled === 'boolean'
                ? passwordAuth.value.enabled
                : null;
        const providerList =
            providers.status === 'fulfilled' &&
            Array.isArray(providers.value?.providers)
                ? providers.value.providers
                : null;
        [passwordAuth, providers].forEach((result) => {
            if (result.status === 'rejected') {
                console.error('Error loading sign-in methods:', result.reason);
            }
        });

        // The password answer decides whether the form may show, and with
        // password off the provider list is the only way in.
        if (passwordEnabled === null || (!passwordEnabled && !providerList)) {
            setAuthMethods('unavailable');
            return;
        }
        setPasswordAuthEnabled(passwordEnabled);
        setOidcProviders(providerList || []);
        setAuthMethods('ready');
    }, []);

    useEffect(() => {
        loadAuthMethods();
    }, [loadAuthMethods]);

    useEffect(() => {
        fetchCaptchaConfig().then(setCaptcha);
    }, []);

    const renewCaptcha = () => {
        if (!captcha) return;
        setCaptchaToken(null);
        setCaptchaReset((k) => k + 1);
    };

    const handleResendVerification = async () => {
        if (!unverifiedEmail) return;
        if (captcha && !captchaToken) return;
        try {
            await fetch(getApiPath('resend-verification'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: unverifiedEmail,
                    ...(captchaToken ? { captcha_token: captchaToken } : {}),
                }),
                credentials: 'include',
            });
        } catch (err) {
            console.error('Error resending verification email:', err);
        }
        renewCaptcha();
        setResendState('sent');
    };

    useEffect(() => {
        fetch(getApiPath('guest/status'), { credentials: 'include' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => setGuestAvailable(!!data?.available))
            .catch(() => setGuestAvailable(false));
    }, []);

    const handleTryAsGuest = async () => {
        setError(null);
        setGuestBusy(true);
        try {
            const data = await startGuest(
                (i18n.language || 'vi').startsWith('en') ? 'en' : 'vi',
                { captcha_token: captchaToken, website }
            );
            await completeSignIn(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : t('errors.generalError')
            );
            renewCaptcha();
        } finally {
            setGuestBusy(false);
        }
    };

    const completeSignIn = async (data: any) => {
        // A token fetched before signing in belongs to another session.
        clearCsrfToken();
        if (data.user && data.user.language) {
            await i18n.changeLanguage(data.user.language);
        }

        window.dispatchEvent(
            new CustomEvent('userLoggedIn', { detail: data.user })
        );

        navigate('/today');
    };

    const handleMfaExpired = () => {
        setMfaStep(false);
        setError(
            t(
                'mfa.expired',
                'Sign-in timed out or had too many wrong codes. Please sign in again.'
            )
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFieldError(null);
        setUnverifiedEmail(null);
        setResendState('idle');

        try {
            const response = await fetch(getApiPath('login'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                // Egridna: the field takes an email or a username.
                body: JSON.stringify({
                    identifier: email.trim(),
                    password,
                    ...(captchaToken ? { captcha_token: captchaToken } : {}),
                    ...(website ? { website } : {}),
                }),
                credentials: 'include',
            });

            const data = await response.json();
            if (!response.ok) renewCaptcha();

            if (response.ok && data.mfa_required) {
                setError(null);
                setPassword('');
                setMfaStep(true);
            } else if (response.ok) {
                await completeSignIn(data);
            } else {
                if (data.email_not_verified) {
                    setUnverifiedEmail(email);
                    setError(
                        t(
                            'auth.email_not_verified',
                            'Please verify your email address before logging in.'
                        )
                    );
                } else if (
                    response.status === 401 &&
                    (data.field === 'email' || data.field === 'password')
                ) {
                    setError(null);
                    setFieldError(data.field);
                } else {
                    setError(
                        data.error ||
                            data.errors?.[0] ||
                            t('errors.loginFailed')
                    );
                }
            }
        } catch (err) {
            setError(t('errors.generalError'));
            console.error('Error during login:', err);
        }
    };

    return (
        <>
            {/* Navbar */}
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

            {/* Main Content */}
            <div className={authPageClass}>
                <div className={authRowClass}>
                    {/* Left side - Login Form */}
                    <div className="w-full lg:w-auto flex flex-col items-center">
                        {/* Egridna: a narrow form laid out like most sign-in pages */}
                        <div className="w-full max-w-sm sm:w-96 px-2 py-10">
                            {/* Egridna: until the sign-in options are known,
                                the tabs over a placeholder of the same shape,
                                so nothing moves when the form appears. */}
                            {!mfaStep &&
                                (authMethods === 'loading' ||
                                    (authMethods === 'ready' &&
                                        passwordAuthEnabled)) && <AuthTabs />}
                            {!mfaStep && authMethods === 'loading' && (
                                <div
                                    className="animate-pulse"
                                    aria-busy="true"
                                    data-testid="login-loading"
                                >
                                    <div className="mx-auto mb-3 h-7 w-32 rounded bg-gray-100 dark:bg-gray-900" />
                                    <div className="mx-auto mb-8 h-4 w-56 rounded bg-gray-100 dark:bg-gray-900" />
                                    <div className="mb-2 h-4 w-16 rounded bg-gray-100 dark:bg-gray-900" />
                                    <div className="mb-4 h-11 rounded-lg bg-gray-100 dark:bg-gray-900" />
                                    <div className="mb-2 h-4 w-20 rounded bg-gray-100 dark:bg-gray-900" />
                                    <div className="mb-6 h-11 rounded-lg bg-gray-100 dark:bg-gray-900" />
                                    <div className="h-11 rounded-lg bg-gray-100 dark:bg-gray-900" />
                                </div>
                            )}
                            {(mfaStep || authMethods !== 'loading') && (
                                <div className="mb-8 text-center">
                                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                                        {t('auth.sign_in_title', 'Sign in')}
                                    </h2>
                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                        {t(
                                            'auth.sign_in_subtitle',
                                            'Welcome back. Sign in to continue.'
                                        )}
                                    </p>
                                </div>
                            )}
                            {successMessage && (
                                <div className="mb-4 text-center text-green-600 dark:text-green-400">
                                    {successMessage}
                                </div>
                            )}
                            {error && (
                                <div className="mb-4 text-center text-red-500">
                                    {error}
                                </div>
                            )}
                            {unverifiedEmail && (
                                <div className="mb-4 text-center text-sm">
                                    {resendState === 'sent' ? (
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t(
                                                'auth.verification_resent',
                                                'If that address belongs to an unverified account, a new verification email is on its way.'
                                            )}
                                        </span>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={
                                                    handleResendVerification
                                                }
                                                disabled={
                                                    !!captcha && !captchaToken
                                                }
                                                className="text-blue-500 hover:text-blue-600 disabled:opacity-60"
                                                data-testid="login-resend-verification"
                                            >
                                                {t(
                                                    'auth.resend_verification',
                                                    'Resend verification email'
                                                )}
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}

                            {mfaStep && (
                                <MfaCodeForm
                                    onSuccess={completeSignIn}
                                    onExpired={handleMfaExpired}
                                />
                            )}

                            {!mfaStep && authMethods === 'unavailable' && (
                                <div
                                    className="text-center text-gray-600 dark:text-gray-400"
                                    data-testid="login-unavailable"
                                >
                                    <p className="mb-4">
                                        {t(
                                            'auth.sign_in_unavailable',
                                            'Could not load the sign-in options. Check your connection and try again.'
                                        )}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={loadAuthMethods}
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                        data-testid="login-retry"
                                    >
                                        {t('common.retry', 'Try again')}
                                    </button>
                                </div>
                            )}

                            {!mfaStep && authMethods === 'ready' && (
                                <OIDCProviderButtons
                                    providers={oidcProviders}
                                />
                            )}

                            {!mfaStep &&
                                authMethods === 'ready' &&
                                oidcProviders.length > 0 &&
                                passwordAuthEnabled && (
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

                            {!mfaStep &&
                                authMethods === 'ready' &&
                                passwordAuthEnabled && (
                                    <form onSubmit={handleSubmit}>
                                        <div className="mb-4">
                                            <label
                                                htmlFor="email"
                                                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                                            >
                                                {t(
                                                    'auth.email_or_username',
                                                    'Email or username'
                                                )}
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    id="email"
                                                    autoComplete="username"
                                                    autoCapitalize="none"
                                                    spellCheck={false}
                                                    name="email"
                                                    value={email}
                                                    onChange={(e) => {
                                                        setEmail(
                                                            e.target.value
                                                        );
                                                        if (
                                                            fieldError ===
                                                            'email'
                                                        )
                                                            setFieldError(null);
                                                    }}
                                                    aria-invalid={
                                                        fieldError === 'email'
                                                    }
                                                    aria-describedby={
                                                        fieldError === 'email'
                                                            ? 'login-email-error'
                                                            : undefined
                                                    }
                                                    className={fieldInputClass(
                                                        fieldError === 'email'
                                                    )}
                                                    data-testid="login-email"
                                                    required
                                                />
                                                {fieldError === 'email' && (
                                                    <ExclamationTriangleIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-red-500 pointer-events-none" />
                                                )}
                                            </div>
                                            {fieldError === 'email' && (
                                                <p
                                                    id="login-email-error"
                                                    className="mt-1.5 text-sm text-red-600 dark:text-red-400"
                                                    data-testid="login-email-error"
                                                >
                                                    {email.includes('@')
                                                        ? t(
                                                              'auth.login_email_not_found',
                                                              "The email address you entered isn't connected to an account."
                                                          )
                                                        : t(
                                                              'auth.login_username_not_found',
                                                              "The username you entered isn't connected to an account."
                                                          )}{' '}
                                                    <Link
                                                        to="/register"
                                                        className="font-semibold hover:underline underline-offset-4"
                                                    >
                                                        {t(
                                                            'auth.login_create_account',
                                                            'Create a new account.'
                                                        )}
                                                    </Link>
                                                </p>
                                            )}
                                        </div>
                                        <div className="mb-6">
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label
                                                    htmlFor="password"
                                                    className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                                                >
                                                    {t(
                                                        'auth.password',
                                                        'Password'
                                                    )}
                                                </label>
                                                <Link
                                                    to="/forgot-password"
                                                    className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:underline underline-offset-4"
                                                    data-testid="login-forgot-link"
                                                >
                                                    {t(
                                                        'auth.forgot_password_short',
                                                        'Forgot password?'
                                                    )}
                                                </Link>
                                            </div>
                                            <div className="relative">
                                                <input
                                                    type="password"
                                                    id="password"
                                                    autoComplete="current-password"
                                                    name="password"
                                                    value={password}
                                                    onChange={(e) => {
                                                        setPassword(
                                                            e.target.value
                                                        );
                                                        if (
                                                            fieldError ===
                                                            'password'
                                                        )
                                                            setFieldError(null);
                                                    }}
                                                    aria-invalid={
                                                        fieldError ===
                                                        'password'
                                                    }
                                                    aria-describedby={
                                                        fieldError ===
                                                        'password'
                                                            ? 'login-password-error'
                                                            : undefined
                                                    }
                                                    className={fieldInputClass(
                                                        fieldError ===
                                                            'password'
                                                    )}
                                                    data-testid="login-password"
                                                    required
                                                />
                                                {fieldError === 'password' && (
                                                    <ExclamationTriangleIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-red-500 pointer-events-none" />
                                                )}
                                            </div>
                                            {fieldError === 'password' && (
                                                <p
                                                    id="login-password-error"
                                                    className="mt-1.5 text-sm text-red-600 dark:text-red-400"
                                                    data-testid="login-password-error"
                                                >
                                                    {t(
                                                        'auth.login_wrong_password',
                                                        "The password that you've entered is incorrect."
                                                    )}{' '}
                                                    <Link
                                                        to="/forgot-password"
                                                        className="block mt-0.5 font-semibold hover:underline underline-offset-4"
                                                    >
                                                        {t(
                                                            'auth.forgotten_password',
                                                            'Forgotten password?'
                                                        )}
                                                    </Link>
                                                </p>
                                            )}
                                        </div>
                                        <HoneypotField
                                            value={website}
                                            onChange={setWebsite}
                                        />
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
                                            disabled={
                                                !!captcha && !captchaToken
                                            }
                                            className="w-full h-11 rounded-lg disabled:opacity-60 bg-gray-900 text-white font-medium hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-900 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
                                            data-testid="login-submit"
                                        >
                                            {t(
                                                'auth.sign_in_button',
                                                'Sign in'
                                            )}
                                        </button>
                                    </form>
                                )}

                            {authMethods === 'ready' &&
                                !passwordAuthEnabled &&
                                oidcProviders.length === 0 && (
                                    <div className="text-center text-gray-600 dark:text-gray-400">
                                        {t(
                                            'auth.no_auth_methods',
                                            'No authentication methods available. Please contact your administrator.'
                                        )}
                                    </div>
                                )}

                            {!mfaStep &&
                                authMethods === 'ready' &&
                                registrationEnabled &&
                                passwordAuthEnabled && (
                                    <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
                                        {t(
                                            'auth.no_account',
                                            "Don't have an account?"
                                        )}{' '}
                                        <Link
                                            to="/register"
                                            className="font-medium text-gray-900 dark:text-white hover:underline underline-offset-4"
                                            data-testid="login-sign-up-link"
                                        >
                                            {t('auth.sign_up', 'Sign Up')}
                                        </Link>
                                    </div>
                                )}
                            {!mfaStep &&
                                authMethods === 'ready' &&
                                guestAvailable && (
                                    <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
                                        {t(
                                            'guest.justLooking',
                                            'Just looking?'
                                        )}{' '}
                                        <button
                                            type="button"
                                            onClick={handleTryAsGuest}
                                            disabled={
                                                guestBusy ||
                                                (!!captcha && !captchaToken)
                                            }
                                            title={t(
                                                'guest.tryHint',
                                                'Look around with sample tasks. Nothing to fill in; your data is deleted after 24 hours without use.'
                                            )}
                                            className="font-medium text-gray-900 dark:text-white hover:underline underline-offset-4 disabled:opacity-50"
                                            data-testid="login-try-guest"
                                        >
                                            {guestBusy
                                                ? t('guest.opening', 'Opening…')
                                                : t(
                                                      'guest.tryLink',
                                                      'Try a demo'
                                                  )}
                                        </button>
                                    </p>
                                )}
                        </div>
                    </div>

                    {/* Right side - Graphic */}
                    <div className={authMascotClass}>
                        <Hedgehog mood="idle" className="max-w-xs w-full" />
                    </div>
                </div>
            </div>
        </>
    );
};

export default Login;
