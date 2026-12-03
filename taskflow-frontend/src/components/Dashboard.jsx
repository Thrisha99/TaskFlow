
import { useState, useEffect, useRef } from 'react';

import {
    getTasks,
    createTask,
    updateTask,
    deleteTask
} from '../services/api';

// DEFAULT FILTERS AND PAGINATION
const DEFAULT_QUERY = {
    status: 'ALL',
    priority: 'ALL',
    search: '',
    sort: 'NEWEST',
    page: 0,
    size: 5
};

const EMPTY_FORM = {
    title: '',
    description: '',
    priority: 'MEDIUM'
};

// BACKEND PARAMETER CONFIGURATION
// Verify these names against Swagger.
const SEARCH_PARAM = 'search';
const SORT_FIELD_PARAM = 'sortBy';
const SORT_DIRECTION_PARAM = 'sortDir';

// SORTING CONFIGURATION
const SORT_OPTIONS = {
    NEWEST: { field: 'id', direction: 'desc' },
    OLDEST: { field: 'id', direction: 'asc' },
    TITLE_A_Z: { field: 'title', direction: 'asc' },
    TITLE_Z_A: { field: 'title', direction: 'desc' }
};

// CONVERT FRONTEND FILTERS INTO API PARAMETERS
function buildTaskParams(query) {

    const sorting = SORT_OPTIONS[query.sort];

    const params = {
        page: query.page,
        size: query.size,
        [SORT_FIELD_PARAM]: sorting.field,
        [SORT_DIRECTION_PARAM]: sorting.direction
    };

    if (query.status !== 'ALL') {
        params.status = query.status;
    }

    if (query.priority !== 'ALL') {
        params.priority = query.priority;
    }

    if (SEARCH_PARAM && query.search.trim()) {
        params[SEARCH_PARAM] = query.search.trim();
    }

    return params;
}

// VALIDATE PAGINATED API RESPONSE
function readPage(response) {

    const data = response?.data;

    if (
        !Array.isArray(data?.content) ||
        !Number.isInteger(data?.totalElements) ||
        !Number.isInteger(data?.totalPages) ||
        !Number.isInteger(data?.page)
    ) {
        throw new Error('Invalid pagination response from server');
    }

    return data;
}

function Dashboard({ onLogout }) {

    // TASK DATA
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // SERVER-SIDE FILTERS AND PAGINATION
    const [query, setQuery] = useState({
        ...DEFAULT_QUERY
    });

    const [searchText, setSearchText] = useState('');

    const [pagination, setPagination] = useState({
        totalElements: 0,
        totalPages: 0
    });

    // GLOBAL DASHBOARD STATISTICS
    const [stats, setStats] = useState(null);
    const [statsError, setStatsError] = useState('');
    const [statsVersion, setStatsVersion] = useState(0);

    // API OPERATION STATES
    const [pendingAction, setPendingAction] = useState(null);
    const [actionError, setActionError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // CREATE AND EDIT FORM STATES
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ ...EMPTY_FORM });
    const [edit, setEdit] = useState(null);

    // REQUEST TRACKING
    const requestId = useRef(0);
    const mutationLock = useRef(false);

    const busy = loading || pendingAction !== null;

    // UPDATE QUERY AND REQUEST NEW TASKS
    function changeQuery(changes = {}) {

        requestId.current++;

        setLoading(true);
        setError('');

        setQuery(previous => ({
            ...previous,
            ...changes
        }));
    }

    // LOAD TASKS WHEN FILTERS OR PAGE CHANGE
    useEffect(() => {

        let active = true;

        const currentRequest = requestId.current;

        async function fetchTasks() {

            try {

                const response = await getTasks(
                    buildTaskParams(query)
                );

                const data = readPage(response);

                if (
                    !active ||
                    currentRequest !== requestId.current
                ) {
                    return;
                }

                // HANDLE DELETION FROM THE LAST PAGE
                const lastPage = Math.max(
                    0,
                    data.totalPages - 1
                );

                if (query.page > lastPage) {

                    requestId.current++;

                    setQuery(previous => ({
                        ...previous,
                        page: lastPage
                    }));

                    return;
                }

                if (data.page !== query.page) {
                    throw new Error(
                        'Server returned an unexpected page number'
                    );
                }

                setTasks(data.content);

                setPagination({
                    totalElements: data.totalElements,
                    totalPages: data.totalPages
                });

            } catch (err) {

                if (
                    active &&
                    currentRequest === requestId.current
                ) {
                    setError(
                        err.message || 'Failed to load tasks'
                    );
                }

            } finally {

                if (
                    active &&
                    currentRequest === requestId.current
                ) {
                    setLoading(false);
                }

            }
        }

        fetchTasks();

        return () => {
            active = false;
        };

    }, [query]);

    // FETCH ACCURATE STATISTICS ACROSS ALL TASKS
    useEffect(() => {

        let active = true;

        async function fetchStatistics() {

            try {

                const responses = await Promise.all([

                    getTasks({
                        page: 0,
                        size: 1
                    }),

                    getTasks({
                        page: 0,
                        size: 1,
                        status: 'PENDING'
                    }),

                    getTasks({
                        page: 0,
                        size: 1,
                        status: 'IN_PROGRESS'
                    }),

                    getTasks({
                        page: 0,
                        size: 1,
                        status: 'COMPLETED'
                    })

                ]);

                const counts = responses.map(
                    response => readPage(response).totalElements
                );

                const [total, pending, inProgress, completed] =
                    counts;

                if (total !== pending + inProgress + completed) {

                    throw new Error(
                        'Task counts could not be reconciled. Verify backend status filtering and retry.'
                    );
                }

                if (active) {

                    setStats({
                        total,
                        pending,
                        inProgress,
                        completed
                    });

                    setStatsError('');
                }

            } catch (err) {

                if (active) {

                    setStats(null);

                    setStatsError(
                        err.message ||
                        'Failed to load task statistics'
                    );
                }
            }
        }

        fetchStatistics();

        return () => {
            active = false;
        };

    }, [statsVersion]);

    // REFRESH STATISTICS
    function refreshStatistics() {

        setStats(null);
        setStatsError('');

        setStatsVersion(previous => previous + 1);
    }

    // REUSABLE CRUD OPERATION HANDLER
    async function runTaskAction(
        action,
        apiCall,
        onSuccess,
        message
    ) {

        if (busy || mutationLock.current) {
            return;
        }

        mutationLock.current = true;

        setPendingAction(action);
        setActionError('');
        setSuccessMessage('');

        try {

            await apiCall();

            if (onSuccess) {
                onSuccess();
            }

            setSuccessMessage(message);

            // After creating a task, return to the first page.
            if (action === 'create') {

                setSearchText('');

                changeQuery({
                    ...DEFAULT_QUERY,
                    size: query.size
                });

            } else {

                // Preserve current filters and page.
                changeQuery();
            }

            refreshStatistics();

        } catch (err) {

            setActionError(
                err.message || 'Task operation failed'
            );

        } finally {

            mutationLock.current = false;
            setPendingAction(null);
        }
    }

    // CREATE TASK
    async function handleAddTask(event) {

        event.preventDefault();

        if (busy) {
            return;
        }

        if (!form.title.trim()) {

            setActionError('Please enter a task title');
            return;
        }

        const taskData = {
            title: form.title.trim(),
            description: form.description.trim(),
            priority: form.priority,
            status: 'PENDING'
        };

        await runTaskAction(

            'create',

            () => createTask(taskData),

            () => {
                setForm({ ...EMPTY_FORM });
                setShowForm(false);
            },

            'Task created successfully!'

        );
    }

    // OPEN AND CLOSE CREATE FORM
    function handleToggleForm() {

        if (busy) {
            return;
        }

        setActionError('');
        setSuccessMessage('');

        setShowForm(previous => !previous);
    }

    // UPDATE CREATE FORM FIELD
    function updateForm(field, value) {

        setForm(previous => ({
            ...previous,
            [field]: value
        }));
    }

    // START EDITING
    function handleEditClick(task) {

        setActionError('');
        setSuccessMessage('');

        setEdit({
            id: task.id,
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: task.status
        });
    }

    // UPDATE EDIT FORM FIELD
    function updateEdit(field, value) {

        setEdit(previous => ({
            ...previous,
            [field]: value
        }));
    }

    // SAVE EDITED TASK
    async function handleSaveEdit(event) {

        event.preventDefault();

        if (busy || !edit) {
            return;
        }

        if (!edit.title.trim()) {

            setActionError('Task title cannot be empty');
            return;
        }

        const taskData = {
            title: edit.title.trim(),
            description: edit.description.trim(),
            priority: edit.priority,
            status: edit.status
        };

        await runTaskAction(

            `edit-${edit.id}`,

            () => updateTask(edit.id, taskData),

            () => setEdit(null),

            'Task updated successfully!'

        );
    }

    // UPDATE STATUS
    async function handleStatusChange(task, newStatus) {

        if (busy || task.status === newStatus) {
            return;
        }

        const taskData = {
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: newStatus
        };

        await runTaskAction(

            `status-${task.id}`,

            () => updateTask(task.id, taskData),

            null,

            'Task status updated successfully!'

        );
    }

    // DELETE TASK
    async function handleDeleteTask(taskId) {

        if (busy) {
            return;
        }

        const confirmed = window.confirm(
            'Are you sure you want to delete this task?'
        );

        if (!confirmed) {
            return;
        }

        await runTaskAction(

            `delete-${taskId}`,

            () => deleteTask(taskId),

            () => {

                setTasks(previous =>
                    previous.filter(task => task.id !== taskId)
                );

                if (edit?.id === taskId) {
                    setEdit(null);
                }
            },

            'Task deleted successfully!'

        );
    }

    // CHANGE STATUS FILTER
    function handleFilterChange(status) {

        if (pendingAction !== null) {
            return;
        }

        setEdit(null);

        changeQuery({
            status,
            page: 0
        });
    }

    // SEARCH TASKS THROUGH BACKEND
    function handleSearch(event) {

        event.preventDefault();

        if (!SEARCH_PARAM || pendingAction !== null) {
            return;
        }

        setEdit(null);

        changeQuery({
            search: searchText.trim(),
            page: 0
        });
    }

    // CLEAR SEARCH
    function handleClearSearch() {

        setSearchText('');
        setEdit(null);

        changeQuery({
            search: '',
            page: 0
        });
    }

    // RESET ALL FILTERS
    function handleResetFilters() {

        setSearchText('');
        setEdit(null);

        changeQuery({
            ...DEFAULT_QUERY,
            size: query.size
        });
    }

    // NAVIGATE BETWEEN PAGES
    function handlePageChange(newPage) {

        if (
            busy ||
            newPage < 0 ||
            newPage >= pagination.totalPages
        ) {
            return;
        }

        setEdit(null);

        changeQuery({
            page: newPage
        });
    }

    // CALCULATE DISPLAYED TASK RANGE
    const firstTask = pagination.totalElements === 0
        ? 0
        : query.page * query.size + 1;

    const lastTask = pagination.totalElements === 0
        ? 0
        : query.page * query.size + tasks.length;

    return (

        <div className="app">

            {/* SIDEBAR */}
            <aside className="sidebar">

                <h2 className="logo">TaskFlow</h2>

                <nav>

                    <p
                        className={query.status === 'ALL' ? 'active' : ''}
                        onClick={() => handleFilterChange('ALL')}
                    >
                        Dashboard
                    </p>

                    <p onClick={() => handleFilterChange('ALL')}>
                        My Tasks
                    </p>

                    <p
                        className={query.status === 'COMPLETED' ? 'active' : ''}
                        onClick={() => handleFilterChange('COMPLETED')}
                    >
                        Completed
                    </p>

                    <p
                        className={query.status === 'PENDING' ? 'active' : ''}
                        onClick={() => handleFilterChange('PENDING')}
                    >
                        Pending
                    </p>

                    <p
                        className={query.status === 'IN_PROGRESS' ? 'active' : ''}
                        onClick={() => handleFilterChange('IN_PROGRESS')}
                    >
                        In Progress
                    </p>

                    <button
                        type="button"
                        className="logout-button"
                        onClick={onLogout}
                        disabled={pendingAction !== null}
                    >
                        Logout
                    </button>

                </nav>

            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">

                {/* HEADER */}
                <header className="header">

                    <div>
                        <h1>Dashboard</h1>
                        <p>Welcome back! Here's your task overview.</p>
                    </div>

                    <button
                        type="button"
                        className="add-button"
                        onClick={handleToggleForm}
                        disabled={busy}
                    >
                        {showForm ? 'Close Form' : '+ Add Task'}
                    </button>

                </header>

                {/* SUCCESS AND ERROR MESSAGES */}
                {successMessage && (
                    <div className="auth-success" role="status">
                        {successMessage}
                    </div>
                )}

                {actionError && (
                    <div className="auth-error" role="alert">
                        {actionError}
                    </div>
                )}

                {/* CREATE TASK FORM */}
                {showForm && (

                    <form
                        className="task-form"
                        onSubmit={handleAddTask}
                    >

                        <h2>Create New Task</h2>

                        <input
                            type="text"
                            placeholder="Task title"
                            aria-label="Task title"
                            value={form.title}
                            onChange={event =>
                                updateForm('title', event.target.value)
                            }
                            disabled={busy}
                            required
                        />

                        <textarea
                            placeholder="Task description"
                            aria-label="Task description"
                            value={form.description}
                            onChange={event =>
                                updateForm('description', event.target.value)
                            }
                            disabled={busy}
                        />

                        <select
                            aria-label="Task priority"
                            value={form.priority}
                            onChange={event =>
                                updateForm('priority', event.target.value)
                            }
                            disabled={busy}
                        >
                            <option value="LOW">Low Priority</option>
                            <option value="MEDIUM">Medium Priority</option>
                            <option value="HIGH">High Priority</option>
                        </select>

                        <button type="submit" disabled={busy}>
                            {pendingAction === 'create'
                                ? 'Saving Task...'
                                : 'Save Task'}
                        </button>

                        <button
                            type="button"
                            className="cancel-button"
                            onClick={handleToggleForm}
                            disabled={busy}
                        >
                            Cancel
                        </button>

                    </form>

                )}

                {/* GLOBAL DASHBOARD STATISTICS */}
                <section className="stats">

                    <div className="stat-card">
                        <h3>Total Tasks</h3>
                        <h2>{stats?.total ?? '—'}</h2>
                    </div>

                    <div className="stat-card">
                        <h3>Pending Tasks</h3>
                        <h2>{stats?.pending ?? '—'}</h2>
                    </div>

                    <div className="stat-card">
                        <h3>In Progress</h3>
                        <h2>{stats?.inProgress ?? '—'}</h2>
                    </div>

                    <div className="stat-card">
                        <h3>Completed Tasks</h3>
                        <h2>{stats?.completed ?? '—'}</h2>
                    </div>

                </section>

                {statsError && (

                    <div className="task-error" role="alert">

                        <p>{statsError}</p>

                        <button
                            type="button"
                            onClick={refreshStatistics}
                            disabled={pendingAction !== null}
                        >
                            Retry Statistics
                        </button>

                    </div>

                )}

                {/* SERVER-SIDE SEARCH */}
                <form
                    className="search-section"
                    onSubmit={handleSearch}
                >

                    <input
                        type="text"
                        placeholder="Search tasks..."
                        aria-label="Search tasks"
                        value={searchText}
                        onChange={event =>
                            setSearchText(event.target.value)
                        }
                        disabled={!SEARCH_PARAM || pendingAction !== null}
                    />

                    <button
                        type="submit"
                        disabled={!SEARCH_PARAM || pendingAction !== null}
                    >
                        Search
                    </button>

                    <button
                        type="button"
                        onClick={handleClearSearch}
                        disabled={pendingAction !== null}
                    >
                        Clear
                    </button>

                </form>

                {/* SERVER-SIDE FILTERS */}
                <section className="filter-section">

                    <div className="filter-control">

                        <label htmlFor="priorityFilter">
                            Filter by Priority
                        </label>

                        <select
                            id="priorityFilter"
                            value={query.priority}
                            disabled={pendingAction !== null}
                            onChange={event => {

                                setEdit(null);

                                changeQuery({
                                    priority: event.target.value,
                                    page: 0
                                });
                            }}
                        >
                            <option value="ALL">All Priorities</option>
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                        </select>

                    </div>

                    {/* SERVER-SIDE SORTING */}
                    <div className="filter-control">

                        <label htmlFor="sortBy">
                            Sort Tasks By
                        </label>

                        <select
                            id="sortBy"
                            value={query.sort}
                            disabled={pendingAction !== null}
                            onChange={event => {

                                setEdit(null);

                                changeQuery({
                                    sort: event.target.value,
                                    page: 0
                                });
                            }}
                        >
                            <option value="NEWEST">Newest First</option>
                            <option value="OLDEST">Oldest First</option>
                            <option value="TITLE_A_Z">Title A to Z</option>
                            <option value="TITLE_Z_A">Title Z to A</option>
                        </select>

                    </div>

                    {/* PAGE SIZE */}
                    <div className="filter-control">

                        <label htmlFor="pageSize">
                            Tasks Per Page
                        </label>

                        <select
                            id="pageSize"
                            value={query.size}
                            disabled={pendingAction !== null}
                            onChange={event => {

                                setEdit(null);

                                changeQuery({
                                    size: Number(event.target.value),
                                    page: 0
                                });
                            }}
                        >
                            <option value={5}>5 Tasks</option>
                            <option value={10}>10 Tasks</option>
                            <option value={20}>20 Tasks</option>
                        </select>

                    </div>

                    <button
                        type="button"
                        className="reset-button"
                        onClick={handleResetFilters}
                        disabled={pendingAction !== null}
                    >
                        Reset Filters
                    </button>

                </section>

                {/* TASK LIST */}
                <section className="task-section">

                    <h2>
                        {query.status === 'ALL'
                            ? 'My Tasks'
                            : query.status.replace('_', ' ')}
                    </h2>

                    {!loading && !error && (

                        <p className="result-count">

                            Showing {firstTask}–{lastTask} of{' '}
                            {pagination.totalElements} matching tasks

                        </p>

                    )}

                    {loading ? (

                        <p className="loading-message">
                            Loading your tasks...
                        </p>

                    ) : error ? (

                        <div className="task-error">

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={() => changeQuery()}
                            >
                                Try Again
                            </button>

                        </div>

                    ) : tasks.length === 0 ? (

                        <p className="empty-message">

                            {stats?.total === 0
                                ? 'No tasks yet. Create your first task!'
                                : 'No tasks found. Try changing your search or filters.'}

                        </p>

                    ) : (

                        tasks.map(task => (

                            <div className="task-card" key={task.id}>

                                {edit?.id === task.id ? (

                                    <form
                                        className="edit-form"
                                        onSubmit={handleSaveEdit}
                                    >

                                        <h3>Edit Task</h3>

                                        <input
                                            type="text"
                                            placeholder="Task title"
                                            aria-label="Edit task title"
                                            value={edit.title}
                                            onChange={event =>
                                                updateEdit('title', event.target.value)
                                            }
                                            disabled={busy}
                                            required
                                        />

                                        <textarea
                                            placeholder="Task description"
                                            aria-label="Edit task description"
                                            value={edit.description}
                                            onChange={event =>
                                                updateEdit('description', event.target.value)
                                            }
                                            disabled={busy}
                                        />

                                        <select
                                            aria-label="Edit task priority"
                                            value={edit.priority}
                                            onChange={event =>
                                                updateEdit('priority', event.target.value)
                                            }
                                            disabled={busy}
                                        >
                                            <option value="LOW">Low</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HIGH">High</option>
                                        </select>

                                        <button type="submit" disabled={busy}>

                                            {pendingAction === `edit-${task.id}`
                                                ? 'Saving Changes...'
                                                : 'Save Changes'}

                                        </button>

                                        <button
                                            type="button"
                                            className="cancel-button"
                                            onClick={() => setEdit(null)}
                                            disabled={busy}
                                        >
                                            Cancel
                                        </button>

                                    </form>

                                ) : (

                                    <>

                                        <div className="task-info">

                                            <h3>{task.title}</h3>

                                            <p>
                                                {task.description || 'No description'}
                                            </p>

                                        </div>

                                        <div className="task-labels">

                                            <span
                                                className={`priority ${task.priority.toLowerCase()}`}
                                            >
                                                {task.priority}
                                            </span>

                                            <select
                                                className="status-select"
                                                aria-label={`Status of ${task.title}`}
                                                value={task.status}
                                                disabled={busy}
                                                onChange={event =>
                                                    handleStatusChange(
                                                        task,
                                                        event.target.value
                                                    )
                                                }
                                            >
                                                <option value="PENDING">Pending</option>
                                                <option value="IN_PROGRESS">In Progress</option>
                                                <option value="COMPLETED">Completed</option>
                                            </select>

                                            {pendingAction === `status-${task.id}` && (
                                                <small>Updating...</small>
                                            )}

                                            <button
                                                type="button"
                                                className="edit-button"
                                                disabled={busy}
                                                onClick={() => handleEditClick(task)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-button"
                                                disabled={busy}
                                                onClick={() => handleDeleteTask(task.id)}
                                            >
                                                {pendingAction === `delete-${task.id}`
                                                    ? 'Deleting...'
                                                    : 'Delete'}
                                            </button>

                                        </div>

                                    </>

                                )}

                            </div>

                        ))

                    )}

                    {/* PAGINATION CONTROLS */}
                    {!loading && !error && pagination.totalPages > 0 && (

                        <div
                            className="pagination"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexWrap: 'wrap',
                                gap: '16px',
                                marginTop: '24px'
                            }}
                        >

                            <button
                                type="button"
                                className="reset-button"
                                disabled={busy || query.page === 0}
                                onClick={() =>
                                    handlePageChange(query.page - 1)
                                }
                            >
                                Previous
                            </button>

                            <span>

                                Page {query.page + 1} of{' '}
                                {pagination.totalPages}

                            </span>

                            <button
                                type="button"
                                className="reset-button"
                                disabled={
                                    busy ||
                                    query.page >= pagination.totalPages - 1
                                }
                                onClick={() =>
                                    handlePageChange(query.page + 1)
                                }
                            >
                                Next
                            </button>

                        </div>

                    )}

                </section>

            </main>

        </div>

    );
}

export default Dashboard;
