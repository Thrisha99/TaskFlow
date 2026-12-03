
import { useState } from 'react';
import { loginUser } from '../services/api';

function Login({ onLogin, onSwitchToRegister }) {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            const response = await loginUser({
                email,
                password
            });

            const token = response?.data?.token;

            if (!token) {
                throw new Error('Token not received from server');
            }

            localStorage.setItem('taskflow_token', token);

            onLogin(token);

        } catch (err) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">

                <h1 className="auth-logo">TaskFlow</h1>

                <h2>Welcome back</h2>

                <p className="auth-subtitle">
                    Sign in to manage your tasks
                </p>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                <form
                    className="auth-form"
                    onSubmit={handleLogin}
                >
                    <label>Email</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <p className="auth-footer">
                    Don't have an account?{' '}
                    <button
                        type="button"
                        onClick={onSwitchToRegister}
                    >
                        Sign Up
                    </button>
                </p>

            </div>
        </div>
    );
}

export default Login;
