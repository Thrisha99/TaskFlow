package com.taskflow.service;

import java.nio.charset.StandardCharsets;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.taskflow.dto.ChangePasswordRequest;
import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;

@Service
public class PasswordService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    public PasswordService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // CHANGE AUTHENTICATED USER'S PASSWORD
    @Transactional
    public void changePassword(
            String email,
            ChangePasswordRequest request
    ) {

        // FIND AND LOCK USER
        User user = userRepository

                .findByEmailForPasswordUpdate(email)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.UNAUTHORIZED,

                                "Authenticated user not found"
                        )
                );

        // VERIFY ACCOUNT STATUS
        if (!user.isEnabled()) {

            throw new ResponseStatusException(

                    HttpStatus.UNAUTHORIZED,

                    "Account is disabled"
            );
        }

        String currentPassword =
                request.currentPassword();

        String newPassword =
                request.newPassword();

        // VALIDATE BCRYPT BYTE LENGTH
        validatePasswordBytes(
                currentPassword,
                "Current password"
        );

        validatePasswordBytes(
                newPassword,
                "New password"
        );

        // VERIFY CURRENT PASSWORD
        if (!passwordEncoder.matches(

                currentPassword,

                user.getPassword()

        )) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Current password is incorrect"
            );
        }

        // PREVENT PASSWORD REUSE
        if (passwordEncoder.matches(

                newPassword,

                user.getPassword()

        )) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "New password must be different from current password"
            );
        }

        // HASH NEW PASSWORD
        String encodedPassword =
                passwordEncoder.encode(newPassword);

        // UPDATE PASSWORD
        user.setPassword(encodedPassword);

        // INCREMENT TOKEN VERSION
        user.setTokenVersion(
                user.getTokenVersion() + 1
        );

        // SAVE PASSWORD AND TOKEN VERSION
        userRepository.save(user);
    }

    // VALIDATE UTF-8 BYTE LENGTH
    private void validatePasswordBytes(
            String password,
            String fieldName
    ) {

        int byteLength = password

                .getBytes(StandardCharsets.UTF_8)

                .length;

        if (byteLength > 72) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    fieldName +
                    " must not exceed 72 UTF-8 bytes"
            );
        }
    }
}