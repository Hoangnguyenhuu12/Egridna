import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../components/Shared/ToastContext';
import { scheduleTaskDelete, undoTaskDelete } from '../store/taskDeletes';

// Egridna: deletes a task without asking first, with an Undo button instead.
// onDeleted runs once the task is gone on the server.
export const useUndoableTaskDelete = () => {
    const { t } = useTranslation();
    const { showErrorToast, showUndoToast } = useToast();

    return useCallback(
        (task: { uid: string; name: string }, onDeleted?: () => void) => {
            scheduleTaskDelete(task.uid, {
                onDeleted,
                onFailed: () =>
                    showErrorToast(
                        t(
                            'egridna.task.deleteFailed',
                            'Could not delete "{{name}}", so it is back. Try again.',
                            { name: task.name }
                        )
                    ),
            });
            showUndoToast(
                t('egridna.task.deleted', 'Deleted: {{name}}', {
                    name: task.name,
                }),
                () => undoTaskDelete(task.uid)
            );
        },
        [showErrorToast, showUndoToast, t]
    );
};
