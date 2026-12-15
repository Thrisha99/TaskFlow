
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Login from './Login';
import { loginUser } from '../services/api';

// MOCK BACKEND API
vi.mock('../services/api', () => ({
    loginUser: vi.fn()
}));

describe('Login Component', () => {

    let onLogin;
    let onSwitchToRegister;

    beforeEach(() => {
        vi.resetAllMocks();

        onLogin = vi.fn();
        onSwitchToRegister = vi.fn();
    });

    function renderLogin(sessionMessage = '') {

        return render(
            <Login
                onLogin={onLogin}
                onSwitchToRegister={onSwitchToRegister}
                sessionMessage={sessionMessage}
            />
        );
    }

    async function enterCredentials(user) {

        await user.type(
            screen.getByLabelText('Email address'),
            'test@example.com'
        );

        await user.type(
            screen.getByLabelText('Password'),
            'Password123'
        );
    }

    // TEST 1: DISPLAY LOGIN FORM
    it('renders the login form', () => {

        renderLogin();

        expect(
            screen.getByRole('heading', {
                name: 'Welcome back'
            })
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Email address')
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Password')
        ).toBeInTheDocument();

        expect(
            screen.getByRole('button', {
                name: 'Sign in'
            })
        ).toBeInTheDocument();
    });

    // TEST 2: SUCCESSFUL LOGIN
    it('logs in successfully with valid credentials', async () => {

        const user = userEvent.setup();

        loginUser.mockResolvedValue({
            success: true,
            data: {
                token: 'mock-jwt-token'
            }
        });

        renderLogin();

        await enterCredentials(user);

        await user.click(
            screen.getByRole('button', {
                name: 'Sign in'
            })
        );

        await waitFor(() => {

            expect(loginUser).toHaveBeenCalledWith({
                email: 'test@example.com',
                password: 'Password123'
            });

            expect(onLogin).toHaveBeenCalledWith(
                'mock-jwt-token'
            );

        });
    });

    // TEST 3: INVALID CREDENTIALS
    it('displays an error for invalid credentials', async () => {

        const user = userEvent.setup();

        loginUser.mockRejectedValue(
            new Error('Invalid email or password')
        );

        renderLogin();

        await enterCredentials(user);

        await user.click(
            screen.getByRole('button', {
                name: 'Sign in'
            })
        );

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent('Invalid email or password');

        expect(onLogin).not.toHaveBeenCalled();
    });

    // TEST 4: MISSING JWT
    it('rejects a login response without a token', async () => {

        const user = userEvent.setup();

        loginUser.mockResolvedValue({
            success: true,
            data: {}
        });

        renderLogin();

        await enterCredentials(user);

        await user.click(
            screen.getByRole('button', {
                name: 'Sign in'
            })
        );

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent('Login failed');

        expect(onLogin).not.toHaveBeenCalled();
    });

    // TEST 5: SESSION EXPIRATION MESSAGE
    it('displays the session expiration message', () => {

        renderLogin(
            'Your session has expired. Please sign in again.'
        );

        expect(
            screen.getByRole('status')
        ).toHaveTextContent(
            'Your session has expired. Please sign in again.'
        );
    });

    // TEST 6: SWITCH TO REGISTRATION
    it('allows the user to open registration', async () => {

        const user = userEvent.setup();

        renderLogin();

        await user.click(
            screen.getByRole('button', {
                name: 'Create account'
            })
        );

        expect(
            onSwitchToRegister
        ).toHaveBeenCalledTimes(1);
    });

});
