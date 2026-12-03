
const API_BASE_URL = 'http://localhost:8080/api';

// Reusable function for communicating with Spring Boot
async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('taskflow_token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    // Attach JWT when available
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });
// Handle expired or invalid authentication
if (response.status === 401 && !endpoint.startsWith('/auth/')) {
    localStorage.removeItem('taskflow_token');
    window.location.reload();

    throw new Error('Session expired. Please log in again.');
}
    // Handle responses without a body
    if (response.status === 204) {
        return null;
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            result?.message ||
            result?.data?.message ||
            `Request failed with status ${response.status}`
        );
    }

    return result;
}

// AUTHENTICATION APIs
export const loginUser = (loginData) =>
    apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginData)
    });

export const registerUser = (registerData) =>
    apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerData)
    });

// TASK APIs
export const getTasks = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    return apiRequest(`/tasks${query ? `?${query}` : ''}`);
};

export const createTask = (taskData) =>
    apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData)
    });

export const updateTask = (taskId, taskData) =>
    apiRequest(`/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(taskData)
    });

export const deleteTask = (taskId) =>
    apiRequest(`/tasks/${taskId}`, {
        method: 'DELETE'
    });
