// Egridna: the ready-made templates on the Templates page. Days count from the
// one date the person picks. The words are in the locale files, under
// templates.starters.<key>.
export interface StarterTask {
    id: string;
    day: number;
    minutes?: number;
}

export interface StarterTemplate {
    key: string;
    // A Twemoji picture in public/twemoji.
    picture: string;
    // How many days ahead the date starts out.
    ahead: number;
    tasks: StarterTask[];
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
    {
        key: 'tour',
        picture: '2708',
        ahead: 21,
        tasks: [
            { id: 'papers', day: -15 },
            { id: 'pay', day: -7 },
            { id: 'cash', day: -3 },
            { id: 'sim', day: -2 },
            { id: 'pack', day: -1, minutes: 30 },
            { id: 'go', day: 0 },
        ],
    },
    {
        key: 'getaway',
        picture: '2600',
        ahead: 7,
        tasks: [
            { id: 'place', day: -6 },
            { id: 'book', day: -5 },
            { id: 'pack', day: -1, minutes: 15 },
            { id: 'go', day: 0 },
        ],
    },
    {
        key: 'exam',
        picture: '1f4da',
        ahead: 14,
        tasks: [
            { id: 'gather', day: -14, minutes: 15 },
            { id: 'first', day: -10, minutes: 45 },
            { id: 'rest', day: -6, minutes: 45 },
            { id: 'practice', day: -3, minutes: 60 },
            { id: 'review', day: -1, minutes: 30 },
            { id: 'exam', day: 0 },
        ],
    },
    {
        key: 'tidy',
        picture: '1f3e0',
        ahead: 0,
        tasks: [
            { id: 'trash', day: 0, minutes: 5 },
            { id: 'laundry', day: 0, minutes: 10 },
            { id: 'desk', day: 0, minutes: 10 },
            { id: 'floor', day: 0, minutes: 20 },
        ],
    },
    {
        key: 'party',
        picture: '1f389',
        ahead: 7,
        tasks: [
            { id: 'guests', day: -7 },
            { id: 'cake', day: -4 },
            { id: 'gift', day: -3 },
            { id: 'food', day: -1 },
            { id: 'decorate', day: 0, minutes: 30 },
        ],
    },
];

const pad = (value: number) => String(value).padStart(2, '0');

/** A day as YYYY-MM-DD, this many days after another (or after today). */
export const dayAfter = (days: number, from?: string): string => {
    const date = from ? new Date(`${from}T12:00:00`) : new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** The day a task falls on. One that has gone by is for today, as on the
 * server (backend/modules/templates/starter.js). */
export const starterTaskDay = (date: string, day: number): string => {
    const due = dayAfter(day, date);
    const today = dayAfter(0);
    return due < today && date >= today ? today : due;
};
