
import { useState } from 'react';

import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';

function App() {

    const [token, setToken] = useState(
        () => localStorage.getItem('taskflow_token')
    );

    const [authPage, setAuthPage] = useState('login');

    const handleLogin = (newToken) => {
        setToken(newToken);
    };

    const handleLogout = () => {
        localStorage.removeItem('taskflow_token');
        setToken(null);
        setAuthPage('login');
    };

    if (!token) {

        if (authPage === 'register') {
            return (
                <Register
                    onSwitchToLogin={() => setAuthPage('login')}
                />
            );
        }

        return (
            <Login
                onLogin={handleLogin}
                onSwitchToRegister={() => setAuthPage('register')}
            />
        );
    }

    return <Dashboard onLogout={handleLogout} />;
}

export default App;
