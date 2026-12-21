import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CoinIcon } from '../../Rewards/RewardIcon';
import { Task } from '../../../entities/Task';
import NumberInput from '../../Shared/NumberInput';

// Egridna: how many coins finishing this task earns. Empty means the
// default for its priority (low 1, medium 3, high 5).

const DEFAULTS = [1, 3, 5];
const MAX_COINS = 5;
const PRIORITY_INDEX: Record<string, number> = { low: 0, medium: 1, high: 2 };

const defaultFor = (priority: Task['priority']) => {
    if (typeof priority === 'number') return DEFAULTS[priority] ?? DEFAULTS[0];
    if (typeof priority === 'string')
        return DEFAULTS[PRIORITY_INDEX[priority] ?? 0];
    return DEFAULTS[0];
};

interface TaskCoinsCardProps {
    task: Task;
    onChange: (coins: number | null) => void;
}

const TaskCoinsCard: React.FC<TaskCoinsCardProps> = ({ task, onChange }) => {
    const { t } = useTranslation();
    const saved = task.reward_coins ?? null;
    const [draft, setDraft] = useState(saved === null ? '' : String(saved));

    useEffect(() => {
        setDraft(saved === null ? '' : String(saved));
    }, [saved]);

    const commit = (text: string = draft) => {
        const trimmed = text.trim();
        const next = trimmed === '' ? null : Number(trimmed);
        if (
            next !== null &&
            (!Number.isInteger(next) || next < 0 || next > MAX_COINS)
        ) {
            setDraft(saved === null ? '' : String(saved));
            return;
        }
        if (next !== saved) onChange(next);
    };

    return (
        <div>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                {t('rewards.taskCoins', 'Coins')}
            </h4>
            <div className="rounded-lg shadow-sm bg-white dark:bg-gray-900 border-2 border-gray-50 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700 p-4 transition-colors flex flex-wrap items-center gap-3">
                <CoinIcon className="h-5 w-5" />
                <NumberInput
                    min={0}
                    max={MAX_COINS}
                    size="sm"
                    testId="task-coins-input"
                    ariaLabel={t('rewards.taskCoins', 'Coins')}
                    placeholder={String(defaultFor(task.priority))}
                    value={draft}
                    onChange={setDraft}
                    onCommit={commit}
                    className="w-28"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t(
                        'rewards.taskCoinsHint',
                        'Earned when you finish it. Leave empty for the default by priority.'
                    )}
                </span>
            </div>
        </div>
    );
};

export default TaskCoinsCard;
