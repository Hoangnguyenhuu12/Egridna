import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import Sidebar from '../../Sidebar';
import { useStore } from '../../../store/useStore';

jest.mock('react-router-dom', () => ({
    Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
    useNavigate: () => jest.fn(),
    useLocation: () => ({ pathname: '/today', search: '' }),
}));

function mockStub(testId: string) {
    const Stub = () => <div data-testid={testId} />;
    return Stub;
}

jest.mock('../SidebarNav', () => ({
    __esModule: true,
    default: mockStub('nav'),
}));
jest.mock('../SidebarFooter', () => ({
    __esModule: true,
    default: mockStub('footer'),
}));
jest.mock('../SidebarAdmin', () => ({
    __esModule: true,
    default: mockStub('admin'),
}));
jest.mock('../SidebarBookmarks', () => ({
    __esModule: true,
    default: mockStub('favorites'),
}));
jest.mock('../SidebarProjects', () => ({
    __esModule: true,
    default: mockStub('projects'),
}));
jest.mock('../SidebarAreas', () => ({
    __esModule: true,
    default: mockStub('areas'),
}));
jest.mock('../SidebarGoals', () => ({
    __esModule: true,
    default: mockStub('goals'),
}));
jest.mock('../SidebarNotes', () => ({
    __esModule: true,
    default: mockStub('notes'),
}));
jest.mock('../SidebarTags', () => ({
    __esModule: true,
    default: mockStub('tags'),
}));
jest.mock('../SidebarPeople', () => ({
    __esModule: true,
    default: mockStub('people'),
}));
jest.mock('../SidebarHabits', () => ({
    __esModule: true,
    default: mockStub('habits'),
}));
jest.mock('../SidebarViews', () => ({
    __esModule: true,
    default: mockStub('views'),
}));
jest.mock('../SidebarBoards', () => ({
    __esModule: true,
    default: mockStub('boards'),
}));
jest.mock('../SidebarInsights', () => ({
    __esModule: true,
    default: mockStub('insights'),
}));

// Egridna: these two start hidden and are turned on in Settings.
const ON = { views: true, insights: true };

const sections = [
    'favorites',
    'projects',
    'areas',
    'goals',
    'notes',
    'habits',
    'views',
    'boards',
    'insights',
];

const renderSidebar = () =>
    render(
        <Sidebar
            isSidebarOpen
            setIsSidebarOpen={jest.fn()}
            currentUser={{ email: 'test@example.com' }}
            isDarkMode={false}
            toggleDarkMode={jest.fn()}
            openTaskModal={jest.fn()}
            openProjectModal={jest.fn()}
            onCreateNote={jest.fn()}
            openAreaModal={jest.fn()}
            openGoalModal={jest.fn()}
            openTagModal={jest.fn()}
            openPersonModal={jest.fn()}
            openNewHabit={jest.fn()}
            notes={[]}
            areas={[]}
            tags={[]}
        />
    );

const setVisibleSections = (visible: Record<string, boolean>) =>
    act(() => {
        useStore
            .getState()
            .userSettingsStore.setSidebarVisibleSections(visible);
    });

describe('Sidebar section visibility', () => {
    beforeEach(() => {
        act(() => {
            useStore.setState((state: any) => ({
                userSettingsStore: {
                    ...state.userSettingsStore,
                    habitsEnabled: true,
                },
            }));
        });
        setVisibleSections(ON);
        // Egridna: open "More" so every section is in the page.
        localStorage.setItem('egridnaSidebarMoreOpen', 'true');
    });

    it('starts with Views and Insights hidden', () => {
        setVisibleSections({});

        renderSidebar();

        expect(screen.queryByTestId('views')).toBeNull();
        expect(screen.queryByTestId('insights')).toBeNull();
        expect(screen.getByTestId('boards')).toBeInTheDocument();
    });

    it('shows every section when nothing has been turned off', () => {
        renderSidebar();

        for (const id of sections) {
            expect(screen.getByTestId(id)).toBeInTheDocument();
        }
    });

    // Egridna is for one person, so the People section never shows.
    it('never shows the People section', () => {
        renderSidebar();

        expect(screen.queryByTestId('people')).toBeNull();
    });

    // Egridna: work is split by project, so the Tags section never shows.
    it('never shows the Tags section', () => {
        renderSidebar();

        expect(screen.queryByTestId('tags')).toBeNull();
    });

    it.each(sections)('hides %s when it is turned off', (id) => {
        setVisibleSections({ ...ON, [id]: false });

        renderSidebar();

        expect(screen.queryByTestId(id)).toBeNull();
        for (const other of sections.filter((s) => s !== id)) {
            expect(screen.getByTestId(other)).toBeInTheDocument();
        }
    });

    it('keeps habits hidden when the habits feature is off', () => {
        act(() => {
            useStore.setState((state: any) => ({
                userSettingsStore: {
                    ...state.userSettingsStore,
                    habitsEnabled: false,
                },
            }));
        });

        renderSidebar();

        expect(screen.queryByTestId('habits')).toBeNull();
    });

    it('applies the saved sidebar width as a CSS variable', () => {
        act(() => {
            useStore.getState().userSettingsStore.setSidebarWidthPercent(95);
        });

        renderSidebar();

        expect(
            document.documentElement.style.getPropertyValue('--sidebar-width')
        ).toBe('16.15rem');

        act(() => {
            useStore.getState().userSettingsStore.setSidebarWidthPercent(100);
        });
        expect(
            document.documentElement.style.getPropertyValue('--sidebar-width')
        ).toBe('17rem');
    });

    it('offers a resize handle while the sidebar is open', () => {
        renderSidebar();

        expect(screen.getByTestId('sidebar-resize-handle')).toBeInTheDocument();
    });

    it('renders the sections in the saved order', () => {
        act(() => {
            useStore.getState().userSettingsStore.setSidebarOrder({
                sectionOrder: ['notes', 'projects'],
            });
        });

        renderSidebar();

        const rendered = screen
            .getAllByTestId(new RegExp(`^(${sections.join('|')})$`))
            .map((el) => el.getAttribute('data-testid'));
        expect(rendered.slice(0, 2)).toEqual(['notes', 'projects']);
        expect(rendered).toHaveLength(sections.length);

        act(() => {
            useStore.getState().userSettingsStore.setSidebarOrder({});
        });
    });

    it('keeps a hidden section hidden after it is moved', () => {
        act(() => {
            useStore.getState().userSettingsStore.setSidebarOrder({
                sectionOrder: ['projects', 'notes'],
            });
        });
        setVisibleSections({ projects: false });

        renderSidebar();

        expect(screen.queryByTestId('projects')).toBeNull();
        expect(screen.getByTestId('notes')).toBeInTheDocument();

        act(() => {
            useStore.getState().userSettingsStore.setSidebarOrder({});
        });
    });

    // Egridna: goals, views, boards and insights fold under "More".
    it('folds the less used sections under More', () => {
        localStorage.setItem('egridnaSidebarMoreOpen', 'false');
        renderSidebar();

        expect(screen.queryByTestId('goals')).toBeNull();
        expect(screen.getByTestId('projects')).toBeInTheDocument();

        act(() => {
            screen.getByTestId('sidebar-more').click();
        });
        expect(screen.getByTestId('goals')).toBeInTheDocument();
    });
});
