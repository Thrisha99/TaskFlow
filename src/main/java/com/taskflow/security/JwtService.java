package com.taskflow.security;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long jwtExpiration;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long jwtExpiration) {

        this.signingKey = Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secret)
        );

        this.jwtExpiration = jwtExpiration;
    }

    // GENERATE JWT
    public String generateToken(
            CustomUserDetails userDetails
    ) {

        Date now = new Date();

        return Jwts.builder()

                .subject(userDetails.getUsername())

                .claim("userId", userDetails.getId())

                .claim(
                        "tokenVersion",
                        userDetails.getTokenVersion()
                )

                .issuedAt(now)

                .expiration(
                        new Date(
                                now.getTime() + jwtExpiration
                        )
                )

                .signWith(signingKey)

                .compact();
    }

    // EXTRACT EMAIL FROM JWT
    public String extractUsername(String token) {

        return extractAllClaims(token).getSubject();
    }

    // VALIDATE JWT
    public boolean isTokenValid(
            String token,
            CustomUserDetails userDetails
    ) {

        try {

            Claims claims = extractAllClaims(token);

            String username = claims.getSubject();

            Long userId = claims.get(
                    "userId",
                    Long.class
            );

            Long tokenVersion = claims.get(
                    "tokenVersion",
                    Long.class
            );

            Date expiration = claims.getExpiration();

            return username != null

                    && username.equals(
                            userDetails.getUsername()
                    )

                    && userId != null

                    && userId.equals(
                            userDetails.getId()
                    )

                    && tokenVersion != null

                    && tokenVersion.longValue()
                            == userDetails.getTokenVersion()

                    && expiration != null

                    && expiration.after(new Date())

                    && userDetails.isEnabled()

                    && userDetails.isAccountNonExpired()

                    && userDetails.isAccountNonLocked()

                    && userDetails.isCredentialsNonExpired();

        } catch (JwtException | IllegalArgumentException exception) {

            return false;
        }
    }

    // EXTRACT CLAIMS AFTER SIGNATURE VERIFICATION
    private Claims extractAllClaims(String token) {

        return Jwts.parser()

                .verifyWith(signingKey)

                .build()

                .parseSignedClaims(token)

                .getPayload();
    }
}