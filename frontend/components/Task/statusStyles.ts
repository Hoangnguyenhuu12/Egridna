import { StatusType } from '../../entities/Task';

type StatusKey =
    | 'not_started'
    | 'in_progress'
    | 'done'
    | 'archived'
    | 'waiting'
    | 'cancelled'
    | 'planned';

interface StatusStyle {
    button: string;
}

const STATUS_STYLES: Record<StatusKey, StatusStyle> = {
    planned: {
        button: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
    },
    in_progress: {
        button: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    },
    waiting: {
        button: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300',
    },
    done: {
        button: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
    },
    cancelled: {
        button: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
    },
    archived: {
        button: 'bg-gray-50 dark:bg-gray-900/20 text-gray-700 dark:text-gray-300',
    },
    not_started: {
        button: 'bg-gray-50 dark:bg-gray-900/20 text-gray-700 dark:text-gray-300',
    },
};

const resolveStatusKey = (status?: StatusType | number | null): StatusKey => {
    if (status === 'planned' || status === 6) return 'planned';
    if (status === 'in_progress' || status === 1) return 'in_progress';
    if (status === 'done' || status === 2) return 'done';
    if (status === 'archived' || status === 3) return 'archived';
    if (status === 'waiting' || status === 4) return 'waiting';
    if (status === 'cancelled' || status === 5) return 'cancelled';
    return 'not_started';
};

export const getStatusButtonColorClasses = (
    status?: StatusType | number | null
) => {
    const style = STATUS_STYLES[resolveStatusKey(status)];
    return style.button;
};
