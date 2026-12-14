
package com.taskflow.dto;

public record TaskStatisticsResponse(
        long total,
        long pending,
        long inProgress,
        long completed
) {
}
