#!/usr/bin/env node
// Egridna: the logo as vector drawings, so it stays sharp at any size. The
// drawing and its colors come from the mascot
// (frontend/components/Shared/hedgehogShape.ts). Writes, into public/:
// - brand/egridna-mark.svg: the mark, for light and dark pages
// - favicon.svg: the same with a larger face, to read in a browser tab
// - wide-logo-dark.svg (black name, for light pages), wide-logo-light.svg
//   and wide-logo-readme.svg (white name, for dark pages)
// The name uses Archivo Black from public/fonts, embedded in the file, so
// it looks the same where the font is not installed.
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
        new RegExp(`export const ${name}\\s*=\\s*'([^']+)'`)
    );
    if (!found) throw new Error(`${name} not found in hedgehogShape.ts`);
    return found[1];
};

const SIZE = 1028;
const brown = read('BROWN');
const eye = (x) => `<ellipse cx="${x}" cy="424" rx="27" ry="37"/>`;
// The logo looks like the mascot's "normal" mood.
const markBody = (faceScale = 1) =>
    `<path d="${read('SPINES')}" fill="${brown}"/>` +
    `<g transform="translate(514 514) scale(${faceScale}) translate(-514 -514)">` +
    `<path d="${read('SKIN')}" fill="${read('CREAM')}"/>` +
    `<g fill="${brown}"><path d="${read('DETAILS')}"/>${eye(428)}${eye(600)}</g></g>`;

const mark = (faceScale) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">${markBody(faceScale)}</svg>\n`;

const font = fs
    .readFileSync(path.join(publicDir, 'fonts', 'ArchivoBlack-latin.woff2'))
    .toString('base64');

// 1558 x 429, the mark on the left.
const wide = (text) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1558 429" width="1558" height="429">` +
    `<style>@font-face{font-family:'Archivo Black';src:url(data:font/woff2;base64,${font}) format('woff2');}</style>` +
    `<g transform="translate(20 30) scale(${369 / SIZE})">${markBody()}</g>` +
    `<text x="440" y="315" font-family="'Archivo Black', sans-serif" font-size="250" fill="${text}">Egridna</text>` +
    '</svg>\n';

const files = {
    'brand/egridna-mark.svg': mark(1),
    'favicon.svg': mark(1.25),
    'wide-logo-dark.svg': wide('#0a0a0a'),
    'wide-logo-light.svg': wide('#ffffff'),
    'wide-logo-readme.svg': wide('#ffffff'),
};
for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(publicDir, name), svg);
}
console.log('wrote', Object.keys(files).join(', '));
