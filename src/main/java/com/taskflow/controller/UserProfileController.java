package com.taskflow.controller;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.taskflow.dto.UpdateProfileRequest;
import com.taskflow.dto.UserProfileResponse;
import com.taskflow.service.UserProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserProfileController {

    private final UserProfileService userProfileService;

    public UserProfileController(
            UserProfileService userProfileService
    ) {

        this.userProfileService = userProfileService;
    }

    // GET CURRENT USER PROFILE
    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getProfile(
            Authentication authentication
    ) {

        String email = getAuthenticatedEmail(authentication);

        UserProfileResponse profile =
                userProfileService.getProfile(email);

        return ResponseEntity.ok(
                buildResponse(
                        "Profile retrieved successfully",
                        profile
                )
        );
    }

    // UPDATE CURRENT USER PROFILE
    @PutMapping("/me")
    public ResponseEntity<Map<String, Object>> updateProfile(

            Authentication authentication,

            @Valid @RequestBody UpdateProfileRequest request

    ) {

        String email = getAuthenticatedEmail(authentication);

        UserProfileResponse profile =
                userProfileService.updateProfile(
                        email,
                        request
                );

        return ResponseEntity.ok(
                buildResponse(
                        "Profile updated successfully",
                        profile
                )
        );
    }

    // GET AUTHENTICATED USER EMAIL
    private String getAuthenticatedEmail(
            Authentication authentication
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return authentication.getName();
    }

    // STANDARD API RESPONSE
    private Map<String, Object> buildResponse(
            String message,
            UserProfileResponse data
    ) {

        return Map.of(

                "success", true,

                "message", message,

                "data", data,

                "timestamp", Instant.now().toString()

        );
    }
}