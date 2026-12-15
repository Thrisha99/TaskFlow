
import {
    describe,
    it,
    expect
} from 'vitest';

import {
    render,
    screen
} from '@testing-library/react';

import TaskAnalytics from './TaskAnalytics';

describe('TaskAnalytics Component', () => {

    const sampleStats = {
        total: 20,
        pending: 4,
        inProgress: 6,
        completed: 10
    };

    // TEST 1
    it('renders the productivity overview', () => {

        render(
            <TaskAnalytics stats={sampleStats} />
        );

        expect(
            screen.getByRole('heading', {
                name: 'Productivity Overview'
            })
        ).toBeInTheDocument();

    });

    // TEST 2
    it('displays the correct total task count', () => {

        render(
            <TaskAnalytics stats={sampleStats} />
        );

        expect(
            screen.getByText('20')
        ).toBeInTheDocument();

    });

    // TEST 3
    it('calculates the correct completion rate', () => {

        render(
            <TaskAnalytics stats={sampleStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Task completion'
            })
        ).toHaveAttribute('aria-valuenow', '50');

        expect(
            screen.getByText('10 of 20 tasks completed')
        ).toBeInTheDocument();

    });

    // TEST 4
    it('calculates the correct status percentages', () => {

        render(
            <TaskAnalytics stats={sampleStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Completed',
                exact: true
            })
        ).toHaveAttribute('aria-valuenow', '50');

        expect(
            screen.getByRole('progressbar', {
                name: 'In Progress'
            })
        ).toHaveAttribute('aria-valuenow', '30');

        expect(
            screen.getByRole('progressbar', {
                name: 'Pending'
            })
        ).toHaveAttribute('aria-valuenow', '20');

    });

    // TEST 5
    it('handles zero tasks without division errors', () => {

        const emptyStats = {
            total: 0,
            pending: 0,
            inProgress: 0,
            completed: 0
        };

        render(
            <TaskAnalytics stats={emptyStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Task completion'
            })
        ).toHaveAttribute('aria-valuenow', '0');

        expect(
            screen.getByText(
                'Create your first task to start tracking your progress.'
            )
        ).toBeInTheDocument();

        expect(
            screen.queryByText(/NaN|Infinity/)
        ).not.toBeInTheDocument();

    });

    // TEST 6
    it('handles all tasks being completed', () => {

        const completedStats = {
            total: 5,
            pending: 0,
            inProgress: 0,
            completed: 5
        };

        render(
            <TaskAnalytics stats={completedStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Task completion'
            })
        ).toHaveAttribute('aria-valuenow', '100');

        expect(
            screen.getByText(
                'Excellent! All your tasks are completed.'
            )
        ).toBeInTheDocument();

    });

    // TEST 7
    it('renders nothing when statistics are unavailable', () => {

        const { container } = render(
            <TaskAnalytics stats={null} />
        );

        expect(
            container
        ).toBeEmptyDOMElement();

    });

    // TEST 8
    it('updates analytics when task statistics change', () => {

        const { rerender } = render(
            <TaskAnalytics stats={sampleStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Task completion'
            })
        ).toHaveAttribute('aria-valuenow', '50');

        const updatedStats = {
            total: 20,
            pending: 2,
            inProgress: 2,
            completed: 16
        };

        rerender(
            <TaskAnalytics stats={updatedStats} />
        );

        expect(
            screen.getByRole('progressbar', {
                name: 'Task completion'
            })
        ).toHaveAttribute('aria-valuenow', '80');

        expect(
            screen.getByText('16 of 20 tasks completed')
        ).toBeInTheDocument();

    });

});
