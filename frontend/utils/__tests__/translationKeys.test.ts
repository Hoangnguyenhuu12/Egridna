import fs from 'fs';
import path from 'path';

// Egridna: a text without a Vietnamese translation shows up in English in the
// middle of a Vietnamese page, so every key the app asks for must be there.

const ROOT = path.resolve(__dirname, '../../..');
// Upstream pages that Egridna does not show.
const HIDDEN = /__tests__|[\\/](Admin|Billing|Blog|OAuth|Marketplace)[\\/]/;

const read = (language: string) =>
    JSON.parse(
        fs.readFileSync(
            path.join(ROOT, 'public/locales', language, 'translation.json'),
            'utf8'
        )
    );

const has = (file: unknown, key: string): boolean => {
    let node = file as Record<string, unknown> | undefined;
    const parts = key.split('.');
    for (const part of parts.slice(0, -1)) {
        node = node?.[part] as Record<string, unknown> | undefined;
    }
    const last = parts[parts.length - 1];
    return (
        !!node &&
        [last, `${last}_other`].some((name) => node?.[name] !== undefined)
    );
};

const sources = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return sources(file);
        return /\.tsx?$/.test(file) && !HIDDEN.test(file) ? [file] : [];
    });

const used = sources(path.join(ROOT, 'frontend')).flatMap((file) =>
    [
        ...fs
            .readFileSync(file, 'utf8')
            .matchAll(/(?<![\w$])t\(\s*'([\w-]+(?:\.[\w-]+)+)'\s*([,)])/g),
    ].map((match) => ({
        key: match[1],
        alone: match[2] === ')',
        file: path.relative(ROOT, file),
    }))
);

describe('translations', () => {
    it('finds the keys the app uses', () => {
        expect(used.length).toBeGreaterThan(2000);
    });

    it('has a Vietnamese text for every key', () => {
        const vi = read('vi');
        const missing = used.filter(({ key }) => !has(vi, key));
        expect(missing.map(({ key, file }) => `${key} (${file})`)).toEqual([]);
    });

    it('has an English text for every key without one in the code', () => {
        const en = read('en');
        const missing = used.filter(({ key, alone }) => alone && !has(en, key));
        expect(missing.map(({ key, file }) => `${key} (${file})`)).toEqual([]);
    });
});
