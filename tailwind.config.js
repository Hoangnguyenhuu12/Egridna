// Egridna: black and white. Grays are neutral and run to pure black, and the
// blue/indigo/violet/purple accents become the same black-and-white scale,
// so every button, link and selection reads in black (white in dark mode).
// Red, green, amber and the colors users pick for their own items stay.
const neutral = {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#262626',
    800: '#171717',
    900: '#0a0a0a',
    950: '#000000',
};
const mono = {
    50: '#f5f5f5',
    100: '#e5e5e5',
    200: '#d4d4d4',
    300: '#e5e5e5',
    400: '#d4d4d4',
    500: '#262626',
    600: '#171717',
    700: '#0a0a0a',
    800: '#262626',
    900: '#171717',
    950: '#0a0a0a',
};

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './frontend/**/*.{js,ts,jsx,tsx}', // Your React components
        './app/views/**/*.erb', // Any .erb templates that might remain
    ],
    theme: {
        extend: {
            // Egridna: Inter for all text, JetBrains Mono for code, Archivo Black
            // only for the Egridna name (font-brand). Files in public/fonts.
            fontFamily: {
                sans: [
                    'Inter',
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
                brand: ['"Archivo Black"', 'Inter', 'sans-serif'],
            },
            colors: {
                gray: neutral,
                blue: mono,
                indigo: mono,
                sky: mono,
                violet: mono,
                purple: mono,
            },
            spacing: {
                sidebar: 'var(--sidebar-width, 22rem)',
                rail: '3.5rem',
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
