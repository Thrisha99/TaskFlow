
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
    within,
    waitFor,
    fireEvent
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import KanbanBoard from './KanbanBoard';

import { getTasks } from '../services/api';

// ========================================
// MOCK BACKEND API
// ========================================

vi.mock('../services/api', () => ({
    getTasks: vi.fn()
}));

describe('KanbanBoard Unit Tests', () => {

    let mockTasks;
    let onStatusChange;

    const defaultQuery = {
        status: 'ALL',
        priority: 'ALL',
        search: '',
        page: 0,
        size: 2
    };

    // ========================================
    // TEST HELPERS
    // ========================================

    function buildTaskParams(query) {
        return { ...query };
    }

    function readPage(response) {

        if (!Array.isArray(response?.data?.content)) {

            throw new Error(
                'Invalid pagination response'
            );

        }

        return response.data;
    }

    function renderTask(task) {

        return (
            <div>
                <h4>{task.title}</h4>
                <p>{task.description}</p>
            </div>
        );

    }

    function buildPage(params = {}) {

        const filtered = mockTasks.filter(
            task => task.status === params.status
        );

        const page = Number(params.page ?? 0);

        const size = Number(params.size ?? 2);

        return {
            success: true,

            data: {

                content: filtered
                    .slice(
                        page * size,
                        (page + 1) * size
                    )
                    .map(task => ({ ...task })),

                totalElements: filtered.length,

                totalPages: Math.ceil(
                    filtered.length / size
                ),

                page,

                number: page,

                size

            }
        };

    }

    // ========================================
    // RESET TEST DATA
    // ========================================

    beforeEach(() => {

        vi.resetAllMocks();

        onStatusChange = vi.fn();

        mockTasks = [

            {
                id: 1,
                title: 'Learn Java',
                description: 'Practice Java',
                priority: 'HIGH',
                status: 'PENDING'
            },

            {
                id: 2,
                title: 'Learn React',
                description: 'Practice components',
                priority: 'MEDIUM',
                status: 'PENDING'
            },

            {
                id: 3,
                title: 'Study DSA',
                description: 'Solve array problems',
                priority: 'HIGH',
                status: 'PENDING'
            },

            {
                id: 4,
                title: 'Build Dashboard',
                description: 'Develop frontend',
                priority: 'MEDIUM',
                status: 'IN_PROGRESS'
            },

            {
                id: 5,
                title: 'Setup MySQL',
                description: 'Configure database',
                priority: 'LOW',
                status: 'COMPLETED'
            }

        ];

        getTasks.mockImplementation(
            async params => buildPage(params)
        );

    });

    // ========================================
    // RENDER KANBAN
    // ========================================

    function createBoard(props = {}) {

        return (

            <KanbanBoard

                query={defaultQuery}

                buildTaskParams={buildTaskParams}

                readPage={readPage}

                renderTask={renderTask}

                onStatusChange={onStatusChange}

                disabled={false}

                editingId={null}

                {...props}

            />

        );

    }

    function renderBoard(props = {}) {

        return render(createBoard(props));

    }

    function getColumn(label) {

        return screen.getByRole('region', {
            name: `${label} tasks`
        });

    }

    async function waitForBoard() {

        await screen.findByText('Learn Java');

        await screen.findByText('Build Dashboard');

        await screen.findByText('Setup MySQL');

    }

    function getDragHandle(title) {

        const card = screen
            .getByText(title)
            .closest('.kanban-task');

        expect(card).not.toBeNull();

        return within(card).getByTitle(
            'Drag to move task'
        );

    }

    function createDataTransfer() {

        return {
            setData: vi.fn(),
            getData: vi.fn(),
            effectAllowed: 'none',
            dropEffect: 'none'
        };

    }

    // ========================================
    // TEST 1: COLUMN PAGINATION
    // ========================================

    it('supports independent column pagination', async () => {

        const user = userEvent.setup();

        renderBoard();

        await waitForBoard();

        const pendingColumn =
            getColumn('Pending');

        const previousButton =
            within(pendingColumn).getByRole(
                'button',
                {
                    name: 'Previous Pending page'
                }
            );

        const nextButton =
            within(pendingColumn).getByRole(
                'button',
                {
                    name: 'Next Pending page'
                }
            );

        expect(previousButton).toBeDisabled();

        expect(nextButton).toBeEnabled();

        expect(
            within(pendingColumn).getByText('1 / 2')
        ).toBeInTheDocument();

        await user.click(nextButton);

        expect(

            await within(pendingColumn)
                .findByText('Study DSA')

        ).toBeInTheDocument();

        expect(

            within(pendingColumn)
                .queryByText('Learn Java')

        ).not.toBeInTheDocument();

        expect(getTasks).toHaveBeenCalledWith(

            expect.objectContaining({
                status: 'PENDING',
                page: 1
            })

        );

        expect(

            within(pendingColumn).getByRole(
                'button',
                {
                    name: 'Next Pending page'
                }
            )

        ).toBeDisabled();

        // Other columns remain unaffected.
        expect(

            within(getColumn('In Progress'))
                .getByText('Build Dashboard')

        ).toBeInTheDocument();

        await user.click(

            within(pendingColumn).getByRole(
                'button',
                {
                    name: 'Previous Pending page'
                }
            )

        );

        expect(

            await within(pendingColumn)
                .findByText('Learn Java')

        ).toBeInTheDocument();

    });

    // ========================================
    // TEST 2: API ERROR AND RETRY
    // ========================================

    it('handles column loading errors and retries', async () => {

        const user = userEvent.setup();

        let failedOnce = false;

        getTasks.mockImplementation(async params => {

            if (
                params.status === 'PENDING' &&
                !failedOnce
            ) {

                failedOnce = true;

                throw new Error(
                    'Unable to load pending tasks'
                );

            }

            return buildPage(params);

        });

        renderBoard();

        const pendingColumn =
            getColumn('Pending');

        expect(

            await within(pendingColumn)
                .findByRole('alert')

        ).toHaveTextContent(
            'Unable to load pending tasks'
        );

        expect(

            await screen.findByText('Build Dashboard')

        ).toBeInTheDocument();

        await user.click(

            within(pendingColumn).getByRole(
                'button',
                {
                    name: 'Retry'
                }
            )

        );

        expect(

            await within(pendingColumn)
                .findByText('Learn Java')

        ).toBeInTheDocument();

        expect(

            within(pendingColumn)
                .queryByRole('alert')

        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 3: UNEXPECTED SERVER PAGE
    // ========================================

    it('rejects an unexpected page returned by the server', async () => {

        getTasks.mockImplementation(async params => {

            const response = buildPage(params);

            if (params.status === 'PENDING') {

                response.data.page = 99;

            }

            return response;

        });

        renderBoard();

        expect(

            await within(getColumn('Pending'))
                .findByRole('alert')

        ).toHaveTextContent(
            'Unexpected page returned by server'
        );

    });

    // ========================================
    // TEST 4: AUTOMATIC PAGE CORRECTION
    // ========================================

    it('returns to a valid page when the last page becomes empty', async () => {

        const user = userEvent.setup();

        const { rerender } = renderBoard();

        await waitForBoard();

        await user.click(

            screen.getByRole('button', {
                name: 'Next Pending page'
            })

        );

        expect(

            await screen.findByText('Study DSA')

        ).toBeInTheDocument();

        // Simulate deletion of the last task
        // on the second page.
        mockTasks = mockTasks.filter(
            task => task.id !== 3
        );

        // A new query object triggers reloading.
        rerender(

            createBoard({
                query: { ...defaultQuery }
            })

        );

        expect(

            await within(getColumn('Pending'))
                .findByText('Learn Java')

        ).toBeInTheDocument();

        expect(

            within(getColumn('Pending'))
                .getByText('1 / 1')

        ).toBeInTheDocument();

        expect(

            screen.queryByText('Study DSA')

        ).not.toBeInTheDocument();

        expect(

            screen.getByRole('button', {
                name: 'Next Pending page'
            })

        ).toBeDisabled();

    });

    // ========================================
    // TEST 5: VALID DRAG AND DROP
    // ========================================

    it('moves a task to another status column', async () => {

        renderBoard();

        await waitForBoard();

        const handle =
            getDragHandle('Learn Java');

        const targetColumn =
            getColumn('Completed');

        const dataTransfer =
            createDataTransfer();

        fireEvent.dragStart(handle, {
            dataTransfer
        });

        expect(dataTransfer.setData)
            .toHaveBeenCalledWith(
                'text/plain',
                '1'
            );

        expect(dataTransfer.effectAllowed)
            .toBe('move');

        expect(targetColumn)
            .toHaveClass('kanban-drop-ready');

        expect(

            within(targetColumn)
                .getByText('Drop task here')

        ).toBeInTheDocument();

        fireEvent.dragOver(targetColumn, {
            dataTransfer
        });

        expect(dataTransfer.dropEffect)
            .toBe('move');

        fireEvent.drop(targetColumn, {
            dataTransfer
        });

        expect(onStatusChange)
            .toHaveBeenCalledTimes(1);

        expect(onStatusChange)
            .toHaveBeenCalledWith(

                expect.objectContaining({
                    id: 1,
                    title: 'Learn Java',
                    status: 'PENDING'
                }),

                'COMPLETED'

            );

        expect(targetColumn)
            .not.toHaveClass('kanban-drop-ready');

    });

    // ========================================
    // TEST 6: DROP INTO SAME COLUMN
    // ========================================

    it('ignores a drop into the original status column', async () => {

        renderBoard();

        await waitForBoard();

        const handle =
            getDragHandle('Learn Java');

        const pendingColumn =
            getColumn('Pending');

        const dataTransfer =
            createDataTransfer();

        fireEvent.dragStart(handle, {
            dataTransfer
        });

        expect(pendingColumn)
            .not.toHaveClass('kanban-drop-ready');

        fireEvent.dragOver(pendingColumn, {
            dataTransfer
        });

        expect(dataTransfer.dropEffect)
            .toBe('none');

        fireEvent.drop(pendingColumn, {
            dataTransfer
        });

        expect(onStatusChange)
            .not.toHaveBeenCalled();

        expect(

            document.querySelector(
                '.kanban-dragging'
            )

        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 7: CANCEL DRAGGING
    // ========================================

    it('clears dragging state when a drag ends', async () => {

        renderBoard();

        await waitForBoard();

        const handle =
            getDragHandle('Learn Java');

        const dataTransfer =
            createDataTransfer();

        fireEvent.dragStart(handle, {
            dataTransfer
        });

        expect(

            handle.closest('.kanban-task')

        ).toHaveClass('kanban-dragging');

        fireEvent.dragEnd(handle, {
            dataTransfer
        });

        expect(

            handle.closest('.kanban-task')

        ).not.toHaveClass('kanban-dragging');

        expect(

            document.querySelectorAll(
                '.kanban-drop-ready'
            )

        ).toHaveLength(0);

        expect(onStatusChange)
            .not.toHaveBeenCalled();

    });

    // ========================================
    // TEST 8: DISABLED BOARD
    // ========================================

    it('prevents dragging and pagination when disabled', async () => {

        renderBoard({
            disabled: true
        });

        await waitForBoard();

        const handle =
            getDragHandle('Learn Java');

        expect(handle)
            .toHaveAttribute(
                'draggable',
                'false'
            );

        expect(handle)
            .toHaveClass('drag-disabled');

        expect(

            screen.getByRole('button', {
                name: 'Next Pending page'
            })

        ).toBeDisabled();

        const dataTransfer =
            createDataTransfer();

        fireEvent.dragStart(handle, {
            dataTransfer
        });

        expect(dataTransfer.setData)
            .not.toHaveBeenCalled();

        fireEvent.drop(
            getColumn('Completed'),
            { dataTransfer }
        );

        expect(onStatusChange)
            .not.toHaveBeenCalled();

    });

    // ========================================
    // TEST 9: EDITING RESTRICTIONS
    // ========================================

    it('hides the drag handle for a task being edited', async () => {

        renderBoard({
            editingId: 1
        });

        await waitForBoard();

        const editingCard = screen
            .getByText('Learn Java')
            .closest('.kanban-task');

        expect(editingCard).not.toBeNull();

        expect(

            within(editingCard)
                .queryByTitle('Drag to move task')

        ).not.toBeInTheDocument();

        expect(

            getDragHandle('Learn React')

        ).toBeInTheDocument();

    });

    // ========================================
    // TEST 10: DROP WITHOUT ACTIVE DRAG
    // ========================================

    it('ignores drops without an active dragged task', async () => {

        renderBoard();

        await waitForBoard();

        const targetColumn =
            getColumn('Completed');

        const dataTransfer =
            createDataTransfer();

        fireEvent.dragOver(targetColumn, {
            dataTransfer
        });

        expect(dataTransfer.dropEffect)
            .toBe('none');

        fireEvent.drop(targetColumn, {
            dataTransfer
        });

        expect(onStatusChange)
            .not.toHaveBeenCalled();

        expect(targetColumn)
            .not.toHaveClass('kanban-drop-ready');

    });

});
