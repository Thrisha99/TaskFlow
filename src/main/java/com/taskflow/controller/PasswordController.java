package com.taskflow.controller;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.taskflow.dto.ChangePasswordRequest;
import com.taskflow.service.PasswordService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users/me/password")
public class PasswordController {

    private final PasswordService passwordService;

    public PasswordController(
            PasswordService passwordService
    ) {

        this.passwordService = passwordService;
    }

    // CHANGE PASSWORD
    @PutMapping
    public ResponseEntity<Map<String, Object>> changePassword(

            Authentication authentication,

            @Valid @RequestBody ChangePasswordRequest request

    ) {

        // VERIFY AUTHENTICATION
        if (
                authentication == null ||
                !authentication.isAuthenticated()
        ) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        // CHANGE CURRENT USER'S PASSWORD
        passwordService.changePassword(
                authentication.getName(),
                request
        );

        // RETURN SUCCESS RESPONSE
        return ResponseEntity.ok(

                Map.of(

                        "success", true,

                        "message", "Password changed successfully",

                        "data", Map.of(
                                "passwordChanged", true
                        ),

                        "timestamp", Instant.now().toString()

                )
        );
    }

    // HANDLE PASSWORD SERVICE ERRORS
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handlePasswordError(
            ResponseStatusException exception
    ) {

        return ResponseEntity
                .status(exception.getStatusCode())
                .body(
                        Map.of(

                                "success", false,

                                "message",
                                exception.getReason() != null
                                        ? exception.getReason()
                                        : "Password change failed",

                                "timestamp",
                                Instant.now().toString()

                        )
                );
    }
}