import { useState, useEffect } from 'react';

import {
    Routes,
    Route,
    Navigate,
    Link,
    useNavigate,
    useLocation
} from 'react-router';

import {
    Sun,
    Moon,
    Settings,
    AlertCircle
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';
import ProfileSettings from './components/ProfileSettings';

import { SESSION_EXPIRED_EVENT } from './services/api';

import './Auth.css';
import './Theme.css';

const TOKEN_KEY = 'taskflow_token';
const THEME_KEY = 'taskflow_theme';

// ========================================
// THEME MANAGEMENT
// ========================================

function getInitialTheme() {

    const savedTheme =
        localStorage.getItem(THEME_KEY);

    if (
        savedTheme === 'light' ||
        savedTheme === 'dark'
    ) {
        return savedTheme;
    }

    return window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';
}

// ========================================
// JWT EXPIRATION
// ========================================

function getTokenExpiration(token) {

    if (!token) return 0;

    try {

        const parts = token.split('.');

        if (parts.length !== 3) {
            return 0;
        }

        const base64 = parts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        const payload =
            JSON.parse(atob(base64));

        if (typeof payload.exp !== 'number') {
            return 0;
        }

        const expiration = payload.exp * 1000;

        return Number.isFinite(expiration)
            ? expiration
            : 0;

    } catch {

        return 0;
    }
}

// ========================================
// PROTECTED ROUTE
// ========================================

function ProtectedRoute({
    authenticated,
    children
}) {

    if (!authenticated) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }

    return children;
}

// ========================================
// GUEST ROUTE
// ========================================

function GuestRoute({
    authenticated,
    children
}) {

    if (authenticated) {

        return (
            <Navigate
                to="/dashboard"
                replace
            />
        );
    }

    return children;
}

// ========================================
// THEME TOGGLE
// ========================================

function ThemeToggle({ theme, onToggle }) {

    const isDark = theme === 'dark';

    return (

        <button
            type="button"
            className="theme-toggle"
            onClick={onToggle}
            aria-label={
                isDark
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
            }
            title={
                isDark
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
            }
        >

            {isDark
                ? <Sun size={21} aria-hidden="true" />
                : <Moon size={21} aria-hidden="true" />
            }

            <span>
                {isDark ? 'Light mode' : 'Dark mode'}
            </span>

        </button>
    );
}

// ========================================
// 404 NOT FOUND PAGE
// ========================================

function NotFound({ authenticated }) {

    return (

        <div className="auth-page">

            <div
                className="auth-card"
                style={{ textAlign: 'center' }}
            >

                <AlertCircle
                    size={52}
                    color="var(--primary)"
                    aria-hidden="true"
                />

                <h1
                    style={{
                        fontSize: '64px',
                        margin: '15px 0',
                        color: 'var(--text-primary)'
                    }}
                >
                    404
                </h1>

                <h2 className="auth-heading">
                    Page Not Found
                </h2>

                <p className="auth-subtitle">
                    The page you are looking for
                    does not exist.
                </p>

                <Link
                    to={
                        authenticated
                            ? '/dashboard'
                            : '/login'
                    }
                    className="auth-button"
                    style={{
                        display: 'block',
                        textDecoration: 'none',
                        textAlign: 'center',
                        marginTop: '25px'
                    }}
                >

                    {authenticated
                        ? 'Back to Dashboard'
                        : 'Back to Login'}

                </Link>

            </div>

        </div>
    );
}

// ========================================
// MAIN APPLICATION
// ========================================

function App() {

    const navigate = useNavigate();

    const location = useLocation();

    // AUTHENTICATION STATE
    const [token, setToken] = useState(
        () => localStorage.getItem(TOKEN_KEY)
    );

    const [sessionMessage, setSessionMessage] =
        useState('');

    // THEME STATE
    const [theme, setTheme] =
        useState(getInitialTheme);

    // LOCAL AUTHENTICATION CHECK
    const authenticated =
        Boolean(token) &&
        getTokenExpiration(token) > Date.now();

    // ========================================
    // THEME PERSISTENCE
    // ========================================

    useEffect(() => {

        localStorage.setItem(THEME_KEY, theme);

    }, [theme]);

    function toggleTheme() {

        setTheme(previous =>
            previous === 'light'
                ? 'dark'
                : 'light'
        );
    }

    // ========================================
    // SESSION EVENTS AND TAB SYNCHRONIZATION
    // ========================================

    useEffect(() => {

        function handleSessionExpired() {

            const storedToken =
                localStorage.getItem(TOKEN_KEY);

            // IGNORE STALE SESSION EVENTS
            // IF ANOTHER ACCOUNT HAS LOGGED IN
            if (storedToken) {
                return;
            }

            setToken(null);

            setSessionMessage(
                'Your session has expired or is no longer valid. Please sign in again.'
            );
        }

        function handleStorageChange(event) {

            // SYNCHRONIZE THEME
            if (event.key === THEME_KEY) {

                setTheme(getInitialTheme());

                return;
            }

            if (
                event.key !== TOKEN_KEY &&
                event.key !== null
            ) {
                return;
            }

            if (event.key === null) {

                setTheme(getInitialTheme());
            }

            // SYNCHRONIZE AUTHENTICATION
            const currentToken =
                localStorage.getItem(TOKEN_KEY);

            if (currentToken === token) {
                return;
            }

            setToken(currentToken);

            if (!currentToken && token) {

                setSessionMessage(
                    'You have been signed out in another tab.'
                );

            } else {

                setSessionMessage('');
            }
        }

        window.addEventListener(
            SESSION_EXPIRED_EVENT,
            handleSessionExpired
        );

        window.addEventListener(
            'storage',
            handleStorageChange
        );

        return () => {

            window.removeEventListener(
                SESSION_EXPIRED_EVENT,
                handleSessionExpired
            );

            window.removeEventListener(
                'storage',
                handleStorageChange
            );
        };

    }, [token]);

    // ========================================
    // AUTOMATIC JWT EXPIRATION
    // ========================================

    useEffect(() => {

        if (!token) return;

        const expirationTime =
            getTokenExpiration(token);

        let timeoutId;

        function checkExpiration() {

            window.clearTimeout(timeoutId);

            if (
                localStorage.getItem(TOKEN_KEY)
                    !== token
            ) {
                return;
            }

            const remainingTime =
                expirationTime - Date.now();

            if (remainingTime <= 0) {

                localStorage.removeItem(TOKEN_KEY);

                setToken(null);

                setSessionMessage(
                    'Your session has expired. Please sign in again.'
                );

                return;
            }

            timeoutId = window.setTimeout(

                checkExpiration,

                Math.min(
                    remainingTime,
                    2147483647
                )
            );
        }

        checkExpiration();

        window.addEventListener(
            'focus',
            checkExpiration
        );

        document.addEventListener(
            'visibilitychange',
            checkExpiration
        );

        return () => {

            window.clearTimeout(timeoutId);

            window.removeEventListener(
                'focus',
                checkExpiration
            );

            document.removeEventListener(
                'visibilitychange',
                checkExpiration
            );
        };

    }, [token]);

    // ========================================
    // LOGIN
    // ========================================

    function handleLogin(newToken) {

        localStorage.setItem(
            TOKEN_KEY,
            newToken
        );

        setSessionMessage('');

        setToken(newToken);

        // GuestRoute redirects to dashboard.
    }

    // ========================================
    // LOGOUT
    // ========================================

    function handleLogout(message = '') {

        localStorage.removeItem(TOKEN_KEY);

        setToken(null);

        setSessionMessage(
            typeof message === 'string'
                ? message
                : ''
        );

        navigate('/login', {
            replace: true
        });
    }

    // ========================================
    // APPLICATION ROUTES
    // ========================================

    return (

        <div
            className="theme-shell"
            data-theme={theme}
        >

            <Routes>

                {/* ROOT URL */}
                <Route
                    path="/"
                    element={

                        <Navigate
                            to={
                                authenticated
                                    ? '/dashboard'
                                    : '/login'
                            }
                            replace
                        />

                    }
                />

                {/* LOGIN PAGE */}
                <Route
                    path="/login"
                    element={

                        <GuestRoute
                            authenticated={authenticated}
                        >

                            <Login
                                onLogin={handleLogin}
                                sessionMessage={sessionMessage}
                                onSwitchToRegister={() => {

                                    setSessionMessage('');

                                    navigate('/register');
                                }}
                            />

                        </GuestRoute>

                    }
                />

                {/* REGISTER PAGE */}
                <Route
                    path="/register"
                    element={

                        <GuestRoute
                            authenticated={authenticated}
                        >

                            <Register
                                onSwitchToLogin={() =>
                                    navigate('/login')
                                }
                            />

                        </GuestRoute>

                    }
                />

                {/* PROTECTED DASHBOARD */}
                <Route
                    path="/dashboard"
                    element={

                        <ProtectedRoute
                            authenticated={authenticated}
                        >

                            <Dashboard
                                key={token}
                                onLogout={() =>
                                    handleLogout()
                                }
                            />

                        </ProtectedRoute>

                    }
                />

                {/* TASKS URL */}
                <Route
                    path="/tasks"
                    element={

                        <ProtectedRoute
                            authenticated={authenticated}
                        >

                            <Navigate
                                to="/dashboard"
                                replace
                            />

                        </ProtectedRoute>

                    }
                />

                {/* PROTECTED ACCOUNT SETTINGS */}
                <Route
                    path="/settings"
                    element={

                        <ProtectedRoute
                            authenticated={authenticated}
                        >

                            <ProfileSettings
                                key={token}
                                onBack={() =>
                                    navigate('/dashboard')
                                }
                                onLogout={handleLogout}
                            />

                        </ProtectedRoute>

                    }
                />

                {/* UNKNOWN URL */}
                <Route
                    path="*"
                    element={

                        <NotFound
                            authenticated={authenticated}
                        />

                    }
                />

            </Routes>

            {/* ACCOUNT SETTINGS BUTTON */}
            {authenticated &&
                location.pathname === '/dashboard' && (

                <button
                    type="button"
                    className="theme-toggle account-launcher"
                    onClick={() =>
                        navigate('/settings')
                    }
                    aria-label="Open account settings"
                    title="Account Settings"
                >

                    <Settings
                        size={20}
                        aria-hidden="true"
                    />

                    <span>Account</span>

                </button>

            )}

            {/* GLOBAL THEME TOGGLE */}
            <ThemeToggle
                theme={theme}
                onToggle={toggleTheme}
            />

        </div>
    );
}

export default App;