import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import TaskStatusControl from '../TaskStatusControl';
import { Task } from '../../../entities/Task';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (_key: string, fallback?: string) => fallback ?? _key,
    }),
}));

const task: Task = {
    id: 1,
    uid: 'task-1',
    name: 'Buy tickets',
    status: 'not_started',
    completed_at: null,
};
const tick = () => screen.getByRole('checkbox', { name: 'Mark as done' });

describe('TaskStatusControl', () => {
    it('is one tick, with no menu of statuses', () => {
        render(
            <TaskStatusControl task={task} onToggleCompletion={jest.fn()} />
        );
        expect(tick()).not.toBeChecked();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByText('Not started')).toBeNull();
    });

    it('ticks at once, and goes back when the task did not finish', async () => {
        let finish = () => {};
        const toggle = jest.fn(
            () => new Promise<void>((resolve) => (finish = resolve))
        );
        render(<TaskStatusControl task={task} onToggleCompletion={toggle} />);

        fireEvent.click(tick());
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(tick()).toBeChecked();
        expect(tick()).toBeDisabled();

        await act(async () => finish());
        expect(tick()).not.toBeChecked();
        expect(tick()).toBeEnabled();
    });

    it('shows a finished task as ticked', () => {
        render(
            <TaskStatusControl
                task={{ ...task, status: 'done' }}
                onToggleCompletion={jest.fn()}
            />
        );
        expect(tick()).toBeChecked();
    });

    it('names a status that was set, where there is room', () => {
        const waiting: Task = { ...task, status: 'waiting' };
        const { rerender } = render(<TaskStatusControl task={waiting} />);
        expect(screen.getByText('Waiting')).toBeInTheDocument();
        rerender(<TaskStatusControl task={waiting} hideLabel />);
        expect(screen.queryByText('Waiting')).toBeNull();
    });
});
