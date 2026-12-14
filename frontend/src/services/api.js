const API_BASE_URL = 'http://localhost:8080/api';

export const SESSION_EXPIRED_EVENT =
    'taskflow:session-expired';

// HANDLE EXPIRED SESSION
function expireSession(requestToken) {

    if (localStorage.getItem('taskflow_token') !== requestToken) {
        return;
    }

    localStorage.removeItem('taskflow_token');

    window.dispatchEvent(
        new Event(SESSION_EXPIRED_EVENT)
    );
}

// REUSABLE API REQUEST
async function apiRequest(endpoint, options = {}) {

    const isAuthRequest = endpoint.startsWith('/auth/');

    const token = isAuthRequest
        ? null
        : localStorage.getItem('taskflow_token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {

        response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers
            }
        );

    } catch {

        throw new Error(
            'Unable to connect to the server. Make sure the backend is running.'
        );
    }

    // HANDLE UNAUTHORIZED PROTECTED REQUESTS
    if (response.status === 401 && !isAuthRequest) {

        expireSession(token);

        throw new Error(
            'Your session has expired. Please sign in again.'
        );
    }

    if (response.status === 204) {
        return null;
    }

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.success === false) {

        throw new Error(
            result?.message ||
            result?.data?.message ||
            `Request failed with status ${response.status}`
        );
    }

    return result;
}

// ========================================
// AUTHENTICATION APIs
// ========================================

export const loginUser = loginData =>
    apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginData)
    });

export const registerUser = registerData =>
    apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerData)
    });

// ========================================
// TASK APIs
// ========================================

export const getTasks = (params = {}) => {

    const {
        search,
        sortDir,
        ...backendParams
    } = params;

    if (search && backendParams.keyword == null) {
        backendParams.keyword = search;
    }

    if (sortDir && backendParams.direction == null) {
        backendParams.direction = sortDir;
    }

    const validParams = Object.entries(backendParams)
        .filter(([key, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ''
        );

    const query = new URLSearchParams(validParams).toString();

    return apiRequest(
        `/tasks${query ? `?${query}` : ''}`
    );
};

export const createTask = taskData =>
    apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData)
    });

export const updateTask = (taskId, taskData) =>
    apiRequest(`/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(taskData)
    });

export const deleteTask = taskId =>
    apiRequest(`/tasks/${taskId}`, {
        method: 'DELETE'
    });

// ========================================
// USER PROFILE APIs
// ========================================

// GET LOGGED-IN USER PROFILE
export const getMyProfile = () =>
    apiRequest('/users/me');

// UPDATE LOGGED-IN USER PROFILE
export const updateMyProfile = profileData =>
    apiRequest('/users/me', {
        method: 'PUT',
        body: JSON.stringify(profileData)
    });