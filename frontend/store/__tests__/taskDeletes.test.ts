import {
    scheduleTaskDelete,
    undoTaskDelete,
    UNDO_DELETE_MS,
    useTaskDeletes,
} from '../taskDeletes';
import { TASK_PANEL_DELETED_EVENT } from '../taskPanelStore';

const mockDelete = jest.fn();
jest.mock('../../utils/tasksService', () => ({
    deleteTask: (...args: unknown[]) => mockDelete(...args),
}));
jest.mock('../../utils/csrfService', () => ({
    getCsrfToken: jest.fn().mockResolvedValue('token'),
}));

const isHidden = (uid: string) => useTaskDeletes.getState().hidden.has(uid);

describe('taskDeletes', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockDelete.mockReset().mockResolvedValue(undefined);
    });
    afterEach(() => jest.useRealTimers());

    it('hides the task at once and deletes it when the time is over', async () => {
        const onDeleted = jest.fn();
        const onEvent = jest.fn();
        window.addEventListener(TASK_PANEL_DELETED_EVENT, onEvent);
        scheduleTaskDelete('a', { onDeleted });

        expect(isHidden('a')).toBe(true);
        await jest.advanceTimersByTimeAsync(UNDO_DELETE_MS - 1);
        expect(mockDelete).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(1);

        expect(mockDelete).toHaveBeenCalledTimes(1);
        expect(mockDelete).toHaveBeenCalledWith('a', { keepalive: false });
        expect(onDeleted).toHaveBeenCalledTimes(1);
        expect(onEvent).toHaveBeenCalledTimes(1);
        expect(isHidden('a')).toBe(true);
        window.removeEventListener(TASK_PANEL_DELETED_EVENT, onEvent);
    });

    it('never tells the server about an undone delete', async () => {
        scheduleTaskDelete('b');
        undoTaskDelete('b');

        expect(isHidden('b')).toBe(false);
        await jest.advanceTimersByTimeAsync(UNDO_DELETE_MS * 2);
        expect(mockDelete).not.toHaveBeenCalled();
    });

    it('brings the task back when the server refuses', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        mockDelete.mockRejectedValue(new Error('offline'));
        const onFailed = jest.fn();
        const onDeleted = jest.fn();
        scheduleTaskDelete('c', { onDeleted, onFailed });
        await jest.advanceTimersByTimeAsync(UNDO_DELETE_MS);

        expect(isHidden('c')).toBe(false);
        expect(onFailed).toHaveBeenCalledTimes(1);
        expect(onDeleted).not.toHaveBeenCalled();
    });

    it('deletes right away when the page closes, and only once', async () => {
        scheduleTaskDelete('d');
        window.dispatchEvent(new Event('pagehide'));
        await jest.advanceTimersByTimeAsync(UNDO_DELETE_MS);

        expect(mockDelete).toHaveBeenCalledTimes(1);
        expect(mockDelete).toHaveBeenCalledWith('d', { keepalive: true });
    });
});
