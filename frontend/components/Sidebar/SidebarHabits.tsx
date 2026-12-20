import React from 'react';
import { Location } from 'react-router-dom';
import { FireIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';

interface SidebarHabitsProps {
    handleNavClick: (path: string, title: string, icon: JSX.Element) => void;
    location: Location;
    isDarkMode: boolean;
    openNewHabit: () => void;
}

const SidebarHabits: React.FC<SidebarHabitsProps> = ({
    handleNavClick,
    location,
}) => {
    const { t } = useTranslation();
    const isActiveHabit = (path: string) => {
        return location.pathname.startsWith(path)
            ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
            : 'text-gray-600 dark:text-gray-300';
    };

    return (
        <>
            <ul className="flex flex-col">
                <li
                    className={`group flex items-center rounded-xl px-3 py-2 min-h-[52px] text-[15px] tracking-[0.03em] font-extrabold uppercase cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white ${isActiveHabit(
                        '/habits'
                    )}`}
                    onClick={() =>
                        handleNavClick(
                            '/habits',
                            'Habits',
                            <FireIcon className="h-5 w-5 mr-2" />
                        )
                    }
                >
                    <FireIcon className="h-7 w-7 mr-3 shrink-0" />
                    {t('sidebar.habits', 'Habits')}
                </li>
            </ul>
        </>
    );
};

export default SidebarHabits;
