import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
    loginUser,
    getTasks,
    getMyProfile,
    changePassword,
    SESSION_EXPIRED_EVENT
} from './api';

const BASE_URL = 'http://localhost:8080/api';
const TOKEN = 'sample-test-token';

function mockResponse(status, body) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body
    };
}

describe('TaskFlow API Service', () => {

    let fetchMock;

    beforeEach(() => {
        fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        localStorage.setItem('taskflow_token', TOKEN);
    });

    it('sends login credentials without JWT', async () => {

        fetchMock.mockResolvedValue(mockResponse(200, {
            success: true,
            data: { token: 'new-token' }
        }));

        const credentials = {
            email: 'test@example.com',
            password: 'TestPassword@123'
        };

        const response = await loginUser(credentials);

        const [url, options] = fetchMock.mock.calls[0];

        expect(url).toBe(`${BASE_URL}/auth/login`);
        expect(options.method).toBe('POST');
        expect(JSON.parse(options.body)).toEqual(credentials);
        expect(options.headers).not.toHaveProperty('Authorization');
        expect(response.data.token).toBe('new-token');
    });

    it('sends task filters and JWT', async () => {

        fetchMock.mockResolvedValue(mockResponse(200, {
            success: true,
            data: { content: [], totalElements: 0 }
        }));

        await getTasks({
            page: 0,
            size: 5,
            status: 'PENDING',
            priority: 'HIGH',
            search: 'Java',
            sortBy: 'id',
            sortDir: 'desc'
        });

        const [url, options] = fetchMock.mock.calls[0];

        const parsedUrl = new URL(url);

        expect(parsedUrl.pathname).toBe('/api/tasks');
        expect(parsedUrl.searchParams.get('page')).toBe('0');
        expect(parsedUrl.searchParams.get('size')).toBe('5');
        expect(parsedUrl.searchParams.get('status')).toBe('PENDING');
        expect(parsedUrl.searchParams.get('priority')).toBe('HIGH');
        expect(parsedUrl.searchParams.get('keyword')).toBe('Java');
        expect(parsedUrl.searchParams.get('sortBy')).toBe('id');
        expect(parsedUrl.searchParams.get('direction')).toBe('desc');
        expect(options.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('sends password change request correctly', async () => {

        fetchMock.mockResolvedValue(mockResponse(200, {
            success: true,
            data: { passwordChanged: true }
        }));

        const data = {
            currentPassword: 'OldPassword@123',
            newPassword: 'NewPassword@456'
        };

        const response = await changePassword(data);

        const [url, options] = fetchMock.mock.calls[0];

        expect(url).toBe(`${BASE_URL}/users/me/password`);
        expect(options.method).toBe('PUT');
        expect(JSON.parse(options.body)).toEqual(data);
        expect(options.headers.Authorization).toBe(`Bearer ${TOKEN}`);
        expect(response.data.passwordChanged).toBe(true);
    });

    it('removes invalid JWT and emits session event', async () => {

        const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

        fetchMock.mockResolvedValue(mockResponse(401, {
            success: false
        }));

        await expect(getMyProfile())
            .rejects.toThrow('Your session has expired');

        expect(localStorage.getItem('taskflow_token')).toBeNull();

        expect(dispatchSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                type: SESSION_EXPIRED_EVENT
            })
        );
    });

    it('preserves session when password validation fails', async () => {

        fetchMock.mockResolvedValue(mockResponse(400, {
            success: false,
            message: 'Current password is incorrect'
        }));

        await expect(changePassword({
            currentPassword: 'WrongPassword',
            newPassword: 'NewPassword@456'
        })).rejects.toThrow('Current password is incorrect');

        expect(localStorage.getItem('taskflow_token')).toBe(TOKEN);
    });
});
