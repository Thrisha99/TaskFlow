import { useState, useEffect, useRef } from 'react';

import {
    Clock,
    Activity,
    CircleCheck,
    GripHorizontal,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    RotateCcw
} from 'lucide-react';

import { getTasks } from '../services/api';

import './KanbanBoard.css';

const COLUMNS = [
    {
        status: 'PENDING',
        label: 'Pending',
        icon: Clock,
        variant: 'pending'
    },
    {
        status: 'IN_PROGRESS',
        label: 'In Progress',
        icon: Activity,
        variant: 'progress'
    },
    {
        status: 'COMPLETED',
        label: 'Completed',
        icon: CircleCheck,
        variant: 'completed'
    }
];

// INDIVIDUAL KANBAN COLUMN
function KanbanColumn({
    column,
    query,
    buildTaskParams,
    readPage,
    renderTask,
    disabled,
    editingId,
    draggedTask,
    onDragStart,
    onDragEnd,
    onDragOver,
    onDrop
}) {

    const [page, setPage] = useState(0);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState(null);

    const Icon = column.icon;

    // CHECK WHETHER THE RESULT BELONGS TO THE CURRENT QUERY
    const currentResult =
        result?.query === query &&
        result?.page === page &&
        result?.retry === retry
            ? result
            : null;

    const loading = !currentResult;
    const error = currentResult?.error;
    const data = currentResult?.data;
    const tasks = data?.content ?? [];

    // LOAD TASKS FOR THIS COLUMN
    useEffect(() => {

        let active = true;

        async function loadColumn() {

            try {

                const params = buildTaskParams({
                    ...query,
                    status: column.status,
                    page: page
                });

                const response = await getTasks(params);

                const data = readPage(response);

                if (!active) return;

                const lastPage = Math.max(
                    0,
                    data.totalPages - 1
                );

                // HANDLE EMPTY LAST PAGE AFTER MOVING OR DELETING
                if (page > lastPage) {

                    setPage(lastPage);
                    return;
                }

                if (data.page !== page) {
                    throw new Error(
                        'Unexpected page returned by server'
                    );
                }

                setResult({
                    query,
                    page,
                    retry,
                    data,
                    error: null
                });

            } catch (err) {

                if (active) {

                    setResult({
                        query,
                        page,
                        retry,
                        data: null,
                        error: err.message ||
                            'Failed to load tasks'
                    });
                }
            }
        }

        loadColumn();

        return () => {
            active = false;
        };

    }, [
        query,
        page,
        retry,
        column.status,
        buildTaskParams,
        readPage
    ]);

    const canDrop =
        draggedTask &&
        draggedTask.status !== column.status &&
        !disabled;

    return (

        <section
            className={`kanban-column kanban-${column.variant} ${
                canDrop ? 'kanban-drop-ready' : ''
            }`}
            onDragOver={event =>
                onDragOver(event, column.status)
            }
            onDrop={event =>
                onDrop(event, column.status)
            }
            aria-label={`${column.label} tasks`}
            aria-busy={loading}
        >

            {/* COLUMN HEADER */}
            <div className="kanban-column-header">

                <div className="kanban-column-title">

                    <Icon size={19} aria-hidden="true" />

                    <h3>{column.label}</h3>

                </div>

                <span className="kanban-count">
                    {data?.totalElements ?? '—'}
                </span>

            </div>

            {/* DROP ZONE */}
            {canDrop && (

                <div className="kanban-drop-message">
                    Drop task here
                </div>

            )}

            {/* COLUMN CONTENT */}
            <div className="kanban-column-content">

                {loading ? (

                    <div
                        className="kanban-state"
                        role="status"
                    >
                        <LoaderCircle
                            className="spinner"
                            size={25}
                            aria-hidden="true"
                        />

                        <p>Loading tasks...</p>
                    </div>

                ) : error ? (

                    <div className="kanban-state">

                        <p role="alert">{error}</p>

                        <button
                            type="button"
                            className="reset-button icon-button"
                            disabled={disabled}
                            onClick={() =>
                                setRetry(previous => previous + 1)
                            }
                        >
                            <RotateCcw size={15} />
                            Retry
                        </button>

                    </div>

                ) : tasks.length === 0 ? (

                    <div className="kanban-empty">

                        <Icon size={30} aria-hidden="true" />

                        <p>No matching tasks</p>

                        <small>
                            Move tasks into this column.
                        </small>

                    </div>

                ) : (

                    tasks.map(task => (

                        <div
                            key={task.id}
                            className={`kanban-task ${
                                draggedTask?.id === task.id
                                    ? 'kanban-dragging'
                                    : ''
                            }`}
                        >

                            {/* DRAG HANDLE */}
                            {editingId !== task.id && (

                                <div
                                    className={`kanban-drag-handle ${
                                        disabled
                                            ? 'drag-disabled'
                                            : ''
                                    }`}
                                    draggable={!disabled}
                                    onDragStart={event =>
                                        onDragStart(event, task)
                                    }
                                    onDragEnd={onDragEnd}
                                    title="Drag to move task"
                                >

                                    <GripHorizontal
                                        size={20}
                                        aria-hidden="true"
                                    />

                                    <span>Drag to move</span>

                                </div>

                            )}

                            {/* REUSE DASHBOARD TASK CARD */}
                            {renderTask(task)}

                        </div>

                    ))
                )}

            </div>

            {/* INDIVIDUAL COLUMN PAGINATION */}
            {!loading && !error && data?.totalPages > 0 && (

                <div className="kanban-pagination">

                    <button
                        type="button"
                        aria-label={`Previous ${column.label} page`}
                        disabled={disabled || page === 0}
                        onClick={() =>
                            setPage(previous => previous - 1)
                        }
                    >
                        <ChevronLeft size={18} />
                    </button>

                    <span>
                        {page + 1} / {data.totalPages}
                    </span>

                    <button
                        type="button"
                        aria-label={`Next ${column.label} page`}
                        disabled={
                            disabled ||
                            page >= data.totalPages - 1
                        }
                        onClick={() =>
                            setPage(previous => previous + 1)
                        }
                    >
                        <ChevronRight size={18} />
                    </button>

                </div>
            )}

        </section>
    );
}

// MAIN KANBAN BOARD
function KanbanBoard({
    query,
    buildTaskParams,
    readPage,
    renderTask,
    onStatusChange,
    disabled,
    editingId
}) {

    const [draggedTask, setDraggedTask] = useState(null);

    const draggedTaskRef = useRef(null);

    // START DRAGGING
    function handleDragStart(event, task) {

        if (disabled) {

            event.preventDefault();
            return;
        }

        draggedTaskRef.current = task;

        event.dataTransfer.setData(
            'text/plain',
            String(task.id)
        );

        event.dataTransfer.effectAllowed = 'move';

        setDraggedTask(task);
    }

    // FINISH OR CANCEL DRAGGING
    function handleDragEnd() {

        draggedTaskRef.current = null;

        setDraggedTask(null);
    }

    // ALLOW DROPPING INTO ANOTHER COLUMN
    function handleDragOver(event, targetStatus) {

        const task = draggedTaskRef.current;

        if (
            disabled ||
            !task ||
            task.status === targetStatus
        ) {
            return;
        }

        event.preventDefault();

        event.dataTransfer.dropEffect = 'move';
    }

    // MOVE TASK TO ANOTHER STATUS
    function handleDrop(event, targetStatus) {

        event.preventDefault();

        const task = draggedTaskRef.current;

        handleDragEnd();

        if (
            disabled ||
            !task ||
            task.status === targetStatus
        ) {
            return;
        }

        // USE EXISTING BACKEND STATUS UPDATE
        onStatusChange(task, targetStatus);
    }

    return (

        <div className="kanban-wrapper">

            <p className="kanban-instructions">
                Drag tasks between columns to update their status,
                or use the status dropdown.
            </p>

            <div className="kanban-board">

                {COLUMNS.map(column => (

                    <KanbanColumn
                        key={column.status}
                        column={column}
                        query={query}
                        buildTaskParams={buildTaskParams}
                        readPage={readPage}
                        renderTask={renderTask}
                        disabled={disabled}
                        editingId={editingId}
                        draggedTask={draggedTask}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                    />

                ))}

            </div>

        </div>
    );
}

export default KanbanBoard;