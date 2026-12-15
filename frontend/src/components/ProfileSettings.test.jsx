
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from 'vitest';

import {
    render,
    screen,
    waitFor,
    fireEvent
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import ProfileSettings from './ProfileSettings';

import {
    getMyProfile,
    updateMyProfile
} from '../services/api';

// ========================================
// MOCK PROFILE API
// ========================================

vi.mock('../services/api', () => ({
    getMyProfile: vi.fn(),
    updateMyProfile: vi.fn(),
    changePassword: vi.fn()
}));

// ========================================
// MOCK CHILD COMPONENT
// ========================================

vi.mock('./ChangePassword', () => ({

    default: ({
        onSuccess,
        onBusyChange,
        disabled
    }) => (

        <div>

            <button
                disabled={disabled}
                onClick={() =>
                    onSuccess(
                        'Password changed. Please sign in again.'
                    )
                }
            >
                Simulate Password Change
            </button>

            <button
                onClick={() => onBusyChange(true)}
            >
                Start Password Request
            </button>

            <button
                onClick={() => onBusyChange(false)}
            >
                Finish Password Request
            </button>

        </div>

    )

}));

// ========================================
// PROFILE SETTINGS TESTS
// ========================================

describe('ProfileSettings Component', () => {

    const sampleProfile = {

        id: 1,

        name: 'Test User',

        email: 'test@example.com',

        role: 'USER',

        enabled: true

    };

    let onBack;
    let onLogout;

    function profileResponse(profile = sampleProfile) {

        return {
            success: true,
            data: { ...profile }
        };

    }

    beforeEach(() => {

        vi.resetAllMocks();

        onBack = vi.fn();
        onLogout = vi.fn();

        getMyProfile.mockResolvedValue(
            profileResponse()
        );

        updateMyProfile.mockImplementation(
            async profileData =>
                profileResponse({
                    ...sampleProfile,
                    ...profileData
                })
        );

    });

    // ========================================
    // REUSABLE TEST HELPERS
    // ========================================

    function renderProfile() {

        return render(
            <ProfileSettings
                onBack={onBack}
                onLogout={onLogout}
            />
        );

    }

    async function openProfile() {

        renderProfile();

        await screen.findByLabelText('Full name');

    }

    function getNameInput() {

        return screen.getByLabelText('Full name');

    }

    function getSaveButton() {

        return screen.getByRole('button', {
            name: 'Save Changes'
        });

    }

    async function changeName(user, name) {

        const input = getNameInput();

        await user.clear(input);

        if (name) {
            await user.type(input, name);
        }

    }

    // ========================================
    // TEST 1: LOADING STATE
    // ========================================

    it('displays loading while fetching profile', async () => {

        let resolveProfile;

        getMyProfile.mockReturnValueOnce(
            new Promise(resolve => {
                resolveProfile = resolve;
            })
        );

        renderProfile();

        expect(
            screen.getByText('Loading your profile...')
        ).toBeInTheDocument();

        resolveProfile(profileResponse());

        expect(
            await screen.findByLabelText('Full name')
        ).toHaveValue('Test User');

        expect(
            screen.queryByText('Loading your profile...')
        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 2: DISPLAY ACCOUNT DETAILS
    // ========================================

    it('displays profile and account information', async () => {

        await openProfile();

        expect(
            screen.getByRole('heading', {
                name: 'Account Settings'
            })
        ).toBeInTheDocument();

        expect(getNameInput()).toHaveValue(
            'Test User'
        );

        const emailInput =
            screen.getByLabelText('Email address');

        expect(emailInput).toHaveValue(
            'test@example.com'
        );

        expect(emailInput).toHaveAttribute(
            'readonly'
        );

        expect(
            screen.getByText('Active account')
        ).toBeInTheDocument();

        expect(
            screen.getByText('USER', {
                exact: true
            })
        ).toBeInTheDocument();

        expect(
            screen.getByText('TU', {
                exact: true
            })
        ).toBeInTheDocument();

        expect(getSaveButton()).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: 'Reset'
            })
        ).toBeDisabled();

    });

    // ========================================
    // TEST 3: DISABLED ACCOUNT
    // ========================================

    it('displays disabled account status', async () => {

        getMyProfile.mockResolvedValueOnce(
            profileResponse({
                ...sampleProfile,
                enabled: false
            })
        );

        await openProfile();

        expect(
            screen.getByText('Disabled account')
        ).toBeInTheDocument();

        expect(
            screen.queryByText('Active account')
        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 4: UPDATE PROFILE
    // ========================================

    it('updates profile name successfully', async () => {

        const user = userEvent.setup();

        await openProfile();

        await changeName(
            user,
            '  Updated User  '
        );

        expect(
            screen.getByText('Unsaved changes')
        ).toBeInTheDocument();

        expect(getSaveButton()).toBeEnabled();

        await user.click(getSaveButton());

        await waitFor(() => {

            expect(updateMyProfile)
                .toHaveBeenCalledTimes(1);

            expect(updateMyProfile)
                .toHaveBeenCalledWith({
                    name: 'Updated User'
                });

        });

        expect(
            await screen.findByText(
                'Profile updated successfully!'
            )
        ).toBeInTheDocument();

        expect(getNameInput()).toHaveValue(
            'Updated User'
        );

        expect(
            screen.getByRole('heading', {
                name: 'Updated User'
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByText('Unsaved changes')
        ).not.toBeInTheDocument();

        expect(getSaveButton()).toBeDisabled();

    });

    // ========================================
    // TEST 5: RESET UNSAVED CHANGES
    // ========================================

    it('resets unsaved changes', async () => {

        const user = userEvent.setup();

        await openProfile();

        await changeName(
            user,
            'Temporary Name'
        );

        expect(
            screen.getByText('Unsaved changes')
        ).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', {
                name: 'Reset'
            })
        );

        expect(getNameInput()).toHaveValue(
            'Test User'
        );

        expect(getSaveButton()).toBeDisabled();

        expect(updateMyProfile)
            .not.toHaveBeenCalled();

    });

    // ========================================
    // TEST 6: EMPTY NAME VALIDATION
    // ========================================

    it('rejects a name containing only spaces', async () => {

        const user = userEvent.setup();

        await openProfile();

        await changeName(user, '   ');

        await user.click(getSaveButton());

        expect(
            await screen.findByText(
                'Name cannot be empty'
            )
        ).toBeInTheDocument();

        expect(updateMyProfile)
            .not.toHaveBeenCalled();

    });

    // ========================================
    // TEST 7: MAXIMUM NAME LENGTH
    // ========================================

    it('rejects names longer than 100 characters', async () => {

        const user = userEvent.setup();

        await openProfile();

        // Bypass native maxlength to verify
        // the component's defensive validation.
        fireEvent.change(getNameInput(), {
            target: {
                value: 'A'.repeat(101)
            }
        });

        await user.click(getSaveButton());

        expect(
            await screen.findByText(
                'Name must not exceed 100 characters'
            )
        ).toBeInTheDocument();

        expect(updateMyProfile)
            .not.toHaveBeenCalled();

    });

    // ========================================
    // TEST 8: UNNECESSARY PROFILE UPDATE
    // ========================================

    it('avoids API calls when trimmed name is unchanged', async () => {

        const user = userEvent.setup();

        await openProfile();

        await changeName(
            user,
            '  Test User  '
        );

        await user.click(getSaveButton());

        expect(updateMyProfile)
            .not.toHaveBeenCalled();

        expect(getNameInput()).toHaveValue(
            'Test User'
        );

        expect(getSaveButton()).toBeDisabled();

    });

    // ========================================
    // TEST 9: LOAD FAILURE AND RETRY
    // ========================================

    it('handles profile loading failure and retries', async () => {

        const user = userEvent.setup();

        getMyProfile
            .mockRejectedValueOnce(
                new Error('Unable to load profile')
            )
            .mockResolvedValueOnce(
                profileResponse()
            );

        renderProfile();

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent(
            'Unable to load profile'
        );

        await user.click(
            screen.getByRole('button', {
                name: 'Try Again'
            })
        );

        expect(
            await screen.findByLabelText('Full name')
        ).toHaveValue('Test User');

        expect(getMyProfile)
            .toHaveBeenCalledTimes(2);

        expect(
            screen.queryByText(
                'Unable to load profile'
            )
        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 10: INVALID PROFILE RESPONSE
    // ========================================

    it('rejects malformed profile responses', async () => {

        getMyProfile.mockResolvedValueOnce({

            success: true,

            data: {
                name: 'Test User'
            }

        });

        renderProfile();

        expect(
            await screen.findByRole('alert')
        ).toHaveTextContent(
            'Invalid profile response from server'
        );

        expect(
            screen.queryByLabelText('Full name')
        ).not.toBeInTheDocument();

    });

    // ========================================
    // TEST 11: UPDATE FAILURE
    // ========================================

    it('displays errors when profile update fails', async () => {

        const user = userEvent.setup();

        updateMyProfile.mockRejectedValueOnce(
            new Error('Unable to update profile')
        );

        await openProfile();

        await changeName(
            user,
            'New Name'
        );

        await user.click(getSaveButton());

        expect(
            await screen.findByText(
                'Unable to update profile'
            )
        ).toBeInTheDocument();

        expect(getNameInput()).toHaveValue(
            'New Name'
        );

        expect(
            screen.getByRole('heading', {
                name: 'Test User'
            })
        ).toBeInTheDocument();

        await waitFor(() => {

            expect(getSaveButton()).toBeEnabled();

        });

    });

    // ========================================
    // TEST 12: INVALID UPDATE RESPONSE
    // ========================================

    it('rejects malformed update responses', async () => {

        const user = userEvent.setup();

        updateMyProfile.mockResolvedValueOnce({

            success: true,

            data: {
                name: 'New Name'
            }

        });

        await openProfile();

        await changeName(
            user,
            'New Name'
        );

        await user.click(getSaveButton());

        expect(
            await screen.findByText(
                'Invalid profile response from server'
            )
        ).toBeInTheDocument();

        expect(
            screen.queryByText(
                'Profile updated successfully!'
            )
        ).not.toBeInTheDocument();

        expect(
            screen.getByRole('heading', {
                name: 'Test User'
            })
        ).toBeInTheDocument();

    });

    // ========================================
    // TEST 13: SAVING STATE
    // ========================================

    it('disables controls while saving profile', async () => {

        const user = userEvent.setup();

        let resolveUpdate;

        updateMyProfile.mockReturnValueOnce(
            new Promise(resolve => {
                resolveUpdate = resolve;
            })
        );

        await openProfile();

        await changeName(
            user,
            'Updated User'
        );

        await user.click(getSaveButton());

        const savingButton =
            await screen.findByRole('button', {
                name: 'Saving...'
            });

        expect(savingButton).toBeDisabled();

        expect(getNameInput()).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: 'Reset'
            })
        ).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: 'Back to Dashboard'
            })
        ).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: 'Logout'
            })
        ).toBeDisabled();

        await user.click(savingButton);

        expect(updateMyProfile)
            .toHaveBeenCalledTimes(1);

        resolveUpdate(
            profileResponse({
                ...sampleProfile,
                name: 'Updated User'
            })
        );

        expect(
            await screen.findByRole('heading', {
                name: 'Updated User'
            })
        ).toBeInTheDocument();

        expect(getNameInput()).toBeEnabled();

        expect(getSaveButton()).toBeDisabled();

    });

    // ========================================
    // TEST 14: NAVIGATION AND LOGOUT
    // ========================================

    it('handles navigation and logout actions', async () => {

        const user = userEvent.setup();

        await openProfile();

        await user.click(
            screen.getByRole('button', {
                name: 'Back to Dashboard'
            })
        );

        expect(onBack)
            .toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole('button', {
                name: 'Logout'
            })
        );

        expect(onLogout)
            .toHaveBeenCalledTimes(1);

    });

    // ========================================
    // TEST 15: PASSWORD CHANGE INTEGRATION
    // ========================================

    it('coordinates password changes and logs out after success', async () => {

        const user = userEvent.setup();

        await openProfile();

        const passwordButton =
            screen.getByRole('button', {
                name: 'Simulate Password Change'
            });

        expect(passwordButton).toBeEnabled();

        // Unsaved profile changes prevent
        // password modification.
        await changeName(
            user,
            'Unsaved Name'
        );

        expect(passwordButton).toBeDisabled();

        await user.click(
            screen.getByRole('button', {
                name: 'Reset'
            })
        );

        expect(passwordButton).toBeEnabled();

        // Simulate a password request in progress.
        await user.click(
            screen.getByRole('button', {
                name: 'Start Password Request'
            })
        );

        expect(getNameInput()).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: 'Logout'
            })
        ).toBeDisabled();

        // Finish password request.
        await user.click(
            screen.getByRole('button', {
                name: 'Finish Password Request'
            })
        );

        expect(getNameInput()).toBeEnabled();

        // Simulate successful password change.
        await user.click(passwordButton);

        expect(onLogout).toHaveBeenCalledWith(
            'Password changed. Please sign in again.'
        );

    });

});
