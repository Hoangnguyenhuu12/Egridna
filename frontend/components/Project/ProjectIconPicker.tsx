import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@heroicons/react/24/outline';
import {
    PROJECT_ICONS,
    iconEmoji,
    projectIcon,
    suggestProjectIcons,
} from '../../constants/projectIcons';
import { twemojiClass, twemojiUrl } from '../Shared/Icons/twemoji';
import { Project } from '../../entities/Project';

interface ProjectIconPickerProps {
    project: Project;
    onPick: (icon: string) => void;
    onClose: () => void;
}

/** Egridna: one tap picks the project's picture; what fits it comes first. */
const ProjectIconPicker: React.FC<ProjectIconPickerProps> = ({
    project,
    onPick,
    onClose,
}) => {
    const { t } = useTranslation();
    const current = projectIcon(project);
    const suggested = suggestProjectIcons(
        `${project.name} . ${project.description ?? ''}`
    ).slice(0, 6);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const grid = (files: string[]) => (
        <div className="grid grid-cols-6 gap-1">
            {files.map((file) => (
                <button
                    key={file}
                    type="button"
                    onClick={() => onPick(file)}
                    aria-label={iconEmoji(file)}
                    aria-pressed={file === current}
                    className={`flex aspect-square items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 ${
                        file === current
                            ? 'bg-blue-50 ring-2 ring-inset ring-blue-500 dark:bg-blue-900/30'
                            : ''
                    }`}
                >
                    <img
                        src={twemojiUrl(file)}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className={`h-8 w-8 ${twemojiClass(file)}`}
                    />
                </button>
            ))}
        </div>
    );

    const heading =
        'mb-2 text-sm font-extrabold text-gray-500 dark:text-gray-400';

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="project-icon-title"
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-[min(36rem,100%)] w-full max-w-sm flex-col rounded-2xl bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
                <div className="flex items-center justify-between py-2 pl-5 pr-2">
                    <h3
                        id="project-icon-title"
                        className="text-lg font-extrabold"
                    >
                        {t('project.icon.title', 'Pick an icon')}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close', 'Close')}
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                <div className="space-y-4 overflow-y-auto px-5 pb-5">
                    {suggested.length > 0 && (
                        <section data-testid="project-icon-suggested">
                            <h4 className={heading}>
                                {t('project.icon.suggested', 'Fits this one')}
                            </h4>
                            {grid(suggested)}
                        </section>
                    )}
                    <section>
                        {suggested.length > 0 && (
                            <h4 className={heading}>
                                {t('project.icon.all', 'All')}
                            </h4>
                        )}
                        {grid(PROJECT_ICONS)}
                    </section>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ProjectIconPicker;
