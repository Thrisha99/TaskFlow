
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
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
// MOCK BACKEND APIS
// ========================================

vi.mock('../services/api', () => ({

    getTasks: vi.fn(),

    createTask: vi.fn(),

    updateTask: vi.fn(),

    deleteTask: vi.fn(),

    getTaskStatistics: vi.fn()

}));

describe('Dashboard CRUD Operations', () => {

    let mockTasks;

    let onLogout;

    // ========================================
    // RESET TEST DATA
    // ========================================

    beforeEach(() => {

        vi.resetAllMocks();

        onLogout = vi.fn();

        mockTasks = [

            {
                id: 1,
                title: 'Learn React',
                description: 'Practice components',
                priority: 'HIGH',
                status: 'PENDING'
            }

        ];

        // ========================================
        // MOCK GET TASKS
        // ========================================

        getTasks.mockImplementation(
            async (params = {}) => {

                let filtered = [...mockTasks];

                if (
                    params.status &&
                    params.status !== 'ALL'
                ) {

                    filtered = filtered.filter(
                        task =>
                            task.status === params.status
                    );

                }

                if (
                    params.priority &&
                    params.priority !== 'ALL'
                ) {

                    filtered = filtered.filter(
                        task =>
                            task.priority === params.priority
                    );

                }

                const search =
                    params.search || params.keyword;

                if (search) {

                    const keyword =
                        search.toLowerCase();

                    filtered = filtered.filter(
                        task =>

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

                const start = page * size;

                return {

                    success: true,

                    data: {

                        content: filtered
                            .slice(start, start + size)
                            .map(task => ({ ...task })),

                        totalElements: filtered.length,

                        totalPages: Math.ceil(
                            filtered.length / size
                        ),

                        page: page,

                        number: page,

                        size: size

                    }

                };

            }
        );

        // ========================================
        // MOCK CREATE TASK
        // ========================================

        createTask.mockImplementation(
            async taskData => {

                const newTask = {

                    id: Math.max(
                        0,
                        ...mockTasks.map(
                            task => task.id
                        )
                    ) + 1,

                    ...taskData

                };

                mockTasks.push(newTask);

                return {

                    success: true,

                    data: newTask

                };

            }
        );

        // ========================================
        // MOCK UPDATE TASK
        // ========================================

        updateTask.mockImplementation(
            async (id, taskData) => {

                mockTasks = mockTasks.map(task =>

                    task.id === id

                        ? { ...task, ...taskData }

                        : task

                );

                return {

                    success: true,

                    data: mockTasks.find(
                        task => task.id === id
                    )

                };

            }
        );

        // ========================================
        // MOCK DELETE TASK
        // ========================================

        deleteTask.mockImplementation(
            async id => {

                mockTasks = mockTasks.filter(
                    task => task.id !== id
                );

                return {

                    success: true,

                    message: 'Task deleted successfully'

                };

            }
        );

        // ========================================
        // MOCK GLOBAL STATISTICS
        // ========================================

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

    });

    afterEach(() => {

        vi.restoreAllMocks();

    });

    // ========================================
    // RENDER DASHBOARD
    // ========================================

    function renderDashboard() {

        return render(

            <MemoryRouter
                initialEntries={['/dashboard']}
            >

                <Dashboard onLogout={onLogout} />

            </MemoryRouter>

        );

    }

    async function openDashboard() {

        renderDashboard();

        await screen.findByText('Learn React');

    }

    // ========================================
    // OPEN CREATE FORM
    // ========================================

    async function openCreateForm(user) {

        const addButton = screen.getByRole(
            'button',
            {
                name: /add task/i
            }
        );

        await waitFor(() => {

            expect(addButton).toBeEnabled();

        });

        await user.click(addButton);

    }

    // ========================================
    // OPEN DELETE CONFIRMATION DIALOG
    // ========================================

    async function openDeleteDialog(user) {

        const deleteButton = screen.getByRole(
            'button',
            {
                name: /^delete$/i
            }
        );

        await user.click(deleteButton);

        const dialog = await waitFor(() => {

            const element =
                document.querySelector('dialog[open]');

            expect(element).not.toBeNull();

            return element;

        });

        expect(dialog).toBeVisible();

        // Clicking Delete should only open confirmation.
        expect(deleteTask).not.toHaveBeenCalled();

        return dialog;

    }

    // ========================================
    // TEST 1: READ TASKS
    // ========================================

    it('loads and displays tasks from the API', async () => {

        await openDashboard();

        expect(
            screen.getByText('Learn React')
        ).toBeInTheDocument();

        expect(
            screen.getByText('Practice components')
        ).toBeInTheDocument();

        expect(getTasks).toHaveBeenCalled();

        await waitFor(() => {

            expect(
                getTaskStatistics
            ).toHaveBeenCalled();

        });

    });

    // ========================================
    // TEST 2: CREATE TASK
    // ========================================

    it('creates and displays a new task', async () => {

        const user = userEvent.setup();

        await openDashboard();

        await openCreateForm(user);

        await user.type(

            screen.getByPlaceholderText(
                'Task title'
            ),

            'Practice Java'

        );

        await user.type(

            screen.getByPlaceholderText(
                'Task description'
            ),

            'Solve array problems'

        );

        await user.click(

            screen.getByRole('button', {

                name: /^save task$/i

            })

        );

        await waitFor(() => {

            expect(createTask).toHaveBeenCalledWith(

                expect.objectContaining({

                    title: 'Practice Java',

                    description: 'Solve array problems',

                    status: 'PENDING'

                })

            );

        });

        expect(

            await screen.findByText('Practice Java')

        ).toBeInTheDocument();

        expect(mockTasks).toHaveLength(2);

    });

    // ========================================
    // TEST 3: EDIT TASK
    // ========================================

    it('updates an existing task title', async () => {

        const user = userEvent.setup();

        await openDashboard();

        await user.click(

            screen.getByRole('button', {

                name: /^edit$/i

            })

        );

        const titleInput = screen.getByDisplayValue(

            'Learn React'

        );

        await user.clear(titleInput);

        await user.type(

            titleInput,

            'Master React'

        );

        await user.click(

            screen.getByRole('button', {

                name: /save changes/i

            })

        );

        await waitFor(() => {

            expect(updateTask).toHaveBeenCalledWith(

                1,

                expect.objectContaining({

                    title: 'Master React'

                })

            );

        });

        expect(

            await screen.findByText('Master React')

        ).toBeInTheDocument();

        expect(mockTasks[0].title)

            .toBe('Master React');

    });

    // ========================================
    // TEST 4: UPDATE STATUS
    // ========================================

    it('changes task status to completed', async () => {

        const user = userEvent.setup();

        await openDashboard();

        const statusSelect = screen.getByRole(

            'combobox',

            {
                name: /status of learn react/i
            }

        );

        await user.selectOptions(

            statusSelect,

            'COMPLETED'

        );

        await waitFor(() => {

            expect(updateTask).toHaveBeenCalledWith(

                1,

                expect.objectContaining({

                    status: 'COMPLETED'

                })

            );

        });

        await waitFor(() => {

            expect(

                screen.getByRole('combobox', {

                    name: /status of learn react/i

                })

            ).toHaveValue('COMPLETED');

        });

        expect(mockTasks[0].status)

            .toBe('COMPLETED');

    });

    // ========================================
    // TEST 5: CONFIRM TASK DELETION
    // ========================================

    it('deletes a task after confirmation', async () => {

        const user = userEvent.setup();

        await openDashboard();

        // Open the actual confirmation dialog.
        const dialog = await openDeleteDialog(user);

        // Search only inside the dialog.
        const confirmButton = within(dialog).getByRole(

            'button',

            {
                name: /^(delete|delete task|confirm|confirm deletion|yes|yes,? delete(?: task)?)$/i
            }

        );

        await user.click(confirmButton);

        await waitFor(() => {

            expect(deleteTask)

                .toHaveBeenCalledTimes(1);

            expect(deleteTask)

                .toHaveBeenCalledWith(1);

        });

        await waitFor(() => {

            expect(

                screen.queryByText('Learn React')

            ).not.toBeInTheDocument();

        });

        expect(mockTasks).toHaveLength(0);

        await waitFor(() => {

            expect(

                document.querySelector('dialog[open]')

            ).toBeNull();

        });

    });

    // ========================================
    // TEST 6: CANCEL TASK DELETION
    // ========================================

    it('does not delete when confirmation is cancelled', async () => {

        const user = userEvent.setup();

        await openDashboard();

        const dialog = await openDeleteDialog(user);

        const cancelButton = within(dialog).getByRole(

            'button',

            {
                name: /^(cancel|no|keep task)$/i
            }

        );

        await user.click(cancelButton);

        await waitFor(() => {

            expect(

                document.querySelector('dialog[open]')

            ).toBeNull();

        });

        expect(deleteTask).not.toHaveBeenCalled();

        expect(

            screen.getByText('Learn React')

        ).toBeInTheDocument();

        expect(mockTasks).toHaveLength(1);

    });

    // ========================================
    // TEST 7: API FAILURE
    // ========================================

    it('displays an error when the server fails', async () => {

        getTasks.mockRejectedValue(

            new Error('Unable to load tasks')

        );

        renderDashboard();

        expect(

            await screen.findByText(

                'Unable to load tasks'

            )

        ).toBeInTheDocument();

    });

});
