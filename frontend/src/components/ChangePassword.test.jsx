import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
    render,
    screen,
    fireEvent,
    waitFor
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import ChangePassword from './ChangePassword';
import { changePassword } from '../services/api';

vi.mock('../services/api', () => ({
    changePassword: vi.fn()
}));

const OLD = 'OldPassword@123';
const NEW = 'NewPassword@456';

function fillForm(current = OLD, next = NEW, confirm = NEW) {

    fireEvent.change(
        screen.getByLabelText('Current password'),
        { target: { value: current } }
    );

    fireEvent.change(
        screen.getByLabelText('New password'),
        { target: { value: next } }
    );

    fireEvent.change(
        screen.getByLabelText('Confirm new password'),
        { target: { value: confirm } }
    );
}

function submitButton() {
    return screen.getByRole('button', {
        name: 'Update Password'
    });
}

describe('Change Password Component', () => {

    beforeEach(() => {
        changePassword.mockReset();

        localStorage.setItem(
            'taskflow_token',
            'sample-test-token'
        );
    });

    it('disables submission when fields are empty', () => {

        render(<ChangePassword onSuccess={vi.fn()} />);

        expect(submitButton()).toBeDisabled();
    });

    it('rejects invalid and mismatched passwords', () => {

        render(<ChangePassword onSuccess={vi.fn()} />);

        fillForm(OLD, NEW, 'DifferentPassword@789');
        expect(submitButton()).toBeDisabled();

        fillForm(OLD, 'abc', 'abc');
        expect(submitButton()).toBeDisabled();

        fillForm(OLD, OLD, OLD);
        expect(submitButton()).toBeDisabled();

        const unicodePassword = '\u00E9'.repeat(37);

        fillForm(OLD, unicodePassword, unicodePassword);
        expect(submitButton()).toBeDisabled();

        fillForm();
        expect(submitButton()).toBeEnabled();
    });

    it('toggles password visibility', async () => {

        const user = userEvent.setup();

        render(<ChangePassword onSuccess={vi.fn()} />);

        const input = screen.getByLabelText('Current password');

        expect(input).toHaveAttribute('type', 'password');

        await user.click(screen.getByRole('button', {
            name: 'Show current password'
        }));

        expect(input).toHaveAttribute('type', 'text');

        await user.click(screen.getByRole('button', {
            name: 'Hide current password'
        }));

        expect(input).toHaveAttribute('type', 'password');
    });

    it('submits valid passwords and calls success handler', async () => {

        const user = userEvent.setup();
        const onSuccess = vi.fn();

        changePassword.mockResolvedValue({
            success: true,
            data: { passwordChanged: true }
        });

        render(<ChangePassword onSuccess={onSuccess} />);

        fillForm();

        await user.click(submitButton());

        await waitFor(() => {

            expect(changePassword).toHaveBeenCalledTimes(1);

            expect(changePassword).toHaveBeenCalledWith({
                currentPassword: OLD,
                newPassword: NEW
            });

            expect(onSuccess).toHaveBeenCalledWith(
                expect.stringContaining('Password changed successfully')
            );
        });

        expect(
            screen.getByLabelText('Current password')
        ).toHaveValue('');

        expect(
            screen.getByLabelText('New password')
        ).toHaveValue('');
    });

    it('displays errors without logging the user out', async () => {

        const user = userEvent.setup();
        const onSuccess = vi.fn();

        changePassword.mockRejectedValue(
            new Error('Current password is incorrect')
        );

        render(<ChangePassword onSuccess={onSuccess} />);

        fillForm();

        await user.click(submitButton());

        expect(await screen.findByRole('alert'))
            .toHaveTextContent('Current password is incorrect');

        expect(onSuccess).not.toHaveBeenCalled();

        expect(localStorage.getItem('taskflow_token'))
            .toBe('sample-test-token');
    });
});
