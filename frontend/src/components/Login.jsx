import { useState } from 'react';

import { loginUser } from '../services/api';

function Login({
    onLogin,
    onSwitchToRegister,
    sessionMessage = ''
}) {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const [showSessionMessage, setShowSessionMessage] =
        useState(true);

    // LOGIN REQUEST
    async function handleLogin(event) {

        event.preventDefault();

        setError('');

        setShowSessionMessage(false);

        setLoading(true);

        try {

            const response = await loginUser({
                email: email.trim(),
                password: password
            });

            const token = response?.data?.token;

            if (!response?.success || !token) {

                throw new Error(
                    response?.message || 'Login failed'
                );

            }

            onLogin(token);

        } catch (err) {

            setError(
                err.message || 'Unable to log in'
            );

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
                    Welcome back
                </h2>

                <p className="auth-subtitle">
                    Sign in to organize your tasks and stay productive.
                </p>

                {/* SESSION EXPIRATION MESSAGE */}
                {sessionMessage && showSessionMessage && (

                    <div
                        className="auth-error"
                        role="status"
                    >
                        {sessionMessage}
                    </div>

                )}

                {/* LOGIN ERROR */}
                {error && (

                    <div
                        className="auth-error"
                        role="alert"
                    >
                        {error}
                    </div>

                )}

                <form
                    className="auth-form"
                    onSubmit={handleLogin}
                >

                    <div className="auth-field">

                        <label htmlFor="loginEmail">
                            Email address
                        </label>

                        <input
                            id="loginEmail"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                            autoComplete="email"
                            disabled={loading}
                            required
                        />

                    </div>

                    <div className="auth-field">

                        <label htmlFor="loginPassword">
                            Password
                        </label>

                        <input
                            id="loginPassword"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={event =>
                                setPassword(event.target.value)
                            }
                            autoComplete="current-password"
                            disabled={loading}
                            required
                        />

                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading
                            ? 'Signing in...'
                            : 'Sign in'}
                    </button>

                </form>

                <p className="auth-footer">

                    Don't have an account?

                    <button
                        type="button"
                        className="auth-link"
                        onClick={onSwitchToRegister}
                        disabled={loading}
                    >
                        Create account
                    </button>

                </p>

            </div>

        </div>

    );
}

export default Login;