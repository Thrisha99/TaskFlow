import { useState, useEffect } from 'react';

import {
    Sun,
    Moon,
    Settings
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

// GET SAVED THEME
function getInitialTheme() {

    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
    }

    return window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';
}

// EXTRACT JWT EXPIRATION
function getTokenExpiration(token) {

    try {

        const parts = token.split('.');

        if (parts.length !== 3) {
            return 0;
        }

        const base64 = parts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        const payload = JSON.parse(atob(base64));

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

// THEME SWITCHER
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
                : <Moon size={21} aria-hidden="true" />}

            <span>
                {isDark ? 'Light mode' : 'Dark mode'}
            </span>

        </button>
    );
}

// MAIN APPLICATION
function App() {

    // AUTHENTICATION STATE
    const [token, setToken] = useState(
        () => localStorage.getItem(TOKEN_KEY)
    );

    const [authPage, setAuthPage] = useState('login');

    const [sessionMessage, setSessionMessage] =
        useState('');

    // AUTHENTICATED PAGE NAVIGATION
    const [currentPage, setCurrentPage] =
        useState('dashboard');

    // THEME
    const [theme, setTheme] = useState(getInitialTheme);

    // SAVE THEME PREFERENCE
    useEffect(() => {

        localStorage.setItem(THEME_KEY, theme);

    }, [theme]);

    function toggleTheme() {

        setTheme(previous =>
            previous === 'light' ? 'dark' : 'light'
        );
    }

    // SESSION EXPIRATION AND TAB SYNCHRONIZATION
    useEffect(() => {

        function handleSessionExpired() {

            setToken(null);
            setAuthPage('login');
            setCurrentPage('dashboard');

            setSessionMessage(
                'Your session has expired. Please sign in again.'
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

            const currentToken =
                localStorage.getItem(TOKEN_KEY);

            if (currentToken === token) {
                return;
            }

            setToken(currentToken);
            setAuthPage('login');
            setCurrentPage('dashboard');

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

    // AUTOMATIC JWT EXPIRATION
    useEffect(() => {

        if (!token) return;

        const expirationTime = getTokenExpiration(token);

        let timeoutId;

        function checkExpiration() {

            window.clearTimeout(timeoutId);

            if (localStorage.getItem(TOKEN_KEY) !== token) {
                return;
            }

            const remainingTime =
                expirationTime - Date.now();

            if (remainingTime <= 0) {

                localStorage.removeItem(TOKEN_KEY);

                setToken(null);
                setAuthPage('login');
                setCurrentPage('dashboard');

                setSessionMessage(
                    'Your session has expired. Please sign in again.'
                );

                return;
            }

            timeoutId = window.setTimeout(
                checkExpiration,
                Math.min(remainingTime, 2147483647)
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

    // LOGIN
    function handleLogin(newToken) {

        localStorage.setItem(TOKEN_KEY, newToken);

        setSessionMessage('');
        setCurrentPage('dashboard');
        setToken(newToken);
    }

    // LOGOUT
    function handleLogout() {

        localStorage.removeItem(TOKEN_KEY);

        setToken(null);
        setAuthPage('login');
        setCurrentPage('dashboard');
        setSessionMessage('');
    }

    // SELECT APPLICATION PAGE
    let content;

    if (token) {

        if (currentPage === 'profile') {

            content = (

                <ProfileSettings
                    key={token}
                    onBack={() =>
                        setCurrentPage('dashboard')
                    }
                    onLogout={handleLogout}
                />

            );

        } else {

            content = (

                <Dashboard
                    key={token}
                    onLogout={handleLogout}
                />

            );
        }

    } else if (authPage === 'register') {

        content = (

            <Register
                onSwitchToLogin={() =>
                    setAuthPage('login')
                }
            />

        );

    } else {

        content = (

            <Login
                onLogin={handleLogin}
                sessionMessage={sessionMessage}
                onSwitchToRegister={() => {

                    setSessionMessage('');
                    setAuthPage('register');
                }}
            />

        );
    }

    // APPLICATION LAYOUT
    return (

        <div
            className="theme-shell"
            data-theme={theme}
        >

            {content}

            {/* ACCOUNT SETTINGS BUTTON */}
            {token && currentPage === 'dashboard' && (

                <button
                    type="button"
                    className="theme-toggle account-launcher"
                    onClick={() =>
                        setCurrentPage('profile')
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

            {/* GLOBAL THEME SWITCHER */}
            <ThemeToggle
                theme={theme}
                onToggle={toggleTheme}
            />

        </div>
    );
}

export default App;