import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';
import { BIG_BUTTON } from '../../constants/bigButton';
import { SURFACE } from '../../constants/colorPalette';
import {
    FREE_TIMES,
    FreeTime,
    INTERESTS,
    Interest,
    MIN_HABITS,
    SurveyPlan,
    TREATS,
    Treat,
    partOfDay,
    planFromSurvey,
    surveyName,
} from '../../constants/welcomeSurvey';
import { applyStarter, StarterResult } from '../../utils/onboardingService';
import { showStartHint } from '../../utils/startHint';
import RewardIcon, { CoinIcon } from '../Rewards/RewardIcon';
import Hedgehog from '../Shared/Hedgehog';
import { twemojiClass, twemojiUrl } from '../Shared/Icons/twemoji';
import StartBubble from '../Shared/StartBubble';

// Egridna: the guide at /welcome that every account sees once: what the app
// does, three quick questions, then habits, first tasks and rewards picked to
// match. The answers themselves are not kept. The visit is recorded as the
// "empty" starter, so the page never comes back on its own. The About page
// opens it again (replay), where skipping records nothing.

const STEPS = 5;
const PLAN_STEP = STEPS - 1;
const EMPTY_PLAN: SurveyPlan = { habits: [], tasks: [], rewards: [] };

const choiceClass = (on: boolean) =>
    `flex min-h-[56px] items-center gap-3 border-2 px-4 py-2 text-left text-base ${
        on
            ? 'rounded-xl border-green-600 bg-green-50 font-extrabold text-green-700 dark:border-green-500 dark:bg-green-900/30 dark:text-green-300'
            : 'border border-gray-300 text-gray-800 dark:border-gray-500 dark:text-gray-100'
    }`;

const Choice: React.FC<{
    label: string;
    on: boolean;
    icon?: string;
    coins?: number;
    onClick: () => void;
}> = ({ label, on, icon, coins, onClick }) => (
    <button
        type="button"
        aria-pressed={on}
        onClick={onClick}
        className={choiceClass(on)}
    >
        {icon && (
            <img
                src={twemojiUrl(icon)}
                alt=""
                draggable={false}
                className={`h-7 w-7 shrink-0 ${twemojiClass(icon)}`}
            />
        )}
        <span className="min-w-0 flex-1">{label}</span>
        {coins !== undefined && (
            <span className="flex shrink-0 items-center gap-1 text-sm font-bold">
                <CoinIcon className="h-4 w-4" />
                {coins}
            </span>
        )}
    </button>
);

const toggled = <T,>(list: T[], item: T): T[] =>
    list.includes(item)
        ? list.filter((other) => other !== item)
        : [...list, item];

interface WelcomeProps {
    replay?: boolean;
    onDone: (result: StarterResult | null) => void;
}

const nodeClass =
    'flex h-16 w-16 items-center justify-center rounded-full border-b-[6px]';

const Welcome: React.FC<WelcomeProps> = ({ replay = false, onDone }) => {
    const { t, i18n } = useTranslation();
    const [step, setStep] = useState(0);
    const [interests, setInterests] = useState<Interest[]>([]);
    const [time, setTime] = useState<FreeTime | null>(null);
    const [treats, setTreats] = useState<Treat[]>([]);
    // Ids picked on the last step.
    const [picked, setPicked] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);

    const plan = useMemo(
        () =>
            step === PLAN_STEP
                ? planFromSurvey({ interests, treats, time: time ?? 'any' })
                : EMPTY_PLAN,
        [step, interests, treats, time]
    );
    const habitCount = plan.habits.filter(({ id }) =>
        picked.includes(id)
    ).length;

    // The question is read out, and the keyboard starts from it.
    useEffect(() => {
        if (step > 0) heading.current?.focus();
    }, [step]);

    const openPlan = () => {
        const next = planFromSurvey({
            interests,
            treats,
            time: time ?? 'any',
        });
        setPicked([
            ...next.habits.slice(0, MIN_HABITS).map(({ id }) => id),
            ...next.tasks,
            ...next.rewards.map(({ id }) => id),
        ]);
        setStep(PLAN_STEP);
    };

    const name = (id: string) => surveyName(id, i18n.language);

    const save = async (payload: Parameters<typeof applyStarter>[0]) => {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        try {
            const result = await applyStarter(payload);
            showStartHint();
            onDone(result);
        } catch (error) {
            console.error('Could not finish the welcome page:', error);
            setFailed(true);
            setBusy(false);
        }
    };

    const skip = () => {
        if (replay) onDone(null);
        else save({ key: 'empty' });
    };

    const finish = () => {
        const chosen = ({ id }: { id: string }) => picked.includes(id);
        save({
            key: 'empty',
            habits: plan.habits.filter(chosen).map((habit) => ({
                name: name(habit.id),
                period: habit.weekly ? 'weekly' : 'daily',
                times: habit.weekly ?? 1,
                time_of_day: partOfDay(habit, time ?? 'any'),
                coins: habit.coins,
            })),
            tasks: plan.tasks
                .filter((id) => picked.includes(id))
                .map((id) => ({ name: name(id), due: 'today' })),
            rewards: plan.rewards.filter(chosen).map((reward) => ({
                name: name(reward.id),
                cost: reward.coins,
                icon: reward.icon,
            })),
        });
    };

    const line = [
        t(
            'egridna.welcome.hello',
            'Hi! Do something small, get coins, buy yourself a treat.'
        ),
        t('egridna.welcome.askInterests', 'What do you want to take care of?'),
        t('egridna.welcome.askTime', 'When are you usually free?'),
        t('egridna.welcome.askTreats', 'How do you like to treat yourself?'),
        t(
            'egridna.welcome.ready',
            'All picked for you. Tap anything you do not want.'
        ),
    ][step];

    const interestNames: Record<Interest, string> = {
        study: t('egridna.welcome.interests.study', 'Studying'),
        move: t('egridna.welcome.interests.move', 'Moving more'),
        home: t('egridna.welcome.interests.home', 'A tidy home'),
        rest: t('egridna.welcome.interests.rest', 'Sleep and rest'),
        read: t('egridna.welcome.interests.read', 'Reading'),
        music: t('egridna.welcome.interests.music', 'Music'),
        money: t('egridna.welcome.interests.money', 'Money'),
        people: t('egridna.welcome.interests.people', 'Family and friends'),
    };
    const timeNames: Record<FreeTime, string> = {
        morning: t('egridna.welcome.times.morning', 'Morning'),
        afternoon: t('egridna.welcome.times.afternoon', 'Afternoon'),
        evening: t('egridna.welcome.times.evening', 'Evening'),
        any: t('egridna.welcome.times.any', 'It varies'),
    };
    const treatNames: Record<Treat, string> = {
        games: t('egridna.welcome.treats.games', 'Games'),
        watch: t('egridna.welcome.treats.watch', 'Films and videos'),
        food: t('egridna.welcome.treats.food', 'Food and milk tea'),
        shop: t('egridna.welcome.treats.shop', 'Shopping'),
        friends: t('egridna.welcome.treats.friends', 'Going out with friends'),
        scroll: t('egridna.welcome.treats.scroll', 'Scrolling my phone'),
    };

    const grid = 'grid gap-3 sm:grid-cols-2';
    const pickItem = (id: string) =>
        setPicked((current) => toggled(current, id));
    const planItem = ({ id, coins }: { id: string; coins?: number }) => (
        <Choice
            key={id}
            label={name(id)}
            coins={coins}
            on={picked.includes(id)}
            onClick={() => pickItem(id)}
        />
    );
    const nextButton = (disabled: boolean, onClick: () => void) => (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            data-testid="welcome-next"
            className={`${BIG_BUTTON} uppercase tracking-wide`}
        >
            {t('egridna.welcome.next', 'Continue')}
        </button>
    );
    const anyNumber = (
        <p className="-mt-2 text-sm text-gray-500 dark:text-gray-400">
            {t('egridna.welcome.pickAny', 'Pick as many as you like.')}
        </p>
    );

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
                    {step > 0 && (
                        <button
                            type="button"
                            onClick={() => setStep(step - 1)}
                            disabled={busy}
                            aria-label={t('egridna.welcome.back', 'Back')}
                            data-testid="welcome-back"
                            className="-my-2 -ml-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        >
                            <ChevronLeftIcon className="h-6 w-6" />
                        </button>
                    )}
                    <div
                        role="progressbar"
                        aria-label={t('egridna.welcome.progress', 'Guide')}
                        aria-valuenow={step + 1}
                        aria-valuemin={0}
                        aria-valuemax={STEPS}
                        className="h-3.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600"
                    >
                        <div
                            className="h-full rounded-full bg-green-600 transition-all duration-500 dark:bg-green-500"
                            style={{ width: `${((step + 1) * 100) / STEPS}%` }}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={skip}
                        disabled={busy}
                        data-testid="welcome-skip"
                        className="-my-2 min-h-11 rounded-xl px-2 text-base font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    >
                        {t('egridna.welcome.skip', 'Skip')}
                    </button>
                </div>

                <div className="flex items-center gap-4">
                    <Hedgehog className="h-20 w-20 shrink-0 sm:h-28 sm:w-28" />
                    <h1
                        ref={heading}
                        tabIndex={-1}
                        className="relative outline-none min-w-0 rounded-2xl border-2 border-gray-300 px-4 py-3 text-base font-bold sm:text-lg text-gray-900 dark:border-gray-500 dark:text-gray-100"
                    >
                        <span
                            aria-hidden="true"
                            className={`absolute -left-[8px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800`}
                        />
                        {line}
                    </h1>
                </div>

                {step === 0 && (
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
                        {nextButton(false, () => setStep(1))}
                    </>
                )}

                {step === 1 && (
                    <>
                        <div className={grid}>
                            {INTERESTS.map(({ id, icon }) => (
                                <Choice
                                    key={id}
                                    icon={icon}
                                    label={interestNames[id]}
                                    on={interests.includes(id)}
                                    onClick={() =>
                                        setInterests((current) =>
                                            toggled(current, id)
                                        )
                                    }
                                />
                            ))}
                        </div>
                        {anyNumber}
                        {nextButton(interests.length === 0, () => setStep(2))}
                    </>
                )}

                {step === 2 && (
                    <div className={grid}>
                        {FREE_TIMES.map(({ id, icon }) => (
                            <Choice
                                key={id}
                                icon={icon}
                                label={timeNames[id]}
                                on={time === id}
                                onClick={() => {
                                    setTime(id);
                                    setStep(3);
                                }}
                            />
                        ))}
                    </div>
                )}

                {step === 3 && (
                    <>
                        <div className={grid}>
                            {TREATS.map(({ id, icon }) => (
                                <Choice
                                    key={id}
                                    icon={icon}
                                    label={treatNames[id]}
                                    on={treats.includes(id)}
                                    onClick={() =>
                                        setTreats((current) =>
                                            toggled(current, id)
                                        )
                                    }
                                />
                            ))}
                        </div>
                        {anyNumber}
                        {nextButton(treats.length === 0, openPlan)}
                    </>
                )}

                {step === PLAN_STEP && (
                    <>
                        <div role="group" aria-labelledby="welcome-habits">
                            <h2
                                id="welcome-habits"
                                className="mb-2 text-base font-extrabold text-gray-900 dark:text-gray-100"
                            >
                                {t('egridna.welcome.everyDay', 'Habits')}
                            </h2>
                            <div className={grid}>
                                {plan.habits.map(planItem)}
                            </div>
                            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'egridna.welcome.atLeast',
                                    'Pick at least {{n}}. You can change them any time.',
                                    { n: MIN_HABITS }
                                )}
                            </p>
                        </div>
                        <div role="group" aria-labelledby="welcome-tasks">
                            <h2
                                id="welcome-tasks"
                                className="mb-2 text-base font-extrabold text-gray-900 dark:text-gray-100"
                            >
                                {t(
                                    'egridna.welcome.first',
                                    'First things to do'
                                )}
                            </h2>
                            <div className={grid}>
                                {plan.tasks.map((id) => planItem({ id }))}
                            </div>
                        </div>
                        <div role="group" aria-labelledby="welcome-rewards">
                            <h2
                                id="welcome-rewards"
                                className="mb-2 text-base font-extrabold text-gray-900 dark:text-gray-100"
                            >
                                {t('egridna.welcome.rewards', 'Rewards')}
                            </h2>
                            <div className={grid}>
                                {plan.rewards.map(planItem)}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={finish}
                            disabled={busy || habitCount < MIN_HABITS}
                            data-testid="welcome-start"
                            className={`${BIG_BUTTON} sticky bottom-3 z-10 max-lg:-bottom-16 uppercase tracking-wide`}
                        >
                            {t('egridna.welcome.start', 'Start')}
                        </button>
                    </>
                )}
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
            </section>
        </div>
    );
};

export default Welcome;
