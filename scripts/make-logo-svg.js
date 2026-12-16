#!/usr/bin/env node
// Egridna: the logo as vector drawings, so it stays sharp at any size.
// Traced from the original picture (scripts/trace-mark.js). Writes, into
// public/:
// - brand/egridna-mark.svg: black mark (white face) for light pages
// - brand/egridna-mark-light.svg: white mark (black face) for dark pages
// - favicon.svg
// - wide-logo-dark.svg (black name) and wide-logo-light.svg (white name and
//   mark), wide-logo-readme.svg (mark as it is, white name, for GitHub)
// The name uses Archivo Black from public/fonts, embedded in the file, so
// it looks the same where the font is not installed.
// Then run make-favicons.js with brand/egridna-mark.svg for the PNG icons.
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const { traceMark } = require('./trace-mark');

// The outlines come from the original drawing (brand/egridna-mark-source.png)
// so the vector mark matches it exactly.
const traced = traceMark(
    path.join(publicDir, 'brand', 'egridna-mark-source.png')
);
const S = traced.size;

// The background colour fills the mark's outer edge; the mark's own colour
// fills every outline with even-odd, so the face and corner cuts show the
// background through it.
const markBody = (fg, bg) =>
    `<path d="${traced.outline}" fill="${bg}"/>` +
    `<path d="${traced.shape}" fill="${fg}" fill-rule="evenodd"/>`;

const mark = (fg, bg) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">${markBody(fg, bg)}</svg>\n`;

// The tab icon follows the browser's light or dark look.
const favicon = () =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">` +
    '<style>.f{fill:#0a0a0a}.b{fill:#fff}.s{stroke:#0a0a0a}' +
    '@media (prefers-color-scheme: dark){.f{fill:#fff}.b{fill:#0a0a0a}.s{stroke:#fff}}</style>' +
    markBody('FG', 'BG')
        .replace(/fill="FG"/g, 'class="f"')
        .replace(/fill="BG"/g, 'class="b"')
        .replace(/stroke="FG"/g, 'class="s"') +
    '</svg>\n';

const font = fs
    .readFileSync(path.join(publicDir, 'fonts', 'ArchivoBlack-latin.woff2'))
    .toString('base64');

// Same layout as the PNG wordmark: 1558 x 429, mark on the left.
function wide(markFg, markBg, text) {
    const scale = 369 / S;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1558 429" width="1558" height="429">` +
        `<style>@font-face{font-family:'Archivo Black';src:url(data:font/woff2;base64,${font}) format('woff2');}</style>` +
        `<g transform="translate(20 30) scale(${scale})">${markBody(markFg, markBg)}</g>` +
        `<text x="440" y="315" font-family="'Archivo Black', sans-serif" font-size="250" fill="${text}">Egridna</text>` +
        '</svg>\n'
    );
}

const BLACK = '#0a0a0a';
const WHITE = '#ffffff';
const files = {
    'brand/egridna-mark.svg': mark(BLACK, WHITE),
    'brand/egridna-mark-light.svg': mark(WHITE, BLACK),
    'favicon.svg': favicon(),
    'wide-logo-dark.svg': wide(BLACK, WHITE, BLACK),
    'wide-logo-light.svg': wide(WHITE, BLACK, WHITE),
    'wide-logo-readme.svg': wide(BLACK, WHITE, WHITE),
};
for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(publicDir, name), svg);
}
console.log('wrote', Object.keys(files).join(', '));
