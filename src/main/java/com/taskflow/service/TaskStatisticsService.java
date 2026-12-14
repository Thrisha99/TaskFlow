
package com.taskflow.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.taskflow.dto.TaskStatisticsResponse;

@Service
public class TaskStatisticsService {

    private final JdbcTemplate jdbcTemplate;

    public TaskStatisticsService(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public TaskStatisticsResponse getStatistics(
            Long userId
    ) {

        String sql = """
                SELECT
                    COUNT(*) AS total,
                    COUNT(CASE WHEN status = 'PENDING'
                        THEN 1 END) AS pending,
                    COUNT(CASE WHEN status = 'IN_PROGRESS'
                        THEN 1 END) AS in_progress,
                    COUNT(CASE WHEN status = 'COMPLETED'
                        THEN 1 END) AS completed
                FROM task
                WHERE user_id = ?
                """;

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) ->
                    new TaskStatisticsResponse(
                        rs.getLong("total"),
                        rs.getLong("pending"),
                        rs.getLong("in_progress"),
                        rs.getLong("completed")
                    ),
                userId
        );
    }
}
