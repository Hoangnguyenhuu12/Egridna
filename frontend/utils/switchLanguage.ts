import type { i18n as I18n } from 'i18next';
import { updateProfile } from './profileService';
import { announceLanguage, renameReadyMade } from './readyMadeNames';
import { useStore } from '../store/useStore';

// Egridna: the one way to change the language of the app. The texts are loaded
// and the choice is saved first, so the whole page turns over in one go: no
// reload, and never half in one language and half in the other.

// A slow connection must not keep the button waiting for the save.
const SAVE_WAIT_MS = 1500;

const wait = (ms: number) =>
    new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Shows the app in this language. For a choice that is already saved. */
export const showLanguage = async (
    i18n: I18n,
    language: string
): Promise<void> => {
    if (!language || i18n.language === language) return;
    // Waits for the translation file before anything is drawn again.
    await i18n.changeLanguage(language);

    // Ready-made habits, tasks and projects have a name in both languages.
    const { habitsStore, tasksStore, projectsStore } = useStore.getState();
    const habits = renameReadyMade(habitsStore.habits, language);
    if (habits !== habitsStore.habits) habitsStore.setHabits(habits);
    const tasks = renameReadyMade(tasksStore.tasks, language);
    if (tasks !== tasksStore.tasks) tasksStore.setTasks(tasks);
    const projects = renameReadyMade(projectsStore.projects, language);
    if (projects !== projectsStore.projects) {
        projectsStore.setProjects(projects);
    }
    announceLanguage(language);
};

/** Saves the language to the profile and shows it. */
export const switchLanguage = async (
    i18n: I18n,
    language: string
): Promise<void> => {
    const save = updateProfile({ language }).catch((error) =>
        console.error('Failed to save language', error)
    );
    await Promise.all([
        i18n.loadLanguages(language),
        Promise.race([save, wait(SAVE_WAIT_MS)]),
    ]);
    await showLanguage(i18n, language);
};
