import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRightIcon } from '@heroicons/react/20/solid';
import { useStore } from '../../store/useStore';
import { createUidSlug, extractUidFromSlug } from '../../utils/slugUtils';

interface Crumb {
    label: string;
    to?: string;
}

// The slug part of a uid-slug URL, as readable words. Used when the
// entity isn't in the store yet.
const labelFromSlug = (uidSlug: string): string => {
    const uid = extractUidFromSlug(uidSlug);
    const words = uidSlug
        .slice(uid.length)
        .replace(/^-/, '')
        .replace(/-/g, ' ');
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : '';
};

const Breadcrumbs: React.FC = () => {
    const { t } = useTranslation();
    const { pathname, state } = useLocation();
    const projects = useStore((s) => s.projectsStore.projects);
    const notes = useStore((s) => s.notesStore.notes);
    const people = useStore((s) => s.peopleStore.people);
    const tasks = useStore((s) => s.tasksStore.tasks);

    const [, section, param] = pathname.split('/');
    // Egridna: only pages without a title row have a trail above them. The
    // others name themselves there and link back from their first card.
    const isNotesRoot = section === 'notes' && !param;
    const isBlankNote = isNotesRoot && !!(state as any)?.blankNote;
    if (!section || (!param && !isBlankNote)) return null;

    const uid = param ? extractUidFromSlug(param) : '';
    let crumbs: Crumb[] = [];
    switch (section) {
        case 'task': {
            const task = tasks.find((x) => x.uid === uid);
            const project = task?.project_uid
                ? projects.find((p) => p.uid === task.project_uid)
                : undefined;
            crumbs = [
                project?.uid
                    ? {
                          label: project.name,
                          to: `/project/${createUidSlug(project.uid, project.name)}`,
                      }
                    : { label: t('sidebar.tasks', 'Tasks'), to: '/tasks' },
                { label: task?.name || '' },
            ];
            break;
        }
        case 'note':
        case 'notes': {
            const note = notes.find((n) => n.uid === uid);
            crumbs = [
                { label: t('sidebar.notes', 'Notes'), to: '/notes' },
                {
                    label: isNotesRoot
                        ? t('notes.new', 'New Note')
                        : note?.title || labelFromSlug(param),
                },
            ];
            break;
        }
        case 'person': {
            const person = people.find((p) => p.uid === uid);
            crumbs = [
                { label: t('sidebar.people', 'People'), to: '/people' },
                { label: person?.name || '' },
            ];
            break;
        }
        case 'groups':
            crumbs = [
                { label: t('sidebar.everyone', 'Everyone'), to: '/everyone' },
                { label: t('groupPage.title', 'Group') },
            ];
            break;
        default:
            return null;
    }

    crumbs = crumbs.filter((c) => c.label);
    if (crumbs.length === 0) return null;

    return (
        <nav
            aria-label={t('common.breadcrumb', 'Breadcrumb')}
            className="mx-auto w-full max-w-page-pad px-4 sm:px-6 lg:px-8 pt-2"
        >
            <ol className="flex items-center gap-1 min-w-0 text-xs text-gray-500 dark:text-gray-400">
                {crumbs.map((crumb, index) => {
                    const isLast = index === crumbs.length - 1;
                    return (
                        <li
                            key={`${index}-${crumb.label}`}
                            className={`flex items-center gap-1 ${isLast ? 'min-w-0' : 'flex-shrink-0'}`}
                        >
                            {crumb.to ? (
                                <Link
                                    to={crumb.to}
                                    className="hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                                >
                                    {crumb.label}
                                </Link>
                            ) : (
                                <span
                                    className="truncate font-medium text-gray-700 dark:text-gray-200"
                                    aria-current={isLast ? 'page' : undefined}
                                >
                                    {crumb.label}
                                </span>
                            )}
                            {!isLast && (
                                <ChevronRightIcon className="h-3.5 w-3.5 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default Breadcrumbs;
