import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { getApiPath } from '../config/paths';
import { getFeatureFlags } from '../utils/featureFlags';
import Hedgehog from './Shared/Hedgehog';
import { SURFACE } from '../constants/colorPalette';

interface AboutProps {
    isDarkMode?: boolean;
}

const About: React.FC<AboutProps> = ({ isDarkMode = false }) => {
    const { t } = useTranslation();
    const [version, setVersion] = useState<string>('0.3');
    // The page is about the open source project and its donations, which
    // is not what a hosted account is paying for, so hosted sends it home.
    const [hosted, setHosted] = useState(false);

    useEffect(() => {
        getFeatureFlags().then((flags) => setHosted(flags.hosted));
    }, []);

    useEffect(() => {
        // Fetch version from the deployed app
        fetch(getApiPath('version'))
            .then((response) => response.json())
            .then((data) => {
                if (data.version) {
                    setVersion(data.version);
                }
            })
            .catch((error) => {
                console.error('Error fetching version:', error);
                // Keep default version if fetch fails
            });
    }, []);

    if (hosted) return <Navigate to="/today" replace />;

    return (
        <div className="mx-auto w-full max-w-page-pad px-4 pb-8 pt-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex min-h-11 items-center">
                <h2 className="text-2xl font-light">
                    {t('about.title', 'About')}
                </h2>
            </div>

            <div className="max-w-xl mx-auto text-center">
                <img
                    src={
                        isDarkMode
                            ? '/wide-logo-light.svg'
                            : '/wide-logo-dark.svg'
                    }
                    alt="Egridna"
                    className="h-16 w-auto mx-auto mb-4"
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
                    {t('about.version', 'Version')} {version}
                </p>

                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-10">
                    {t(
                        'about.egridnaDescription',
                        'Plan your tasks and habits, earn coins when you finish them, and spend the coins on rewards you set for yourself.'
                    )}
                </p>

                <section
                    className={`${SURFACE.card} mb-10 flex flex-col items-center rounded-xl p-6`}
                >
                    <Hedgehog className="h-40 w-40" />
                    <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-gray-100">
                        {t('egridna.spike.aboutTitle', 'Meet Spike')}
                    </h3>
                    <p className="mt-1 text-gray-700 dark:text-gray-300 leading-relaxed">
                        {t(
                            'egridna.spike.about',
                            'Spike is the Egridna hedgehog. He puts on his glasses when you start, shows off a coin when you reach your daily goal, and goes to sleep once your gift is open. After that, you can rest too.'
                        )}
                    </p>
                    <Link
                        to="/welcome?replay"
                        className="mt-4 inline-flex min-h-11 items-center bg-blue-600 px-5 text-base text-white"
                    >
                        {t('egridna.welcome.again', 'See the guide again')}
                    </Link>
                </section>

                <div className="border-t border-gray-200 dark:border-gray-800 pt-6 text-sm text-gray-500 dark:text-gray-400 space-y-2">
                    <p>
                        {t('about.madeBy', 'Made by')}{' '}
                        <span className="font-medium text-gray-900 dark:text-white">
                            Huu Hoang
                        </span>
                    </p>
                    <p>
                        {t('about.basedOn', 'Egridna is built on')}{' '}
                        <a
                            href="https://github.com/chrisvel/tududi"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-gray-900 dark:text-white underline underline-offset-2"
                        >
                            tududi
                        </a>{' '}
                        {t(
                            'about.basedOnAuthor',
                            'by Chris Veleris (MIT license).'
                        )}
                    </p>
                    <p>
                        {t('egridna.iconsFrom', 'Icons:')}{' '}
                        <a
                            href="https://github.com/jdecked/twemoji"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-gray-900 dark:text-white underline underline-offset-2"
                        >
                            Twemoji
                        </a>{' '}
                        (
                        <a
                            href="https://creativecommons.org/licenses/by/4.0/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2"
                        >
                            CC-BY 4.0
                        </a>
                        )
                    </p>
                    <p>
                        <a
                            href="https://github.com/Hoangnguyenhuu12/Egridna"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-gray-900 dark:text-white underline underline-offset-2"
                        >
                            {t('about.viewOnGitHub', 'View on GitHub')}
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default About;
