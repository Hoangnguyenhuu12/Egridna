// Egridna: uploads mirrored into the database on serverless hosts.
const fileStore = require('../../../services/fileStore');

describe('file store', () => {
    afterEach(() => {
        delete process.env.EGRIDNA_FILE_STORE;
    });

    it('is off on a normal server', () => {
        expect(fileStore.isEnabled()).toBe(false);
    });

    it('can be switched on or off by name', () => {
        process.env.EGRIDNA_FILE_STORE = 'database';
        expect(fileStore.isEnabled()).toBe(true);
        process.env.EGRIDNA_FILE_STORE = 'disk';
        expect(fileStore.isEnabled()).toBe(false);
    });

    it('leaves requests alone while off', async () => {
        const next = jest.fn();
        await fileStore.middleware()(
            { method: 'POST' },
            { on: jest.fn() },
            next
        );
        expect(next).toHaveBeenCalled();
    });
});
