import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@heroicons/react/24/outline';
import { BIG_BUTTON } from '../../constants/bigButton';
import { SURFACE } from '../../constants/colorPalette';
import { applyStarter, StarterResult } from '../../utils/onboardingService';
import { showStartHint } from '../../utils/startHint';
import RewardIcon, { CoinIcon } from '../Rewards/RewardIcon';
import Hedgehog from '../Shared/Hedgehog';
import StartBubble from '../Shared/StartBubble';

// Egridna: the guide at /welcome that every account sees once, two taps long:
// what the app does, then a few habits to begin with. The answer is recorded
// as the "empty" starter, so the page never comes back on its own. The About
// page opens it again (replay), where nothing is recorded unless habits were
// picked.

const MAX_PICKS = 3;

interface WelcomeProps {
    replay?: boolean;
    onDone: (result: StarterResult | null) => void;
}

const nodeClass =
    'flex h-16 w-16 items-center justify-center rounded-full border-b-[6px]';

const Welcome: React.FC<WelcomeProps> = ({ replay = false, onDone }) => {
    const { t } = useTranslation();
    const [step, setStep] = useState(0);
    const [picked, setPicked] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const habits = [
        t('egridna.welcome.habits.water', 'Drink water'),
        t('egridna.welcome.habits.walk', 'Take a walk'),
        t('egridna.welcome.habits.read', 'Read a few pages'),
        t('egridna.welcome.habits.tidy', 'Tidy up for 5 minutes'),
        t('egridna.welcome.habits.study', 'Study for 15 minutes'),
        t('egridna.welcome.habits.sleep', 'Go to bed on time'),
    ];

    const toggle = (name: string) =>
        setPicked((current) =>
            current.includes(name)
                ? current.filter((other) => other !== name)
                : current.length < MAX_PICKS
                  ? [...current, name]
                  : current
        );

    const finish = async (names: string[]) => {
        if (busy) return;
        if (replay && names.length === 0) {
            onDone(null);
            return;
        }
        setBusy(true);
        setFailed(false);
        try {
            const result = await applyStarter({
                key: 'empty',
                ...(names.length > 0 && {
                    habits: names.map((name) => ({ name, period: 'daily' })),
                }),
            });
            showStartHint();
            onDone(result);
        } catch (error) {
            console.error('Could not finish the welcome page:', error);
            setFailed(true);
            setBusy(false);
        }
    };

    const line =
        step === 0
            ? t(
                  'egridna.welcome.hello',
                  'Hi! Do something small, get coins, buy yourself a treat.'
              )
            : t('egridna.welcome.pick', 'What do you want to do every day?');

    const path = [
        {
            label: t('egridna.welcome.do', 'Finish one thing'),
            icon: <CheckIcon className="h-8 w-8 text-white" strokeWidth={4} />,
            color: 'border-green-800 bg-green-600',
            shift: '',
        },
        {
            label: t('egridna.welcome.coins', 'Get coins'),
            icon: <CoinIcon className="h-8 w-8" />,
            color: 'border-gray-300 bg-gray-200 dark:border-gray-800 dark:bg-gray-600',
            shift: 'translate-x-10',
        },
        {
            label: t('egridna.welcome.treat', 'Buy a treat'),
            icon: <RewardIcon icon="bigGift" className="h-8 w-8" />,
            color: 'border-gray-300 bg-gray-200 dark:border-gray-800 dark:bg-gray-600',
            shift: '-translate-x-4',
        },
    ];

    return (
        <div
            className="flex w-full justify-center px-4 py-3 sm:px-6"
            data-testid="welcome-page"
        >
            <section
                className={`${SURFACE.card} flex w-full max-w-xl flex-col gap-4 rounded-2xl p-4 sm:gap-6 sm:p-8`}
            >
                <div className="flex items-center gap-4">
                    <div
                        role="progressbar"
                        aria-label={t('egridna.welcome.progress', 'Guide')}
                        aria-valuenow={step + 1}
                        aria-valuemin={0}
                        aria-valuemax={2}
                        className="h-3.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600"
                    >
                        <div
                            className="h-full rounded-full bg-green-600 transition-all duration-500 dark:bg-green-500"
                            style={{ width: `${(step + 1) * 50}%` }}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => finish([])}
                        disabled={busy}
                        data-testid="welcome-skip"
                        className="-my-2 min-h-11 rounded-xl px-2 text-base font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    >
                        {t('egridna.welcome.skip', 'Skip')}
                    </button>
                </div>

                <div className="flex items-center gap-4">
                    <Hedgehog className="h-20 w-20 shrink-0 sm:h-28 sm:w-28" />
                    <h1 className="relative min-w-0 rounded-2xl border-2 border-gray-300 px-4 py-3 text-base font-bold sm:text-lg text-gray-900 dark:border-gray-500 dark:text-gray-100">
                        <span
                            aria-hidden="true"
                            className={`absolute -left-[8px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800`}
                        />
                        {line}
                    </h1>
                </div>

                {step === 0 ? (
                    <>
                        <ol className="mx-auto flex flex-col items-center gap-3 sm:gap-5">
                            {path.map(({ label, icon, color, shift }, i) => (
                                <li
                                    key={label}
                                    className={`flex flex-col items-center gap-1 sm:gap-2 ${shift}`}
                                >
                                    {i === 0 && (
                                        <StartBubble>
                                            {t(
                                                'egridna.welcome.start',
                                                'Start'
                                            )}
                                        </StartBubble>
                                    )}
                                    {i === 0 ? (
                                        <span className="rounded-full border-[6px] border-gray-200 p-1.5 dark:border-gray-600">
                                            <span
                                                className={`${nodeClass} ${color}`}
                                            >
                                                {icon}
                                            </span>
                                        </span>
                                    ) : (
                                        <span
                                            className={`${nodeClass} ${color}`}
                                        >
                                            {icon}
                                        </span>
                                    )}
                                    <span className="text-base font-bold text-gray-700 dark:text-gray-200">
                                        {label}
                                    </span>
                                </li>
                            ))}
                        </ol>
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            data-testid="welcome-next"
                            className={`${BIG_BUTTON} uppercase tracking-wide`}
                        >
                            {t('egridna.welcome.next', 'Continue')}
                        </button>
                    </>
                ) : (
                    <>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {habits.map((name) => {
                                const on = picked.includes(name);
                                return (
                                    <button
                                        key={name}
                                        type="button"
                                        aria-pressed={on}
                                        disabled={
                                            !on && picked.length >= MAX_PICKS
                                        }
                                        onClick={() => toggle(name)}
                                        className={`flex min-h-[56px] items-center justify-between gap-2 border-2 px-4 py-2 text-left text-base ${
                                            on
                                                ? 'rounded-xl border-green-600 bg-green-50 font-extrabold text-green-700 dark:border-green-500 dark:bg-green-900/30 dark:text-green-300'
                                                : 'border border-gray-300 text-gray-800 dark:border-gray-500 dark:text-gray-100'
                                        }`}
                                    >
                                        {name}
                                        {on && (
                                            <CheckIcon
                                                className="h-5 w-5 shrink-0"
                                                strokeWidth={3}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="-mt-2 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'egridna.welcome.upTo',
                                'Pick up to {{n}}. You can change them any time.',
                                { n: MAX_PICKS }
                            )}
                        </p>
                        {failed && (
                            <p
                                className="font-bold text-red-600 dark:text-red-300"
                                role="alert"
                            >
                                {t(
                                    'egridna.saveFailed',
                                    'Could not save. Check your connection and try again.'
                                )}
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={() => finish(picked)}
                            disabled={busy || picked.length === 0}
                            data-testid="welcome-start"
                            className={`${BIG_BUTTON} uppercase tracking-wide`}
                        >
                            {t('egridna.welcome.start', 'Start')}
                        </button>
                    </>
                )}
            </section>
        </div>
    );
};

export default Welcome;
