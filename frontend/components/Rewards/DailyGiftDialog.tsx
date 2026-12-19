import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { BIG_BUTTON } from '../../constants/bigButton';
import { openDailyGift } from '../../utils/rewardsService';
import Hedgehog from '../Shared/Hedgehog';
import { useToast } from '../Shared/ToastContext';
import RewardIcon, { CoinIcon } from './RewardIcon';

interface DailyGiftDialogProps {
    goal: number;
    gift: number;
    onClose: () => void;
}

// Egridna: the well-done screen. The first tap opens the gift, the second
// goes back to the list.
const DailyGiftDialog: React.FC<DailyGiftDialogProps> = ({
    goal,
    gift,
    onClose,
}) => {
    const { t } = useTranslation();
    const { showErrorToast } = useToast();
    const [won, setWon] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const buttonRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        buttonRef.current?.focus();
        return () => previous?.focus?.();
    }, []);

    // Keeps keys, Tab included, inside the dialog: it has one button.
    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
        } else if (event.key === 'Tab') {
            event.preventDefault();
            buttonRef.current?.focus();
        }
    };

    const openGift = async () => {
        if (busy) return;
        setBusy(true);
        try {
            setWon((await openDailyGift()).amount);
        } catch {
            showErrorToast(
                t('egridna.goal.error', 'Could not open the gift. Try again.')
            );
            onClose();
        } finally {
            setBusy(false);
        }
    };

    const opened = won !== null;
    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 motion-safe:animate-fade-in"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="daily-gift-title"
                data-testid="daily-gift-dialog"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={onKeyDown}
                className="flex w-full max-w-sm flex-col items-center rounded-2xl bg-white p-6 text-center text-gray-900 shadow-xl dark:bg-gray-800 dark:text-gray-100"
            >
                <Hedgehog
                    mood="done"
                    showName
                    className="h-40 w-40 motion-safe:animate-scale-in"
                />
                <div aria-live="polite">
                    <h2
                        id="daily-gift-title"
                        className="mt-4 text-2xl font-semibold"
                    >
                        {opened
                            ? t('egridna.goal.won', '+{{n}} coins!', { n: won })
                            : t('egridna.goal.reached', '{{goal}} done!', {
                                  goal,
                              })}
                    </h2>
                    <p className="mt-1 text-gray-600 dark:text-gray-300">
                        {opened
                            ? t(
                                  'egridna.goal.wonText',
                                  'That is plenty for today. The rest is a bonus.'
                              )
                            : t(
                                  'egridna.goal.reachedText',
                                  'Well done. There is a gift for you.'
                              )}
                    </p>
                </div>
                <span
                    key={opened ? 'coin' : 'gift'}
                    className="my-5 motion-safe:animate-scale-in"
                >
                    {opened ? (
                        <CoinIcon className="h-16 w-16" />
                    ) : (
                        <RewardIcon icon="bigGift" className="h-16 w-16" />
                    )}
                </span>
                <button
                    ref={buttonRef}
                    type="button"
                    aria-disabled={busy}
                    onClick={opened ? onClose : openGift}
                    className={BIG_BUTTON}
                >
                    {opened
                        ? t('egridna.goal.continue', 'Continue')
                        : t('egridna.goal.openFor', 'Open it (+{{n}} coins)', {
                              n: gift,
                          })}
                </button>
            </div>
        </div>,
        document.body
    );
};

export default DailyGiftDialog;
