import React from 'react';
import i18n from 'i18next';
import RollingHedgehog from './RollingHedgehog';

interface LoadingScreenProps {
    fullScreen?: boolean;
}

// Inside the app layout it must fill its container, not the viewport, or it
// spills past the sidebar and navbar.
const LoadingScreen: React.FC<LoadingScreenProps> = ({
    fullScreen = false,
}) => (
    <div
        role="status"
        className={
            fullScreen
                ? 'flex h-screen w-full flex-col items-center justify-center gap-3 bg-gray-50 dark:bg-black'
                : 'flex min-h-[50vh] w-full flex-col items-center justify-center gap-3 py-16'
        }
    >
        <RollingHedgehog />
        <div className="text-lg text-gray-700 dark:text-gray-200">
            {fullScreen
                ? i18n.t(
                      'common.appLoading',
                      'Loading application... Please wait.'
                  )
                : i18n.t('common.loading', 'Loading...')}
        </div>
    </div>
);

export default LoadingScreen;
