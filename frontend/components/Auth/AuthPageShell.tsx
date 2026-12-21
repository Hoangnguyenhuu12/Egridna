import React, { useEffect, useState } from 'react';
import Hedgehog from '../Shared/Hedgehog';
import { getAssetPath } from '../../config/paths';
import AuthTabs, {
    authMascotClass,
    authPageClass,
    authRowClass,
} from './AuthTabs';

interface AuthPageShellProps {
    title: string;
    // One line under the title, as on the sign-in page.
    subtitle?: string;
    // Puts the Sign in / Sign up tabs on top.
    tabs?: boolean;
    children: React.ReactNode;
}

// The logged-out page frame shared by the login, register, and password
// reset screens: logo bar, centred card, illustration on wide screens.
const AuthPageShell: React.FC<AuthPageShellProps> = ({
    title,
    subtitle,
    tabs = false,
    children,
}) => {
    const [isDarkMode] = useState<boolean>(() => {
        const storedPreference = localStorage.getItem('isDarkMode');
        return storedPreference !== null
            ? storedPreference === 'true'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    return (
        <>
            <nav className="fixed top-0 left-0 right-0 z-50 text-gray-900 dark:text-white">
                <div className="h-16 flex items-center px-4 sm:px-6 lg:px-8">
                    <img
                        src={getAssetPath(
                            isDarkMode
                                ? 'wide-logo-light.svg'
                                : 'wide-logo-dark.svg'
                        )}
                        alt="Egridna"
                        className="h-9 w-auto"
                    />
                </div>
            </nav>

            <div className={authPageClass}>
                <div className={authRowClass}>
                    <div className="w-full lg:w-auto flex flex-col items-center">
                        {/* Egridna: same narrow form as the sign-in page */}
                        <div className="w-full max-w-sm sm:w-96 px-2 py-10">
                            {tabs && <AuthTabs signIn />}
                            <div className="mb-8 text-center">
                                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                                    {title}
                                </h2>
                                {subtitle && (
                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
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
};

export default AuthPageShell;
