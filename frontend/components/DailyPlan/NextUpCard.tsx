import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BIG_BUTTON } from '../../constants/bigButton';
import { SURFACE } from '../../constants/colorPalette';
import StartBubble from '../Shared/StartBubble';
import { CoinIcon } from '../Rewards/RewardIcon';

interface NextUpCardProps {
    name: string;
    detail?: string | null;
    coins: number | null;
    disabled?: boolean;
    onDone: () => void;
    onOpen: () => void;
    // Left out when there is nothing else to switch to.
    onSkip?: () => void;
    // Replaces the Done button, for habits that need an amount or a count.
    control?: React.ReactNode;
    // Points a newcomer at the button.
    hint?: boolean;
}

// Egridna: the one thing to do now. Give it a key per task: the button waits a
// moment when the card changes, so a double tap does not finish two things.
const NextUpCard: React.FC<NextUpCardProps> = ({
    name,
    detail,
    coins,
    disabled,
    onDone,
    onOpen,
    onSkip,
    control,
    hint,
}) => {
    const { t } = useTranslation();
    const [settled, setSettled] = useState(false);
    useEffect(() => {
        const timer = window.setTimeout(() => setSettled(true), 400);
        return () => window.clearTimeout(timer);
    }, []);

    return (
        <section
            data-testid="next-up"
            aria-label={t('egridna.next.title', 'Next up')}
            className={`${SURFACE.card} rounded-2xl p-5 shadow-sm`}
        >
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {t('egridna.next.title', 'Next up')}
                </h3>
                {onSkip && (
                    <button
                        type="button"
                        onClick={onSkip}
                        className="-my-2 -mr-2 min-h-[40px] rounded-lg px-2 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    >
                        {t('egridna.next.skip', 'Something else')}
                    </button>
                )}
            </div>
            <button
                type="button"
                onClick={onOpen}
                className="mt-2 block w-full break-words text-left text-xl font-semibold text-gray-900 hover:underline dark:text-gray-100"
            >
                {name}
            </button>
            <p className="mb-4 mt-1 flex min-h-[20px] items-center gap-3 text-sm tabular-nums text-gray-500 dark:text-gray-400">
                {coins !== null && coins > 0 && (
                    <span className="flex items-center gap-1">
                        <CoinIcon className="h-4 w-4" />+{coins}
                    </span>
                )}
                {detail && <span>{detail}</span>}
            </p>
            {hint && (
                <p className="mb-4 text-center">
                    <StartBubble>
                        {t('egridna.welcome.start', 'Start')}
                    </StartBubble>
                </p>
            )}
            {control ?? (
                <button
                    type="button"
                    data-testid="next-up-done"
                    disabled={disabled || !settled}
                    onClick={onDone}
                    className={`${BIG_BUTTON} disabled:opacity-100`}
                >
                    {t('egridna.next.done', 'Done')}
                </button>
            )}
        </section>
    );
};

export default NextUpCard;
