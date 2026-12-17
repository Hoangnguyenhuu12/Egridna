import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    SunIcon,
    MoonIcon,
    SparklesIcon,
    BugAntIcon,
} from '@heroicons/react/24/outline';
import TelegramIcon from '../Shared/Icons/TelegramIcon';
import AppsGridIcon from '../Shared/Icons/AppsGridIcon';
import LanguageToggle from '../Shared/LanguageToggle';
import AppLauncherModal from './AppLauncherModal';
import FeedbackModal from '../Feedback/FeedbackModal';
import AIChatPanel from '../AI/AIChatPanel';
import { useTranslation } from 'react-i18next';
import { canOpenAccess } from '../../entities/Role';
import { Area } from '../../entities/Area';
import { useTelegramStatus } from '../../contexts/TelegramStatusContext';
import { getApiPath } from '../../config/paths';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import {
    KeyboardShortcutsConfig,
    getDefaultShortcuts,
} from '../../utils/keyboardShortcutsService';

interface SidebarFooterProps {
    currentUser: {
        email: string;
        is_admin?: boolean;
        role?: string;
        avatar_image?: string;
        is_guest?: boolean; // Egridna: guests get no feedback button
    };
    isDarkMode: boolean;
    toggleDarkMode: () => void;
    isSidebarOpen: boolean;
    setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
    isDropdownOpen: boolean;
    toggleDropdown: () => void;
    openTaskModal: () => void;
    openProjectModal: () => void;
    onCreateNote: () => void;
    openAreaModal: (area: Area | null) => void;
    openTagModal: (tag: any | null) => void;
    keyboardShortcuts?: KeyboardShortcutsConfig | null;
}

const SidebarFooter: React.FC<SidebarFooterProps> = ({
    currentUser,
    isDarkMode,
    toggleDarkMode,
    setIsSidebarOpen,
    openTaskModal,
    openProjectModal,
    onCreateNote,
    openAreaModal,
    openTagModal,
    keyboardShortcuts,
}) => {
    const { t } = useTranslation();
    // Egridna: the "+" create menu became the AI chat button; the create
    // keyboard shortcuts below still work.
    const [isAIChatOpen, setIsAIChatOpen] = useState(false);
    const [isLauncherOpen, setIsLauncherOpen] = useState(false);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const { status: telegramStatus } = useTelegramStatus();
    const [version, setVersion] = useState<string>('');
    const navigate = useNavigate();

    // Get shortcuts config, using defaults if not provided
    const shortcuts = useMemo(() => {
        return keyboardShortcuts?.shortcuts || getDefaultShortcuts();
    }, [keyboardShortcuts]);

    const shortcutsEnabled = keyboardShortcuts?.enabled ?? true;

    // Fetch version from API
    useEffect(() => {
        fetch(getApiPath('version'))
            .then((response) => response.json())
            .then((data) => {
                if (data.version) {
                    setVersion(data.version);
                }
            })
            .catch((error) => {
                console.error('Error fetching version:', error);
            });
    }, []);

    const handleDropdownSelect = (type: string) => {
        switch (type) {
            case 'Inbox':
                navigate('/inbox');
                if (window.innerWidth < 1024) {
                    setIsSidebarOpen(false);
                }
                break;
            case 'Task':
                openTaskModal();
                break;
            case 'Project':
                openProjectModal();
                break;
            case 'Note':
                onCreateNote();
                break;
            case 'Area':
                openAreaModal(null);
                break;
            case 'Tag':
                openTagModal(null);
                break;
            default:
                break;
        }
    };

    const handleLauncherSelect = (path: string, title: string) => {
        navigate(path, { state: { title } });
        setIsLauncherOpen(false);
        if (window.innerWidth < 1024) {
            setIsSidebarOpen(false);
        }
    };

    // Use the keyboard shortcuts hook
    useKeyboardShortcuts(
        shortcuts,
        {
            inbox: () => handleDropdownSelect('Inbox'),
            task: () => handleDropdownSelect('Task'),
            project: () => handleDropdownSelect('Project'),
            note: () => handleDropdownSelect('Note'),
            area: () => handleDropdownSelect('Area'),
            tag: () => handleDropdownSelect('Tag'),
        },
        shortcutsEnabled
    );

    return (
        <div className="flex-shrink-0">
            {/* Egridna: the version number is the tududi base version, so it
                is shown on the About page only, not here. It still goes
                with feedback reports. */}
            <div className="pt-[10px]" />

            {/* Toolbar row: AI chat, all entities | dark mode */}
            <div className="border-t border-gray-100 dark:border-white/10 px-[14px] py-[10px] flex items-center justify-between">
                {/* AI chat + all entities launcher */}
                <div className="relative flex items-center gap-1.5 max-sm:gap-3">
                    <button
                        onClick={() => setIsAIChatOpen(true)}
                        className="flex items-center justify-center w-7 h-7 max-sm:w-11 max-sm:h-11 max-sm:[&>svg]:h-6 max-sm:[&>svg]:w-6 rounded-[5px] focus:outline-none text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-300 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors duration-150"
                        aria-label={t('aiChat.open', 'Chat with AI')}
                        title={t('aiChat.open', 'Chat with AI')}
                        data-testid="ai-chat-button"
                    >
                        <SparklesIcon className="h-4 w-4" />
                    </button>

                    <button
                        onClick={() => setIsLauncherOpen(true)}
                        className="flex items-center justify-center w-7 h-7 max-sm:w-11 max-sm:h-11 max-sm:[&>svg]:h-6 max-sm:[&>svg]:w-6 rounded-[5px] focus:outline-none text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors duration-150"
                        aria-label={t('sidebar.allEntities', 'All entities')}
                        title={t('sidebar.allEntities', 'All entities')}
                        data-testid="app-launcher-button"
                    >
                        <AppsGridIcon className="h-4 w-4" />
                    </button>
                </div>

                {/* Right side: telegram + feedback + dark mode */}
                <div className="flex items-center gap-1.5 max-sm:gap-3">
                    {telegramStatus !== 'none' && (
                        <div
                            className="flex items-center justify-center"
                            title={
                                telegramStatus === 'healthy'
                                    ? t(
                                          'sidebar.telegramConnected',
                                          'Telegram connected'
                                      )
                                    : t(
                                          'sidebar.telegramProblem',
                                          'Telegram connection problem'
                                      )
                            }
                        >
                            <TelegramIcon
                                className={`h-4 w-4 ${telegramStatus === 'healthy' ? 'text-green-500' : 'text-red-500'}`}
                            />
                        </div>
                    )}
                    {!currentUser?.is_guest && (
                        <button
                            onClick={() => setIsFeedbackOpen(true)}
                            className="flex items-center justify-center w-7 h-7 max-sm:w-11 max-sm:h-11 max-sm:[&>svg]:h-6 max-sm:[&>svg]:w-6 rounded-[5px] focus:outline-none text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors duration-150"
                            aria-label={t('feedback.title', 'Send feedback')}
                            title={t('feedback.title', 'Send feedback')}
                            data-testid="feedback-button"
                        >
                            <BugAntIcon className="h-4 w-4" />
                        </button>
                    )}
                    <LanguageToggle className="flex items-center justify-center w-7 h-7 max-sm:w-11 max-sm:h-11 max-sm:[&>svg]:h-6 max-sm:[&>svg]:w-6 rounded-[5px] focus:outline-none text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors duration-150" />
                    <button
                        onClick={toggleDarkMode}
                        className="flex items-center justify-center w-7 h-7 max-sm:w-11 max-sm:h-11 max-sm:[&>svg]:h-6 max-sm:[&>svg]:w-6 rounded-[5px] focus:outline-none text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors duration-150"
                        aria-label={t('sidebar.toggleDarkMode')}
                        title={t('sidebar.toggleDarkMode')}
                    >
                        {isDarkMode ? (
                            <SunIcon className="h-4 w-4" />
                        ) : (
                            <MoonIcon className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </div>

            <AppLauncherModal
                isOpen={isLauncherOpen}
                isAdmin={canOpenAccess(currentUser)}
                onClose={() => setIsLauncherOpen(false)}
                onSelect={handleLauncherSelect}
            />

            {isAIChatOpen && (
                <AIChatPanel onClose={() => setIsAIChatOpen(false)} />
            )}

            {isFeedbackOpen && (
                <FeedbackModal
                    onClose={() => setIsFeedbackOpen(false)}
                    appVersion={version || undefined}
                />
            )}
        </div>
    );
};

export default SidebarFooter;
