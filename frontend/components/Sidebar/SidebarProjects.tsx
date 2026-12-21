import React, { useEffect } from 'react';
import { Location } from 'react-router-dom';
import {
    FolderIcon,
    ChevronRightIcon,
    PlusIcon,
} from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../store/useStore';
import { useCan } from '../../hooks/useCan';
import { Project } from '../../entities/Project';
import { useSidebarSectionExpanded } from '../../hooks/useSidebarSectionExpanded';
import ProjectIcon from '../Project/ProjectIcon';

interface SidebarProjectsProps {
    handleNavClick: (path: string, title: string, icon: JSX.Element) => void;
    location: Location;
    isDarkMode: boolean;
    openProjectModal: () => void;
}

const getProjectPath = (project: Project) => {
    const slug = project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `/project/${project.uid}-${slug}`;
};

const SidebarProjects: React.FC<SidebarProjectsProps> = ({
    handleNavClick,
    location,
    openProjectModal,
}) => {
    const { t } = useTranslation();
    const canCreateProjects = useCan('create_projects');
    const [isExpanded, setIsExpanded] = useSidebarSectionExpanded('projects');

    const projects = useStore((state) => state.projectsStore.projects);
    const hasLoaded = useStore((state) => state.projectsStore.hasLoaded);
    const loadProjects = useStore((state) => state.projectsStore.loadProjects);

    useEffect(() => {
        if (!hasLoaded) {
            loadProjects();
        }
    }, [hasLoaded, loadProjects]);

    const activeProjects = projects.filter(
        (p) => p.status !== 'done' && p.status !== 'cancelled'
    );

    useEffect(() => {
        if (
            activeProjects.some((p) => getProjectPath(p) === location.pathname)
        ) {
            setIsExpanded(true);
        }
    }, [location.pathname, activeProjects.length]);

    const isActive = (path: string) => location.pathname === path;

    const itemClass = (path: string) =>
        `group flex items-center gap-2.5 rounded-xl pl-[42px] pr-3 py-2 min-h-[44px] text-[15px] cursor-pointer text-gray-500 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 ${
            isActive(path) ? 'bg-gray-100 dark:bg-gray-800' : ''
        }`;

    const navigate = (project: Project) =>
        handleNavClick(
            getProjectPath(project),
            project.name,
            <FolderIcon className="h-4 w-4 mr-2" />
        );

    return (
        <ul className="flex flex-col">
            <li
                className={`group flex justify-between items-center px-3 py-2 min-h-[52px] rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 ${
                    location.pathname === '/projects'
                        ? 'bg-gray-100 dark:bg-white/5'
                        : ''
                }`}
                onClick={() => {
                    if (activeProjects.length > 0) setIsExpanded((v) => !v);
                }}
            >
                <span
                    className={`flex items-center gap-3 text-[15px] tracking-[0.03em] font-extrabold uppercase cursor-pointer hover:text-black dark:hover:text-white ${
                        location.pathname === '/projects'
                            ? 'text-black dark:text-white'
                            : 'text-gray-600 dark:text-gray-300'
                    }`}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleNavClick(
                            '/projects',
                            t('sidebar.projects'),
                            <FolderIcon className="h-4 w-4 mr-2" />
                        );
                    }}
                >
                    <FolderIcon className="h-7 w-7 shrink-0" />
                    {t('sidebar.projects')}
                </span>
                <div className="flex items-center gap-1">
                    {canCreateProjects && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                openProjectModal();
                            }}
                            className="-my-2 flex h-11 w-11 items-center justify-center rounded-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity text-gray-400 dark:text-gray-500 hover:text-black dark:hover:text-white focus:outline-none"
                            aria-label={t('projects.addProject', 'Add Project')}
                            title={t('projects.addProject', 'Add Project')}
                        >
                            <PlusIcon className="h-5 w-5" />
                        </button>
                    )}
                    {activeProjects.length > 0 && (
                        <>
                            <span className="text-[14px] font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                                {activeProjects.length}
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
            </li>

            {isExpanded && (
                <li className="p-0 list-none">
                    <div className="max-h-[336px] overflow-y-auto flex flex-col gap-0.5 mb-1.5">
                        {activeProjects.map((project) => (
                            <div
                                key={project.uid}
                                className={itemClass(getProjectPath(project))}
                                onClick={() => navigate(project)}
                            >
                                <ProjectIcon
                                    project={project}
                                    className="h-5 w-5"
                                />
                                <span className="truncate min-w-0">
                                    {project.name}
                                </span>
                            </div>
                        ))}
                    </div>
                </li>
            )}
        </ul>
    );
};

export default SidebarProjects;
