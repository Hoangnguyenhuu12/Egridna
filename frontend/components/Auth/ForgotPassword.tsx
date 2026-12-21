import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getApiPath } from '../../config/paths';
import { getPostHeadersWithCsrf } from '../../utils/authUtils';
import AuthPageShell from './AuthPageShell';
import { backToLoginClass } from './AuthTabs';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import CaptchaWidget from './CaptchaWidget';
import { fetchCaptchaConfig, CaptchaConfig } from '../../utils/captcha';

const ForgotPassword: React.FC = () => {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [captcha, setCaptcha] = useState<CaptchaConfig | null>(null);
    const [captchaToken, setCaptchaToken] = useState<string | null>(null);
    const [captchaReset, setCaptchaReset] = useState(0);

    useEffect(() => {
        fetchCaptchaConfig().then(setCaptcha);
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (captcha && !captchaToken) {
            setError(
                t(
                    'auth.captcha_required',
                    'Please complete the verification and try again.'
                )
            );
            return;
        }
        setSubmitting(true);
        try {
            const response = await fetch(getApiPath('forgot-password'), {
                method: 'POST',
                // A signed-in session (e.g. the admin who sent the invite,
                // in the same browser) makes the server require a CSRF token.
                headers: await getPostHeadersWithCsrf(),
                // Egridna: an email or a username.
                body: JSON.stringify({
                    identifier: email.trim(),
                    ...(captchaToken ? { captcha_token: captchaToken } : {}),
                }),
                credentials: 'include',
            });
            if (response.ok) {
                setSent(true);
            } else {
                setCaptchaReset((k) => k + 1);
                const data = await response.json().catch(() => ({}));
                setError(
                    (data.no_email &&
                        t(
                            'auth.forgot_password_no_email',
                            'This account has no email address, so a reset link cannot be sent. Ask an admin to set a new password, then add an email in Settings.'
                        )) ||
                        data.error ||
                        t(
                            'auth.error_occurred',
                            'An error occurred. Please try again.'
                        )
                );
            }
        } catch (err) {
            setError(
                t('auth.error_occurred', 'An error occurred. Please try again.')
            );
            console.error('Error requesting password reset:', err);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthPageShell
            tabs
            title={t('auth.forgot_password_title', 'Forgot your password?')}
            subtitle={
                sent
                    ? t(
                          'auth.forgot_password_sent',
                          'If an account exists for that email or username, we have sent a link to choose a new password. Check your inbox.'
                      )
                    : t(
                          'auth.forgot_password_intro',
                          'We will email you a link to choose a new one.'
                      )
            }
        >
            {sent ? (
                <div className="text-center" data-testid="forgot-sent">
                    <Link
                        to="/login"
                        className={backToLoginClass}
                        data-testid="forgot-back-to-login"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        {t('auth.back_to_login', 'Back to Login')}
                    </Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit}>
                    {error && (
                        <div
                            className="mb-4 text-center text-red-500"
                            data-testid="forgot-error"
                        >
                            {error}
                        </div>
                    )}
                    <div className="mb-4">
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                            {t('auth.email_or_username', 'Email or username')}
                        </label>
                        <input
                            type="text"
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            id="email"
                            name="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="block w-full h-11 px-3.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent"
                            data-testid="forgot-email"
                            required
                        />
                    </div>
                    {captcha && (
                        <CaptchaWidget
                            siteKey={captcha.site_key}
                            onToken={setCaptchaToken}
                            resetKey={captchaReset}
                        />
                    )}
                    <button
                        type="submit"
                        disabled={submitting || (!!captcha && !captchaToken)}
                        className="w-full h-11 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 transition-colors disabled:opacity-60"
                        data-testid="forgot-submit"
                    >
                        {t('auth.send_reset_link', 'Send reset link')}
                    </button>
                    <div className="mt-4">
                        <Link
                            to="/login"
                            className={backToLoginClass}
                            data-testid="forgot-back-to-login"
                        >
                            <ArrowLeftIcon className="h-4 w-4" />
                            {t('auth.back_to_login', 'Back to Login')}
                        </Link>
                    </div>
                </form>
            )}
        </AuthPageShell>
    );
};

export default ForgotPassword;
