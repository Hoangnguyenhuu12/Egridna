import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { getAssetPath } from '../config/paths';
import { Area } from '../entities/Area';
import { Note } from '../entities/Note';
import { Tag } from '../entities/Tag';
import { Person } from '../entities/Person';
import SidebarAreas from './Sidebar/SidebarAreas';
import SidebarFooter from './Sidebar/SidebarFooter';
import SidebarTrialCard from './Billing/SidebarTrialCard';
import SidebarNav from './Sidebar/SidebarNav';
import SidebarNotes from './Sidebar/SidebarNotes';
import SidebarHabits from './Sidebar/SidebarHabits';
import SidebarProjects from './Sidebar/SidebarProjects';
import SidebarTags from './Sidebar/SidebarTags';
import SidebarGoals from './Sidebar/SidebarGoals';
import SidebarViews from './Sidebar/SidebarViews';
import SidebarPeople from './Sidebar/SidebarPeople';
import SidebarBoards from './Sidebar/SidebarBoards';
import SidebarInsights from './Sidebar/SidebarInsights';
import SidebarAdmin from './Sidebar/SidebarAdmin';
import SidebarBookmarks from './Sidebar/SidebarBookmarks';
import SidebarResizeHandle from './Sidebar/SidebarResizeHandle';
import SidebarPanelIcon from './Sidebar/SidebarPanelIcon';
import SidebarRail from './Sidebar/SidebarRail';
import { KeyboardShortcutsConfig } from '../utils/keyboardShortcutsService';
import { useStore } from '../store/useStore';
import {
    HIDDEN_SIDEBAR_SECTIONS,
    isSectionVisible as sectionVisible,
} from '../constants/egridnaHidden';
import type { SidebarVisibleSections } from './Profile/types';
import { sidebarPercentToRem } from '../utils/sidebarWidth';
import type { SidebarSectionId } from '../utils/sidebarLayout';

interface SidebarProps {
    isSidebarOpen: boolean;
    setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
    currentUser: {
        email: string;
        is_admin?: boolean;
        role?: string;
        avatar_image?: string;
    };
    isDarkMode: boolean;
    toggleDarkMode: () => void;
    openTaskModal: () => void;
    openProjectModal: () => void;
    onCreateNote: () => void;
    openAreaModal: (area: Area | null) => void;
    openGoalModal: () => void;
    openTagModal: (tag: Tag | null) => void;
    openPersonModal: (person: Person | null) => void;
    openNewHabit: () => void;
    notes: Note[];
    areas: Area[];
    tags: Tag[];
    keyboardShortcuts?: KeyboardShortcutsConfig | null;
}

// The sidebar sits on the app canvas; the page is a panel beside it.
export const SIDEBAR_CANVAS = 'bg-gray-50 dark:bg-black';

const Sidebar: React.FC<SidebarProps> = ({
    isSidebarOpen,
    setIsSidebarOpen,
    currentUser,
    isDarkMode,
    toggleDarkMode,
    openTaskModal,
    openProjectModal,
    onCreateNote,
    openAreaModal,
    openGoalModal,
    openTagModal,
    openPersonModal,
    openNewHabit,
    notes,
    areas,
    tags,
    keyboardShortcuts,
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const habitsEnabled = useStore(
        (state) => state.userSettingsStore.habitsEnabled
    );
    const visibleSections = useStore(
        (state) => state.userSettingsStore.sidebarVisibleSections
    );
    const widthPercent = useStore(
        (state) => state.userSettingsStore.sidebarWidthPercent
    );

    useEffect(() => {
        document.documentElement.style.setProperty(
            '--sidebar-width',
            `${sidebarPercentToRem(widthPercent)}rem`
        );
    }, [widthPercent]);

    const sectionOrder = useStore(
        (state) => state.userSettingsStore.sidebarSectionOrder
    );
    const isSectionVisible = (key: keyof SidebarVisibleSections) =>
        sectionVisible(visibleSections, key);

    const { t } = useTranslation();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Egridna: the less used sections sit under "More", folded by default,
    // so the sidebar shows fewer items at once. A page inside it opens it.
    const MORE_SECTIONS = ['goals', 'views', 'boards', 'insights'];
    const MORE_PATHS = ['/goals', '/views', '/boards', '/insights'];
    const [isMoreOpen, setIsMoreOpen] = useState(
        () => localStorage.getItem('egridnaSidebarMoreOpen') === 'true'
    );
    const inMore = MORE_PATHS.some((p) => location.pathname.startsWith(p));
    const showMore = isMoreOpen || inMore;
    const toggleMore = () => {
        const next = !isMoreOpen;
        setIsMoreOpen(next);
        localStorage.setItem('egridnaSidebarMoreOpen', String(next));
    };

    const toggleDropdown = () => {
        setIsDropdownOpen(!isDropdownOpen);
    };

    const handleNavClick = (path: string, title: string) => {
        navigate(path, { state: { title } });
        if (window.innerWidth < 1024) {
            setIsSidebarOpen(false);
        }
    };

    const sectionElements: Record<SidebarSectionId, JSX.Element> = {
        favorites: (
            <SidebarBookmarks
                handleNavClick={handleNavClick}
                location={location}
            />
        ),
        projects: (
            <SidebarProjects
                handleNavClick={handleNavClick}
                location={location}
                isDarkMode={isDarkMode}
                openProjectModal={openProjectModal}
            />
        ),
        areas: (
            <SidebarAreas
                handleNavClick={handleNavClick}
                areas={areas}
                location={location}
                isDarkMode={isDarkMode}
                openAreaModal={openAreaModal}
            />
        ),
        goals: (
            <SidebarGoals
                handleNavClick={handleNavClick}
                location={location}
                openGoalModal={openGoalModal}
            />
        ),
        notes: (
            <SidebarNotes
                handleNavClick={handleNavClick}
                onCreateNote={onCreateNote}
                notes={notes}
                location={location}
                isDarkMode={isDarkMode}
            />
        ),
        tags: (
            <SidebarTags
                handleNavClick={handleNavClick}
                location={location}
                isDarkMode={isDarkMode}
                openTagModal={openTagModal}
                tags={tags}
            />
        ),
        people: (
            <SidebarPeople
                handleNavClick={handleNavClick}
                location={location}
                openPersonModal={openPersonModal}
            />
        ),
        habits: (
            <SidebarHabits
                handleNavClick={handleNavClick}
                location={location}
                isDarkMode={isDarkMode}
                openNewHabit={openNewHabit}
            />
        ),
        views: (
            <SidebarViews
                handleNavClick={handleNavClick}
                location={location}
                isDarkMode={isDarkMode}
            />
        ),
        boards: (
            <SidebarBoards
                handleNavClick={handleNavClick}
                location={location}
            />
        ),
        insights: (
            <SidebarInsights
                handleNavClick={handleNavClick}
                location={location}
            />
        ),
    };

    return (
        <div
            className={`egridna-sidebar fixed top-0 left-0 ${isSidebarOpen ? 'w-full sm:w-sidebar' : 'w-0 invisible sm:w-rail sm:visible'} h-screen overflow-hidden ${SIDEBAR_CANVAS} text-gray-900 dark:text-white transition-width duration-300 ease-in-out z-40`}
        >
            {/* Collapsed on tablet and desktop: an icon rail */}
            {!isSidebarOpen && (
                <div className="hidden sm:block h-full">
                    <SidebarRail
                        handleNavClick={handleNavClick}
                        location={location}
                        isDarkMode={isDarkMode}
                        openTaskModal={openTaskModal}
                        onExpand={() => setIsSidebarOpen(true)}
                    />
                </div>
            )}
            {isSidebarOpen && (
                <div className="flex flex-col h-full">
                    <SidebarResizeHandle />
                    <div className="h-16 mt-2 flex-shrink-0 flex items-center justify-between pl-5 pr-3">
                        <Link to="/" className="flex items-center no-underline">
                            <img
                                src={getAssetPath(
                                    isDarkMode
                                        ? 'wide-logo-light.svg'
                                        : 'wide-logo-dark.svg'
                                )}
                                alt="Egridna"
                                className="h-9 w-auto"
                            />
                        </Link>
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(false)}
                            className="p-2 max-sm:h-12 max-sm:w-12 max-sm:flex max-sm:items-center max-sm:justify-center rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-300/50 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            aria-label={t(
                                'ui.collapseSidebar',
                                'Collapse Sidebar'
                            )}
                            data-testid="sidebar-collapse"
                        >
                            <SidebarPanelIcon className="h-6 w-6" />
                        </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto px-2.5 pt-3 pb-4">
                        {/* Sidebar Contents */}
                        <div className="mb-1">
                            <SidebarNav
                                handleNavClick={handleNavClick}
                                location={location}
                                isDarkMode={isDarkMode}
                                openTaskModal={openTaskModal}
                            />
                        </div>
                        {(() => {
                            const shown = sectionOrder.filter((id) => {
                                if (!isSectionVisible(id as SidebarSectionId))
                                    return false;
                                if (id === 'habits' && !habitsEnabled)
                                    return false;
                                // Egridna: no People (one person) or Tags
                                // (work is split by project) section.
                                return !HIDDEN_SIDEBAR_SECTIONS.includes(id);
                            });
                            const render = (id: string) => (
                                <div key={id} className="mb-1">
                                    {sectionElements[id as SidebarSectionId]}
                                </div>
                            );
                            const main = shown.filter(
                                (id) => !MORE_SECTIONS.includes(id)
                            );
                            const more = shown.filter((id) =>
                                MORE_SECTIONS.includes(id)
                            );
                            return (
                                <>
                                    {main.map(render)}
                                    {more.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={toggleMore}
                                            aria-expanded={showMore}
                                            className="mt-1 mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 min-h-[52px] text-[15px] font-extrabold uppercase tracking-[0.03em] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                                            data-testid="sidebar-more"
                                        >
                                            <ChevronRightIcon
                                                className="mx-1.5 h-4 w-4 transition-transform duration-150"
                                                style={{
                                                    transform: showMore
                                                        ? 'rotate(90deg)'
                                                        : 'none',
                                                }}
                                            />
                                            {showMore
                                                ? t('sidebar.less', 'Less')
                                                : t('sidebar.more', 'More')}
                                        </button>
                                    )}
                                    {showMore && more.map(render)}
                                </>
                            );
                        })()}
                        <div className="mb-1">
                            <SidebarAdmin
                                handleNavClick={handleNavClick}
                                location={location}
                                currentUser={currentUser}
                            />
                        </div>
                    </div>

                    <SidebarTrialCard />
                    <SidebarFooter
                        currentUser={currentUser}
                        isDarkMode={isDarkMode}
                        toggleDarkMode={toggleDarkMode}
                        isSidebarOpen={isSidebarOpen}
                        setIsSidebarOpen={setIsSidebarOpen}
                        isDropdownOpen={isDropdownOpen}
                        toggleDropdown={toggleDropdown}
                        openTaskModal={openTaskModal}
                        openProjectModal={openProjectModal}
                        onCreateNote={onCreateNote}
                        openAreaModal={openAreaModal}
                        openTagModal={openTagModal}
                        keyboardShortcuts={keyboardShortcuts}
                    />
                </div>
            )}
        </div>
    );
};

export default Sidebar;
