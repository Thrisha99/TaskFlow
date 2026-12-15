
import './TaskAnalytics.css';

function TaskAnalytics({ stats }) {

    // WAITING FOR API DATA
    if (!stats) {
        return null;
    }

    const {
        total,
        pending,
        inProgress,
        completed
    } = stats;

    // CALCULATE PERCENTAGES
    function calculatePercentage(count) {
        return total === 0
            ? 0
            : Math.round((count / total) * 100);
    }

    const completedPercentage =
        calculatePercentage(completed);

    const inProgressPercentage =
        calculatePercentage(inProgress);

    const pendingPercentage =
        calculatePercentage(pending);

    // EXACT CHART SEGMENT SIZES
    const completedAngle =
        total === 0 ? 0 : (completed / total) * 360;

    const inProgressAngle =
        total === 0 ? 0 : (inProgress / total) * 360;

    const secondAngle =
        completedAngle + inProgressAngle;

    // DONUT CHART BACKGROUND
    const chartBackground = total === 0
        ? 'var(--border, #e5e9f2)'
        : `conic-gradient(
            #15966b 0deg ${completedAngle}deg,
            #6254d9 ${completedAngle}deg ${secondAngle}deg,
            #e9a23b ${secondAngle}deg 360deg
        )`;

    const categories = [
        {
            label: 'Completed',
            count: completed,
            percentage: completedPercentage,
            color: '#15966b'
        },
        {
            label: 'In Progress',
            count: inProgress,
            percentage: inProgressPercentage,
            color: '#6254d9'
        },
        {
            label: 'Pending',
            count: pending,
            percentage: pendingPercentage,
            color: '#e9a23b'
        }
    ];

    return (

        <section className="analytics-section">

            <div className="analytics-heading">

                <h2>Productivity Overview</h2>

                <p>
                    Track your progress and task completion.
                </p>

            </div>

            <div className="analytics-grid">

                {/* TASK DISTRIBUTION CHART */}

                <article className="analytics-card">

                    <h3>Task Distribution</h3>

                    <div className="donut-container">

                        <div
                            className="donut-chart"
                            style={{
                                background: chartBackground
                            }}
                            role="img"
                            aria-label={
                                `${total} total tasks, ` +
                                `${completed} completed, ` +
                                `${inProgress} in progress, ` +
                                `${pending} pending`
                            }
                        >

                            <div className="donut-center">

                                <strong>{total}</strong>

                                <span>Total Tasks</span>

                            </div>

                        </div>

                    </div>

                    <div className="analytics-legend">

                        {categories.map(category => (

                            <div
                                className="legend-item"
                                key={category.label}
                            >

                                <span
                                    className="legend-dot"
                                    style={{
                                        backgroundColor:
                                            category.color
                                    }}
                                />

                                <span className="legend-label">
                                    {category.label}
                                </span>

                                <strong>
                                    {category.count}
                                </strong>

                            </div>

                        ))}

                    </div>

                </article>

                {/* COMPLETION RATE */}

                <article className="analytics-card">

                    <h3>Completion Rate</h3>

                    <div className="completion-value">

                        {completedPercentage}%

                    </div>

                    <p className="completion-description">

                        {completed} of {total} tasks completed

                    </p>

                    <div
                        className="analytics-progress"
                        role="progressbar"
                        aria-label="Task completion"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={completedPercentage}
                    >

                        <div
                            className="analytics-progress-fill"
                            style={{
                                width: `${completedPercentage}%`,
                                backgroundColor: '#15966b'
                            }}
                        />

                    </div>

                    <div className="analytics-breakdown">

                        <h4>Status Breakdown</h4>

                        {categories.map(category => (

                            <div
                                className="breakdown-item"
                                key={category.label}
                            >

                                <div className="breakdown-label">

                                    <span>{category.label}</span>

                                    <strong>
                                        {category.percentage}%
                                    </strong>

                                </div>

                                <div
                                    className="analytics-progress"
                                    role="progressbar"
                                    aria-label={category.label}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={
                                        category.percentage
                                    }
                                >

                                    <div
                                        className="analytics-progress-fill"
                                        style={{
                                            width:
                                                `${category.percentage}%`,
                                            backgroundColor:
                                                category.color
                                        }}
                                    />

                                </div>

                            </div>

                        ))}

                    </div>

                </article>

            </div>

            <div className="analytics-insight">

                <h4>Progress Insight</h4>

                <p>

                    {total === 0
                        ? 'Create your first task to start tracking your progress.'
                        : completed === total
                            ? 'Excellent! All your tasks are completed.'
                            : `You have ${total - completed} unfinished tasks. Keep working towards your goals.`
                    }

                </p>

            </div>

        </section>

    );
}

export default TaskAnalytics;
