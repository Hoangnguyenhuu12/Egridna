import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Task } from '../../entities/Task';
import { getStatusString, isTaskCompleted } from '../../constants/taskStatus';
import Tick from '../Shared/Tick';
import { getStatusButtonColorClasses } from './statusStyles';

interface TaskStatusControlProps {
    task: Task;
    onToggleCompletion?: () => void | Promise<void>;
    className?: string;
    /** Leave out the status in words, where there is no room for it. */
    hideLabel?: boolean;
}

// Egridna: one tap finishes a task, another reopens it. The other statuses are
// picked under "More options" in the task's panel, and only show here once set.
const TaskStatusControl: React.FC<TaskStatusControlProps> = ({
    task,
    onToggleCompletion,
    className = '',
    hideLabel = false,
}) => {
    const { t } = useTranslation();
    const [saving, setSaving] = useState(false);
    const done = isTaskCompleted(task.status);

    const labels: Record<string, string> = {
        planned: t('task.status.planned', 'Planned'),
        in_progress: t('task.status.inProgress', 'In progress'),
        waiting: t('task.status.waiting', 'Waiting'),
        cancelled: t('task.status.cancelled', 'Cancelled'),
    };
    const label = labels[getStatusString(task.status)];

    const toggle = async () => {
        if (!onToggleCompletion) return;
        setSaving(true);
        try {
            await onToggleCompletion();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={`flex items-center gap-3 ${className}`}>
            {label && !hideLabel && (
                <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusButtonColorClasses(task.status)}`}
                >
                    {label}
                </span>
            )}
            <Tick
                // The tick shows at once, before the save comes back.
                done={saving ? !done : done}
                label={t('tasks.markAsDone', 'Mark as done')}
                disabled={saving || !onToggleCompletion}
                onClick={toggle}
            />
        </div>
    );
};

export default TaskStatusControl;
