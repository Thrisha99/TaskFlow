package com.taskflow.service;

import java.util.Locale;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.taskflow.dto.AuthResponse;
import com.taskflow.dto.LoginRequest;
import com.taskflow.dto.RegisterRequest;
import com.taskflow.entity.Role;
import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;
import com.taskflow.security.CustomUserDetails;
import com.taskflow.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final AuthenticationManager authenticationManager;

    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    // WEBSITE AND DESKTOP REGISTRATION
    public AuthResponse register(
            RegisterRequest request
    ) {

        return registerUser(request, false);
    }

    // MOBILE REGISTRATION
    public AuthResponse registerMobile(
            RegisterRequest request
    ) {

        return registerUser(request, true);
    }

    // COMMON REGISTRATION LOGIC
    private AuthResponse registerUser(
            RegisterRequest request,
            boolean issueToken
    ) {

        String normalizedEmail =
                normalizeEmail(request.getEmail());

        // CHECK FOR DUPLICATE EMAIL
        if (userRepository.existsByEmail(normalizedEmail)) {

            throw new IllegalArgumentException(
                    "Email is already registered"
            );
        }

        // CREATE USER
        User user = new User();

        user.setName(
                request.getName().trim()
        );

        user.setEmail(normalizedEmail);

        user.setPassword(
                passwordEncoder.encode(
                        request.getPassword()
                )
        );

        // PREVENT PRIVILEGE ESCALATION
        user.setRole(Role.USER);

        // SAVE USER
        User savedUser = userRepository.save(user);

        String token = null;

        // ISSUE JWT FOR MOBILE REGISTRATION
        if (issueToken) {

            CustomUserDetails userDetails =
                    new CustomUserDetails(savedUser);

            token = jwtService.generateToken(userDetails);
        }

        return new AuthResponse(

                savedUser.getId(),

                savedUser.getName(),

                savedUser.getEmail(),

                token,

                "Registration successful"
        );
    }

    // LOGIN
    public AuthResponse login(
            LoginRequest request
    ) {

        String normalizedEmail =
                normalizeEmail(request.getEmail());

        // AUTHENTICATE USER
        Authentication authentication =
                authenticationManager.authenticate(

                        new UsernamePasswordAuthenticationToken(

                                normalizedEmail,

                                request.getPassword()
                        )
                );

        // GET AUTHENTICATED USER DETAILS
        CustomUserDetails userDetails =
                (CustomUserDetails)
                        authentication.getPrincipal();

        // GENERATE VERSIONED JWT
        String token =
                jwtService.generateToken(userDetails);

        // RETURN LOGIN RESPONSE
        return new AuthResponse(

                userDetails.getId(),

                userDetails.getName(),

                userDetails.getUsername(),

                token,

                "Login successful"
        );
    }

    // NORMALIZE EMAIL
    private String normalizeEmail(String email) {

        if (email == null) {

            throw new IllegalArgumentException(
                    "Email is required"
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }
}