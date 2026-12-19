#!/usr/bin/env node
// Egridna: draws the PNG and ICO files from the vector logo. Run
// make-logo-svg.js first. Usage: node scripts/make-favicons.js
// Renders with the installed Microsoft Edge through playwright-core.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const publicDir = path.join(__dirname, '..', 'public');
// Phones cut these icons to their own shape and do not keep transparency.
const PLATE = '#fff4e4';

// [source, width, height, space around it, background]
const MARK = 'brand/egridna-mark.svg';
const PICTURES = {
    'favicon-16.png': ['favicon.svg', 16, 16, 0],
    'favicon-32.png': ['favicon.svg', 32, 32, 0],
    'favicon.png': ['favicon.svg', 32, 32, 0],
    'favicon-48.png': ['favicon.svg', 48, 48, 0],
    'apple-touch-icon.png': [MARK, 180, 180, 0.1, PLATE],
    'icon-logo.png': [MARK, 512, 512, 0.04],
    'icon-maskable.png': [MARK, 512, 512, 0.18, PLATE],
    'brand/egridna-mark.png': [MARK, 1024, 1024, 0],
    'wide-logo-dark.png': ['wide-logo-dark.svg', 1558, 429, 0],
    'wide-logo-light.png': ['wide-logo-light.svg', 1558, 429, 0],
    'wide-logo-readme.png': ['wide-logo-readme.svg', 1558, 429, 0],
};

function ico(images) {
    const header = Buffer.alloc(6 + 16 * images.length);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(images.length, 4);
    let offset = header.length;
    images.forEach(({ size, data }, i) => {
        const e = 6 + i * 16;
        header.writeUInt8(size, e);
        header.writeUInt8(size, e + 1);
        header.writeUInt16LE(1, e + 4);
        header.writeUInt16LE(32, e + 6);
        header.writeUInt32LE(data.length, e + 8);
        header.writeUInt32LE(offset, e + 12);
        offset += data.length;
    });
    return Buffer.concat([header, ...images.map((p) => p.data)]);
}

(async () => {
    const browser = await chromium.launch({ channel: 'msedge' });
    const page = await browser.newPage();
    const png = {};
    for (const [name, [from, width, height, space, back]] of Object.entries(
        PICTURES
    )) {
        const svg = fs.readFileSync(path.join(publicDir, from), 'utf8');
        const pad = Math.round(width * space);
        await page.setViewportSize({ width, height });
        await page.setContent(
            `<style>body{margin:0;background:${back || 'transparent'}}` +
                `svg{display:block;box-sizing:border-box;width:${width}px;height:${height}px;padding:${pad}px}</style>${svg}`
        );
        await page.evaluate(() => document.fonts.ready.then(() => true));
        png[name] = await page.screenshot({ omitBackground: !back });
        fs.writeFileSync(path.join(publicDir, name), png[name]);
    }
    await browser.close();

    const icon = ico(
        [16, 32, 48].map((size) => ({ size, data: png[`favicon-${size}.png`] }))
    );
    for (const name of ['favicon', 'favicon-light', 'favicon-dark']) {
        fs.writeFileSync(path.join(publicDir, `${name}.ico`), icon);
    }
    console.log('wrote', Object.keys(png).length, 'png and 3 ico');
})();
