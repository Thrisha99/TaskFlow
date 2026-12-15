import { useState, useEffect, useRef } from 'react';

import {
    LayoutDashboard,
    ClipboardList,
    CircleCheck,
    Clock,
    Activity,
    LogOut,
    Layers,
    Plus,
    Search,
    X,
    Pencil,
    Trash,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    SlidersHorizontal,
    Save,
    List,
    Columns3
} from 'lucide-react';

import {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
    getTaskStatistics
} from "../services/api";
import TaskAnalytics from './TaskAnalytics';
import KanbanBoard from './KanbanBoard';

import {
    ToastNotifications,
    ConfirmDialog
} from './Feedback';

import './Dashboard.css';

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

const SORT_OPTIONS = {
    NEWEST: { field: 'id', direction: 'desc' },
    OLDEST: { field: 'id', direction: 'asc' },
    TITLE_A_Z: { field: 'title', direction: 'asc' },
    TITLE_Z_A: { field: 'title', direction: 'desc' }
};

const NAV_ITEMS = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        status: 'ALL',
        icon: LayoutDashboard
    },
    {
        id: 'tasks',
        label: 'My Tasks',
        status: 'ALL',
        icon: ClipboardList
    },
    {
        id: 'completed',
        label: 'Completed',
        status: 'COMPLETED',
        icon: CircleCheck
    },
    {
        id: 'pending',
        label: 'Pending',
        status: 'PENDING',
        icon: Clock
    },
    {
        id: 'progress',
        label: 'In Progress',
        status: 'IN_PROGRESS',
        icon: Activity
    }
];

// BUILD API PARAMETERS
function buildTaskParams(query) {

    const sorting = SORT_OPTIONS[query.sort];

    const params = {
        page: query.page,
        size: query.size,
        sortBy: sorting.field,
        direction: sorting.direction
    };

    if (query.status !== 'ALL') {
        params.status = query.status;
    }

    if (query.priority !== 'ALL') {
        params.priority = query.priority;
    }

    if (query.search.trim()) {
        params.keyword = query.search.trim();
    }

    return params;
}

// VALIDATE PAGINATION RESPONSE
function readPage(response) {

    const data = response?.data;

    if (
        !Array.isArray(data?.content) ||
        !Number.isInteger(data?.totalElements) ||
        !Number.isInteger(data?.totalPages) ||
        !Number.isInteger(data?.page)
    ) {
        throw new Error(
            'Invalid pagination response from server'
        );
    }

    return data;
}

// REUSABLE STATISTICS CARD
function StatCard({ label, value, icon: Icon, variant }) {

    return (
        <div className={`stat-card stat-${variant}`}>

            <div className="stat-card-top">
                <h3>{label}</h3>

                <div className="stat-icon">
                    <Icon size={21} aria-hidden="true" />
                </div>
            </div>

            <h2>{value ?? '—'}</h2>

        </div>
    );
}

// REUSABLE TASK FORM
function TaskFields({ form, onChange, disabled }) {

    return (
        <>
            <input
                type="text"
                placeholder="Task title"
                aria-label="Task title"
                value={form.title}
                onChange={event =>
                    onChange('title', event.target.value)
                }
                disabled={disabled}
                required
            />

            <textarea
                placeholder="Task description"
                aria-label="Task description"
                value={form.description}
                onChange={event =>
                    onChange('description', event.target.value)
                }
                disabled={disabled}
            />

            <select
                aria-label="Task priority"
                value={form.priority}
                onChange={event =>
                    onChange('priority', event.target.value)
                }
                disabled={disabled}
            >
                <option value="LOW">Low Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="HIGH">High Priority</option>
            </select>
        </>
    );
}

// MAIN DASHBOARD
function Dashboard({ onLogout }) {

    // TASK DATA
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // NAVIGATION AND VIEW
    const [activeNav, setActiveNav] = useState('dashboard');
    const [viewMode, setViewMode] = useState('list');

    // FILTERS AND PAGINATION
    const [query, setQuery] = useState({ ...DEFAULT_QUERY });
    const [searchText, setSearchText] = useState('');

    const [pagination, setPagination] = useState({
        totalElements: 0,
        totalPages: 0
    });

    // STATISTICS
    const [stats, setStats] = useState(null);
    const [statsError, setStatsError] = useState('');
    const [statsVersion, setStatsVersion] = useState(0);

    // OPERATION AND NOTIFICATION STATES
    const [pendingAction, setPendingAction] = useState(null);
    const [actionError, setActionError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // CREATE AND EDIT FORM STATES
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ ...EMPTY_FORM });
    const [edit, setEdit] = useState(null);

    // DELETE CONFIRMATION STATE
    const [deleteTarget, setDeleteTarget] = useState(null);

    // REQUEST TRACKING
    const requestId = useRef(0);
    const mutationLock = useRef(false);

    const busy =
        pendingAction !== null ||
        (viewMode === 'list' && loading);

    // CHANGE QUERY
    function changeQuery(changes = {}) {

        requestId.current++;

        setLoading(true);
        setError('');

        setQuery(previous => ({
            ...previous,
            ...changes
        }));
    }

    // FETCH LIST VIEW TASKS
    useEffect(() => {

        if (viewMode !== 'list') return;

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

    }, [query, viewMode]);

    // FETCH GLOBAL STATISTICS

    // FETCH GLOBAL DASHBOARD STATISTICS
    useEffect(() => {

        let active = true;

        async function fetchStatistics() {

            try {

                const response = await getTaskStatistics();

                const data = response?.data;

                if (!response?.success || !data) {

                    throw new Error(
                        response?.message ||
                        'Failed to load task statistics'
                    );
                }

                const {
                    total,
                    pending,
                    inProgress,
                    completed
                } = data;

                const counts = [
                    total,
                    pending,
                    inProgress,
                    completed
                ];

                const validCounts = counts.every(
                    count =>
                        Number.isSafeInteger(count) &&
                        count >= 0
                );

                if (!validCounts) {

                    throw new Error(
                        'Invalid task statistics received'
                    );
                }

                if (
                    total !== pending +
                        inProgress + completed
                ) {

                    throw new Error(
                        'Task statistics are inconsistent'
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

        if (busy || mutationLock.current) return;

        mutationLock.current = true;

        setPendingAction(action);
        setActionError('');
        setSuccessMessage('');

        try {

            await apiCall();

            if (onSuccess) {
                onSuccess();
            }

            // Display success toast after API succeeds.
            setSuccessMessage(message);

            if (action === 'create') {

                setSearchText('');
                setActiveNav('dashboard');
                setEdit(null);

                changeQuery({
                    ...DEFAULT_QUERY,
                    size: query.size
                });

            } else {

                changeQuery();
            }

            refreshStatistics();

        } catch (err) {

            // Display error toast.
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

        if (busy) return;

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

    function handleToggleForm() {

        if (busy) return;

        setActionError('');
        setSuccessMessage('');

        setShowForm(previous => !previous);
    }

    function updateForm(field, value) {

        setForm(previous => ({
            ...previous,
            [field]: value
        }));
    }

    // EDIT TASK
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

    function updateEdit(field, value) {

        setEdit(previous => ({
            ...previous,
            [field]: value
        }));
    }

    async function handleSaveEdit(event) {

        event.preventDefault();

        if (busy || !edit) return;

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

        if (busy || task.status === newStatus) return;

        const taskData = {
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: newStatus
        };

        const statusLabel = {
            PENDING: 'Pending',
            IN_PROGRESS: 'In Progress',
            COMPLETED: 'Completed'
        };

        await runTaskAction(
            `status-${task.id}`,
            () => updateTask(task.id, taskData),
            null,
            `Task moved to ${statusLabel[newStatus]}!`
        );
    }

    // OPEN DELETE CONFIRMATION DIALOG
    function handleDeleteClick(task) {

        if (busy || mutationLock.current) return;

        setDeleteTarget(task);
    }

    // CANCEL DELETION
    function handleCancelDelete() {

        setDeleteTarget(null);
    }

    // CONFIRM AND DELETE TASK
    async function handleConfirmDelete() {

        if (
            !deleteTarget ||
            busy ||
            mutationLock.current
        ) {
            return;
        }

        const taskId = deleteTarget.id;

        // Close dialog before sending request.
        setDeleteTarget(null);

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

    // SIDEBAR NAVIGATION
    function handleNavigation(item) {

        if (pendingAction !== null) return;

        setActiveNav(item.id);
        setEdit(null);

        if (item.status !== 'ALL') {
            setViewMode('list');
        }

        if (item.id === 'dashboard') {

            setSearchText('');

            changeQuery({
                ...DEFAULT_QUERY,
                size: query.size
            });

        } else {

            changeQuery({
                status: item.status,
                page: 0
            });
        }
    }

    // SWITCH VIEW
    function handleViewChange(mode) {

        if (
            pendingAction !== null ||
            mode === viewMode
        ) {
            return;
        }

        setEdit(null);
        setViewMode(mode);

        changeQuery({ page: 0 });
    }

    // SEARCH
    function handleSearch(event) {

        event.preventDefault();

        if (pendingAction !== null) return;

        setEdit(null);

        changeQuery({
            search: searchText.trim(),
            page: 0
        });
    }

    function handleClearSearch() {

        setSearchText('');
        setEdit(null);

        changeQuery({
            search: '',
            page: 0
        });
    }

    // RESET FILTERS
    function handleResetFilters() {

        setSearchText('');
        setEdit(null);
        setActiveNav('dashboard');

        changeQuery({
            ...DEFAULT_QUERY,
            size: query.size
        });
    }

    // PAGINATION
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

    // SHARED TASK CARD
    function renderTask(task) {

        return (
            <div className="task-card" key={task.id}>

                {edit?.id === task.id ? (

                    <form
                        className="edit-form"
                        onSubmit={handleSaveEdit}
                    >

                        <h3 className="icon-heading">
                            <Pencil size={19} aria-hidden="true" />
                            Edit Task
                        </h3>

                        <TaskFields
                            form={edit}
                            onChange={updateEdit}
                            disabled={busy}
                        />

                        <div className="form-actions">

                            <button
                                type="submit"
                                className="icon-button"
                                disabled={busy}
                            >
                                <Save size={17} aria-hidden="true" />

                                {pendingAction === `edit-${task.id}`
                                    ? 'Saving...'
                                    : 'Save Changes'}
                            </button>

                            <button
                                type="button"
                                className="cancel-button icon-button"
                                onClick={() => setEdit(null)}
                                disabled={busy}
                            >
                                <X size={17} aria-hidden="true" />
                                Cancel
                            </button>

                        </div>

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
                                className={`status-select status-${task.status.toLowerCase()}`}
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

                                <option value="IN_PROGRESS">
                                    In Progress
                                </option>

                                <option value="COMPLETED">
                                    Completed
                                </option>
                            </select>

                            {pendingAction === `status-${task.id}` && (
                                <LoaderCircle
                                    className="spinner"
                                    size={16}
                                    role="status"
                                    aria-label="Updating task"
                                />
                            )}

                            <button
                                type="button"
                                className="edit-button icon-button"
                                disabled={busy}
                                onClick={() => handleEditClick(task)}
                            >
                                <Pencil size={15} aria-hidden="true" />
                                Edit
                            </button>

                            <button
                                type="button"
                                className="delete-button icon-button"
                                disabled={busy}
                                onClick={() => handleDeleteClick(task)}
                            >
                                <Trash size={15} aria-hidden="true" />

                                {pendingAction === `delete-${task.id}`
                                    ? 'Deleting...'
                                    : 'Delete'}
                            </button>

                        </div>
                    </>

                )}

            </div>
        );
    }

    const firstTask = pagination.totalElements === 0
        ? 0
        : query.page * query.size + 1;

    const lastTask = pagination.totalElements === 0
        ? 0
        : query.page * query.size + tasks.length;

    const pageTitle = NAV_ITEMS.find(
        item => item.id === activeNav
    )?.label || 'Dashboard';

    const boardKey = JSON.stringify([
        query.search,
        query.priority,
        query.sort,
        query.size
    ]);

    return (

        <div className="app">

            {/* TOAST NOTIFICATIONS */}
            <ToastNotifications
                success={successMessage}
                error={actionError}
                setSuccess={setSuccessMessage}
                setError={setActionError}
            />

            {/* DELETE CONFIRMATION */}
            {deleteTarget && (
                <ConfirmDialog
                    title="Delete task?"
                    message={`Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`}
                    confirmLabel="Delete Task"
                    onConfirm={handleConfirmDelete}
                    onCancel={handleCancelDelete}
                />
            )}

            {/* SIDEBAR */}
            <aside className="sidebar">

                <h2 className="logo brand-logo">

                    <span className="brand-icon">
                        <Layers size={24} aria-hidden="true" />
                    </span>

                    <span>TaskFlow</span>

                </h2>

                <nav aria-label="Main navigation">

                    {NAV_ITEMS.map(item => {

                        const Icon = item.icon;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                className={`nav-button ${
                                    activeNav === item.id
                                        ? 'active'
                                        : ''
                                }`}
                                aria-current={
                                    activeNav === item.id
                                        ? 'page'
                                        : undefined
                                }
                                disabled={pendingAction !== null}
                                onClick={() => handleNavigation(item)}
                            >
                                <Icon size={19} aria-hidden="true" />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        className="logout-button icon-button"
                        onClick={onLogout}
                        disabled={pendingAction !== null}
                    >
                        <LogOut size={18} aria-hidden="true" />
                        Logout
                    </button>

                </nav>

            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">

                <header className="header">

                    <div>
                        <h1>{pageTitle}</h1>

                        <p>
                            Organize your work and track your progress.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="add-button icon-button"
                        disabled={busy}
                        onClick={handleToggleForm}
                    >
                        {showForm
                            ? <X size={19} aria-hidden="true" />
                            : <Plus size={19} aria-hidden="true" />}

                        {showForm ? 'Close Form' : 'Add Task'}
                    </button>

                </header>

                {/* CREATE TASK FORM */}
                {showForm && (

                    <form
                        className="task-form"
                        onSubmit={handleAddTask}
                    >

                        <h2 className="icon-heading">
                            <Plus size={22} aria-hidden="true" />
                            Create New Task
                        </h2>

                        <TaskFields
                            form={form}
                            onChange={updateForm}
                            disabled={busy}
                        />

                        <div className="form-actions">

                            <button
                                type="submit"
                                className="icon-button"
                                disabled={busy}
                            >
                                {pendingAction === 'create'
                                    ? <LoaderCircle
                                        size={18}
                                        className="spinner"
                                        aria-hidden="true"
                                    />
                                    : <Save size={18} aria-hidden="true" />}

                                {pendingAction === 'create'
                                    ? 'Saving Task...'
                                    : 'Save Task'}
                            </button>

                            <button
                                type="button"
                                className="cancel-button icon-button"
                                onClick={handleToggleForm}
                                disabled={busy}
                            >
                                <X size={18} aria-hidden="true" />
                                Cancel
                            </button>

                        </div>

                    </form>

                )}

                {/* STATISTICS */}
                <section
                    className="stats"
                    aria-label="Task statistics"
                >

                    <StatCard
                        label="Total Tasks"
                        value={stats?.total}
                        icon={Layers}
                        variant="total"
                    />

                    <StatCard
                        label="Pending Tasks"
                        value={stats?.pending}
                        icon={Clock}
                        variant="pending"
                    />

                    <StatCard
                        label="In Progress"
                        value={stats?.inProgress}
                        icon={Activity}
                        variant="progress"
                    />

                    <StatCard
                        label="Completed Tasks"
                        value={stats?.completed}
                        icon={CircleCheck}
                        variant="completed"
                    />

                </section>
                <TaskAnalytics stats={stats} />

                {statsError && (
                    <div className="task-error" role="alert">

                        <p>{statsError}</p>

                        <button
                            type="button"
                            className="icon-button"
                            onClick={refreshStatistics}
                            disabled={pendingAction !== null}
                        >
                            <RotateCcw size={16} aria-hidden="true" />
                            Retry Statistics
                        </button>

                    </div>
                )}

                {/* ANALYTICS */}
                {activeNav === 'dashboard' && (
                    <TaskAnalytics
                        stats={stats}
                        error={statsError}
                    />
                )}

                {/* SEARCH */}
                <form
                    className="search-section"
                    onSubmit={handleSearch}
                >

                    <div className="search-input-wrap">

                        <Search
                            size={20}
                            className="search-icon"
                            aria-hidden="true"
                        />

                        <input
                            type="text"
                            placeholder="Search your tasks..."
                            aria-label="Search tasks"
                            value={searchText}
                            onChange={event =>
                                setSearchText(event.target.value)
                            }
                            disabled={pendingAction !== null}
                        />

                    </div>

                    <button
                        type="submit"
                        className="icon-button"
                        disabled={pendingAction !== null}
                    >
                        <Search size={17} aria-hidden="true" />
                        Search
                    </button>

                    <button
                        type="button"
                        className="icon-button"
                        onClick={handleClearSearch}
                        disabled={pendingAction !== null}
                    >
                        <X size={17} aria-hidden="true" />
                        Clear
                    </button>

                </form>

                {/* FILTERS */}
                <section className="filter-section">

                    <div className="filter-heading">
                        <SlidersHorizontal size={18} aria-hidden="true" />
                        Filters & Sorting
                    </div>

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

                    <div className="filter-control">

                        <label htmlFor="pageSize">
                            {viewMode === 'board'
                                ? 'Tasks Per Column Page'
                                : 'Tasks Per Page'}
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
                        className="reset-button icon-button"
                        onClick={handleResetFilters}
                        disabled={pendingAction !== null}
                    >
                        <RotateCcw size={16} aria-hidden="true" />
                        Reset Filters
                    </button>

                </section>

                {/* TASK SECTION */}
                <section className="task-section">

                    <div className="task-view-header">

                        <h2 className="icon-heading">

                            {viewMode === 'board'
                                ? <Columns3 size={23} aria-hidden="true" />
                                : <ClipboardList size={23} aria-hidden="true" />}

                            {viewMode === 'board'
                                ? 'Task Board'
                                : query.status === 'ALL'
                                    ? 'My Tasks'
                                    : `${pageTitle} Tasks`}

                        </h2>

                        {query.status === 'ALL' && (

                            <div
                                className="view-switcher"
                                aria-label="Task view"
                            >

                                <button
                                    type="button"
                                    className={viewMode === 'list' ? 'active' : ''}
                                    aria-pressed={viewMode === 'list'}
                                    disabled={pendingAction !== null}
                                    onClick={() => handleViewChange('list')}
                                >
                                    <List size={17} aria-hidden="true" />
                                    List
                                </button>

                                <button
                                    type="button"
                                    className={viewMode === 'board' ? 'active' : ''}
                                    aria-pressed={viewMode === 'board'}
                                    disabled={pendingAction !== null}
                                    onClick={() => handleViewChange('board')}
                                >
                                    <Columns3 size={17} aria-hidden="true" />
                                    Board
                                </button>

                            </div>

                        )}

                    </div>

                    {/* KANBAN BOARD */}
                    {viewMode === 'board' ? (

                        <KanbanBoard
                            key={boardKey}
                            query={query}
                            buildTaskParams={buildTaskParams}
                            readPage={readPage}
                            renderTask={renderTask}
                            onStatusChange={handleStatusChange}
                            disabled={busy}
                            editingId={edit?.id}
                        />

                    ) : (

                        <>

                            {!loading && !error && (
                                <p className="result-count">
                                    Showing {firstTask}–{lastTask} of{' '}
                                    {pagination.totalElements} matching tasks
                                </p>
                            )}

                            {loading ? (

                                <div
                                    className="loading-message icon-state"
                                    role="status"
                                >
                                    <LoaderCircle
                                        size={30}
                                        className="spinner"
                                        aria-hidden="true"
                                    />

                                    <p>Loading your tasks...</p>
                                </div>

                            ) : error ? (

                                <div className="task-error" role="alert">

                                    <p>{error}</p>

                                    <button
                                        type="button"
                                        className="icon-button"
                                        onClick={() => changeQuery()}
                                    >
                                        <RotateCcw size={16} aria-hidden="true" />
                                        Try Again
                                    </button>

                                </div>

                            ) : tasks.length === 0 ? (

                                <div className="empty-message icon-state">

                                    <ClipboardList
                                        size={42}
                                        aria-hidden="true"
                                    />

                                    <h3>No tasks found</h3>

                                    <p>
                                        {stats?.total === 0
                                            ? 'Create your first task and get started!'
                                            : 'Try changing your search or filters.'}
                                    </p>

                                </div>

                            ) : (

                                tasks.map(task => renderTask(task))

                            )}

                            {/* LIST PAGINATION */}
                            {!loading &&
                                !error &&
                                pagination.totalPages > 0 && (

                                <div className="pagination">

                                    <button
                                        type="button"
                                        className="reset-button icon-button"
                                        disabled={busy || query.page === 0}
                                        onClick={() =>
                                            handlePageChange(query.page - 1)
                                        }
                                    >
                                        <ChevronLeft
                                            size={18}
                                            aria-hidden="true"
                                        />
                                        Previous
                                    </button>

                                    <span>
                                        Page {query.page + 1} of{' '}
                                        {pagination.totalPages}
                                    </span>

                                    <button
                                        type="button"
                                        className="reset-button icon-button"
                                        disabled={
                                            busy ||
                                            query.page >= pagination.totalPages - 1
                                        }
                                        onClick={() =>
                                            handlePageChange(query.page + 1)
                                        }
                                    >
                                        Next
                                        <ChevronRight
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    </button>

                                </div>

                            )}

                        </>

                    )}

                </section>

            </main>

        </div>
    );
}

export default Dashboard;