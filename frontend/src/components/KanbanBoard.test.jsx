
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from 'vitest';

import {
    render,
    screen,
    waitFor,
    within
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter } from 'react-router';

import Dashboard from './Dashboard';

import {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
    getTaskStatistics
} from '../services/api';

// ========================================
// MOCK BACKEND APIs
// ========================================

vi.mock('../services/api', () => ({
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
    getTaskStatistics: vi.fn()
}));

describe('Kanban Board Integration', () => {

    let mockTasks;

    // ========================================
    // RESET TEST DATA
    // ========================================

    beforeEach(() => {

        vi.resetAllMocks();

        localStorage.clear();

        mockTasks = [

            {
                id: 1,
                title: 'Learn Java',
                description: 'Practice Java programming',
                priority: 'HIGH',
                status: 'PENDING'
            },

            {
                id: 2,
                title: 'Build React UI',
                description: 'Develop frontend components',
                priority: 'MEDIUM',
                status: 'IN_PROGRESS'
            },

            {
                id: 3,
                title: 'Setup MySQL',
                description: 'Configure database',
                priority: 'LOW',
                status: 'COMPLETED'
            }

        ];

        // MOCK PAGINATED TASK RESPONSE

        getTasks.mockImplementation(
            async (params = {}) => {

                let tasks = [...mockTasks];

                if (
                    params.status &&
                    params.status !== 'ALL'
                ) {

                    tasks = tasks.filter(
                        task =>
                            task.status === params.status
                    );

                }

                if (
                    params.priority &&
                    params.priority !== 'ALL'
                ) {

                    tasks = tasks.filter(
                        task =>
                            task.priority === params.priority
                    );

                }

                const search =
                    params.search || params.keyword;

                if (search) {

                    const keyword =
                        search.toLowerCase();

                    tasks = tasks.filter(task =>
                        task.title
                            .toLowerCase()
                            .includes(keyword)
                        ||
                        task.description
                            .toLowerCase()
                            .includes(keyword)
                    );

                }

                const page =
                    Number(params.page ?? 0);

                const size =
                    Number(params.size ?? 5);

                return {

                    success: true,

                    data: {

                        content: tasks
                            .slice(
                                page * size,
                                (page + 1) * size
                            )
                            .map(task => ({ ...task })),

                        totalElements: tasks.length,

                        totalPages: Math.ceil(
                            tasks.length / size
                        ),

                        page,

                        number: page,

                        size

                    }

                };

            }
        );

        // MOCK TASK STATISTICS

        getTaskStatistics.mockImplementation(
            async () => ({

                success: true,

                data: {

                    total: mockTasks.length,

                    pending: mockTasks.filter(
                        task =>
                            task.status === 'PENDING'
                    ).length,

                    inProgress: mockTasks.filter(
                        task =>
                            task.status === 'IN_PROGRESS'
                    ).length,

                    completed: mockTasks.filter(
                        task =>
                            task.status === 'COMPLETED'
                    ).length

                }

            })
        );

        createTask.mockResolvedValue({
            success: true
        });

        updateTask.mockResolvedValue({
            success: true
        });

        deleteTask.mockResolvedValue({
            success: true
        });

    });

    // ========================================
    // RENDER DASHBOARD
    // ========================================

    function renderDashboard() {

        return render(

            <MemoryRouter
                initialEntries={['/dashboard']}
            >

                <Dashboard onLogout={vi.fn()} />

            </MemoryRouter>

        );

    }

    // ========================================
    // SWITCH TO KANBAN VIEW
    // ========================================

    async function openKanban(user) {

        renderDashboard();

        await screen.findByText('Learn Java');

        const switcher = await waitFor(() => {

            const element =
                document.querySelector(
                    '.view-switcher'
                );

            expect(element).not.toBeNull();

            return element;

        });

        const boardButton = within(switcher)
            .getByRole('button', {
                name: /board/i
            });

        await waitFor(() => {

            expect(boardButton).toBeEnabled();

        });

        await user.click(boardButton);

        await waitFor(() => {

            expect(
                document.querySelector(
                    '.kanban-column'
                )
            ).toBeInTheDocument();

        });

        return switcher;

    }

    // ========================================
    // FIND A KANBAN COLUMN
    // ========================================

    function getColumn(className) {

        const column = document.querySelector(
            `.kanban-column.${className}`
        );

        expect(column).not.toBeNull();

        return within(column);

    }

    // ========================================
    // TEST 1: OPEN KANBAN VIEW
    // ========================================

    it('switches from list view to Kanban board', async () => {

        const user = userEvent.setup();

        await openKanban(user);

        expect(

            document.querySelectorAll(
                '.kanban-column'
            )

        ).toHaveLength(3);

    });

    // ========================================
    // TEST 2: DISPLAY STATUS COLUMNS
    // ========================================

    it('displays pending, in-progress and completed columns', async () => {

        const user = userEvent.setup();

        await openKanban(user);

        expect(

            document.querySelector(
                '.kanban-pending'
            )

        ).toBeInTheDocument();

        expect(

            document.querySelector(
                '.kanban-progress'
            )

        ).toBeInTheDocument();

        expect(

            document.querySelector(
                '.kanban-completed'
            )

        ).toBeInTheDocument();

    });

    // ========================================
    // TEST 3: GROUP TASKS BY STATUS
    // ========================================

    it('places each task in its correct status column', async () => {

        const user = userEvent.setup();

        await openKanban(user);

        const pendingColumn =
            getColumn('kanban-pending');

        const progressColumn =
            getColumn('kanban-progress');

        const completedColumn =
            getColumn('kanban-completed');

        expect(

            await pendingColumn.findByText(
                'Learn Java'
            )

        ).toBeInTheDocument();

        expect(

            await progressColumn.findByText(
                'Build React UI'
            )

        ).toBeInTheDocument();

        expect(

            await completedColumn.findByText(
                'Setup MySQL'
            )

        ).toBeInTheDocument();

        expect(

            pendingColumn.queryByText(
                'Setup MySQL'
            )

        ).not.toBeInTheDocument();

        expect(

            completedColumn.queryByText(
                'Learn Java'
            )

        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 4: EMPTY COLUMN
    // ========================================

    it('handles an empty completed column', async () => {

        const user = userEvent.setup();

        mockTasks = mockTasks.filter(
            task => task.status !== 'COMPLETED'
        );

        await openKanban(user);

        expect(

            await getColumn('kanban-pending')
                .findByText('Learn Java')

        ).toBeInTheDocument();

        expect(

            await getColumn('kanban-progress')
                .findByText('Build React UI')

        ).toBeInTheDocument();

        await waitFor(() => {

            const completedColumn =
                document.querySelector(
                    '.kanban-completed'
                );

            expect(

                completedColumn.querySelector(
                    '.kanban-empty'
                )

            ).toBeInTheDocument();

            expect(

                completedColumn.querySelectorAll(
                    '.kanban-task'
                )

            ).toHaveLength(0);

        });

    });

    // ========================================
    // TEST 5: RETURN TO LIST VIEW
    // ========================================

    it('switches back to the task list', async () => {

        const user = userEvent.setup();

        await openKanban(user);

        const switcher =
            document.querySelector(
                '.view-switcher'
            );

        await user.click(

            within(switcher).getByRole(
                'button',
                {
                    name: /list/i
                }
            )

        );

        await waitFor(() => {

            expect(

                document.querySelector(
                    '.kanban-column'
                )

            ).not.toBeInTheDocument();

        });

        expect(

            await screen.findByText(
                'Learn Java'
            )

        ).toBeInTheDocument();

    });

});
