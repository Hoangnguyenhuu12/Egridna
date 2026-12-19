import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PencilSquareIcon, TrashIcon } from '@heroicons/react/24/outline';
import { SURFACE } from '../../constants/colorPalette';
import NewItemButton from '../Shared/NewItemButton';
import {
    CoinTransaction,
    CoinWallet,
    COINS_CHANGED_EVENT,
    Reward,
    RewardInput,
    createReward,
    deleteReward,
    fetchCoinHistory,
    fetchRewards,
    fetchWallet,
    redeemReward,
    updateReward,
} from '../../utils/rewardsService';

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
    cost: '50',
    icon: '🎁',
    description: '',
};

const Rewards: React.FC = () => {
    const { t, i18n } = useTranslation();
    const [wallet, setWallet] = useState<CoinWallet | null>(null);
    const [rewards, setRewards] = useState<Reward[]>([]);
    const [history, setHistory] = useState<CoinTransaction[]>([]);
    const [form, setForm] = useState<FormState | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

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
            await redeemReward(reward.uid);
            setMessage(
                t('rewards.redeemed', 'Enjoy it: {{name}}', {
                    name: reward.name,
                })
            );
            window.setTimeout(() => setMessage(null), 4000);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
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
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8">
            <div className="flex items-center justify-between gap-2 mb-6">
                <h2 className="text-2xl font-light dark:text-white">
                    {t('rewards.title', 'Rewards')}
                </h2>
                <NewItemButton
                    label={t('rewards.new', 'New reward')}
                    onClick={() => setForm({ ...EMPTY_FORM })}
                />
            </div>

            <div className="grid grid-cols-3 gap-3 mb-8">
                <div className={`${SURFACE.card} rounded-xl p-4`}>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {t('rewards.balance', 'Coins')}
                    </div>
                    <div className="text-3xl font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                        🪙 {balance}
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

            {wallet && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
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
                        'rewards.outcomeHint',
                        'Completing a project earns {{project}} coins and achieving a goal earns {{goal}}.',
                        wallet.defaults
                    )}
                </p>
            )}

            {error && (
                <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-2 text-sm">
                    {error}
                </div>
            )}
            {message && (
                <div className="mb-4 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-4 py-2 text-sm">
                    🎉 {message}
                </div>
            )}

            {form && (
                <form
                    onSubmit={save}
                    className={`${SURFACE.card} rounded-xl p-4 mb-6 grid gap-3 sm:grid-cols-[4rem_1fr_7rem]`}
                >
                    <input
                        aria-label={t('rewards.icon', 'Icon')}
                        value={form.icon}
                        maxLength={16}
                        onChange={(e) =>
                            setForm({ ...form, icon: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-2 py-2 text-center text-xl dark:text-white"
                    />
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
                    <input
                        aria-label={t('rewards.cost', 'Cost')}
                        type="number"
                        min={1}
                        max={100000}
                        required
                        value={form.cost}
                        onChange={(e) =>
                            setForm({ ...form, cost: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 dark:text-white"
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
                        className="sm:col-span-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 dark:text-white"
                    />
                    <div className="sm:col-span-3 flex justify-end gap-2">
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

            {rewards.length === 0 && !form ? (
                <div
                    className={`${SURFACE.inset} rounded-xl p-6 text-center text-gray-500 dark:text-gray-400 mb-8`}
                >
                    {t(
                        'rewards.empty',
                        'Add something you would enjoy, give it a price in coins, and buy it once you have earned it.'
                    )}
                </div>
            ) : (
                <ul className="grid gap-3 sm:grid-cols-2 mb-8">
                    {rewards.map((reward) => {
                        const affordable = balance >= reward.cost;
                        return (
                            <li
                                key={reward.uid}
                                className={`${SURFACE.card} rounded-xl p-4 flex items-center gap-3`}
                            >
                                <span className="text-3xl" aria-hidden="true">
                                    {reward.icon || '🎁'}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium dark:text-white truncate">
                                        {reward.name}
                                    </div>
                                    <div className="text-sm text-amber-600 dark:text-amber-300">
                                        🪙 {reward.cost}
                                    </div>
                                    {reward.description && (
                                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                            {reward.description}
                                        </div>
                                    )}
                                </div>
                                <button
                                    aria-label={t('common.edit', 'Edit')}
                                    onClick={() =>
                                        setForm({
                                            uid: reward.uid,
                                            name: reward.name,
                                            cost: String(reward.cost),
                                            icon: reward.icon || '',
                                            description:
                                                reward.description || '',
                                        })
                                    }
                                    className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                >
                                    <PencilSquareIcon className="h-4 w-4" />
                                </button>
                                <button
                                    aria-label={t('common.delete', 'Delete')}
                                    onClick={() => remove(reward)}
                                    className="p-2 rounded-lg text-gray-400 hover:text-red-600"
                                >
                                    <TrashIcon className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => redeem(reward)}
                                    disabled={busy || !affordable}
                                    title={
                                        affordable
                                            ? undefined
                                            : t(
                                                  'rewards.needMore',
                                                  'You need {{count}} more coins',
                                                  {
                                                      count:
                                                          reward.cost - balance,
                                                  }
                                              )
                                    }
                                    className="px-3 py-1.5 text-sm rounded-lg bg-amber-500 hover:bg-amber-600 text-white disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed"
                                >
                                    {t('rewards.redeem', 'Buy')}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <h3 className="text-sm font-semibold tracking-widest uppercase text-gray-400 dark:text-gray-500 mb-3">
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
                            <span className="flex-1 truncate dark:text-gray-200">
                                {row.label ||
                                    t(`rewards.kind.${row.kind}`, row.kind)}
                            </span>
                            <span className="text-xs text-gray-400">
                                {formatTime(row.created_at)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default Rewards;
