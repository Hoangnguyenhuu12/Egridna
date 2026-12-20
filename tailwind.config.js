// Egridna: the palette follows the mascot and Twemoji. Nothing is pure black
// or pure white: the light grays are Twemoji's slate, the dark
// ones a neutral charcoal, and `black` and `white` are
// the darkest and lightest of them. There is one accent, Twemoji's green;
// blue/indigo/violet/purple and the other greens are all that same scale, so
// every button, link and selection matches. Red and yellow are Twemoji's too.
const slate = {
    50: '#f5f8fa',
    100: '#edf2f5',
    200: '#e1e8ed',
    300: '#d0d3d7',
    400: '#a1a4a9',
    500: '#6b6f75',
    600: '#5a5a5f',
    700: '#434347',
    800: '#303033',
    900: '#262628',
    950: '#1b1b1d',
};
const green = {
    50: '#f3f9ee',
    100: '#e5f2db',
    200: '#cde5bb',
    300: '#b0d596',
    400: '#93c572',
    500: '#77b255',
    600: '#77b255',
    700: '#5c913b',
    800: '#48742d',
    900: '#365722',
    950: '#263c19',
};
const red = {
    50: '#fdf1f3',
    100: '#fbe0e4',
    200: '#f7c3ca',
    300: '#f29aa6',
    400: '#ea596e',
    500: '#dd2e44',
    600: '#dd2e44',
    700: '#be2439',
    800: '#931f30',
    900: '#6b1c28',
    950: '#43151c',
};
const yellow = {
    50: '#fff9ea',
    100: '#fff1cf',
    200: '#ffe6a8',
    300: '#ffd983',
    400: '#ffcc4d',
    500: '#ffac33',
    600: '#f4900c',
    700: '#c2700a',
    800: '#935508',
    900: '#6b400c',
    950: '#42290a',
};
// Text needs more depth than a fill to stay readable on a light page.
const text = {
    gray: { 700: '#4d5d68', 800: '#3f4e58', 900: '#37474f' },
    green: { 500: '#5c913b', 600: '#4c7d2e', 700: '#426d28', 800: '#365722' },
    red: { 500: '#dd2e44', 600: '#cc2840' },
    yellow: { 500: '#d17a0a', 600: '#a65f08', 700: '#8a5008', 800: '#6b400c' },
};
const onAccents = (value) =>
    Object.fromEntries(
        [
            'green',
            'emerald',
            'lime',
            'blue',
            'indigo',
            'sky',
            'violet',
            'purple',
        ].map((name) => [name, value])
    );
const onYellows = (value) => ({ yellow: value, amber: value, orange: value });

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './frontend/**/*.{js,ts,jsx,tsx}', // Your React components
        './app/views/**/*.erb', // Any .erb templates that might remain
    ],
    theme: {
        extend: {
            // Egridna: Nunito for all text, JetBrains Mono for code. Files in
            // public/fonts. Nunito draws light, so each weight is a step up.
            fontFamily: {
                sans: [
                    'Nunito',
                    'ui-sans-serif',
                    'system-ui',
                    'sans-serif',
                    '"Apple Color Emoji"',
                    '"Segoe UI Emoji"',
                ],
                mono: [
                    '"JetBrains Mono"',
                    'ui-monospace',
                    'SFMono-Regular',
                    'Menlo',
                    'Consolas',
                    'monospace',
                ],
            },
            // Egridna: one step larger than Tailwind, easy to read at a glance.
            // Egridna: every page is this wide, so nothing jumps sideways
            // from one page to the next. `page-pad` is for pages that have
            // their side padding on the same element.
            maxWidth: {
                page: '66rem',
                'page-pad': '70rem',
            },
            fontSize: {
                '2xl': ['1.75rem', { lineHeight: '2.25rem' }],
                xs: ['0.8125rem', { lineHeight: '1.125rem' }],
                sm: ['0.9375rem', { lineHeight: '1.375rem' }],
                base: ['1.0625rem', { lineHeight: '1.625rem' }],
            },
            fontWeight: {
                // Page titles ask for light; Duolingo-like titles are bold.
                light: '700',
                normal: '500',
                medium: '600',
                semibold: '700',
                bold: '800',
            },
            colors: {
                black: slate[950],
                white: '#fdfefe',
                gray: slate,
                slate,
                red,
                rose: red,
                ...onAccents(green),
                ...onYellows(yellow),
            },
            textColor: {
                gray: text.gray,
                slate: text.gray,
                red: text.red,
                rose: text.red,
                ...onAccents(text.green),
                ...onYellows(text.yellow),
            },
            spacing: {
                sidebar: 'var(--sidebar-width, 17rem)',
                rail: '5rem',
            },
            keyframes: {
                'scale-in': {
                    '0%': { transform: 'scale(0.8)', opacity: '0.5' },
                    '50%': { transform: 'scale(1.1)' },
                    '100%': { transform: 'scale(1)', opacity: '1' },
                },
                'fade-in': {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                'inbox-row-in': {
                    '0%': { opacity: '0', transform: 'translateY(-5px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'inbox-detach': {
                    '0%': {
                        transform: 'scale(0.985)',
                        boxShadow: '0 0 0 rgba(0,0,0,0)',
                    },
                    '100%': { transform: 'scale(1)' },
                },
            },
            animation: {
                'scale-in': 'scale-in 0.3s ease-out',
                'fade-in': 'fade-in 0.3s ease-out',
                'inbox-row-in': 'inbox-row-in 0.22s ease-out',
                'inbox-detach':
                    'inbox-detach 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)',
            },
        },
    },
    plugins: [],
    // theme: {
    //   extend: {
    //     colors: {
    //       // Override the default colors in dark mode
    //       gray: {
    //         50: '#f9f9f9',  // Lightest gray (near white)
    //         100: '#f0f0f0', // Lighter gray
    //         200: '#e0e0e0', // Lighter gray
    //         300: '#c0c0c0', // Light gray
    //         400: '#a0a0a0', // Gray
    //         500: '#808080', // Neutral gray
    //         600: '#606060', // Darker gray
    //         700: '#404040', // Even darker gray
    //         800: '#202020', // Near black
    //         900: '#101010', // Darkest gray (almost black)
    //       },
    //       background: {
    //         DEFAULT: '#000000', // Black background in dark mode
    //       },
    //       text: {
    //         DEFAULT: '#ffffff', // White text in dark mode
    //       },
    //     },
    //   },
    // },
};
