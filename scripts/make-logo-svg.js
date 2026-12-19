#!/usr/bin/env node
// Egridna: the logo as vector drawings, so it stays sharp at any size. The
// drawing and its colors come from the mascot
// (frontend/components/Shared/hedgehogShape.ts). Writes, into public/:
// - brand/egridna-mark.svg: the mark, for light and dark pages
// - favicon.svg: fewer quills and a larger face, to read in a browser tab
// - wide-logo-dark.svg, wide-logo-light.svg and wide-logo-readme.svg: the name
//   alone, in the browns of the quills: "dark" is for light pages, "light" a
//   brighter one for dark pages, "readme" one in between that reads on both
// The name uses Nunito from public/fonts, embedded in the file, so it looks
// the same where the font is not installed.
// Then run make-favicons.js for the PNG and ICO files.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');
const source = fs.readFileSync(
    path.join(root, 'frontend/components/Shared/hedgehogShape.ts'),
    'utf8'
);
const read = (name) => {
    const found = source.match(
        new RegExp(`export const ${name}\\s*=\\s*'?([^';]+)'?;`)
    );
    if (!found) throw new Error(`${name} not found in hedgehogShape.ts`);
    return found[1];
};

const ink = read('INK');
const tan = read('TAN');
const layer = (d, color) =>
    `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${read('QUILL_STROKE')}" stroke-linejoin="round"/>`;
const eye = (x, pupil) =>
    `<ellipse cx="${x}" cy="262" rx="44" ry="51" fill="#fff"/>` +
    `<ellipse cx="${pupil}" cy="268" rx="27" ry="32" fill="${ink}"/>` +
    `<circle cx="${pupil + 11}" cy="254" r="9" fill="#fff"/>`;
// The logo is the mascot in his "idle" mood, with his head straight.
const face =
    `<path d="${read('FACE')}" fill="${tan}"/>${eye(204, 213)}${eye(396, 387)}` +
    `<ellipse cx="300" cy="362" rx="29" ry="21" fill="${ink}"/>`;
const svg = (viewBox, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1024" height="1024">${body}</svg>\n`;

const mark = svg(
    '-40 -138 680 680',
    layer(read('QUILLS_BACK'), read('BROWN_BACK')) +
        layer(read('QUILLS'), read('BROWN')) +
        `<g transform="${read('FACE_TRANSFORM')}">${face}</g>`
);
const favicon = svg(
    '-40 -138 680 680',
    layer(read('QUILLS_SMALL'), read('BROWN')) +
        `<g transform="translate(300 290) scale(1.12) translate(-300 -300)">${face}</g>`
);

const font = fs
    .readFileSync(path.join(publicDir, 'fonts', 'Nunito-latin.woff2'))
    .toString('base64');

const wide = (color) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 232" width="820" height="232">` +
    `<style>@font-face{font-family:'Nunito';font-weight:200 1000;src:url(data:font/woff2;base64,${font}) format('woff2');}</style>` +
    `<text x="4" y="178" font-family="'Nunito', sans-serif" font-weight="900" font-size="220" fill="${color}">egridna</text>` +
    '</svg>\n';

const files = {
    'brand/egridna-mark.svg': mark,
    'favicon.svg': favicon,
    'wide-logo-dark.svg': wide(read('BROWN_BACK')),
    'wide-logo-light.svg': wide('#d98a4c'),
    'wide-logo-readme.svg': wide('#bd6c32'),
};
for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(publicDir, name), svg);
}
console.log('wrote', Object.keys(files).join(', '));
