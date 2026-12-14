import { useState, useEffect, useRef } from 'react';

import {
    ArrowLeft,
    UserRound,
    Mail,
    Lock,
    Save,
    ShieldCheck,
    CircleCheck,
    LoaderCircle,
    RotateCcw,
    LogOut
} from 'lucide-react';

import {
    getMyProfile,
    updateMyProfile
} from '../services/api';

import { ToastNotifications } from './Feedback';

import './ProfileSettings.css';

// VALIDATE PROFILE RESPONSE
function readProfile(response) {

    const profile = response?.data;

    if (
        !response?.success ||
        !profile ||
        typeof profile.name !== 'string' ||
        typeof profile.email !== 'string' ||
        typeof profile.role !== 'string' ||
        typeof profile.enabled !== 'boolean'
    ) {
        throw new Error(
            'Invalid profile response from server'
        );
    }

    return profile;
}

// GENERATE AVATAR INITIALS
function getInitials(name) {

    if (!name?.trim()) {
        return 'U';
    }

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => Array.from(word)[0])
        .join('')
        .toUpperCase();
}

// MAIN PROFILE COMPONENT
function ProfileSettings({ onBack, onLogout }) {

    // PROFILE DATA
    const [profile, setProfile] = useState(null);

    // EDITABLE FORM STATE
    const [name, setName] = useState('');

    // REQUEST STATES
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [retryVersion, setRetryVersion] = useState(0);

    // NOTIFICATIONS
    const [successMessage, setSuccessMessage] =
        useState('');

    const [actionError, setActionError] =
        useState('');

    // PREVENT DUPLICATE SUBMISSIONS
    const saveLock = useRef(false);

    // FETCH PROFILE FROM BACKEND
    useEffect(() => {

        let active = true;

        async function loadProfile() {

            try {

                const response = await getMyProfile();

                const data = readProfile(response);

                if (!active) return;

                setProfile(data);
                setName(data.name);
                setLoadError('');

            } catch (err) {

                if (active) {

                    setLoadError(
                        err.message ||
                        'Unable to load your profile'
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            active = false;
        };

    }, [retryVersion]);

    // RETRY PROFILE LOADING
    function handleRetry() {

        setLoading(true);
        setLoadError('');

        setRetryVersion(previous => previous + 1);
    }

    // DETECT UNSAVED CHANGES
    const hasChanges =
        profile !== null &&
        name.trim() !== profile.name;

    // RESET FORM
    function handleReset() {

        if (!profile || saving) return;

        setName(profile.name);
        setActionError('');
        setSuccessMessage('');
    }

    // SAVE PROFILE
    async function handleSave(event) {

        event.preventDefault();

        if (
            saving ||
            saveLock.current ||
            !profile ||
            !hasChanges
        ) {
            return;
        }

        setActionError('');
        setSuccessMessage('');

        const updatedName = name.trim();

        // VALIDATION
        if (!updatedName) {

            setActionError('Name cannot be empty');
            return;
        }

        if (updatedName.length > 100) {

            setActionError(
                'Name must not exceed 100 characters'
            );

            return;
        }

        saveLock.current = true;
        setSaving(true);

        try {

            const response = await updateMyProfile({
                name: updatedName
            });

            const updatedProfile =
                readProfile(response);

            setProfile(updatedProfile);
            setName(updatedProfile.name);

            setSuccessMessage(
                'Profile updated successfully!'
            );

        } catch (err) {

            setActionError(
                err.message ||
                'Unable to update profile'
            );

        } finally {

            saveLock.current = false;
            setSaving(false);
        }
    }

    return (

        <div className="profile-page">

            {/* NOTIFICATIONS */}
            <ToastNotifications
                success={successMessage}
                error={actionError}
                setSuccess={setSuccessMessage}
                setError={setActionError}
            />

            <div className="profile-container">

                {/* NAVIGATION */}
                <div className="profile-navigation">

                    <button
                        type="button"
                        className="profile-back"
                        onClick={onBack}
                        disabled={saving}
                    >
                        <ArrowLeft
                            size={19}
                            aria-hidden="true"
                        />

                        Back to Dashboard
                    </button>

                    <button
                        type="button"
                        className="profile-logout"
                        onClick={onLogout}
                        disabled={saving}
                    >
                        <LogOut
                            size={18}
                            aria-hidden="true"
                        />

                        Logout
                    </button>

                </div>

                {/* PAGE HEADER */}
                <header className="profile-header">

                    <h1>Account Settings</h1>

                    <p>
                        Manage your personal information
                        and account details.
                    </p>

                </header>

                {/* LOADING STATE */}
                {loading ? (

                    <div
                        className="profile-card profile-state"
                        role="status"
                    >
                        <LoaderCircle
                            size={35}
                            className="profile-spinner"
                            aria-hidden="true"
                        />

                        <p>Loading your profile...</p>

                    </div>

                ) : loadError ? (

                    <div className="profile-card profile-state">

                        <p role="alert">{loadError}</p>

                        <button
                            type="button"
                            className="profile-primary-button"
                            onClick={handleRetry}
                        >
                            <RotateCcw
                                size={18}
                                aria-hidden="true"
                            />

                            Try Again
                        </button>

                    </div>

                ) : profile && (

                    <>

                        {/* PERSONAL INFORMATION CARD */}
                        <section className="profile-card">

                            {/* PROFILE SUMMARY */}
                            <div className="profile-summary">

                                <div
                                    className="profile-avatar"
                                    aria-hidden="true"
                                >
                                    {getInitials(profile.name)}
                                </div>

                                <div className="profile-identity">

                                    <h2>{profile.name}</h2>

                                    <p>{profile.email}</p>

                                    <span
                                        className={`profile-account-status ${
                                            profile.enabled
                                                ? 'account-active'
                                                : 'account-disabled'
                                        }`}
                                    >
                                        <CircleCheck
                                            size={15}
                                            aria-hidden="true"
                                        />

                                        {profile.enabled
                                            ? 'Active account'
                                            : 'Disabled account'}
                                    </span>

                                </div>

                            </div>

                            {/* EDIT PROFILE FORM */}
                            <form
                                className="profile-form"
                                onSubmit={handleSave}
                            >

                                <h2 className="profile-section-heading">

                                    <UserRound
                                        size={21}
                                        aria-hidden="true"
                                    />

                                    Personal Information

                                </h2>

                                {/* FULL NAME */}
                                <div className="profile-field">

                                    <label htmlFor="profileName">
                                        Full name
                                    </label>

                                    <div className="profile-input-wrapper">

                                        <UserRound
                                            size={19}
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="profileName"
                                            type="text"
                                            value={name}
                                            onChange={event =>
                                                setName(event.target.value)
                                            }
                                            placeholder="Enter your full name"
                                            maxLength={100}
                                            autoComplete="name"
                                            disabled={saving}
                                            required
                                        />

                                    </div>

                                    <small className="profile-character-count">
                                        {name.length}/100 characters
                                    </small>

                                </div>

                                {/* EMAIL */}
                                <div className="profile-field">

                                    <label htmlFor="profileEmail">
                                        Email address
                                    </label>

                                    <div className="profile-input-wrapper">

                                        <Mail
                                            size={19}
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="profileEmail"
                                            type="email"
                                            value={profile.email}
                                            readOnly
                                        />

                                        <Lock
                                            size={16}
                                            className="profile-lock"
                                            aria-hidden="true"
                                        />

                                    </div>

                                    <small>
                                        Your email address cannot
                                        currently be changed.
                                    </small>

                                </div>

                                {/* FORM ACTIONS */}
                                <div className="profile-form-actions">

                                    {hasChanges && (
                                        <span className="unsaved-indicator">
                                            Unsaved changes
                                        </span>
                                    )}

                                    <button
                                        type="button"
                                        className="profile-secondary-button"
                                        onClick={handleReset}
                                        disabled={!hasChanges || saving}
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
                                        disabled={!hasChanges || saving}
                                    >

                                        {saving
                                            ? <LoaderCircle
                                                size={18}
                                                className="profile-spinner"
                                                aria-hidden="true"
                                            />
                                            : <Save
                                                size={18}
                                                aria-hidden="true"
                                            />
                                        }

                                        {saving
                                            ? 'Saving...'
                                            : 'Save Changes'}

                                    </button>

                                </div>

                            </form>

                        </section>

                        {/* ACCOUNT SECURITY */}
                        <section className="profile-card">

                            <h2 className="profile-section-heading">

                                <ShieldCheck
                                    size={22}
                                    aria-hidden="true"
                                />

                                Account Security

                            </h2>

                            <div className="profile-security-row">

                                <div className="security-icon">
                                    <ShieldCheck
                                        size={22}
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="security-details">

                                    <h3>Account Role</h3>

                                    <p>
                                        Your assigned access permissions.
                                    </p>

                                </div>

                                <span className="profile-role">
                                    {profile.role}
                                </span>

                            </div>

                            <div className="profile-security-row">

                                <div className="security-icon">
                                    <Lock
                                        size={21}
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="security-details">

                                    <h3>Password</h3>

                                    <p>
                                        Change password functionality
                                        is not yet available.
                                    </p>

                                </div>

                            </div>

                        </section>

                    </>

                )}

            </div>

        </div>
    );
}

export default ProfileSettings;