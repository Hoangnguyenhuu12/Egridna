import React from 'react';
import { getAssetPath } from '../../../config/paths';

// Egridna: pictures from Twemoji, kept in public/twemoji. CC-BY 4.0 asks for
// the credit shown on the About page.
// These are almost black, so dark mode draws them lighter.
const DARK_PICTURES = ['1f3ae', '1f3a7', '1f393', '2328'];

export const twemojiUrl = (file: string) => getAssetPath(`twemoji/${file}.svg`);

export const twemojiClass = (file: string) =>
    DARK_PICTURES.includes(file) ? 'dark:brightness-[2.5]' : '';

type IconProps = Omit<React.SVGProps<SVGSVGElement>, 'ref'> & {
    title?: string;
    titleId?: string;
};

// Takes the same props as a Heroicon, so it can stand in for one anywhere.
export const twemoji = (file: string, name: string) => {
    const Icon = React.forwardRef<SVGSVGElement, IconProps>(
        ({ title, titleId, className, ...rest }, ref) => (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 36 36"
                aria-hidden="true"
                data-slot="icon"
                ref={ref}
                aria-labelledby={titleId}
                className={`${className ?? ''} ${twemojiClass(file)}`.trim()}
                {...rest}
            >
                {title ? <title id={titleId}>{title}</title> : null}
                <image href={twemojiUrl(file)} width="36" height="36" />
            </svg>
        )
    );
    Icon.displayName = name;
    return Icon;
};
