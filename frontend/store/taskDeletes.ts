import { create } from 'zustand';
import { deleteTask } from '../utils/tasksService';
import { getCsrfToken } from '../utils/csrfService';
import {
    TASK_PANEL_DELETED_EVENT,
    TaskPanelDeletedDetail,
} from './taskPanelStore';

// Egridna: a deleted task leaves the screen at once, but the server only hears
// of it when the time to undo is over. Undoing is then exact: notes, files,
// subtasks and repeats were never touched.

// A little longer than the toast with the Undo button is shown (6s).
export const UNDO_DELETE_MS = 6500;

interface Pending {
    timer: ReturnType<typeof setTimeout>;
    onDeleted?: () => void;
    onFailed?: () => void;
}

const pending = new Map<string, Pending>();

interface TaskDeletesState {
    // Waiting to be deleted, or deleted since the page was opened.
    hidden: ReadonlySet<string>;
}

export const useTaskDeletes = create<TaskDeletesState>(() => ({
    hidden: new Set<string>(),
}));

const setHidden = (uid: string, hide: boolean) =>
    useTaskDeletes.setState(({ hidden }) => {
        const next = new Set(hidden);
        if (hide) next.add(uid);
        else next.delete(uid);
        return { hidden: next };
    });

const commit = async (uid: string, keepalive = false) => {
    const entry = pending.get(uid);
    if (!entry) return;
    pending.delete(uid);
    clearTimeout(entry.timer);
    try {
        await deleteTask(uid, { keepalive });
        window.dispatchEvent(
            new CustomEvent<TaskPanelDeletedDetail>(TASK_PANEL_DELETED_EVENT, {
                detail: { uid },
            })
        );
        entry.onDeleted?.();
    } catch (error) {
        console.error('Error deleting task:', error);
        setHidden(uid, false);
        entry.onFailed?.();
    }
};

export const scheduleTaskDelete = (
    uid: string,
    callbacks: Pick<Pending, 'onDeleted' | 'onFailed'> = {}
) => {
    if (pending.has(uid)) return;
    // Have the token at hand in case the page closes before the time is over.
    void getCsrfToken();
    pending.set(uid, {
        ...callbacks,
        timer: setTimeout(() => void commit(uid), UNDO_DELETE_MS),
    });
    setHidden(uid, true);
};

export const undoTaskDelete = (uid: string) => {
    const entry = pending.get(uid);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(uid);
    setHidden(uid, false);
};

// Leaving the page is not undoing.
window.addEventListener('pagehide', () => {
    for (const uid of [...pending.keys()]) void commit(uid, true);
});
