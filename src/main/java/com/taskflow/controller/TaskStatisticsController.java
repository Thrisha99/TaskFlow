
package com.taskflow.controller;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.taskflow.dto.TaskStatisticsResponse;
import com.taskflow.security.CustomUserDetails;
import com.taskflow.service.TaskStatisticsService;

@RestController
@RequestMapping("/api/tasks")
public class TaskStatisticsController {

    private final TaskStatisticsService statisticsService;

    public TaskStatisticsController(
            TaskStatisticsService statisticsService
    ) {
        this.statisticsService = statisticsService;
    }

    @GetMapping("/statistics")
    public ResponseEntity<?> getStatistics(
            @AuthenticationPrincipal
            CustomUserDetails userDetails
    ) {

        if (userDetails == null) {

            return ResponseEntity.status(401).body(
                    Map.of(
                        "success", false,
                        "message", "Unauthorized"
                    )
            );
        }

        TaskStatisticsResponse statistics =
                statisticsService.getStatistics(
                    userDetails.getUserId()
                );

        return ResponseEntity.ok(
                Map.of(
                    "success", true,
                    "message",
                    "Task statistics retrieved successfully",
                    "data", statistics,
                    "timestamp", Instant.now().toString()
                )
        );
    }
}
