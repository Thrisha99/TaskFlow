package com.taskflow.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.taskflow.dto.UpdateProfileRequest;
import com.taskflow.dto.UserProfileResponse;
import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;

@Service
public class UserProfileService {

    private final UserRepository userRepository;

    public UserProfileService(
            UserRepository userRepository
    ) {

        this.userRepository = userRepository;
    }

    // GET CURRENT USER PROFILE
    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String email) {

        User user = findCurrentUser(email);

        return mapToResponse(user);
    }

    // UPDATE CURRENT USER PROFILE
    @Transactional
    public UserProfileResponse updateProfile(
            String email,
            UpdateProfileRequest request
    ) {

        User user = findCurrentUser(email);

        String updatedName = request.name().strip();

        if (updatedName.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name cannot be empty"
            );
        }

        user.setName(updatedName);

        User updatedUser = userRepository.save(user);

        return mapToResponse(updatedUser);
    }

    // FIND AUTHENTICATED USER
    private User findCurrentUser(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Authenticated user not found"
                        )
                );

        if (!user.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account is disabled"
            );
        }

        return user;
    }

    // CONVERT ENTITY TO SAFE DTO
    private UserProfileResponse mapToResponse(User user) {

        return new UserProfileResponse(

                user.getId(),

                user.getName(),

                user.getEmail(),

                user.getRole().toString(),

                user.isEnabled()

        );
    }
}