
import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
    render,
    screen,
    waitFor,
    fireEvent
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import Register from './Register';

import { registerUser } from '../services/api';

// MOCK BACKEND API
vi.mock('../services/api', () => ({
    registerUser: vi.fn()
}));

describe('Register Component', () => {

    let onSwitchToLogin;

    beforeEach(() => {

        vi.resetAllMocks();

        onSwitchToLogin = vi.fn();

    });

    function renderRegister() {

        return render(
            <Register
                onSwitchToLogin={onSwitchToLogin}
            />
        );

    }

    async function fillRegistrationForm(
        user,
        {
            name = 'Test User',
            email = 'test@example.com',
            password = 'Password123',
            confirmPassword = password
        } = {}
    ) {

        await user.type(
            screen.getByLabelText('Full name'),
            name
        );

        await user.type(
            screen.getByLabelText('Email address'),
            email
        );

        await user.type(
            screen.getByLabelText('Password', {
                exact: true
            }),
            password
        );

        await user.type(
            screen.getByLabelText('Confirm password'),
            confirmPassword
        );

    }

    function getSubmitButton() {

        return screen.getByRole('button', {
            name: 'Create account'
        });

    }

    // TEST 1: REGISTRATION FORM
    it('renders the registration form', () => {

        renderRegister();

        expect(
            screen.getByRole('heading', {
                name: 'Create your account'
            })
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Full name')
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Email address')
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Password', {
                exact: true
            })
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText('Confirm password')
        ).toBeInTheDocument();

    });

    // TEST 2: SUCCESSFUL REGISTRATION
    it('registers a user successfully', async () => {

        const user = userEvent.setup();

        registerUser.mockResolvedValue({
            success: true,
            message: 'Registration successful'
        });

        renderRegister();

        await fillRegistrationForm(user);

        await user.click(getSubmitButton());

        expect(
            await screen.findByRole('status')
        ).toHaveTextContent(
            'Account created successfully. Please sign in.'
        );

        expect(registerUser).toHaveBeenCalledWith({

            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123'

        });

        expect(
            screen.getByLabelText('Full name')
        ).toHaveValue('');

        expect(
            screen.getByLabelText('Email address')
        ).toHaveValue('');

    });

    // TEST 3: PASSWORD MISMATCH
    it('rejects mismatched passwords', async () => {

        const user = userEvent.setup();

        renderRegister();

        await fillRegistrationForm(user, {

            password: 'Password123',
            confirmPassword: 'DifferentPassword123'

        });

        await user.click(getSubmitButton());

        expect(
            screen.getByRole('alert')
        ).toHaveTextContent(
            'Passwords do not match'
        );

        expect(
            registerUser
        ).not.toHaveBeenCalled();

    });

    // TEST 4: SHORT PASSWORD
    it('rejects passwords shorter than eight characters', async () => {

        const user = userEvent.setup();

        renderRegister();

        await fillRegistrationForm(user, {
            password: 'abc123'
        });

        // Direct submission tests React validation
        // independently of native HTML validation.
        fireEvent.submit(
            getSubmitButton().closest('form')
        );

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent(
            'Password must contain at least 8 characters'
        );

        expect(
            registerUser
        ).not.toHaveBeenCalled();

    });

    // TEST 5: BLANK NAME
    it('rejects a name containing only spaces', async () => {

        const user = userEvent.setup();

        renderRegister();

        await fillRegistrationForm(user, {
            name: '   '
        });

        await user.click(getSubmitButton());

        expect(
            screen.getByRole('alert')
        ).toHaveTextContent('Name is required');

        expect(
            registerUser
        ).not.toHaveBeenCalled();

    });

    // TEST 6: PASSWORD UTF-8 BYTE LIMIT
    it('rejects passwords exceeding 72 UTF-8 bytes', async () => {

        const user = userEvent.setup();

        const longPassword = 'é'.repeat(37);

        renderRegister();

        await fillRegistrationForm(user, {
            password: longPassword
        });

        await user.click(getSubmitButton());

        expect(
            screen.getByRole('alert')
        ).toHaveTextContent(
            'Password must not exceed 72 UTF-8 bytes'
        );

        expect(
            registerUser
        ).not.toHaveBeenCalled();

    });

    // TEST 7: DUPLICATE EMAIL
    it('displays a backend registration error', async () => {

        const user = userEvent.setup();

        registerUser.mockRejectedValue(
            new Error('Email is already registered')
        );

        renderRegister();

        await fillRegistrationForm(user);

        await user.click(getSubmitButton());

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent(
            'Email is already registered'
        );

        expect(
            screen.queryByRole('status')
        ).not.toBeInTheDocument();

        await waitFor(() => {

            expect(
                getSubmitButton()
            ).toBeEnabled();

        });

    });

    // TEST 8: SWITCH TO LOGIN
    it('allows the user to return to login', async () => {

        const user = userEvent.setup();

        renderRegister();

        await user.click(
            screen.getByRole('button', {
                name: 'Sign in'
            })
        );

        expect(
            onSwitchToLogin
        ).toHaveBeenCalledTimes(1);

    });

});
