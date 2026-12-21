import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { switchLanguage } from '../../utils/switchLanguage';

// Egridna: switches between English and Vietnamese in one click, and saves
// the choice to the profile so it stays after the next sign-in.
interface LanguageToggleProps {
    className?: string;
}

const LanguageToggle: React.FC<LanguageToggleProps> = ({ className = '' }) => {
    const { t, i18n } = useTranslation();
    const current = i18n?.language?.startsWith('vi') ? 'vi' : 'en';
    const next = current === 'vi' ? 'en' : 'vi';

    const [busy, setBusy] = useState(false);

    const handleClick = async () => {
        if (!i18n || busy) return;
        setBusy(true);
        try {
            await switchLanguage(i18n, next);
        } finally {
            setBusy(false);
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
            aria-busy={busy}
            className={className}
            aria-label={label}
            title={label}
            data-testid="language-toggle"
        >
            <span className="text-sm font-extrabold leading-none">
                {current.toUpperCase()}
            </span>
        </button>
    );
};

export default LanguageToggle;
