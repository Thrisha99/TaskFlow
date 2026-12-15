import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import App from './App';
import { SESSION_EXPIRED_EVENT } from './services/api';

vi.mock('./components/Dashboard', () => ({
    default: ({ onLogout }) => (
        <div>
            <h1>Dashboard Test Page</h1>
            <button onClick={onLogout}>Logout</button>
        </div>
    )
}));

vi.mock('./components/Login', () => ({
    default: ({ sessionMessage }) => (
        <div>
            <h1>Login Test Page</h1>
            {sessionMessage && <p role="alert">{sessionMessage}</p>}
        </div>
    )
}));

vi.mock('./components/Register', () => ({
    default: () => <h1>Register Test Page</h1>
}));

vi.mock('./components/ProfileSettings', () => ({
    default: ({ onBack }) => (
        <div>
            <h1>Settings Test Page</h1>
            <button onClick={onBack}>Back to Dashboard</button>
        </div>
    )
}));

function authenticate() {

    const header = btoa(JSON.stringify({
        alg: 'HS256',
        typ: 'JWT'
    }));

    const payload = btoa(JSON.stringify({
        sub: 'test@example.com',
        userId: 1,
        tokenVersion: 0,
        exp: Math.floor(Date.now() / 1000) + 900
    }));

    localStorage.setItem(
        'taskflow_token',
        `${header}.${payload}.test-signature`
    );
}

function renderApp(path) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <App />
        </MemoryRouter>
    );
}

describe('TaskFlow Protected Routes', () => {

    it('redirects unauthorized users to login', async () => {

        renderApp('/settings');

        expect(await screen.findByRole('heading', {
            name: 'Login Test Page'
        })).toBeInTheDocument();

        expect(screen.queryByRole('heading', {
            name: 'Settings Test Page'
        })).not.toBeInTheDocument();
    });

    it('redirects authenticated users from login to dashboard', async () => {

        authenticate();
        renderApp('/login');

        expect(await screen.findByRole('heading', {
            name: 'Dashboard Test Page'
        })).toBeInTheDocument();
    });

    it('allows authenticated users to open settings', async () => {

        authenticate();
        renderApp('/settings');

        expect(await screen.findByRole('heading', {
            name: 'Settings Test Page'
        })).toBeInTheDocument();
    });

    it('removes JWT and redirects after logout', async () => {

        const user = userEvent.setup();

        authenticate();
        renderApp('/dashboard');

        await user.click(screen.getByRole('button', {
            name: 'Logout'
        }));

        expect(await screen.findByRole('heading', {
            name: 'Login Test Page'
        })).toBeInTheDocument();

        expect(localStorage.getItem('taskflow_token')).toBeNull();
    });

    it('redirects to login after session invalidation', async () => {

        authenticate();
        renderApp('/dashboard');

        expect(screen.getByRole('heading', {
            name: 'Dashboard Test Page'
        })).toBeInTheDocument();

        act(() => {
            localStorage.removeItem('taskflow_token');

            window.dispatchEvent(
                new Event(SESSION_EXPIRED_EVENT)
            );
        });

        expect(await screen.findByRole('heading', {
            name: 'Login Test Page'
        })).toBeInTheDocument();

        expect(screen.getByRole('alert')).toHaveTextContent(
            'Your session has expired or is no longer valid'
        );
    });
});
