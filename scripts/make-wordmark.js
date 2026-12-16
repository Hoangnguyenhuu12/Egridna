// Egridna: builds the wide logos (mark + the name "Egridna") from the cut-out
// mark that make-favicons.js writes, with the name set in Archivo Black.
// Usage: node scripts/make-wordmark.js
// Writes public/wide-logo-dark.png (dark name, for light pages) and
// public/wide-logo-light.png (white name and mark, for dark pages) and
// public/wide-logo-readme.png (mark as it is, white name), 1558x429.
// Renders with the installed Microsoft Edge through playwright-core.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const publicDir = path.join(__dirname, '..', 'public');
const b64 = (file) =>
    fs.readFileSync(path.join(publicDir, file)).toString('base64');

(async () => {
    const browser = await chromium.launch({ channel: 'msedge' });
    const page = await browser.newPage();
    const results = await page.evaluate(
        async ({ mark, font }) => {
            const face = new FontFace(
                'Archivo Black',
                `url(data:font/woff2;base64,${font})`
            );
            await face.load();
            document.fonts.add(face);

            const img = new Image();
            img.src = `data:image/png;base64,${mark}`;
            await img.decode();

            const wide = (dark, invertMark = dark) => {
                const c = document.createElement('canvas');
                c.width = 1558;
                c.height = 429;
                const ctx = c.getContext('2d');
                ctx.imageSmoothingQuality = 'high';
                if (invertMark) ctx.filter = 'invert(1)';
                ctx.drawImage(img, 20, 30, 369, 369);
                ctx.filter = 'none';
                ctx.fillStyle = dark ? '#ffffff' : '#0a0a0a';
                ctx.font = "250px 'Archivo Black'";
                ctx.textBaseline = 'alphabetic';
                ctx.fillText('Egridna', 440, 315, 1558 - 460);
                return c.toDataURL('image/png').split(',')[1];
            };
            return {
                'wide-logo-dark.png': wide(false),
                'wide-logo-light.png': wide(true),
                // Egridna: for the README on dark GitHub pages: the mark as
                // it is, the name in white.
                'wide-logo-readme.png': wide(true, false),
            };
        },
        {
            mark: b64('brand/egridna-mark.png'),
            font: b64('fonts/ArchivoBlack-latin.woff2'),
        }
    );
    await browser.close();
    for (const [name, data] of Object.entries(results)) {
        fs.writeFileSync(
            path.join(publicDir, name),
            Buffer.from(data, 'base64')
        );
    }
    console.log('wrote', Object.keys(results).join(', '));
})();
