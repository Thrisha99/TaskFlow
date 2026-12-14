import {
    ChartPie,
    CircleCheck,
    Clock,
    Activity
} from 'lucide-react';

import './TaskAnalytics.css';

function TaskAnalytics({ stats, error }) {

    const total = stats?.total ?? 0;
    const completed = stats?.completed ?? 0;
    const inProgress = stats?.inProgress ?? 0;
    const pending = stats?.pending ?? 0;

    // Calculate percentages
    const completedPercentage =
        total > 0 ? (completed / total) * 100 : 0;

    const inProgressPercentage =
        total > 0 ? (inProgress / total) * 100 : 0;

    const pendingPercentage =
        total > 0 ? (pending / total) * 100 : 0;

    const completionRate = Math.round(completedPercentage);

    // Chart data
    const chartData = [
        {
            label: 'Completed',
            count: completed,
            percentage: completedPercentage,
            color: '#15966b',
            icon: CircleCheck
        },
        {
            label: 'In Progress',
            count: inProgress,
            percentage: inProgressPercentage,
            color: '#2563eb',
            icon: Activity
        },
        {
            label: 'Pending',
            count: pending,
            percentage: pendingPercentage,
            color: '#d97706',
            icon: Clock
        }
    ];

    // Calculate where each chart segment starts
    let offset = 0;

    const chartSegments = chartData.map(item => {

        const segment = {
            ...item,
            offset: offset
        };

        offset += item.percentage;

        return segment;
    });

    // Display loading or unavailable state
    if (!stats) {
        return (
            <section className="analytics-card">

                <div className="analytics-heading">
                    <ChartPie size={22} aria-hidden="true" />
                    <h2>Task Analytics</h2>
                </div>

                <p className="analytics-placeholder">
                    {error
                        ? 'Analytics are currently unavailable.'
                        : 'Loading your productivity statistics...'}
                </p>

            </section>
        );
    }

    return (
        <section
            className="analytics-card"
            aria-label="Task analytics"
        >

            {/* HEADER */}
            <div className="analytics-header">

                <div>
                    <div className="analytics-heading">

                        <ChartPie size={22} aria-hidden="true" />

                        <h2>Task Analytics</h2>

                    </div>

                    <p>
                        Monitor your productivity and task distribution.
                    </p>
                </div>

                <span className="analytics-live">
                    <span className="live-dot"></span>
                    Current statistics
                </span>

            </div>

            {/* CHART AND STATISTICS */}
            <div className="analytics-content">

                {/* DONUT CHART */}
                <div className="donut-container">

                    <svg
                        className="donut-chart"
                        viewBox="0 0 200 200"
                        role="img"
                        aria-label={`${completionRate}% completed. ${completed} completed, ${inProgress} in progress, ${pending} pending.`}
                    >

                        {/* BACKGROUND RING */}
                        <circle
                            className="donut-background"
                            cx="100"
                            cy="100"
                            r="78"
                            fill="none"
                            strokeWidth="20"
                        />

                        {/* COLORED SEGMENTS */}
                        {chartSegments
                            .filter(segment => segment.percentage > 0)
                            .map(segment => (

                                <circle
                                    key={segment.label}
                                    cx="100"
                                    cy="100"
                                    r="78"
                                    fill="none"
                                    stroke={segment.color}
                                    strokeWidth="20"
                                    pathLength="100"
                                    strokeDasharray={
                                        `${segment.percentage} ${100 - segment.percentage}`
                                    }
                                    strokeDashoffset={-segment.offset}
                                    transform="rotate(-90 100 100)"
                                />

                            ))}

                        {/* CENTER TEXT */}
                        <text
                            x="100"
                            y="98"
                            textAnchor="middle"
                            className="donut-percentage"
                        >
                            {completionRate}%
                        </text>

                        <text
                            x="100"
                            y="120"
                            textAnchor="middle"
                            className="donut-label"
                        >
                            {total === 0
                                ? 'No tasks'
                                : 'Completed'}
                        </text>

                    </svg>

                </div>

                {/* STATUS BREAKDOWN */}
                <div className="analytics-breakdown">

                    {chartData.map(item => {

                        const Icon = item.icon;

                        return (
                            <div
                                className="breakdown-item"
                                key={item.label}
                            >

                                <div className="breakdown-header">

                                    <div className="breakdown-label">

                                        <span
                                            className="breakdown-icon"
                                            style={{ color: item.color }}
                                        >
                                            <Icon
                                                size={19}
                                                aria-hidden="true"
                                            />
                                        </span>

                                        <span>{item.label}</span>

                                    </div>

                                    <div className="breakdown-values">

                                        <strong>{item.count}</strong>

                                        <span>
                                            {Math.round(item.percentage)}%
                                        </span>

                                    </div>

                                </div>

                                <div className="breakdown-track">

                                    <div
                                        className="breakdown-fill"
                                        style={{
                                            width: `${item.percentage}%`,
                                            backgroundColor: item.color
                                        }}
                                    />

                                </div>

                            </div>
                        );
                    })}

                </div>

            </div>

            {/* OVERALL PROGRESS */}
            <div className="overall-progress">

                <div className="overall-progress-header">

                    <h3>Overall Completion</h3>

                    <span>
                        {completed} of {total} tasks completed
                    </span>

                </div>

                <div
                    className="overall-progress-track"
                    role="progressbar"
                    aria-label="Task completion"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={completionRate}
                >

                    <div
                        className="overall-progress-fill"
                        style={{
                            width: `${completedPercentage}%`
                        }}
                    />

                </div>

                <div className="analytics-insight">

                    <CircleCheck size={18} aria-hidden="true" />

                    <p>
                        {total === 0
                            ? 'Create your first task to start tracking progress.'

                            : completed === total
                                ? 'Amazing! You have completed all your tasks.'

                                : completedPercentage >= 75
                                    ? 'Almost there! Keep up the momentum.'

                                    : completedPercentage >= 50
                                        ? 'Great progress! You are halfway there or beyond.'

                                        : completedPercentage > 0
                                            ? 'Every completed task brings you closer to your goals.'

                                            : 'Start completing tasks to build your momentum.'}
                    </p>

                </div>

            </div>

        </section>
    );
}

export default TaskAnalytics;