import React, { useState, useEffect, useMemo, useRef } from 'react';
import LoadingScreen from './Shared/LoadingScreen';
import { Squares2X2Icon } from '@heroicons/react/24/solid';
import ConfirmDialog from './Shared/ConfirmDialog';
import ProjectModal from './Project/ProjectModal';
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    rectSortingStrategy,
} from '@dnd-kit/sortable';
import { useStore } from '../store/useStore';
import {
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    reorderProjects,
} from '../utils/projectsService';
import { fetchAreas } from '../utils/areasService';
import { useTranslation } from 'react-i18next';

import { Project, ProjectStatus } from '../entities/Project';
import { useSearchParams, Link } from 'react-router-dom';
import {
    FunnelIcon,
    PlusIcon,
    RectangleStackIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import ProjectItem from './Project/ProjectItem';
import SortableItem from './Shared/SortableItem';
import NewItemButton from './Shared/NewItemButton';
import BlankSlate from './Shared/BlankSlate';
import { projectMatchesFocus, useFocus } from '../utils/focus';
import FocusEmptyHint from './Focus/FocusEmptyHint';
import { useCan } from '../hooks/useCan';
import {
    mergeVisibleOrder,
    resetSortableCursor,
    sortableCursorHandlers,
    swallowNextClick,
    useSortableSensors,
} from './Shared/sortableList';
import ProjectShareModal from './Project/ProjectShareModal';
import useCompleteProject, {
    countOpenTasks,
} from './Project/useCompleteProject';
import { useToast } from './Shared/ToastContext';
import { saveProjectAsTemplate } from '../utils/templatesService';
import ProjectsMenu from './Project/ProjectsMenu';

// Projects without a position (new ones) come first, newest
// first, then the rest by the position the user dragged them to.
const compareProjects = (a: Project, b: Project) => {
    const posA = a.sort_position ?? null;
    const posB = b.sort_position ?? null;
    if (posA === null || posB === null) {
        if (posA !== posB) return posA === null ? -1 : 1;
        const createdA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const createdB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return createdB - createdA;
    }
    return posA - posB;
};

const Projects: React.FC = () => {
    const { t } = useTranslation();
    const focus = useFocus();
    const { showErrorToast, showSuccessToast } = useToast();
    const {
        areas,
        setAreas,
        setError: setAreasError,
    } = useStore((state) => state.areasStore);
    const {
        projects,
        setProjects,
        setError: setProjectsError,
    } = useStore((state) => state.projectsStore);
    const { isLoading, isError } = useStore((state) => state.projectsStore);
    const canCreateProjects = useCan('create_projects');
    const { requestComplete, completeDialog } = useCompleteProject();
    const templatesEnabled = useStore(
        (state) => state.userSettingsStore.templatesEnabled
    );

    // Try using a ref to avoid React state conflicts
    const modalStateRef = useRef({
        isOpen: false,
        projectToEdit: null as Project | null,
    });
    const [modalState, setModalState] = useState({
        isOpen: false,
        projectToEdit: null as Project | null,
    });
    const [projectToDelete, setProjectToDelete] = useState<Project | null>(
        null
    );
    const [isConfirmDialogOpen, setIsConfirmDialogOpen] =
        useState<boolean>(false);
    const [projectToSaveAsTemplate, setProjectToSaveAsTemplate] =
        useState<Project | null>(null);
    const [isTemplateConfirmOpen, setIsTemplateConfirmOpen] =
        useState<boolean>(false);
    const [shareModal, setShareModal] = useState<{
        isOpen: boolean;
        project: Project | null;
    }>({ isOpen: false, project: null });
    const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
    const [searchParams, setSearchParams] = useSearchParams();
    // Egridna: what is being worked on, or everything (finished, cancelled and
    // "someday" projects too). Always starts short.
    const [showAll, setShowAll] = useState(false);

    // Get area UID from URL parameters
    const getAreaUidFromParams = () => {
        const areaParam = searchParams.get('area');

        if (areaParam) {
            // Extract area UID from the area parameter (format: uid-name-slug or just uid)
            return areaParam.split('-')[0];
        }

        return '';
    };

    const sensors = useSortableSensors();

    useEffect(() => {
        const loadAreas = async () => {
            try {
                const areasData = await fetchAreas();
                setAreas(areasData);
            } catch (error) {
                console.error('Failed to fetch areas:', error);
                setAreasError(true);
            }
        };

        loadAreas();
    }, []);

    // Projects are now loaded by Layout component into global store

    // Modal state tracking removed after fixing the issue

    // Handle click outside to close dropdown and escape key
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (activeDropdown === null) return;

            const target = event.target as Element;

            // Check if clicking inside any dropdown container
            const isInsideDropdown = target.closest('.dropdown-container');

            if (!isInsideDropdown) {
                setActiveDropdown(null);
            }
        };

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && activeDropdown !== null) {
                setActiveDropdown(null);
            }
        };

        if (activeDropdown !== null) {
            document.addEventListener('click', handleClickOutside, true);
            document.addEventListener('keydown', handleEscapeKey);
        }

        return () => {
            document.removeEventListener('click', handleClickOutside, true);
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [activeDropdown]);

    const handleSaveProject = async (project: Project) => {
        try {
            if (project.uid) {
                await updateProject(project.uid, project);
            } else {
                await createProject(project);
            }
            // Fetch all projects without filters to keep global store complete
            const projectsData = await fetchProjects('all', '');
            setProjects(projectsData);
        } catch (error) {
            console.error('Error saving project:', error);
            setProjectsError(true);
        } finally {
            setModalState({ isOpen: false, projectToEdit: null });
        }
    };

    const handleNewProject = () => {
        modalStateRef.current = { isOpen: true, projectToEdit: null };
        setModalState({ isOpen: true, projectToEdit: null });
    };

    const clearArea = () => {
        const params = new URLSearchParams(searchParams);
        params.delete('area');
        setSearchParams(params);
    };

    const handleEditProject = (project: Project) => {
        modalStateRef.current = {
            isOpen: true,
            projectToEdit: project,
        };
        setModalState({
            isOpen: true,
            projectToEdit: project,
        });
    };

    const handleSaveAsTemplate = (project: Project) => {
        setProjectToSaveAsTemplate(project);
        setIsTemplateConfirmOpen(true);
    };

    const handleConfirmSaveAsTemplate = async () => {
        if (!projectToSaveAsTemplate?.uid) return;
        try {
            await saveProjectAsTemplate(projectToSaveAsTemplate.uid, {
                name: projectToSaveAsTemplate.name,
            });
            showSuccessToast(
                t('projects.savedAsTemplate', '"{{name}}" saved as template.', {
                    name: projectToSaveAsTemplate.name,
                })
            );
        } catch {
            showErrorToast(
                t(
                    'projects.saveAsTemplateError',
                    'Failed to save project as template.'
                )
            );
        } finally {
            setIsTemplateConfirmOpen(false);
            setProjectToSaveAsTemplate(null);
        }
    };

    const handleDeleteProject = async () => {
        if (!projectToDelete) return;

        try {
            if (projectToDelete.uid !== undefined) {
                await deleteProject(projectToDelete.uid);

                // Fetch all projects without filters to keep global store complete
                const projectsData = await fetchProjects('all', '');
                setProjects(projectsData);
            } else {
                console.error('Cannot delete project: UID is undefined.');
            }
        } catch (error: any) {
            console.error('Error deleting project:', error);
            // Show permission denied if 403-like message, else generic
            const msg =
                typeof error?.message === 'string' &&
                /403|Forbidden|permission/i.test(error.message)
                    ? t('errors.permissionDenied', 'Permission denied')
                    : t('projects.deleteError', 'Failed to delete project');
            showErrorToast(msg);
        } finally {
            setIsConfirmDialogOpen(false);
            setProjectToDelete(null);
        }
    };

    const handleStatusChange = async (
        project: Project,
        newStatus: ProjectStatus
    ) => {
        if (!project.uid) return;
        if (newStatus === 'done' && project.status !== 'done') {
            requestComplete(project, countOpenTasks(project), async () => {
                setProjects(await fetchProjects('all', ''));
            });
            return;
        }
        const prevProjects = projects;
        setProjects(
            projects.map((p) =>
                p.uid === project.uid ? { ...p, status: newStatus } : p
            )
        );
        try {
            const saved = await updateProject(project.uid, {
                status: newStatus,
            });
            setProjects(
                useStore
                    .getState()
                    .projectsStore.projects.map((p) =>
                        p.uid === saved.uid
                            ? { ...p, completed_at: saved.completed_at }
                            : p
                    )
            );
        } catch (error) {
            console.error('Error updating project status:', error);
            setProjects(prevProjects);
            showErrorToast(
                t(
                    'errors.projectStatusUpdateFailed',
                    'Failed to update project status'
                )
            );
        }
    };

    const getCompletionPercentage = (project: Project) => {
        // Now the completion percentage comes directly from the backend
        return (project as any).completion_percentage || 0;
    };

    // Update the area filter when areas are loaded (to handle area UID lookups).
    // While a Focus names an area, the page is locked to it.
    const focusAreaUid = focus?.area_uid ?? '';
    const actualAreaFilter = useMemo(() => {
        return focusAreaUid || getAreaUidFromParams();
    }, [searchParams, areas, focusAreaUid]);

    // Filter, sort and search projects
    const displayProjects = useMemo(() => {
        let filteredProjects = [...projects];

        if (!showAll) {
            filteredProjects = filteredProjects.filter(
                (project) =>
                    project.status !== 'done' &&
                    project.status !== 'cancelled' &&
                    !project.tags?.some(
                        (tag) => tag.name.toLowerCase() === 'someday'
                    )
            );
        }

        // Apply area filter by UID
        if (actualAreaFilter) {
            filteredProjects = filteredProjects.filter((project) => {
                const projectArea = project.area || (project as any).Area;
                return projectArea?.uid === actualAreaFilter;
            });
        }

        // A Focus project or tags narrow the list further (the area is
        // already applied above)
        if (focus && (focus.project_uid || focus.tags?.length)) {
            filteredProjects = filteredProjects.filter((project) =>
                projectMatchesFocus(project, {
                    project_uid: focus.project_uid,
                    tags: focus.tags,
                })
            );
        }

        filteredProjects.sort(compareProjects);

        return filteredProjects;
    }, [projects, actualAreaFilter, focus, showAll]);

    const handleDragEnd = async ({ active, over }: DragEndEvent) => {
        resetSortableCursor();
        if (!over || active.id === over.id) return;
        swallowNextClick();

        const visibleUids = displayProjects.map((p) => p.uid as string);
        const from = visibleUids.indexOf(active.id as string);
        const to = visibleUids.indexOf(over.id as string);
        if (from === -1 || to === -1) return;
        const movedVisible = arrayMove(visibleUids, from, to);

        const fullOrder = projects
            .filter((p) => p.uid)
            .sort(compareProjects)
            .map((p) => p.uid as string);
        const newOrder = mergeVisibleOrder(fullOrder, movedVisible);

        const positionByUid = new Map(newOrder.map((uid, i) => [uid, i]));
        const prevProjects = projects;
        setProjects(
            projects.map((p) =>
                p.uid && positionByUid.has(p.uid)
                    ? { ...p, sort_position: positionByUid.get(p.uid) }
                    : p
            )
        );
        try {
            await reorderProjects(newOrder);
        } catch (error) {
            console.error('Error saving project order:', error);
            setProjects(prevProjects);
            showErrorToast(
                t('projects.reorderError', 'Failed to save project order')
            );
        }
    };

    const renderProjectItem = (project: Project) => (
        <ProjectItem
            project={project}
            viewMode="cards"
            getCompletionPercentage={() => getCompletionPercentage(project)}
            activeDropdown={activeDropdown}
            setActiveDropdown={setActiveDropdown}
            handleEditProject={handleEditProject}
            setProjectToDelete={setProjectToDelete}
            setIsConfirmDialogOpen={setIsConfirmDialogOpen}
            onOpenShare={(p) => setShareModal({ isOpen: true, project: p })}
            onStatusChange={handleStatusChange}
            onSaveAsTemplate={
                templatesEnabled ? handleSaveAsTemplate : undefined
            }
        />
    );

    const projectsContainerClass =
        'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

    const filteredArea = focusAreaUid
        ? undefined
        : areas.find((area) => area.uid === actualAreaFilter);

    if (isLoading) {
        return <LoadingScreen />;
    }

    if (isError) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-black">
                <div className="text-red-500 text-lg">
                    {t('projects.error')}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 pb-8">
            <div className="w-full max-w-page mx-auto">
                <div className="flex items-center justify-between gap-3 mb-6">
                    <h2 className="whitespace-nowrap text-2xl font-light">
                        {t('projects.title')}
                    </h2>
                    <div className="flex items-center gap-2 sm:gap-3">
                        {projects.length > 0 && (
                            <ProjectsMenu
                                showAll={showAll}
                                onShowAllChange={setShowAll}
                            />
                        )}
                        {canCreateProjects && templatesEnabled && (
                            <Link
                                to="/templates"
                                aria-label={t(
                                    'projects.fromTemplate',
                                    'From Template'
                                )}
                                title={t(
                                    'projects.fromTemplate',
                                    'From Template'
                                )}
                                className="flex h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-3 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 sm:px-4"
                            >
                                <RectangleStackIcon className="h-5 w-5" />
                                <span className="hidden sm:inline">
                                    {t(
                                        'projects.fromTemplate',
                                        'From Template'
                                    )}
                                </span>
                            </Link>
                        )}
                        {canCreateProjects && (
                            <NewItemButton
                                label={t('projects.new', 'New Project')}
                                onClick={handleNewProject}
                                testId="new-project-button"
                            />
                        )}
                    </div>
                </div>

                {/* Opened from an area: say so, and let it go with a tap. */}
                {filteredArea && (
                    <button
                        type="button"
                        onClick={clearArea}
                        data-testid="projects-area-chip"
                        className="mb-4 flex min-h-11 items-center gap-2 rounded-xl bg-gray-100 px-4 text-sm font-bold text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
                    >
                        {filteredArea.name}
                        <XMarkIcon className="h-4 w-4" />
                    </button>
                )}

                {/* Projects Grid/List */}
                {displayProjects.length === 0 ? (
                    projects.length === 0 ? (
                        <BlankSlate
                            title={t(
                                'projects.noProjectsYet',
                                'No projects yet.'
                            )}
                            hint={t(
                                'projects.blankSlateHint',
                                'A project groups the tasks and notes that lead to one outcome, like planning a trip or launching a website. Keep them tidy by grouping them into areas like Work or Home.'
                            )}
                            actions={[
                                ...(canCreateProjects
                                    ? [
                                          {
                                              label: t(
                                                  'projects.blankSlateNew',
                                                  'Create your first project'
                                              ),
                                              icon: PlusIcon,
                                              onClick: handleNewProject,
                                          },
                                      ]
                                    : []),
                                ...(canCreateProjects && templatesEnabled
                                    ? [
                                          {
                                              label: t(
                                                  'projects.blankSlateTemplate',
                                                  'Start from a template'
                                              ),
                                              icon: RectangleStackIcon,
                                              to: '/templates',
                                          },
                                      ]
                                    : []),
                                {
                                    label: t(
                                        'projects.blankSlateAreas',
                                        'Set up areas'
                                    ),
                                    icon: Squares2X2Icon,
                                    to: '/areas',
                                },
                            ]}
                        />
                    ) : (
                        <>
                            <BlankSlate
                                title={t(
                                    'projects.noProjectsFound',
                                    'No projects found'
                                )}
                                hint={t(
                                    'projects.hiddenHint',
                                    'Finished ones and ones set aside are hidden.'
                                )}
                                actions={[
                                    {
                                        label: t(
                                            'projects.blankSlateShowAll',
                                            'Show all projects'
                                        ),
                                        icon: FunnelIcon,
                                        onClick: () => {
                                            setShowAll(true);
                                            clearArea();
                                        },
                                    },
                                    ...(canCreateProjects
                                        ? [
                                              {
                                                  label: t(
                                                      'projects.new',
                                                      'New Project'
                                                  ),
                                                  icon: PlusIcon,
                                                  onClick: handleNewProject,
                                              },
                                          ]
                                        : []),
                                ]}
                            />
                            <FocusEmptyHint className="mx-auto mt-4 max-w-md" />
                        </>
                    )
                ) : displayProjects.every((p) => p.uid) ? (
                    <DndContext
                        accessibility={{
                            screenReaderInstructions: {
                                draggable: t(
                                    'ui.dragHelp',
                                    'Press space to pick it up, the arrow keys to move it, space again to drop it, or escape to cancel.'
                                ),
                            },
                        }}
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        {...sortableCursorHandlers}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={displayProjects.map((p) => p.uid as string)}
                            strategy={rectSortingStrategy}
                        >
                            <div className={projectsContainerClass}>
                                {displayProjects.map((project) => (
                                    <SortableItem
                                        key={project.id}
                                        id={project.uid as string}
                                        label={project.name}
                                        roleDescription={t(
                                            'sortable.project',
                                            'sortable project'
                                        )}
                                        testIdPrefix="sortable-project"
                                    >
                                        {renderProjectItem(project)}
                                    </SortableItem>
                                ))}
                            </div>
                        </SortableContext>
                    </DndContext>
                ) : (
                    <div className={projectsContainerClass}>
                        {displayProjects.map((project) => (
                            <React.Fragment key={project.id}>
                                {renderProjectItem(project)}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </div>

            {modalState.isOpen && (
                <ProjectModal
                    isOpen={modalState.isOpen}
                    onClose={() => {
                        setModalState({ isOpen: false, projectToEdit: null });
                    }}
                    onSave={handleSaveProject}
                    onDelete={async (projectUid) => {
                        try {
                            await deleteProject(projectUid);

                            // Update both local and global state
                            const updatedProjects = projects.filter(
                                (p: Project) => p.uid !== projectUid
                            );
                            setProjects(updatedProjects);

                            setModalState({
                                isOpen: false,
                                projectToEdit: null,
                            });
                        } catch (error) {
                            console.error('Error deleting project:', error);
                        }
                    }}
                    project={modalState.projectToEdit || undefined}
                    areas={areas}
                    defaultAreaId={
                        areas.find((area) => area.uid === focusAreaUid)?.id ??
                        null
                    }
                />
            )}

            {isConfirmDialogOpen && (
                <ConfirmDialog
                    title={t('modals.deleteProject.title')}
                    message={t('modals.deleteProject.message', {
                        projectName: projectToDelete?.name,
                    })}
                    onConfirm={handleDeleteProject}
                    onCancel={() => setIsConfirmDialogOpen(false)}
                />
            )}

            {isTemplateConfirmOpen && (
                <ConfirmDialog
                    title={t('modals.saveAsTemplate.title', 'Save as Template')}
                    message={t(
                        'modals.saveAsTemplate.message',
                        'Save "{{name}}" as a template? This will create a reusable template based on this project.',
                        { name: projectToSaveAsTemplate?.name }
                    )}
                    onConfirm={handleConfirmSaveAsTemplate}
                    onCancel={() => {
                        setIsTemplateConfirmOpen(false);
                        setProjectToSaveAsTemplate(null);
                    }}
                    confirmButtonText={t('common.save', 'Save')}
                />
            )}

            {shareModal.isOpen && shareModal.project && (
                <ProjectShareModal
                    isOpen={shareModal.isOpen}
                    onClose={() =>
                        setShareModal({ isOpen: false, project: null })
                    }
                    project={shareModal.project}
                />
            )}

            {completeDialog}
        </div>
    );
};

export default Projects;
