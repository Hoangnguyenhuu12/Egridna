import React from 'react';
import {
    act,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import TodayList from '../TodayList';
import { fetchPlanCandidates } from '../../../utils/dailyPlanService';
import {
    createTask,
    skipTaskOccurrence,
    toggleTaskCompletion,
    updateTask,
} from '../../../utils/tasksService';

jest.mock('react-i18next', () => {
    const t = (key: string, fallback: string, values?: any) =>
        (typeof fallback === 'string' ? fallback : key).replace(
            /{{(\w+)}}/g,
            (_m: string, name: string) => String(values?.[name] ?? '')
        );
    const i18n = { language: 'en' };
    return { useTranslation: () => ({ t, i18n }) };
});

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
    useNavigate: () => mockNavigate,
    Link: ({ children, to, ...rest }: any) => (
        <a href={to} {...rest}>
            {children}
        </a>
    ),
}));

const mockLoadHabits = jest.fn();
const mockLog = jest.fn().mockResolvedValue(undefined);
const mockUnlog = jest.fn().mockResolvedValue(undefined);
const progress = (patch = {}) => ({
    today_check_ins: 0,
    scheduled_today: true,
    met: false,
    skipped: false,
    multiple_per_day: false,
    progress: 0,
    goal: 1,
    ...patch,
});
const mockHabits = [
    { uid: 'h1', name: 'Read', habit_progress: progress() },
    {
        uid: 'h2',
        name: 'Walk',
        habit_progress: progress({ met: true, today_check_ins: 1 }),
    },
    {
        uid: 'h3',
        name: 'Gym',
        habit_progress: progress({ scheduled_today: false }),
    },
    {
        uid: 'h4',
        name: 'No sugar',
        habit_polarity: 'quit',
        habit_progress: progress(),
    },
];
jest.mock('../../../store/useStore', () => ({
    useStore: (selector: any) =>
        selector({
            projectsStore: { projects: [] },
            areasStore: { areas: [] },
            habitsStore: {
                habits: mockHabits,
                loadHabits: mockLoadHabits,
                logCompletion: mockLog,
                removeTodayCompletion: mockUnlog,
            },
            userSettingsStore: { habitsEnabled: true, focus: null },
        }),
}));

const mockUndo = jest.fn();
jest.mock('../../Shared/ToastContext', () => ({
    useToast: () => ({ showErrorToast: jest.fn(), showUndoToast: mockUndo }),
}));
jest.mock('../../Rewards/TodayCoinStrip', () => ({
    __esModule: true,
    default: () => null,
}));
jest.mock('../../Rewards/DailyGoal', () => ({
    __esModule: true,
    default: () => null,
    useWallet: () => null,
}));
jest.mock('../useDailyQuote', () => ({ useDailyQuote: () => '' }));
jest.mock('../../../utils/dateUtils', () => ({
    getTodayDateString: () => '2026-12-19',
}));
jest.mock('../../../utils/tasksService', () => ({
    createTask: jest.fn(),
    skipTaskOccurrence: jest.fn(),
    toggleTaskCompletion: jest.fn(),
    updateTask: jest.fn(),
}));
jest.mock('../../../utils/dailyPlanService', () => ({
    fetchPlanCandidates: jest.fn(),
}));

const late = {
    uid: 'l1',
    name: 'Old homework',
    status: 'not_started',
    due_date: '2026-12-10',
};
const lateRepeating = {
    ...late,
    uid: 'l2',
    name: 'Water plants',
    recurrence_type: 'weekly',
};

// Puts another task on the card, so Essay is in the list.
const show = async () => {
    const found = await (fetchPlanCandidates as jest.Mock)();
    (fetchPlanCandidates as jest.Mock).mockResolvedValue({
        ...found,
        in_progress: found.due_today,
        due_today: [{ uid: 't0', name: 'First', status: 'not_started' }],
    });
    render(<TodayList />);
    await screen.findByTestId('today-tasks');
};

describe('TodayList', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (updateTask as jest.Mock).mockResolvedValue({});
        (toggleTaskCompletion as jest.Mock).mockResolvedValue({});
        (skipTaskOccurrence as jest.Mock).mockResolvedValue({});
        (fetchPlanCandidates as jest.Mock).mockResolvedValue({
            due_today: [
                { uid: 't1', name: 'Essay', status: 'not_started' },
                { uid: 'h1', name: 'Read', habit_mode: true },
            ],
            tagged_today: [],
            in_progress: [],
            overdue: [late, lateRepeating],
            suggested: [{ uid: 's1', name: 'Someday' }],
        });
    });

    it('puts one thing first, and passes to another when asked', async () => {
        render(<TodayList />);
        const card = await screen.findByTestId('next-up');
        expect(card).toHaveTextContent('Essay');
        // It is on the card, so not in the list too.
        expect(screen.getAllByText('Essay')).toHaveLength(1);

        fireEvent.click(screen.getByText('Something else'));
        expect(screen.getByTestId('next-up')).toHaveTextContent('Read');
        fireEvent.click(screen.getByText('Something else'));
        expect(screen.getByTestId('next-up')).toHaveTextContent('Essay');
    });

    it('finishes the next thing from the card, one per tap', async () => {
        render(<TodayList />);
        await screen.findByTestId('next-up');
        await waitFor(() =>
            expect(screen.getByTestId('next-up-done')).toBeEnabled()
        );

        fireEvent.click(screen.getByTestId('next-up-done'));
        expect(screen.getByTestId('next-up')).toHaveTextContent('Read');
        fireEvent.click(screen.getByTestId('next-up-done'));

        await waitFor(() =>
            expect(toggleTaskCompletion).toHaveBeenCalledTimes(1)
        );
        expect(mockLog).not.toHaveBeenCalled();
        expect(screen.getByRole('checkbox', { name: 'Essay' })).toBeChecked();
    });

    it("lists today's habits and tasks, each once", async () => {
        await show();
        // Nothing else on the page asks for the habits.
        expect(mockLoadHabits).toHaveBeenCalledTimes(1);

        const habits = within(screen.getByTestId('today-habits'));
        expect(habits.getByText('Read')).toBeInTheDocument();
        expect(habits.getByText('Walk')).toBeInTheDocument();
        expect(habits.queryByText('Gym')).toBeNull();
        expect(habits.queryByText('No sugar')).toBeNull();
        const tasks = within(screen.getByTestId('today-tasks'));
        expect(tasks.getByText('Essay')).toBeInTheDocument();
        expect(tasks.queryByText('Read')).toBeNull();
        expect(screen.queryByText('Someday')).toBeNull();
    });

    it('ticks a task and keeps it on the list', async () => {
        await show();

        fireEvent.click(screen.getByRole('checkbox', { name: 'Essay' }));

        await waitFor(() => expect(toggleTaskCompletion).toHaveBeenCalled());
        expect(screen.getByRole('checkbox', { name: 'Essay' })).toBeChecked();
    });

    it('puts the tick back when saving fails', async () => {
        (toggleTaskCompletion as jest.Mock).mockRejectedValue(new Error('no'));
        await show();

        fireEvent.click(screen.getByRole('checkbox', { name: 'Essay' }));

        await waitFor(() =>
            expect(
                screen.getByRole('checkbox', { name: 'Essay' })
            ).not.toBeChecked()
        );
    });

    it('checks a habit in, and takes the check-in back', async () => {
        await show();

        await act(async () => {
            fireEvent.click(screen.getByRole('checkbox', { name: 'Read' }));
        });
        expect(mockLog).toHaveBeenCalledWith('h1');
        await act(async () => {
            fireEvent.click(screen.getByRole('checkbox', { name: 'Walk' }));
        });
        expect(mockUnlog).toHaveBeenCalledWith('h2');
    });

    it('adds a task due today', async () => {
        (createTask as jest.Mock).mockResolvedValue({
            uid: 'n1',
            name: 'Call mum',
            status: 'not_started',
        });
        await show();

        fireEvent.change(screen.getByTestId('today-add'), {
            target: { value: ' Call mum ' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Add' }));

        expect(await screen.findByText('Call mum')).toBeInTheDocument();
        expect(createTask).toHaveBeenCalledWith(
            expect.objectContaining({
                name: 'Call mum',
                due_date: '2026-12-19',
            })
        );
    });

    it('keeps late tasks in one folded line, and moves them to today', async () => {
        await show();
        expect(screen.queryByText('Old homework')).toBeNull();

        fireEvent.click(screen.getByText('2 left from earlier days'));
        fireEvent.click(screen.getByText('Move them all to today'));

        await waitFor(() => expect(mockUndo).toHaveBeenCalled());
        for (const uid of ['l1', 'l2']) {
            expect(updateTask).toHaveBeenCalledWith(uid, {
                due_date: '2026-12-19',
                due_time: null,
            });
        }
    });

    it('cancels a dropped task, but only skips a day of a repeating one', async () => {
        await show();
        fireEvent.click(screen.getByTestId('today-overdue'));

        fireEvent.click(screen.getAllByText('Drop')[0]);
        await waitFor(() =>
            expect(updateTask).toHaveBeenCalledWith('l1', { status: 5 })
        );
        await waitFor(() =>
            expect(screen.getAllByText('Drop')[1]).toBeEnabled()
        );
        (updateTask as jest.Mock).mockClear();
        fireEvent.click(screen.getAllByText('Drop')[1]);
        await waitFor(() =>
            expect(skipTaskOccurrence).toHaveBeenCalledWith('l2')
        );
        expect(updateTask).not.toHaveBeenCalled();
    });
});
