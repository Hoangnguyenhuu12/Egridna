import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    STARTER_TEMPLATES,
    StarterTemplate,
    dayAfter,
    starterTaskDay,
} from '../../constants/starterTemplates';
import { SURFACE } from '../../constants/colorPalette';
import { FORM } from '../../constants/formClasses';
import { twemojiUrl } from '../Shared/Icons/twemoji';
import DatePicker from '../Shared/DatePicker';
import { useToast } from '../Shared/ToastContext';
import { startFromTemplate } from '../../utils/templatesService';
import { createProjectUrl } from '../../utils/slugUtils';
import { getIntlLocale } from '../../utils/intlLocale';

const StartDialog: React.FC<{
    starter: StarterTemplate;
    onClose: () => void;
}> = ({ starter, onClose }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showSuccessToast, showErrorToast } = useToast();
    const words = `templates.starters.${starter.key}`;
    const [name, setName] = useState<string>(t(`${words}.name`));
    const [date, setDate] = useState(dayAfter(starter.ahead));
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const start = async (event: React.FormEvent) => {
        event.preventDefault();
        if (busy || !name.trim() || !date) return;
        setBusy(true);
        try {
            const project = await startFromTemplate({
                name: name.trim(),
                date,
                tasks: starter.tasks.map(({ id, day, minutes }) => ({
                    name: t(`${words}.tasks.${id}`),
                    day,
                    minutes,
                })),
            });
            showSuccessToast(
                t('templates.cloned', 'Project "{{name}}" created.', {
                    name: project.name,
                })
            );
            navigate(createProjectUrl(project));
        } catch {
            setBusy(false);
            showErrorToast(
                t(
                    'templates.cloneError',
                    'Failed to create project from template.'
                )
            );
        }
    };

    const shortDay = (day: string) =>
        new Date(`${day}T12:00:00`).toLocaleDateString(getIntlLocale(), {
            weekday: 'short',
            day: 'numeric',
            month: 'numeric',
        });

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="starter-title"
                onSubmit={start}
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-full w-full max-w-md flex-col gap-5 overflow-y-auto rounded-2xl bg-white p-6 dark:bg-gray-800"
            >
                <div className="flex items-center gap-3">
                    <img
                        src={twemojiUrl(starter.picture)}
                        alt=""
                        className="h-10 w-10"
                    />
                    <h3
                        id="starter-title"
                        className="text-xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        {t(`${words}.name`)}
                    </h3>
                </div>

                <div>
                    <label htmlFor="starter-name" className={FORM.label}>
                        {t('templates.newProjectName', 'Project Name')}
                    </label>
                    <input
                        id="starter-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={255}
                        required
                        className={`${FORM.input} mt-1.5 w-full`}
                    />
                </div>

                <div>
                    <span className={FORM.label}>{t(`${words}.date`)}</span>
                    <div className="mt-1.5">
                        <DatePicker
                            value={date}
                            onChange={(value) => value && setDate(value)}
                        />
                    </div>
                </div>

                <ul className="flex flex-col gap-2">
                    {starter.tasks.map(({ id, day }) => (
                        <li
                            key={id}
                            className="flex items-baseline justify-between gap-3 text-sm text-gray-800 dark:text-gray-200"
                        >
                            <span>{t(`${words}.tasks.${id}`)}</span>
                            <span className="shrink-0 text-gray-500 dark:text-gray-400">
                                {shortDay(starterTaskDay(date, day))}
                            </span>
                        </li>
                    ))}
                </ul>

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
                        disabled={busy || !name.trim()}
                        className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {t('templates.createProject', 'Create Project')}
                    </button>
                </div>
            </form>
        </div>
    );
};

/** Egridna: ready-made projects. Pick one, pick a date, done. */
const StarterTemplates: React.FC = () => {
    const { t } = useTranslation();
    const [picked, setPicked] = useState<StarterTemplate | null>(null);

    return (
        <section className="mb-8">
            <p className="mb-4 text-base text-gray-600 dark:text-gray-300">
                {t(
                    'templates.startersHint',
                    'Pick one and choose a date. The tasks fill themselves in.'
                )}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {STARTER_TEMPLATES.map((starter) => (
                    <button
                        key={starter.key}
                        type="button"
                        onClick={() => setPicked(starter)}
                        data-testid={`starter-${starter.key}`}
                        className={`${SURFACE.card} flex items-center gap-4 rounded-xl p-5 text-left transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:hover:bg-gray-700`}
                    >
                        <img
                            src={twemojiUrl(starter.picture)}
                            alt=""
                            className="h-11 w-11 shrink-0"
                        />
                        <span>
                            <span className="block text-base font-bold text-gray-900 dark:text-gray-100">
                                {t(`templates.starters.${starter.key}.name`)}
                            </span>
                            <span className="block text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'templates.starterTasks',
                                    '{{number}} tasks ready',
                                    { number: starter.tasks.length }
                                )}
                            </span>
                        </span>
                    </button>
                ))}
            </div>
            {picked && (
                <StartDialog starter={picked} onClose={() => setPicked(null)} />
            )}
        </section>
    );
};

export default StarterTemplates;
