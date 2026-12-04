package com.taskflow.dto;

public record UserProfileResponse(

        Long id,

        String name,

        String email,

        String role,

        boolean enabled

) {
}