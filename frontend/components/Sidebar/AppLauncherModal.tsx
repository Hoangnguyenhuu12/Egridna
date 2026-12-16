import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
    Bars3BottomLeftIcon,
    BookOpenIcon,
    CalendarDaysIcon,
    CalendarIcon,
    ChartBarIcon,
    ClockIcon,
    FireIcon,
    FlagIcon,
    GiftIcon,
    FolderIcon,
    InboxIcon,
    LightBulbIcon,
    ListBulletIcon,
    QueueListIcon,
    RectangleGroupIcon,
    RectangleStackIcon,
    Squares2X2Icon,
    TagIcon,
    ViewColumnsIcon,
} from '@heroicons/react/24/solid';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useStore } from '../../store/useStore';

interface AppLauncherModalProps {
    isOpen: boolean;
    isAdmin?: boolean;
    onClose: () => void;
    onSelect: (path: string, title: string) => void;
}

interface LauncherEntry {
    id: string;
    path: string;
    title: string;
    Icon: React.ComponentType<{ className?: string }>;
    group: 'links' | 'sections' | 'bottom';
    orderKey: string;
}

const AppLauncherModal: React.FC<AppLauncherModalProps> = ({
    isOpen,
    onClose,
    onSelect,
}) => {
    const { t } = useTranslation();
    const firstTileRef = useRef<HTMLButtonElement>(null);
    const calendarEnabled = useStore(
        (state) => state.userSettingsStore.calendarEnabled
    );
    const habitsEnabled = useStore(
        (state) => state.userSettingsStore.habitsEnabled
    );
    const eisenhowerEnabled = useStore(
        (state) => state.userSettingsStore.eisenhowerEnabled
    );
    const kanbanEnabled = useStore(
        (state) => state.userSettingsStore.kanbanEnabled
    );
    const templatesEnabled = useStore(
        (state) => state.userSettingsStore.templatesEnabled
    );

    const linkOrder = useStore(
        (state) => state.userSettingsStore.sidebarLinkOrder
    );
    const sectionOrder = useStore(
        (state) => state.userSettingsStore.sidebarSectionOrder
    );

    const groups = useMemo(() => {
        // Egridna: one person, so no Assigned to me, Everyone, People or
        // Access tiles; every tile shares one black and white gradient.
        const all: Array<LauncherEntry | false> = [
            {
                id: 'inbox',
                group: 'links',
                orderKey: 'inbox',
                path: '/inbox',
                title: t('sidebar.inbox', 'Inbox'),
                Icon: InboxIcon,
            },
            {
                id: 'today',
                group: 'links',
                orderKey: 'today',
                path: '/today',
                title: t('sidebar.today', 'Today'),
                Icon: CalendarDaysIcon,
            },
            {
                id: 'upcoming',
                group: 'links',
                orderKey: 'upcomingTasks',
                path: '/upcoming?status=active',
                title: t('sidebar.upcoming', 'Upcoming'),
                Icon: ClockIcon,
            },
            calendarEnabled && {
                id: 'calendar',
                group: 'links',
                orderKey: 'calendar',
                path: '/calendar',
                title: t('sidebar.calendar', 'Calendar'),
                Icon: CalendarIcon,
            },
            {
                id: 'tasks',
                group: 'links',
                orderKey: 'allTasks',
                path: '/tasks?status=active',
                title: t('sidebar.allTasks', 'All Tasks'),
                Icon: ListBulletIcon,
            },
            {
                id: 'roadmap',
                group: 'links',
                orderKey: 'roadmap',
                path: '/roadmap',
                title: t('sidebar.roadmap', 'Roadmap'),
                Icon: Bars3BottomLeftIcon,
            },
            {
                id: 'projects',
                group: 'sections',
                orderKey: 'projects',
                path: '/projects',
                title: t('sidebar.projects', 'Projects'),
                Icon: FolderIcon,
            },
            {
                id: 'areas',
                group: 'sections',
                orderKey: 'areas',
                path: '/areas',
                title: t('sidebar.areas', 'Areas'),
                Icon: Squares2X2Icon,
            },
            {
                id: 'goals',
                group: 'sections',
                orderKey: 'goals',
                path: '/goals',
                title: t('sidebar.goals', 'Goals'),
                Icon: FlagIcon,
            },
            {
                id: 'notes',
                group: 'sections',
                orderKey: 'notes',
                path: '/notes',
                title: t('sidebar.notes', 'Notes'),
                Icon: BookOpenIcon,
            },
            {
                id: 'tags',
                group: 'sections',
                orderKey: 'tags',
                path: '/tags',
                title: t('sidebar.tags', 'Tags'),
                Icon: TagIcon,
            },
            habitsEnabled && {
                id: 'habits',
                group: 'sections',
                orderKey: 'habits',
                path: '/habits',
                title: t('sidebar.habits', 'Habits'),
                Icon: FireIcon,
            },
            {
                id: 'views',
                group: 'sections',
                orderKey: 'views',
                path: '/views',
                title: t('sidebar.views', 'Views'),
                Icon: QueueListIcon,
            },
            eisenhowerEnabled && {
                id: 'eisenhower',
                group: 'sections',
                orderKey: 'boards',
                path: '/boards/eisenhower',
                title: t('sidebar.eisenhower', 'Eisenhower Matrix'),
                Icon: RectangleGroupIcon,
            },
            kanbanEnabled && {
                id: 'kanban',
                group: 'sections',
                orderKey: 'boards',
                path: '/boards/kanban',
                title: t('sidebar.kanban', 'Kanban Board'),
                Icon: ViewColumnsIcon,
            },
            {
                id: 'productivity',
                group: 'sections',
                orderKey: 'insights',
                path: '/insights/productivity',
                title: t(
                    'sidebar.productivityAssistant',
                    'Productivity Assistant'
                ),
                Icon: LightBulbIcon,
            },
            {
                id: 'reports',
                group: 'sections',
                orderKey: 'insights',
                path: '/insights/reports',
                title: t('sidebar.reports', 'Reports'),
                Icon: ChartBarIcon,
            },
            {
                id: 'rewards',
                group: 'bottom',
                orderKey: 'rewards',
                path: '/rewards',
                title: t('rewards.title', 'Rewards'),
                Icon: GiftIcon,
            },
            templatesEnabled && {
                id: 'templates',
                group: 'bottom',
                orderKey: 'templates',
                path: '/templates',
                title: t('navigation.templates', 'Templates'),
                Icon: RectangleStackIcon,
            },
        ];
        const entries = all.filter(
            (entry): entry is LauncherEntry => entry !== false
        );
        const inOrder = (group: LauncherEntry['group'], order: string[]) =>
            entries
                .filter((entry) => entry.group === group)
                .sort(
                    (a, b) =>
                        order.indexOf(a.orderKey) - order.indexOf(b.orderKey)
                );
        return [
            inOrder('links', linkOrder),
            inOrder('sections', sectionOrder),
            entries.filter((entry) => entry.group === 'bottom'),
        ].filter((group) => group.length > 0);
    }, [
        t,
        calendarEnabled,
        habitsEnabled,
        eisenhowerEnabled,
        kanbanEnabled,
        templatesEnabled,
        linkOrder,
        sectionOrder,
    ]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        firstTileRef.current?.focus();
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={onClose}
            data-testid="app-launcher-backdrop"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="app-launcher-title"
                className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto p-8"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-8">
                    <h2
                        id="app-launcher-title"
                        className="text-xl font-semibold text-gray-900 dark:text-white"
                    >
                        {t('sidebar.allEntities', 'All entities')}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        aria-label={t('common.close', 'Close')}
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex flex-col gap-10">
                    {groups.map((group, groupIndex) => (
                        <ul
                            key={group[0].group}
                            data-testid={`app-launcher-group-${group[0].group}`}
                            className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-x-3 gap-y-7"
                        >
                            {group.map(
                                (
                                    { id, path, title, Icon },
                                    index
                                ) => (
                                    <li key={id}>
                                        <button
                                            type="button"
                                            ref={
                                                groupIndex === 0 && index === 0
                                                    ? firstTileRef
                                                    : undefined
                                            }
                                            onClick={() =>
                                                onSelect(path, title)
                                            }
                                            data-testid={`app-launcher-${id}`}
                                            className="group w-full flex flex-col items-center gap-2 rounded-xl p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                        >
                                            <span
                                                className="flex items-center justify-center h-16 w-16 rounded-[22px] bg-gradient-to-br from-gray-500 to-gray-950 dark:from-gray-600 dark:to-black text-white shadow-md ring-1 ring-inset ring-white/20 transition duration-150 group-hover:scale-105 group-hover:shadow-lg group-active:scale-95"
                                            >
                                                <Icon className="h-8 w-8 drop-shadow-sm" />
                                            </span>
                                            <span className="text-[13px] font-medium text-center text-gray-700 dark:text-gray-200 leading-tight line-clamp-2">
                                                {title}
                                            </span>
                                        </button>
                                    </li>
                                )
                            )}
                        </ul>
                    ))}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AppLauncherModal;
