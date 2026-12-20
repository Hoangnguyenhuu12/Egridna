import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckIcon, EllipsisVerticalIcon } from '@heroicons/react/24/outline';

interface ProjectsMenuProps {
    showAll: boolean;
    onShowAllChange: (showAll: boolean) => void;
}

const rowClass =
    'flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700';

/** Egridna: what the Projects page needs now and then, behind one button. */
const ProjectsMenu: React.FC<ProjectsMenuProps> = ({
    showAll,
    onShowAllChange,
}) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const onPointer = (event: MouseEvent) => {
            if (!container.current?.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen]);

    return (
        <div className="relative" ref={container}>
            <button
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-label={t('common.moreActions', 'More actions')}
                title={t('common.moreActions', 'More actions')}
                data-testid="projects-menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
                <EllipsisVerticalIcon className="h-6 w-6" />
            </button>
            {isOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-1 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-600 dark:bg-gray-800"
                >
                    <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={showAll}
                        onClick={() => {
                            onShowAllChange(!showAll);
                            setIsOpen(false);
                        }}
                        className={rowClass}
                    >
                        {t('projects.blankSlateShowAll', 'Show all projects')}
                        {showAll && <CheckIcon className="h-5 w-5 shrink-0" />}
                    </button>
                    <Link
                        to="/projects/completed"
                        role="menuitem"
                        data-testid="projects-history-link"
                        className={rowClass}
                    >
                        {t('projects.finished', 'Finished projects')}
                    </Link>
                </div>
            )}
        </div>
    );
};

export default ProjectsMenu;
