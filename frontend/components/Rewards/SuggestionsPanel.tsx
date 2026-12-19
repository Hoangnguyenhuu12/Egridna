import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SURFACE } from '../../constants/colorPalette';
import {
    SUGGESTIONS,
    SUGGESTION_GROUPS,
    Suggestion,
    SuggestionGroup,
    timesPerWeek,
} from '../../constants/egridnaSuggestions';
import { createHabit, fetchHabits } from '../../utils/habitsService';
import { createReward, fetchRewards } from '../../utils/rewardsService';
import { createTask } from '../../utils/tasksService';
import { scheduleSummary } from '../../utils/habitUtils';
import { CoinIcon } from './RewardIcon';
import { useStore } from '../../store/useStore';
import { Task } from '../../entities/Task';

// Egridna: pick from ready-made habits, tasks and rewards, changing names and
// coins first if needed.

interface Row {
    suggestion: Suggestion;
    name: string;
    coins: string;
    selected: boolean;
    added: boolean;
}

interface SuggestionsPanelProps {
    onClose: () => void;
    onAdded: () => void;
}

const MAX_TASK_COINS = 5;
const MAX_REWARD_COST = 100000;

const sameName = (a: string, b: string) =>
    a.trim().toLowerCase() === b.trim().toLowerCase();

const validCoins = (row: Row) => {
    const coins = Number(row.coins);
    const isReward = row.suggestion.group === 'rewards';
    return (
        row.coins.trim() !== '' &&
        Number.isInteger(coins) &&
        coins >= (isReward ? 1 : 0) &&
        coins <= (isReward ? MAX_REWARD_COST : MAX_TASK_COINS)
    );
};

const add = ({ suggestion, name, coins }: Row): Promise<unknown> => {
    const amount = Number(coins);
    if (suggestion.group === 'rewards') {
        return createReward({
            name: name.trim(),
            cost: amount,
            icon: suggestion.icon ?? null,
        });
    }
    if (suggestion.habit) {
        return createHabit({
            name: name.trim(),
            reward_coins: amount,
            ...suggestion.habit,
        });
    }
    return createTask({
        name: name.trim(),
        reward_coins: amount,
        status: 'not_started',
    } as Task);
};

const SuggestionsPanel: React.FC<SuggestionsPanelProps> = ({
    onClose,
    onAdded,
}) => {
    const { t, i18n } = useTranslation();
    const language = (i18n.language || 'vi').startsWith('en') ? 'en' : 'vi';
    const loadHabits = useStore((state) => state.habitsStore.loadHabits);
    const [rows, setRows] = useState<Row[] | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Anything already there, in either language, is not offered twice.
    useEffect(() => {
        let cancelled = false;
        Promise.all([fetchHabits(), fetchRewards()])
            .then(([habits, rewards]) => {
                if (cancelled) return;
                setRows(
                    SUGGESTIONS.map((suggestion) => {
                        const existing =
                            suggestion.group === 'rewards' ? rewards : habits;
                        const added =
                            suggestion.group !== 'tasks' &&
                            existing.some((item) =>
                                Object.values(suggestion.name).some((name) =>
                                    sameName(item.name, name)
                                )
                            );
                        return {
                            suggestion,
                            name: suggestion.name[language],
                            coins: String(suggestion.coins),
                            selected: suggestion.selected && !added,
                            added,
                        };
                    })
                );
            })
            .catch((e) => {
                if (!cancelled) setError((e as Error).message);
            });
        return () => {
            cancelled = true;
        };
    }, [language]);

    const patch = (id: string, changes: Partial<Row>) =>
        setRows(
            (current) =>
                current?.map((row) =>
                    row.suggestion.id === id ? { ...row, ...changes } : row
                ) ?? null
        );

    const chosen = useMemo(
        () => (rows ?? []).filter((row) => row.selected && !row.added),
        [rows]
    );
    const ready = chosen.every((row) => row.name.trim() && validCoins(row));
    const weekly = chosen.reduce(
        (sum, row) =>
            row.suggestion.habit && validCoins(row)
                ? sum + Number(row.coins) * timesPerWeek(row.suggestion.habit)
                : sum,
        0
    );

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            // One at a time: if one fails, the ones before it are marked as
            // added and are not sent again.
            for (const row of chosen) {
                await add(row);
                patch(row.suggestion.id, { added: true, selected: false });
            }
            onClose();
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setSaving(false);
            loadHabits();
            onAdded();
        }
    };

    const groupTitle: Record<SuggestionGroup, string> = {
        care: t('rewards.suggestions.care', 'Hygiene and sleep'),
        study: t('rewards.suggestions.study', 'Study'),
        training: t('rewards.suggestions.training', 'Training and hobbies'),
        home: t('rewards.suggestions.home', 'Home'),
        tasks: t('rewards.suggestions.tasks', 'One-off tasks'),
        rewards: t('rewards.suggestions.rewards', 'Rewards'),
    };

    return (
        <section
            aria-label={t('rewards.suggestions.open', 'Suggestions')}
            className={`${SURFACE.card} rounded-xl p-4 mb-6`}
        >
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                {t(
                    'rewards.suggestions.hint',
                    'Tick what you want, change the name or coins, then add. You can edit or delete everything later.'
                )}
            </p>

            {rows === null && !error && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('common.loading', 'Loading...')}
                </p>
            )}

            <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
                {rows !== null &&
                    SUGGESTION_GROUPS.map((group) => (
                        <fieldset key={group} className="min-w-0">
                            <legend className="mb-1 text-sm font-semibold text-gray-700 dark:text-gray-200">
                                {groupTitle[group]}
                            </legend>
                            {rows
                                .filter((row) => row.suggestion.group === group)
                                .map((row) => {
                                    const { id, habit } = row.suggestion;
                                    const disabled = row.added || saving;
                                    const schedule =
                                        habit &&
                                        scheduleSummary(t, habit as Task);
                                    return (
                                        <div
                                            key={id}
                                            className={`flex items-center gap-2 py-1 ${row.added ? 'opacity-50' : ''}`}
                                        >
                                            <input
                                                type="checkbox"
                                                aria-label={row.name}
                                                checked={
                                                    row.selected || row.added
                                                }
                                                disabled={disabled}
                                                onChange={(e) =>
                                                    patch(id, {
                                                        selected:
                                                            e.target.checked,
                                                    })
                                                }
                                                className="h-4 w-4 flex-shrink-0"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <input
                                                    aria-label={t(
                                                        'rewards.name',
                                                        'Name'
                                                    )}
                                                    value={row.name}
                                                    maxLength={120}
                                                    disabled={disabled}
                                                    onChange={(e) =>
                                                        patch(id, {
                                                            name: e.target
                                                                .value,
                                                        })
                                                    }
                                                    className="w-full rounded-md border border-transparent bg-transparent px-1 py-1 text-sm hover:border-gray-300 focus:border-gray-400 dark:text-white dark:hover:border-gray-600"
                                                />
                                                {schedule && (
                                                    <span className="block px-1 text-xs text-gray-500 dark:text-gray-400">
                                                        {schedule}
                                                    </span>
                                                )}
                                            </div>
                                            {row.added ? (
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    {t(
                                                        'rewards.suggestions.added',
                                                        'Added'
                                                    )}
                                                </span>
                                            ) : (
                                                <input
                                                    type="number"
                                                    inputMode="numeric"
                                                    min={
                                                        group === 'rewards'
                                                            ? 1
                                                            : 0
                                                    }
                                                    max={
                                                        group === 'rewards'
                                                            ? MAX_REWARD_COST
                                                            : MAX_TASK_COINS
                                                    }
                                                    aria-label={`${t('rewards.taskCoins', 'Coins')}: ${row.name}`}
                                                    aria-invalid={
                                                        !validCoins(row)
                                                    }
                                                    value={row.coins}
                                                    disabled={disabled}
                                                    onChange={(e) =>
                                                        patch(id, {
                                                            coins: e.target
                                                                .value,
                                                        })
                                                    }
                                                    className={`w-16 rounded-md border bg-transparent px-2 py-1 text-right text-sm tabular-nums dark:text-white ${
                                                        validCoins(row)
                                                            ? 'border-gray-300 dark:border-gray-600'
                                                            : 'border-red-500'
                                                    }`}
                                                />
                                            )}
                                            <CoinIcon className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                                        </div>
                                    );
                                })}
                        </fieldset>
                    ))}
            </div>

            {error && (
                <p
                    role="alert"
                    className="mt-4 text-sm text-red-700 dark:text-red-300"
                >
                    {error}
                </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                <span className="mr-auto text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'rewards.suggestions.weekly',
                        'Doing all the ticked habits earns about {{coins}} coins a week.',
                        { coins: weekly }
                    )}
                </span>
                <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="px-3 py-1.5 text-sm rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={save}
                    disabled={saving || chosen.length === 0 || !ready}
                    className="px-3 py-1.5 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50"
                >
                    {saving
                        ? t('common.saving', 'Saving...')
                        : t('rewards.suggestions.add', 'Add {{n}} items', {
                              n: chosen.length,
                          })}
                </button>
            </div>
        </section>
    );
};

export default SuggestionsPanel;
