import { Link } from 'react-router';
import './LandingPage.css';

function LandingPage() {
    return (
        <main className="landing-page">

            <header className="landing-header">
                <span className="landing-logo">TaskFlow</span>

                <Link to="/login" className="landing-secondary">
                    Sign in
                </Link>
            </header>

            <section className="landing-hero">
                <h1>Organize your tasks. Achieve your goals.</h1>

                <p>
                    TaskFlow is a task management and productivity
                    application that helps you plan your work,
                    organize priorities and track your progress.
                </p>

                <div className="landing-actions">
                    <Link to="/register" className="landing-primary">
                        Get Started
                    </Link>

                    <Link to="/login" className="landing-secondary">
                        Sign in
                    </Link>
                </div>
            </section>

            <section className="landing-features">
                <h2>Everything you need to stay productive</h2>

                <div className="landing-grid">

                    <article>
                        <h3>Task Management</h3>
                        <p>Create, update, organize and prioritize your tasks.</p>
                    </article>

                    <article>
                        <h3>Kanban Board</h3>
                        <p>Visualize your workflow with drag-and-drop task management.</p>
                    </article>

                    <article>
                        <h3>Productivity Analytics</h3>
                        <p>Monitor your progress and task completion through your dashboard.</p>
                    </article>

                    <article>
                        <h3>Personal Workspace</h3>
                        <p>Manage your tasks with account authentication and light and dark themes.</p>
                    </article>

                </div>
            </section>

            <footer className="landing-footer">
                © {new Date().getFullYear()} TaskFlow | Developed by Thrisha G B
            </footer>

        </main>
    );
}

export default LandingPage;