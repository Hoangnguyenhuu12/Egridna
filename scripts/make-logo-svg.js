#!/usr/bin/env node
// Egridna: the logo as vector drawings, so it stays sharp at any size.
// Redrawn by hand from the original picture on a 1024 grid, symmetric
// left to right. Writes, into public/:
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
const S = 1024;
const OUT = 6; // outer edge of the teeth
const STEP = 108; // depth of the corner steps and the notches
const TEETH = 7;
const TOOTH = 40;

// One side of the jagged frame, left to right along the top; the other
// three sides are the same points turned by 90 degrees.
function topSide() {
    const start = STEP;
    const end = S - STEP;
    const notch = (end - start - TEETH * TOOTH) / (TEETH - 1);
    const pts = [];
    let x = start;
    for (let i = 0; i < TEETH; i++) {
        pts.push([x, OUT], [x + TOOTH, OUT]);
        x += TOOTH;
        if (i < TEETH - 1) {
            pts.push([x + notch / 2, STEP]);
            x += notch;
        }
    }
    pts.push([end, STEP]);
    return pts;
}

const turn = ([x, y]) => [S - y, x];
const mirror = ([x, y]) => [S - x, y];
const fmt = (pts) =>
    pts.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join(' ');

function frame() {
    let side = topSide();
    const all = [];
    for (let i = 0; i < 4; i++) {
        all.push(...side);
        side = side.map(turn);
    }
    return all;
}

// The small light cuts near each corner.
const sparkle = [
    [160, 190],
    [192, 156],
    [230, 214],
    [212, 232],
];

const both = (pts) => [pts, pts.map(mirror).reverse()];

const darkShapes = [
    ...both([
        [362, 268],
        [420, 320],
        [420, 268],
    ]), // notches between the ears
    ...both([
        [306, 326],
        [324, 293],
        [366, 336],
        [356, 350],
    ]), // ears
    ...both([
        [265, 370],
        [328, 370],
        [265, 432],
    ]),
    ...both([
        [265, 528],
        [345, 528],
        [265, 606],
    ]), // cheeks
    ...both([
        [265, 664],
        [345, 664],
        [345, 679],
        [265, 690],
    ]), // whiskers
    [
        [438, 760],
        [462, 705],
        [562, 705],
        [586, 760],
    ], // chin
];

function markBody(fg, bg) {
    const corners = [];
    let s = sparkle;
    for (let i = 0; i < 4; i++) {
        corners.push(`<polygon points="${fmt(s)}" fill="${bg}"/>`);
        s = s.map(turn);
    }
    return [
        `<polygon points="${fmt(frame())}" fill="${fg}"/>`,
        ...corners,
        `<rect x="265" y="268" width="494" height="492" fill="${bg}"/>`,
        ...darkShapes.map((p) => `<polygon points="${fmt(p)}" fill="${fg}"/>`),
        `<ellipse cx="428" cy="422" rx="27" ry="37" fill="${fg}"/>`,
        `<ellipse cx="596" cy="422" rx="27" ry="37" fill="${fg}"/>`,
        `<ellipse cx="512" cy="476" rx="42" ry="31" fill="${fg}"/>`,
        `<g fill="none" stroke="${fg}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">`,
        '<path d="M410 562 Q512 586 614 562"/>',
        '<path d="M380 612 L466 648 Q482 652 489 638 L500 598"/>',
        '<path d="M644 612 L558 648 Q542 652 535 638 L524 598"/>',
        '</g>',
    ].join('');
}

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
