import { useState, useRef } from 'react';

import {
    Lock,
    Eye,
    EyeOff,
    ShieldCheck,
    CircleCheck,
    Circle,
    Info,
    LoaderCircle,
    RotateCcw
} from 'lucide-react';

import { changePassword } from '../services/api';

import './ChangePassword.css';

const EMPTY_FORM = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
};

// REUSABLE PASSWORD INPUT
function PasswordField({
    id,
    label,
    value,
    onChange,
    autoComplete,
    disabled
}) {

    const [visible, setVisible] = useState(false);

    return (

        <div className="profile-field">

            <label htmlFor={id}>
                {label}
            </label>

            <div className="profile-input-wrapper password-input-wrapper">

                <Lock
                    size={18}
                    aria-hidden="true"
                />

                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={event =>
                        onChange(event.target.value)
                    }
                    autoComplete={autoComplete}
                    placeholder={`Enter ${label.toLowerCase()}`}
                    disabled={disabled}
                    maxLength={72}
                    required
                />

                <button
                    type="button"
                    className="password-visibility"
                    onClick={() =>
                        setVisible(previous => !previous)
                    }
                    aria-label={
                        visible
                            ? `Hide ${label.toLowerCase()}`
                            : `Show ${label.toLowerCase()}`
                    }
                    aria-pressed={visible}
                    disabled={disabled}
                >

                    {visible
                        ? <EyeOff size={19} aria-hidden="true" />
                        : <Eye size={19} aria-hidden="true" />
                    }

                </button>

            </div>

        </div>
    );
}

// PASSWORD REQUIREMENT INDICATOR
function PasswordRequirement({ satisfied, children }) {

    return (

        <div
            className={`password-requirement ${
                satisfied ? 'requirement-valid' : ''
            }`}
        >

            {satisfied
                ? <CircleCheck size={17} aria-hidden="true" />
                : <Circle size={17} aria-hidden="true" />
            }

            <span>{children}</span>

        </div>
    );
}

// MAIN COMPONENT
function ChangePassword({
    onSuccess,
    onBusyChange,
    disabled = false
}) {

    const [form, setForm] = useState({
        ...EMPTY_FORM
    });

    const [error, setError] = useState('');

    const [saving, setSaving] = useState(false);

    const [resetVersion, setResetVersion] = useState(0);

    const requestLock = useRef(false);

    // PASSWORD BYTE LENGTH
    const passwordBytes = new TextEncoder()
        .encode(form.newPassword)
        .length;

    // VALIDATION RULES
    const validLength =
        form.newPassword.length >= 8 &&
        form.newPassword.length <= 72 &&
        form.newPassword.trim().length > 0;

    const validBytes =
        passwordBytes > 0 &&
        passwordBytes <= 72;

    const differentPassword =
        form.newPassword.length > 0 &&
        form.currentPassword.length > 0 &&
        form.newPassword !== form.currentPassword;

    const passwordsMatch =
        form.confirmPassword.length > 0 &&
        form.newPassword === form.confirmPassword;

    const currentPasswordValid =
        form.currentPassword.trim().length > 0 &&
        new TextEncoder()
            .encode(form.currentPassword)
            .length <= 72;

    const formValid =
        currentPasswordValid &&
        validLength &&
        validBytes &&
        differentPassword &&
        passwordsMatch;

    // UPDATE FORM
    function updateField(field, value) {

        setForm(previous => ({
            ...previous,
            [field]: value
        }));

        setError('');
    }

    // RESET FORM
    function resetForm() {

        setForm({ ...EMPTY_FORM });

        setError('');

        setResetVersion(previous => previous + 1);
    }

    // CHANGE PASSWORD
    async function handleSubmit(event) {

        event.preventDefault();

        if (
            saving ||
            disabled ||
            requestLock.current
        ) {
            return;
        }

        setError('');

        if (!formValid) {

            setError(
                'Please complete all password requirements.'
            );

            return;
        }

        // REMEMBER THE SESSION MAKING THIS REQUEST
        const requestToken =
            localStorage.getItem('taskflow_token');

        if (!requestToken) {

            setError(
                'Your session is no longer available.'
            );

            return;
        }

        requestLock.current = true;

        setSaving(true);

        onBusyChange?.(true);

        try {

            const response = await changePassword({

                currentPassword: form.currentPassword,

                newPassword: form.newPassword

            });

            if (
                !response?.success ||
                response?.data?.passwordChanged !== true
            ) {

                throw new Error(
                    'Unexpected response from server'
                );
            }

            resetForm();

            // DO NOT LOG OUT A DIFFERENT ACCOUNT
            // THAT MAY HAVE LOGGED IN IN ANOTHER TAB
            if (
                localStorage.getItem('taskflow_token')
                    === requestToken
            ) {

                onSuccess(
                    'Password changed successfully. Please sign in with your new password.'
                );
            }

        } catch (err) {

            setError(
                err.message ||
                'Unable to change password'
            );

        } finally {

            requestLock.current = false;

            setSaving(false);

            onBusyChange?.(false);
        }
    }

    return (

        <form
            className="change-password-form"
            onSubmit={handleSubmit}
        >

            <div className="password-form-heading">

                <h3>Change Password</h3>

                <p>
                    Keep your account secure by using
                    a strong, unique password.
                </p>

            </div>

            {error && (

                <div
                    className="password-error"
                    role="alert"
                >
                    {error}
                </div>

            )}

            <PasswordField
                key={`current-${resetVersion}`}
                id="currentPassword"
                label="Current password"
                value={form.currentPassword}
                onChange={value =>
                    updateField('currentPassword', value)
                }
                autoComplete="current-password"
                disabled={saving || disabled}
            />

            <PasswordField
                key={`new-${resetVersion}`}
                id="newPassword"
                label="New password"
                value={form.newPassword}
                onChange={value =>
                    updateField('newPassword', value)
                }
                autoComplete="new-password"
                disabled={saving || disabled}
            />

            <PasswordField
                key={`confirm-${resetVersion}`}
                id="confirmPassword"
                label="Confirm new password"
                value={form.confirmPassword}
                onChange={value =>
                    updateField('confirmPassword', value)
                }
                autoComplete="new-password"
                disabled={saving || disabled}
            />

            {/* PASSWORD REQUIREMENTS */}
            <div className="password-requirements">

                <h4>Password Requirements</h4>

                <PasswordRequirement satisfied={validLength}>
                    At least 8 characters
                </PasswordRequirement>

                <PasswordRequirement satisfied={validBytes}>
                    Maximum 72 UTF-8 bytes
                    ({passwordBytes}/72)
                </PasswordRequirement>

                <PasswordRequirement satisfied={differentPassword}>
                    Different from your current password
                </PasswordRequirement>

                <PasswordRequirement satisfied={passwordsMatch}>
                    New passwords match
                </PasswordRequirement>

            </div>

            {/* SESSION WARNING */}
            <div className="password-session-notice">

                <Info
                    size={21}
                    aria-hidden="true"
                />

                <div>

                    <strong>Session security</strong>

                    <p>
                        Changing your password will invalidate
                        your existing sessions on all devices.
                        You will need to sign in again.
                    </p>

                </div>

            </div>

            {disabled && !saving && (

                <p className="password-disabled-notice">
                    Save or reset your profile changes before
                    updating your password.
                </p>

            )}

            {/* FORM ACTIONS */}
            <div className="profile-form-actions">

                <button
                    type="button"
                    className="profile-secondary-button"
                    onClick={resetForm}
                    disabled={
                        saving ||
                        disabled ||
                        !Object.values(form).some(Boolean)
                    }
                >

                    <RotateCcw
                        size={17}
                        aria-hidden="true"
                    />

                    Reset

                </button>

                <button
                    type="submit"
                    className="profile-primary-button"
                    disabled={
                        !formValid ||
                        saving ||
                        disabled
                    }
                >

                    {saving
                        ? <LoaderCircle
                            size={19}
                            className="profile-spinner"
                            aria-hidden="true"
                        />
                        : <ShieldCheck
                            size={19}
                            aria-hidden="true"
                        />
                    }

                    {saving
                        ? 'Updating Password...'
                        : 'Update Password'
                    }

                </button>

            </div>

        </form>
    );
}

export default ChangePassword;