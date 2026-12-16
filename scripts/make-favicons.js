// Builds the Egridna logo, favicons and app icons from one picture.
// Usage: node scripts/make-favicons.js <picture.png>
//
// The white around the picture is cut away: every near-white pixel that can
// be reached from the edge becomes transparent, so the white inside the
// mark (the face) stays. Then it writes, into public/:
// - brand/egridna-mark.png: the cut-out mark
// - favicon-16/32/48.png, favicon.png, apple-touch-icon.png, icon-logo.png
// - favicon.ico, favicon-light.ico, favicon-dark.ico
// - wide-logo-dark.png (for light pages) and wide-logo-light.png (for dark
//   pages, the mark inverted): the mark with the name "Egridna", then
//   redrawn by make-wordmark.js with the name in Archivo Black.
// Renders with the installed Microsoft Edge through playwright-core.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const source = path.resolve(process.argv[2] || '');
const publicDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(source)) {
    console.error('Picture not found:', source);
    process.exit(1);
}

const ICONS = {
    'favicon-16.png': [16, 0.02],
    'favicon-32.png': [32, 0.02],
    'favicon.png': [32, 0.02],
    'favicon-48.png': [48, 0.02],
    'apple-touch-icon.png': [180, 0.08],
    'icon-logo.png': [512, 0.08],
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
    const mime = source.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    const dataUrl = `data:${mime};base64,${fs.readFileSync(source).toString('base64')}`;
    const results = await page.evaluate(
        async ({ dataUrl, icons }) => {
            const img = new Image();
            img.src = dataUrl;
            await img.decode();
            const W = img.width;
            const H = img.height;
            const c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const im = ctx.getImageData(0, 0, W, H);
            const px = im.data;
            const lum = (i) => (px[i] + px[i + 1] + px[i + 2]) / 3;

            // Flood fill the outside white from the border.
            const outside = new Uint8Array(W * H);
            const stack = [];
            const push = (x, y) => {
                if (x < 0 || y < 0 || x >= W || y >= H) return;
                const k = y * W + x;
                if (outside[k]) return;
                if (lum(k * 4) < 200) return;
                outside[k] = 1;
                stack.push(k);
            };
            for (let x = 0; x < W; x++) {
                push(x, 0);
                push(x, H - 1);
            }
            for (let y = 0; y < H; y++) {
                push(0, y);
                push(W - 1, y);
            }
            while (stack.length) {
                const k = stack.pop();
                const x = k % W;
                const y = (k - x) / W;
                push(x + 1, y);
                push(x - 1, y);
                push(x, y + 1);
                push(x, y - 1);
            }
            // Outside pixels go transparent; the grey fringe next to them
            // becomes black with its darkness as alpha, so edges stay smooth.
            let x0 = W,
                y0 = H,
                x1 = 0,
                y1 = 0;
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    const k = y * W + x;
                    const i = k * 4;
                    if (outside[k]) {
                        px[i + 3] = 0;
                        continue;
                    }
                    const nearOutside =
                        (x > 0 && outside[k - 1]) ||
                        (x < W - 1 && outside[k + 1]) ||
                        (y > 0 && outside[k - W]) ||
                        (y < H - 1 && outside[k + W]);
                    if (nearOutside) {
                        const a = Math.round(255 - lum(i));
                        px[i] = px[i + 1] = px[i + 2] = 0;
                        px[i + 3] = Math.max(0, Math.min(255, a * 1.2));
                    }
                    if (px[i + 3] > 24) {
                        if (x < x0) x0 = x;
                        if (x > x1) x1 = x;
                        if (y < y0) y0 = y;
                        if (y > y1) y1 = y;
                    }
                }
            }
            ctx.putImageData(im, 0, 0);

            // The cut-out mark, trimmed to a square.
            const side = Math.max(x1 - x0, y1 - y0) + 1;
            const cx = (x0 + x1) / 2;
            const cy = (y0 + y1) / 2;
            const crop = (size, pad, invert = false) => {
                const o = document.createElement('canvas');
                o.width = size;
                o.height = size;
                const octx = o.getContext('2d');
                octx.imageSmoothingQuality = 'high';
                if (invert) octx.filter = 'invert(1)';
                const src = side * (1 + pad * 2);
                octx.drawImage(
                    c,
                    cx - src / 2,
                    cy - src / 2,
                    src,
                    src,
                    0,
                    0,
                    size,
                    size
                );
                return o;
            };
            const b64 = (canvas) => canvas.toDataURL('image/png').split(',')[1];

            const out = { 'brand/egridna-mark.png': b64(crop(1024, 0)) };
            for (const [name, [size, pad]] of Object.entries(icons)) {
                out[name] = b64(crop(size, pad));
            }

            // Wide logos, 1558x429 like the old ones: mark, then the name.
            const wide = (dark) => {
                const o = document.createElement('canvas');
                o.width = 1558;
                o.height = 429;
                const octx = o.getContext('2d');
                octx.drawImage(crop(369, 0, dark), 20, 30);
                octx.fillStyle = dark ? '#ffffff' : '#0a0a0a';
                octx.font =
                    "600 250px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
                octx.textBaseline = 'alphabetic';
                octx.fillText('Egridna', 450, 305);
                return o;
            };
            out['wide-logo-dark.png'] = b64(wide(false));
            out['wide-logo-light.png'] = b64(wide(true));
            return out;
        },
        { dataUrl, icons: ICONS }
    );
    await browser.close();

    fs.mkdirSync(path.join(publicDir, 'brand'), { recursive: true });
    const png = {};
    for (const [name, data] of Object.entries(results)) {
        png[name] = Buffer.from(data, 'base64');
        fs.writeFileSync(path.join(publicDir, name), png[name]);
    }
    const icoFile = ico([
        { size: 16, data: png['favicon-16.png'] },
        { size: 32, data: png['favicon-32.png'] },
        { size: 48, data: png['favicon-48.png'] },
    ]);
    for (const name of [
        'favicon.ico',
        'favicon-light.ico',
        'favicon-dark.ico',
    ]) {
        fs.writeFileSync(path.join(publicDir, name), icoFile);
    }
    console.log('wrote', Object.keys(png).length, 'png and 3 ico');
    // Egridna: the wide logos are redrawn with the name in Archivo Black.
    require('child_process').execFileSync(
        process.execPath,
        [path.join(__dirname, 'make-wordmark.js')],
        { stdio: 'inherit' }
    );
})();
