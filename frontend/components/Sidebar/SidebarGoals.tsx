import React, { useEffect } from 'react';
import { Location } from 'react-router-dom';
import {
    FlagIcon,
    ChevronRightIcon,
    PlusIcon,
} from '@heroicons/react/24/outline';
import { Goal } from '../../entities/Goal';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../store/useStore';
import { createGoalUrl } from '../../utils/slugUtils';
import { useCan } from '../../hooks/useCan';
import { useSidebarSectionExpanded } from '../../hooks/useSidebarSectionExpanded';

interface SidebarGoalsProps {
    handleNavClick: (path: string, title: string, icon: JSX.Element) => void;
    location: Location;
    openGoalModal: () => void;
}

const SidebarGoals: React.FC<SidebarGoalsProps> = ({
    handleNavClick,
    location,
    openGoalModal,
}) => {
    const { t } = useTranslation();
    const canCreateGoals = useCan('create_projects');
    const [isExpanded, setIsExpanded] = useSidebarSectionExpanded('goals');

    const goals = useStore((state: any) => state.goalsStore.goals);
    const hasLoaded = useStore((state: any) => state.goalsStore.hasLoaded);
    const loadGoals = useStore((state: any) => state.goalsStore.loadGoals);

    useEffect(() => {
        if (!hasLoaded) loadGoals();
    }, [hasLoaded, loadGoals]);

    const isActive = (path: string) => location.pathname === path;

    const itemClass = (path: string) =>
        `group flex justify-between items-center rounded-xl pl-[52px] pr-3 py-2 min-h-[44px] text-[15px] cursor-pointer text-gray-500 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 ${
            isActive(path) ? 'bg-gray-100 dark:bg-gray-800' : ''
        }`;

    const activeGoals = goals.filter((g: Goal) => g.status === 'active');

    useEffect(() => {
        if (
            activeGoals.some((g: Goal) => {
                const path = g.uid
                    ? createGoalUrl({ uid: g.uid, title: g.title })
                    : '/goals';
                return path === location.pathname;
            })
        ) {
            setIsExpanded(true);
        }
    }, [location.pathname, activeGoals.length]);

    return (
        <div className="flex flex-col">
            <div
                className={`group flex justify-between items-center px-3 py-2 min-h-[52px] rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 ${
                    location.pathname === '/goals'
                        ? 'bg-gray-100 dark:bg-white/5'
                        : ''
                }`}
                onClick={() => {
                    if (activeGoals.length > 0) setIsExpanded((v) => !v);
                }}
            >
                <span
                    className={`flex items-center gap-3 text-[15px] tracking-[0.03em] font-extrabold uppercase cursor-pointer hover:text-black dark:hover:text-white ${
                        location.pathname === '/goals'
                            ? 'text-black dark:text-white'
                            : 'text-gray-600 dark:text-gray-300'
                    }`}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleNavClick(
                            '/goals',
                            t('sidebar.goals', 'Goals'),
                            <FlagIcon className="h-4 w-4 mr-2" />
                        );
                    }}
                >
                    <FlagIcon className="h-7 w-7 shrink-0" />
                    {t('sidebar.goals', 'Goals')}
                </span>
                <div className="flex items-center gap-1">
                    {canCreateGoals && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                openGoalModal();
                            }}
                            className="-my-2 flex h-11 w-11 items-center justify-center rounded-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity text-gray-400 dark:text-gray-500 hover:text-black dark:hover:text-white focus:outline-none"
                            aria-label={t('goals.addGoal', 'Add Goal')}
                            title={t('goals.addGoal', 'Add Goal')}
                        >
                            <PlusIcon className="h-5 w-5" />
                        </button>
                    )}
                    {activeGoals.length > 0 && (
                        <>
                            <span className="text-[14px] font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                                {activeGoals.length}
                            </span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsExpanded((v) => !v);
                                }}
                                aria-expanded={isExpanded}
                                className="-my-2 -mr-3 flex h-11 w-11 items-center justify-center text-gray-400 dark:text-gray-500 hover:text-black dark:hover:text-white focus:outline-none"
                            >
                                <ChevronRightIcon
                                    className="h-4 w-4 transition-transform duration-150"
                                    style={{
                                        transform: isExpanded
                                            ? 'rotate(90deg)'
                                            : 'none',
                                    }}
                                />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {isExpanded && (
                <div className="max-h-[336px] overflow-y-auto flex flex-col gap-0.5 mb-1.5">
                    {activeGoals.map((goal: Goal) => {
                        const goalPath = goal.uid
                            ? createGoalUrl({
                                  uid: goal.uid,
                                  title: goal.title,
                              })
                            : '/goals';
                        return (
                            <div
                                key={goal.uid ?? goal.id}
                                className={itemClass(goalPath)}
                                onClick={() =>
                                    handleNavClick(
                                        goalPath,
                                        goal.title,
                                        <FlagIcon className="h-4 w-4 mr-2" />
                                    )
                                }
                            >
                                <span className="truncate min-w-0">
                                    {goal.title}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default SidebarGoals;
