
import { useState } from 'react';
import { registerUser } from '../services/api';

function Register({ onSwitchToLogin }) {

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleRegister(event) {

        event.preventDefault();

        setError('');
        setSuccess('');

        if (!name.trim()) {
            setError('Name is required');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must contain at least 8 characters');
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            setError('Password must not exceed 72 UTF-8 bytes');
            return;
        }

        setLoading(true);

        try {

            const response = await registerUser({
                name: name.trim(),
                email: email.trim(),
                password: password
            });

            if (!response?.success) {
                throw new Error(
                    response?.message || 'Registration failed'
                );
            }

            setSuccess(
                'Account created successfully. Please sign in.'
            );

            setName('');
            setEmail('');
            setPassword('');
            setConfirmPassword('');

        } catch (error) {

            setError(error.message || 'Registration failed');

        } finally {

            setLoading(false);

        }
    }

    return (
        <div className="auth-page">

            <div className="auth-card">

                <h1 className="auth-logo">
                    TaskFlow
                </h1>

                <h2 className="auth-heading">
                    Create your account
                </h2>

                <p className="auth-subtitle">
                    Start organizing your tasks and achieve your goals.
                </p>

                {error && (
                    <div className="auth-error" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="auth-success" role="status">
                        {success}
                    </div>
                )}

                <form
                    className="auth-form"
                    onSubmit={handleRegister}
                >

                    <div className="auth-field">

                        <label htmlFor="registerName">
                            Full name
                        </label>

                        <input
                            id="registerName"
                            type="text"
                            placeholder="Enter your name"
                            value={name}
                            onChange={event =>
                                setName(event.target.value)
                            }
                            maxLength={100}
                            autoComplete="name"
                            required
                        />

                    </div>

                    <div className="auth-field">

                        <label htmlFor="registerEmail">
                            Email address
                        </label>

                        <input
                            id="registerEmail"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                            autoComplete="email"
                            required
                        />

                    </div>

                    <div className="auth-field">

                        <label htmlFor="registerPassword">
                            Password
                        </label>

                        <input
                            id="registerPassword"
                            type="password"
                            placeholder="Create a password"
                            value={password}
                            onChange={event =>
                                setPassword(event.target.value)
                            }
                            minLength={8}
                            maxLength={100}
                            autoComplete="new-password"
                            required
                        />

                        <span className="auth-hint">
                            At least 8 characters, maximum 72 UTF-8 bytes.
                        </span>

                    </div>

                    <div className="auth-field">

                        <label htmlFor="confirmPassword">
                            Confirm password
                        </label>

                        <input
                            id="confirmPassword"
                            type="password"
                            placeholder="Confirm your password"
                            value={confirmPassword}
                            onChange={event =>
                                setConfirmPassword(event.target.value)
                            }
                            autoComplete="new-password"
                            required
                        />

                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading
                            ? 'Creating account...'
                            : 'Create account'}
                    </button>

                </form>

                <p className="auth-footer">

                    Already have an account?

                    <button
                        type="button"
                        className="auth-link"
                        onClick={onSwitchToLogin}
                        disabled={loading}
                    >
                        Sign in
                    </button>

                </p>

            </div>

        </div>
    );
}

export default Register;
