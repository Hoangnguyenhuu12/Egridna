import { getAssetPath } from '../config/paths';

// Backgrounds a user can pick for the main content area (Profile > Appearance).
// Unsplash photos, served from public/backgrounds rather than the Unsplash CDN
// so showing one sends the viewer's address to nobody else. Every one is
// credited to its photographer wherever it is shown. Each has a 2560px file (quality 85)
// (<id>.webp) and a 320px thumbnail for the pickers (<id>-thumb.webp); `photo`
// is the Unsplash id they were downloaded from.
// Egridna: picker themes, in the order they are shown.
export type BackgroundCategory = 'nature' | 'city' | 'minimal' | 'abstract';
export const BACKGROUND_CATEGORIES: BackgroundCategory[] = [
    'nature',
    'city',
    'minimal',
    'abstract',
];

export interface ContentBackground {
    id: string;
    // Egridna: the theme the picker groups the photo under.
    category: BackgroundCategory;
    name: string;
    photo: string;
    photographer: string;
    username: string;
}

export const CONTENT_BACKGROUNDS: ContentBackground[] = [
    {
        id: 'blue-ink',
        category: 'abstract',
        name: 'Blue Ink',
        photo: '1604871000636-074fa5117945',
        photographer: 'Pawel Czerwinski',
        username: 'pawel_czerwinski',
    },
    {
        id: 'aurora-gradient',
        category: 'abstract',
        name: 'Aurora Gradient',
        photo: '1579546929518-9e396f3cc809',
        photographer: 'Codioful (Formerly Gradienta)',
        username: 'codioful',
    },
    {
        id: 'violet-glow',
        category: 'abstract',
        name: 'Violet Glow',
        photo: '1635776062127-d379bfcba9f8',
        photographer: 'MagicPattern',
        username: 'magicpattern',
    },
    {
        id: 'painted-color',
        category: 'abstract',
        name: 'Painted Color',
        photo: '1541961017774-22349e4a1262',
        photographer: 'Steve A Johnson',
        username: 'steve_j',
    },
    {
        id: 'pastel-strokes',
        category: 'abstract',
        name: 'Pastel Strokes',
        photo: '1629194888885-415f67fc9bc7',
        photographer: 'Kseniya Lapteva',
        username: 'ksushlapush',
    },
    {
        id: 'mural',
        category: 'abstract',
        name: 'Mural',
        photo: '1552250575-e508473b090f',
        photographer: 'Josep Martins',
        username: 'josepmartins',
    },
    {
        id: 'white-curves',
        category: 'minimal',
        name: 'White Curves',
        photo: '1483366774565-c783b9f70e2c',
        photographer: 'Kimon Maritz',
        username: 'kimonmaritz',
    },
    {
        id: 'blue-corner',
        category: 'abstract',
        name: 'Blue Corner',
        photo: '1612089889100-bbcf80456e1f',
        photographer: 'Deyan Sight',
        username: 'deyansight',
    },
    {
        id: 'neon-alley',
        category: 'city',
        name: 'Neon Alley',
        photo: '1561344640-2453889cde5b',
        photographer: 'cheng feng',
        username: 'chengfengrecord',
    },
    {
        id: 'rainy-tokyo',
        category: 'city',
        name: 'Rainy Tokyo',
        photo: '1601042879364-f3947d3f9c16',
        photographer: 'Valentin BEAUVAIS',
        username: 'valentinbvs',
    },
    {
        id: 'misty-forest',
        category: 'nature',
        name: 'Misty Forest',
        photo: '1543871645-b3be1624a0fc',
        photographer: 'Adrian Infernus',
        username: 'adrian_infernus',
    },
    {
        id: 'blue-ridges',
        category: 'nature',
        name: 'Blue Ridges',
        photo: '1552394459-917cbbffbc84',
        photographer: 'Fabrizio Conti',
        username: 'conti_photos',
    },
    {
        id: 'dusk-sky',
        category: 'nature',
        name: 'Dusk Sky',
        photo: '1554034483-04fda0d3507b',
        photographer: 'Adrian Infernus',
        username: 'adrian_infernus',
    },
    {
        id: 'walnut',
        category: 'minimal',
        name: 'Walnut',
        photo: '1576092762791-dd9e2220abd1',
        photographer: 'Nathan Dumlao',
        username: 'nate_dumlao',
    },
    {
        id: 'typewriter',
        category: 'minimal',
        name: 'Typewriter',
        photo: '1505682634904-d7c8d95cdc50',
        photographer: 'Patrick Fore',
        username: 'patrickian4',
    },
    {
        id: 'vintage-camera',
        category: 'minimal',
        name: 'Vintage Camera',
        photo: '1469355331083-1f22d5a747ae',
        photographer: 'Glenn Carstens-Peters',
        username: 'glenncarstenspeters',
    },
    {
        id: 'mountain-river',
        category: 'nature',
        name: 'Mountain River',
        photo: '1516655855035-d5215bcb5604',
        photographer: 'Mark Koch',
        username: 'markk92',
    },
    {
        id: 'turquoise-lake',
        category: 'nature',
        name: 'Turquoise Lake',
        photo: '1559310589-2673bfe16970',
        photographer: 'Adam Vradenburg',
        username: 'vradenburg',
    },
    {
        id: 'ocean-wave',
        category: 'nature',
        name: 'Ocean Wave',
        photo: '1518837695005-2083093ee35b',
        photographer: 'Matt Hardy',
        username: 'matthardy',
    },
    {
        id: 'pink-blossoms',
        category: 'nature',
        name: 'Pink Blossoms',
        photo: '1602615576820-ea14cf3e476a',
        photographer: 'TOMOKO UJI',
        username: 'ujitomo',
    },
    {
        id: 'lavender-field',
        category: 'nature',
        name: 'Lavender Field',
        photo: '1600699260716-d5ed9a3f9efe',
        photographer: 'Dimitri Iakymuk',
        username: 'idmytro',
    },
    {
        id: 'ha-long-bay',
        category: 'city',
        name: 'Ha Long Bay',
        photo: '1643029891412-92f9a81a8c16',
        photographer: 'Marina Lobato',
        username: 'mlobatopl',
    },
    {
        id: 'mu-cang-chai',
        category: 'city',
        name: 'Mu Cang Chai',
        photo: '1609412058473-c199497c3c5d',
        photographer: 'Hoach Le Dinh',
        username: 'hoachld',
    },
    {
        id: 'hoi-an-lanterns',
        category: 'city',
        name: 'Hoi An Lanterns',
        photo: '1563354860-799d15199ac3',
        photographer: 'Thanh Soledas',
        username: 'thanhsoledas',
    },
    {
        id: 'saigon-night',
        category: 'city',
        name: 'Saigon at Night',
        photo: '1557723128-f8691255db09',
        photographer: 'Tron Le',
        username: 'tronle_sg',
    },
    {
        id: 'saigon-river',
        category: 'city',
        name: 'Saigon River',
        photo: '1525576998318-b4736ddba6c3',
        photographer: 'Minh Minh',
        username: 'jamesemyn',
    },
    {
        id: 'glass-panels',
        category: 'minimal',
        name: 'Glass Panels',
        photo: '1499428665502-503f6c608263',
        photographer: 'David Werbrouck',
        username: 'bigkids',
    },
    {
        id: 'sand-wave',
        category: 'minimal',
        name: 'Sand Wave',
        photo: '1533134486753-c833f0ed4866',
        photographer: 'Adrien Olichon',
        username: 'adrienolichon',
    },
    {
        id: 'white-lines',
        category: 'minimal',
        name: 'White Lines',
        photo: '1555432384-3b2fa7b650c9',
        photographer: 'Philippe Oursel',
        username: 'ourselp',
    },
    {
        id: 'white-plates',
        category: 'minimal',
        name: 'White Plates',
        photo: '1503839769273-3a57baad6072',
        photographer: 'Peros Pero',
        username: 'perospero123',
    },
    {
        id: 'water-drop',
        category: 'minimal',
        name: 'Water Drop',
        photo: '1623150502742-6a849aa94be4',
        photographer: 'Milad Fakurian',
        username: 'fakurian',
    },
    {
        id: 'milky-way',
        category: 'abstract',
        name: 'Milky Way',
        photo: '1515705576963-95cad62945b6',
        photographer: 'Dns Dgn',
        username: 'dnsdgn',
    },
    {
        id: 'galaxy',
        category: 'abstract',
        name: 'Galaxy',
        photo: '1464802686167-b939a6910659',
        photographer: 'Jeremy Thomas',
        username: 'jeremythomasphoto',
    },
    {
        id: 'starry-peaks',
        category: 'abstract',
        name: 'Starry Peaks',
        photo: '1519681393784-d120267933ba',
        photographer: 'Benjamin Voros',
        username: 'vorosbenisop',
    },
    {
        id: 'nebula',
        category: 'abstract',
        name: 'Nebula',
        photo: '1516331138075-f3adc1e149cd',
        photographer: 'Alexander Andrews',
        username: 'alex_andrews',
    },
];

// Tint laid over the photo so text that sits straight on the content area
// (headings, task rows) stays readable in both themes.
// Egridna: a light black tint only; the old grey wash made photos look hazy.
export const CONTENT_BACKGROUND_OVERLAY = 'bg-black/5 dark:bg-black/25';

const UTM = 'utm_source=egridna&utm_medium=referral';

export const findContentBackground = (
    id: string | null | undefined
): ContentBackground | undefined =>
    id ? CONTENT_BACKGROUNDS.find((bg) => bg.id === id) : undefined;

export const contentBackgroundUrl = (
    bg: ContentBackground,
    size: 'full' | 'thumb' = 'full'
): string =>
    getAssetPath(
        `backgrounds/${bg.id}${size === 'thumb' ? '-thumb' : ''}.webp`
    );

export const photographerUrl = (bg: ContentBackground): string =>
    `https://unsplash.com/@${bg.username}?${UTM}`;

export const unsplashUrl = `https://unsplash.com/?${UTM}`;

// Egridna: pictures a user uploaded from their own computer are stored in
// ui_settings as "upload:<filename>" and served from /api/uploads/backgrounds.
export const UPLOADED_BACKGROUND_PREFIX = 'upload:';

export const isUploadedBackground = (id: unknown): id is string =>
    typeof id === 'string' && id.startsWith(UPLOADED_BACKGROUND_PREFIX);

export const uploadedBackgroundPath = (id: string): string =>
    `/uploads/backgrounds/${id.slice(UPLOADED_BACKGROUND_PREFIX.length)}`;
