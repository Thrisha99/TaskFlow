
import { useState } from 'react';
import { registerUser } from '../services/api';

function Register({ onSwitchToLogin }) {

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleRegister = async (e) => {
        e.preventDefault();

        setError('');
        setSuccess('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            await registerUser({
                name: name.trim(),
                email: email.trim(),
                password
            });

            setSuccess(
                'Account created successfully! You can now sign in.'
            );

            setName('');
            setEmail('');
            setPassword('');
            setConfirmPassword('');

        } catch (err) {
            setError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">

                <h1 className="auth-logo">TaskFlow</h1>

                <h2>Create an account</h2>

                <p className="auth-subtitle">
                    Start organizing your tasks today
                </p>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="auth-success">
                        {success}
                    </div>
                )}

                <form
                    className="auth-form"
                    onSubmit={handleRegister}
                >
                    <label>Full Name</label>

                    <input
                        type="text"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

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
                        placeholder="Create a password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <label>Confirm Password</label>

                    <input
                        type="password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) =>
                            setConfirmPassword(e.target.value)
                        }
                        required
                    />

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading || Boolean(success)}
                    >
                        {loading
                            ? 'Creating account...'
                            : 'Create Account'}
                    </button>

                </form>

                <p className="auth-footer">
                    Already have an account?{' '}

                    <button
                        type="button"
                        onClick={onSwitchToLogin}
                    >
                        Sign In
                    </button>
                </p>

            </div>
        </div>
    );
}

export default Register;
