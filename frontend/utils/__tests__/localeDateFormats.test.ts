import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { format } from 'date-fns';

// Egridna: a word left unquoted in a date format makes date-fns throw, which
// took down the Notes page in Vietnamese.
const localesDir = join(__dirname, '../../../public/locales');

describe('date formats in the translations', () => {
    it.each(readdirSync(localesDir))('%s can be used by date-fns', (lang) => {
        const file = join(localesDir, lang, 'translation.json');
        const { dateFormats = {} } = JSON.parse(readFileSync(file, 'utf8'));
        Object.values<string>(dateFormats).forEach((pattern) => {
            expect(() => format(new Date(2026, 11, 19), pattern)).not.toThrow();
        });
    });
});
