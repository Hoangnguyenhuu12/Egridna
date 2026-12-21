import React, { useEffect, useState } from 'react';
import { format, Locale } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { Project } from '../../entities/Project';
import { FORM } from '../../constants/formClasses';

import Select from '../Shared/Select';
interface CalendarNewTaskProps {
    start: Date;
    allDay: boolean;
    locale?: Locale;
    projects: Project[];
    /** The project chosen to begin with. */
    projectId: number | null;
    onSave: (name: string, projectId: number | null) => Promise<void>;
    onClose: () => void;
}

/** Egridna: a click on a free spot asks for a name, and that is all. */
const CalendarNewTask: React.FC<CalendarNewTaskProps> = ({
    start,
    allDay,
    locale,
    projects,
    projectId,
    onSave,
    onClose,
}) => {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [project, setProject] = useState(projectId);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!name.trim() || busy) return;
        setBusy(true);
        await onSave(name.trim(), project);
        setBusy(false);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-label={t('calendar.newTask', 'New task')}
                onSubmit={submit}
                onClick={(event) => event.stopPropagation()}
                className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 dark:bg-gray-800"
            >
                <p className="text-sm font-bold text-gray-600 first-letter:uppercase dark:text-gray-300">
                    {format(start, allDay ? 'EEEE, d/M' : 'EEEE, d/M, HH:mm', {
                        locale,
                    })}
                </p>
                <input
                    autoFocus
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t('calendar.newTaskName', 'What is it?')}
                    aria-label={t('calendar.newTaskName', 'What is it?')}
                    maxLength={255}
                    className={`${FORM.input} w-full`}
                />
                {projects.length > 0 && (
                    <Select
                        value={project ?? ''}
                        onChange={(event) =>
                            setProject(Number(event.target.value) || null)
                        }
                        aria-label={t('calendar.project', 'Project')}
                        className={`${FORM.select} w-full`}
                    >
                        <option value="">
                            {t('calendar.noProject', 'No project')}
                        </option>
                        {projects.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </Select>
                )}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-11 rounded-xl px-4 text-sm font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={!name.trim() || busy}
                        className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {t('calendar.add', 'Add')}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CalendarNewTask;
