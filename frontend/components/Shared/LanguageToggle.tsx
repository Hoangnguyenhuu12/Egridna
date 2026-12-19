import React from 'react';
import { useTranslation } from 'react-i18next';
import { updateProfile } from '../../utils/profileService';
import { getLocalesPath } from '../../config/paths';

// Egridna: switches between English and Vietnamese in one click, and saves
// the choice to the profile so it stays after the next sign-in.
interface LanguageToggleProps {
    className?: string;
}

const LanguageToggle: React.FC<LanguageToggleProps> = ({ className = '' }) => {
    const { t, i18n } = useTranslation();
    const current = i18n?.language?.startsWith('vi') ? 'vi' : 'en';
    const next = current === 'vi' ? 'en' : 'vi';

    const handleClick = async () => {
        if (!i18n) return;
        // Load the strings first, so every part of the page redraws in the
        // new language at once.
        if (!i18n.hasResourceBundle(next, 'translation')) {
            try {
                const response = await fetch(
                    getLocalesPath(`${next}/translation.json`)
                );
                if (response.ok) {
                    i18n.addResourceBundle(
                        next,
                        'translation',
                        await response.json(),
                        true,
                        true
                    );
                }
            } catch (error) {
                console.error('Failed to load language', error);
            }
        }
        await i18n.changeLanguage(next);
        document.documentElement.lang = next;
        try {
            const profile = await updateProfile({ language: next });
            // Ready-made habits and rewards got their name in the new
            // language; every list on the page still shows the old one.
            if (profile?.renamed_items) window.location.reload();
        } catch (error) {
            console.error('Failed to save language', error);
        }
    };

    const label =
        next === 'vi'
            ? t('profile.switchToVietnamese', 'Switch to Vietnamese')
            : t('profile.switchToEnglish', 'Switch to English');

    return (
        <button
            type="button"
            onClick={handleClick}
            className={className}
            aria-label={label}
            title={label}
            data-testid="language-toggle"
        >
            <span className="text-[10px] font-semibold leading-none max-sm:text-xs">
                {current.toUpperCase()}
            </span>
        </button>
    );
};

export default LanguageToggle;
