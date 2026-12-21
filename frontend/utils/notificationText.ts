import type { TFunction } from 'i18next';
import { renameReadyMade } from './readyMadeNames';

// Egridna: the server writes notifications in English and keeps them that way.
// The ones it sends by itself are shown in the language of the app; any other
// text stays as it was written.

const TITLES: Record<string, string> = {
    'Task is overdue': 'taskOverdue',
    'Task due soon': 'taskDue',
    'Task reminder': 'taskReminder',
    'Task is now active': 'taskActive',
    'Project is overdue': 'projectOverdue',
    'Project due soon': 'projectDue',
    'Habit reminder': 'habitReminder',
    'Habit check': 'habitCheck',
};

const MESSAGES: [RegExp, string][] = [
    [/^Your (?:task|project) "(.*)" was due today$/s, 'wasDueToday'],
    [/^Your (?:task|project) "(.*)" was due yesterday$/s, 'wasDueYesterday'],
    [/^Your (?:task|project) "(.*)" was due (\d+) days ago$/s, 'wasDueDays'],
    [
        /^Your (?:task|project) "(.*)" is due in less than 1 hour$/s,
        'dueWithinHour',
    ],
    [/^Your (?:task|project) "(.*)" is due in (\d+) hours$/s, 'dueHours'],
    [/^Your (?:task|project) "(.*)" is due tomorrow$/s, 'dueTomorrow'],
    [/^Your task "(.*)" is now available to work on$/s, 'available'],
    [/^Reminder: "(.*)"$/s, 'reminder'],
    [/^Time for "(.*)"\.$/s, 'timeFor'],
    [
        /^Keep it going: (?<n>\d+) clean so far for "(?<name>.*)"\.$/s,
        'keepGoing',
    ],
];

export const notificationText = (
    notification: { title: string; message: string },
    t: TFunction,
    language: string
): { title: string; message: string } => {
    const { title, message } = notification;
    const titleKey = TITLES[title];
    const shown = {
        title: titleKey ? t(`ui.notice.${titleKey}`, title) : title,
        message,
    };
    for (const [pattern, key] of MESSAGES) {
        const match = pattern.exec(message ?? '');
        if (!match) continue;
        const name = match.groups?.name ?? match[1];
        shown.message = t(`ui.notice.${key}`, {
            defaultValue: message,
            name: renameReadyMade(name, language),
            n: match.groups?.n ?? match[2],
        });
        break;
    }
    return shown;
};
