import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Egridna: "Back to sign in" as a clear outlined button, so it does not
// sink into the black page the way a plain blue link did.
export const backToLoginClass =
    'inline-flex w-full h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors';

// Egridna: the signed-out pages hang from a fixed height instead of being
// centred, so the tabs stay put when the page under them gets longer or
// shorter.
export const authPageClass =
    'bg-gray-50 dark:bg-black min-h-screen px-4 pt-[max(4rem,calc(50vh-16rem))] flex items-start justify-center';
export const authRowClass =
    'w-full max-w-7xl flex flex-col lg:flex-row items-center lg:items-start justify-center gap-12 lg:gap-16';
export const authMascotClass = 'hidden lg:flex justify-center mt-24';

// Egridna: the Sign in / Sign up switch at the top of the login and
// register pages, and over the forgotten password form, which belongs to
// signing in.
const AuthTabs: React.FC<{ signIn?: boolean }> = ({ signIn = false }) => {
    const { t } = useTranslation();
    // No shadow class: chunky.css would draw the picked tab as a card, with a
    // second frame on top of the track.
    const tabClass = ({ isActive }: { isActive: boolean }) =>
        `flex-1 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
            isActive
                ? 'bg-white text-gray-900 dark:bg-gray-700 dark:text-white'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
        }`;

    return (
        <div
            className="mb-8 flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
            role="tablist"
            data-testid="auth-tabs"
        >
            <NavLink
                to="/login"
                className={({ isActive }) =>
                    tabClass({ isActive: isActive || signIn })
                }
                role="tab"
                data-testid="auth-tab-sign-in"
            >
                {t('auth.sign_in_title', 'Sign in')}
            </NavLink>
            <NavLink
                to="/register"
                className={tabClass}
                role="tab"
                data-testid="auth-tab-sign-up"
            >
                {t('auth.sign_up', 'Sign Up')}
            </NavLink>
        </div>
    );
};

export default AuthTabs;
