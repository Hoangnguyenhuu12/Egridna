import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SparklesIcon, TrashIcon } from '@heroicons/react/24/outline';
import { FlagIcon as FlagSolidIcon } from '@heroicons/react/24/solid';
import { SURFACE } from '../../constants/colorPalette';
import NewItemButton from '../Shared/NewItemButton';
import Hedgehog from '../Shared/Hedgehog';
import RewardIcon, { CoinIcon } from './RewardIcon';
import SuggestionsPanel from './SuggestionsPanel';
import RewardMenu from './RewardMenu';
import ShieldCard from './ShieldCard';
import MoreOptions from '../Shared/MoreOptions';
import {
    DEFAULT_REWARD_ICON,
    REWARD_ICONS,
    RewardIconKey,
    rewardIconKey,
} from '../../constants/rewardIcons';
import { suggestedName } from '../../constants/egridnaSuggestions';
import {
    CoinTransaction,
    CoinWallet,
    COINS_CHANGED_EVENT,
    Reward,
    RewardInput,
    createReward,
    deleteReward,
    fetchCoinHistory,
    undoHistoryEntry,
    fetchRewards,
    fetchWallet,
    redeemReward,
    refundPurchase,
    updateReward,
} from '../../utils/rewardsService';
import { useReadyMadeNames } from '../../hooks/useReadyMadeNames';
import NumberInput from '../Shared/NumberInput';

// Egridna: spend the coins earned from tasks on rewards you set yourself.

interface FormState {
    uid?: string;
    name: string;
    cost: string;
    icon: string;
    description: string;
}

const EMPTY_FORM: FormState = {
    name: '',
    cost: '20',
    icon: DEFAULT_REWARD_ICON,
    description: '',
};

const Rewards: React.FC = () => {
    const { t, i18n } = useTranslation();
    const [wallet, setWallet] = useState<CoinWallet | null>(null);
    const [rewards, setRewards] = useState<Reward[]>([]);
    useReadyMadeNames(setWallet, setRewards);
    const [history, setHistory] = useState<CoinTransaction[]>([]);
    const [form, setForm] = useState<FormState | null>(null);
    const [error, setError] = useState<string | null>(null);
    // The purchase just made, with an Undo button for a few seconds.
    const [bought, setBought] = useState<{
        name: string;
        transactionUid: string;
    } | null>(null);
    const [busy, setBusy] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);

    const load = useCallback(async () => {
        try {
            const [w, r, h] = await Promise.all([
                fetchWallet(),
                fetchRewards(),
                fetchCoinHistory(30),
            ]);
            setWallet(w);
            setRewards(r);
            setHistory(h);
        } catch (e) {
            setError((e as Error).message);
        }
    }, []);

    useEffect(() => {
        load();
        const onChange = () => window.setTimeout(load, 400);
        window.addEventListener(COINS_CHANGED_EVENT, onChange);
        return () => window.removeEventListener(COINS_CHANGED_EVENT, onChange);
    }, [load]);

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!form) return;
        const input: RewardInput = {
            name: form.name,
            cost: Number(form.cost),
            icon: form.icon || null,
            description: form.description || null,
        };
        setBusy(true);
        setError(null);
        try {
            if (form.uid) await updateReward(form.uid, input);
            else await createReward(input);
            setForm(null);
            await load();
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const redeem = async (reward: Reward) => {
        setBusy(true);
        setError(null);
        try {
            const result = await redeemReward(reward.uid);
            const purchase = {
                name: reward.name,
                transactionUid: result.transaction_uid,
            };
            setBought(purchase);
            window.setTimeout(
                () =>
                    setBought((current) =>
                        current === purchase ? null : current
                    ),
                10000
            );
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const undoPurchase = async (transactionUid: string) => {
        setBusy(true);
        setError(null);
        try {
            await refundPurchase(transactionUid);
            setBought((current) =>
                current?.transactionUid === transactionUid ? null : current
            );
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    // Egridna: take back a task finished or a habit checked in by mistake.
    const undoEntry = async (transactionUid: string) => {
        setBusy(true);
        setError(null);
        try {
            await undoHistoryEntry(transactionUid);
            setHistory((rows) =>
                rows.filter((row) => row.uid !== transactionUid)
            );
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const toggleTarget = async (reward: Reward) => {
        setError(null);
        try {
            await updateReward(reward.uid, { is_target: !reward.is_target });
            await load();
        } catch (e) {
            setError((e as Error).message);
        }
    };

    const remove = async (reward: Reward) => {
        if (
            !window.confirm(
                t('rewards.confirmDelete', 'Remove "{{name}}"?', {
                    name: reward.name,
                })
            )
        )
            return;
        await deleteReward(reward.uid);
        await load();
    };

    const balance = wallet?.balance ?? 0;
    const formatTime = (iso: string) =>
        new Date(iso).toLocaleString(i18n.language, {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });

    return (
        <div className="w-full max-w-page-pad mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8">
            <div className="flex items-center justify-between gap-2 mb-6">
                <h2 className="text-2xl font-light dark:text-white">
                    {t('rewards.title', 'Rewards')}
                </h2>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        aria-expanded={showSuggestions}
                        onClick={() => setShowSuggestions((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        <SparklesIcon className="h-4 w-4" />
                        {t('rewards.suggestions.open', 'Suggestions')}
                    </button>
                    <NewItemButton
                        label={t('rewards.new', 'New reward')}
                        onClick={() => setForm({ ...EMPTY_FORM })}
                    />
                </div>
            </div>

            {showSuggestions && (
                <SuggestionsPanel
                    onClose={() => setShowSuggestions(false)}
                    onAdded={load}
                />
            )}

            <div className="grid grid-cols-3 gap-3 mb-8">
                <div className={`${SURFACE.card} rounded-xl p-4`}>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {t('rewards.balance', 'Coins')}
                    </div>
                    <div className="flex items-center gap-1.5 text-2xl font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                        <CoinIcon className="h-7 w-7" />
                        {balance}
                    </div>
                </div>
                <div className={`${SURFACE.card} rounded-xl p-4`}>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {t('rewards.earnedToday', 'Earned today')}
                    </div>
                    <div className="text-2xl font-semibold text-green-600 dark:text-green-400 tabular-nums">
                        +{wallet?.today.earned ?? 0}
                    </div>
                </div>
                <div className={`${SURFACE.card} rounded-xl p-4`}>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {t('rewards.spentToday', 'Spent today')}
                    </div>
                    <div className="text-2xl font-semibold text-gray-700 dark:text-gray-200 tabular-nums">
                        {wallet?.today.spent ?? 0}
                    </div>
                </div>
            </div>

            {error && (
                <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-2 text-sm">
                    {error}
                </div>
            )}
            {bought && (
                <div
                    role="status"
                    className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-4 py-2 text-sm"
                >
                    <Hedgehog mood="done" className="h-16 w-16" />
                    <span className="flex-1 text-base font-medium">
                        {t('rewards.redeemed', 'Enjoy it: {{name}}', {
                            name: bought.name,
                        })}
                    </span>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => undoPurchase(bought.transactionUid)}
                        className="font-semibold underline underline-offset-2 disabled:opacity-50"
                    >
                        {t('rewards.undo', 'Undo')}
                    </button>
                </div>
            )}

            {form && (
                <form
                    onSubmit={save}
                    className={`${SURFACE.card} rounded-xl p-4 mb-6 grid gap-3 sm:grid-cols-[1fr_7rem]`}
                >
                    <div
                        role="radiogroup"
                        aria-label={t('rewards.icon', 'Icon')}
                        className="sm:col-span-2 flex flex-wrap gap-1"
                    >
                        {(Object.keys(REWARD_ICONS) as RewardIconKey[]).map(
                            (key) => (
                                <button
                                    key={key}
                                    type="button"
                                    role="radio"
                                    aria-checked={form.icon === key}
                                    aria-label={key}
                                    onClick={() =>
                                        setForm({ ...form, icon: key })
                                    }
                                    className={`rounded-lg p-2 ${
                                        form.icon === key
                                            ? 'bg-gray-200 dark:bg-gray-600'
                                            : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                                    }`}
                                >
                                    <RewardIcon
                                        icon={key}
                                        className="h-6 w-6"
                                    />
                                </button>
                            )
                        )}
                    </div>
                    <input
                        aria-label={t('rewards.name', 'Name')}
                        placeholder={t(
                            'rewards.namePlaceholder',
                            'Bubble tea, a movie, sleeping in...'
                        )}
                        value={form.name}
                        required
                        maxLength={120}
                        autoFocus
                        onChange={(e) =>
                            setForm({ ...form, name: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 dark:text-white"
                    />
                    <NumberInput
                        ariaLabel={t('rewards.cost', 'Cost')}
                        min={1}
                        max={100000}
                        required
                        value={form.cost}
                        onChange={(cost) => setForm({ ...form, cost })}
                        className="w-full"
                    />
                    <input
                        aria-label={t('rewards.description', 'Note')}
                        placeholder={t(
                            'rewards.descriptionPlaceholder',
                            'Note (optional)'
                        )}
                        value={form.description}
                        onChange={(e) =>
                            setForm({ ...form, description: e.target.value })
                        }
                        className="sm:col-span-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 dark:text-white"
                    />
                    <div className="sm:col-span-2 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setForm(null)}
                            className="px-3 py-1.5 text-sm rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="px-3 py-1.5 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50"
                        >
                            {t('common.save', 'Save')}
                        </button>
                    </div>
                </form>
            )}

            <section aria-labelledby="shelf-rewards">
                <h3
                    id="shelf-rewards"
                    className="text-lg font-bold text-gray-500 dark:text-gray-400 mb-3"
                >
                    {t('egridna.shop.rewards', 'Your rewards')}
                </h3>
                {rewards.length === 0 && !form ? (
                    <div
                        className={`${SURFACE.card} flex flex-col items-center gap-3 rounded-xl p-6 text-center text-gray-500 dark:text-gray-400 mb-8`}
                    >
                        <Hedgehog mood="idle" className="h-24 w-24" />
                        {t(
                            'rewards.empty',
                            'Add something you would enjoy, give it a price in coins, and buy it once you have earned it.'
                        )}
                    </div>
                ) : (
                    <ul className="grid gap-3 sm:grid-cols-2 mb-8">
                        {rewards.map((reward) => {
                            const affordable = balance >= reward.cost;
                            const targetLabel = reward.is_target
                                ? t(
                                      'rewards.clearTarget',
                                      'Stop saving up for it'
                                  )
                                : t('rewards.setTarget', 'Save up for this');
                            return (
                                <li
                                    key={reward.uid}
                                    className={`${SURFACE.card} rounded-xl p-4 flex items-center gap-3`}
                                >
                                    <RewardIcon
                                        icon={reward.icon}
                                        className="h-8 w-8"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium dark:text-white truncate">
                                            {reward.name}
                                            {reward.is_target && (
                                                <FlagSolidIcon
                                                    aria-label={t(
                                                        'egridna.savingUp',
                                                        'Saving up for it'
                                                    )}
                                                    className="ml-1.5 inline h-4 w-4 align-[-2px] text-amber-600 dark:text-amber-300"
                                                />
                                            )}
                                        </div>
                                        <div className="text-sm text-amber-600 dark:text-amber-300">
                                            <CoinIcon className="h-4 w-4 align-[-3px]" />{' '}
                                            {reward.cost}
                                            {!affordable && (
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    {' · '}
                                                    {t(
                                                        'rewards.needMore',
                                                        'You need {{count}} more coins',
                                                        {
                                                            count:
                                                                reward.cost -
                                                                balance,
                                                        }
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        {reward.description && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                {reward.description}
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => redeem(reward)}
                                        disabled={busy || !affordable}
                                        className="px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:bg-transparent dark:disabled:bg-transparent disabled:text-gray-400 dark:disabled:text-gray-500 disabled:ring-1 disabled:ring-gray-300 dark:disabled:ring-gray-600 disabled:cursor-not-allowed"
                                    >
                                        {t('rewards.redeem', 'Buy')}
                                    </button>
                                    <RewardMenu
                                        label={t(
                                            'egridna.rewardMenu',
                                            'Options for {{name}}',
                                            { name: reward.name }
                                        )}
                                        items={[
                                            {
                                                label: targetLabel,
                                                onClick: () =>
                                                    toggleTarget(reward),
                                            },
                                            {
                                                label: t('common.edit', 'Edit'),
                                                onClick: () =>
                                                    setForm({
                                                        uid: reward.uid,
                                                        name: reward.name,
                                                        cost: String(
                                                            reward.cost
                                                        ),
                                                        icon: rewardIconKey(
                                                            reward.icon
                                                        ),
                                                        description:
                                                            reward.description ||
                                                            '',
                                                    }),
                                            },
                                            {
                                                label: t(
                                                    'common.delete',
                                                    'Delete'
                                                ),
                                                onClick: () => remove(reward),
                                            },
                                        ]}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            {wallet?.streak && (
                <section aria-labelledby="shelf-streak">
                    <h3
                        id="shelf-streak"
                        className="text-lg font-bold text-gray-500 dark:text-gray-400 mb-3"
                    >
                        {t('egridna.shop.streak', 'Keep your streak')}
                    </h3>
                    <ShieldCard streak={wallet.streak} balance={balance} />
                </section>
            )}

            <div className="mb-6">
                <MoreOptions
                    label={t('egridna.howCoinsWork', 'How do I earn coins?')}
                >
                    {wallet && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'rewards.howToEarn',
                                'Finishing a task earns {{low}} coins for low priority, {{medium}} for medium and {{high}} for high. You can set a different amount on any task.',
                                wallet.defaults
                            )}{' '}
                            {t(
                                'rewards.streakHint',
                                'Habits also earn a bonus when a streak reaches 3, 7, 14, 30, 60, 100 or 365 in a row.'
                            )}{' '}
                            {t(
                                'rewards.visitHint',
                                'Opening the app earns 1 coin a day, with 3 more on day 7 and day 14 in a row and 5 more on day 30.'
                            )}{' '}
                            {t(
                                'rewards.outcomeHint',
                                'Completing a project earns {{project}} coins and achieving a goal earns {{goal}}.',
                                wallet.defaults
                            )}
                        </p>
                    )}
                </MoreOptions>
            </div>

            <h3 className="text-lg font-bold text-gray-500 dark:text-gray-400 mb-3">
                {t('rewards.history', 'History')}
            </h3>
            {history.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'rewards.noHistory',
                        'Finish a task to earn your first coins.'
                    )}
                </p>
            ) : (
                <ul
                    className={`${SURFACE.card} rounded-xl divide-y divide-gray-100 dark:divide-gray-600`}
                >
                    {history.map((row) => (
                        <li
                            key={row.uid}
                            className="flex items-center gap-3 px-4 py-2 text-sm"
                        >
                            <span
                                className={`w-14 text-right font-semibold tabular-nums ${
                                    row.amount > 0
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-red-600 dark:text-red-400'
                                }`}
                            >
                                {row.amount > 0 ? `+${row.amount}` : row.amount}
                            </span>
                            <span className="flex-1 min-w-0">
                                <span className="block truncate dark:text-gray-200">
                                    {row.kind === 'login_streak'
                                        ? t('rewards.loginRunDay', {
                                              defaultValue:
                                                  'Day {{days}} in a row',
                                              days: row.label,
                                          })
                                        : suggestedName(
                                              row.label,
                                              i18n.language
                                          ) ||
                                          t(
                                              `rewards.kind.${row.kind}`,
                                              row.kind
                                          )}
                                </span>
                                {row.label && (
                                    <span className="block text-xs text-gray-500 dark:text-gray-400">
                                        {t(
                                            `rewards.kind.${row.kind}`,
                                            row.kind
                                        )}
                                    </span>
                                )}
                            </span>
                            {row.refundable && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => undoPurchase(row.uid)}
                                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
                                >
                                    {t('rewards.undo', 'Undo')}
                                </button>
                            )}
                            <span className="text-xs text-gray-400">
                                {formatTime(row.created_at)}
                            </span>
                            {row.undoable && (
                                <button
                                    type="button"
                                    data-flat
                                    disabled={busy}
                                    onClick={() => undoEntry(row.uid)}
                                    title={t(
                                        'rewards.undoEntryHint',
                                        'Remove this if it was a mistake: it is no longer done and the coins go back.'
                                    )}
                                    aria-label={t(
                                        'rewards.undoEntry',
                                        'Remove'
                                    )}
                                    data-testid={`history-undo-${row.uid}`}
                                    className="-mr-1 p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400 disabled:opacity-50"
                                >
                                    <TrashIcon className="h-4 w-4" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default Rewards;
