// Egridna: big photos are shrunk before upload.
import { shrinkForUpload } from '../backgroundsService';

describe('shrinkForUpload', () => {
    it('sends small files untouched', async () => {
        const file = new File([new Uint8Array(1000)], 'small.jpg', {
            type: 'image/jpeg',
        });
        await expect(shrinkForUpload(file)).resolves.toBe(file);
    });

    it('keeps the original when the browser cannot read pictures', async () => {
        const big = new File([new Uint8Array(4 * 1024 * 1024)], 'big.jpg', {
            type: 'image/jpeg',
        });
        await expect(shrinkForUpload(big)).resolves.toBe(big);
    });
});
