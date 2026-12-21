import { notificationText } from '../notificationText';

const t = ((key: string, options: string | Record<string, unknown>) =>
    typeof options === 'string'
        ? key
        : `${key} ${options.name} ${options.n ?? ''}`.trim()) as never;

describe('notificationText', () => {
    it('translates what the server writes, names included', () => {
        expect(
            notificationText(
                {
                    title: 'Task is overdue',
                    message: 'Your task "Make the bed" was due 3 days ago',
                },
                t,
                'vi'
            )
        ).toEqual({
            title: 'ui.notice.taskOverdue',
            message: 'ui.notice.wasDueDays Dọn giường 3',
        });
    });

    it('leaves any other text alone', () => {
        const other = { title: 'Hello', message: 'A note from An' };
        expect(notificationText(other, t, 'vi')).toEqual(other);
    });
});
