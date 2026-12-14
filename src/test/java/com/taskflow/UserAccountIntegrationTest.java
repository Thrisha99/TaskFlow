package com.taskflow;

import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.taskflow.entity.User;
import com.taskflow.repository.UserRepository;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

import org.springframework.http.MediaType;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import org.testcontainers.containers.MySQLContainer;

import static org.assertj.core.api.Assertions.assertThat;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "jwt.expiration=900000"
})
@AutoConfigureMockMvc
class UserAccountIntegrationTest {

    // ========================================
    // TEST DATABASE
    // ========================================

    private static final MySQLContainer<?> MYSQL_CONTAINER =
            new MySQLContainer<>("mysql:8.0.45")
                    .withDatabaseName("taskflow")
                    .withUsername("testuser")
                    .withPassword("testpassword");

    static {

        MYSQL_CONTAINER.start();
    }

    @DynamicPropertySource
    static void configureDatabase(
            DynamicPropertyRegistry registry
    ) {

        registry.add(
                "spring.datasource.url",
                MYSQL_CONTAINER::getJdbcUrl
        );

        registry.add(
                "spring.datasource.username",
                MYSQL_CONTAINER::getUsername
        );

        registry.add(
                "spring.datasource.password",
                MYSQL_CONTAINER::getPassword
        );
    }

    // ========================================
    // DEPENDENCIES
    // ========================================

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // ========================================
    // TEST CONSTANTS
    // ========================================

    private static final String LOGIN_URL =
            "/api/auth/login";

    private static final String REGISTER_URL =
            "/api/auth/register";

    private static final String PROFILE_URL =
            "/api/users/me";

    private static final String PASSWORD_URL =
            "/api/users/me/password";

    private static final String TASKS_URL =
            "/api/tasks";

    private static final String OLD_PASSWORD =
            "OldPassword@123";

    private static final String NEW_PASSWORD =
            "NewPassword@456";

    // ========================================
    // TEST USER RECORD
    // ========================================

    private record TestUser(
            Long id,
            String email,
            String token
    ) {
    }

    // ========================================
    // HELPER: REGISTER AND LOGIN
    // ========================================

    private TestUser createTestUser(
            String name
    ) throws Exception {

        String email =
                UUID.randomUUID() + "@example.com";

        String requestBody = """
                {
                    "name": "%s",
                    "email": "%s",
                    "password": "%s"
                }
                """.formatted(
                name,
                email,
                OLD_PASSWORD
        );

        mockMvc.perform(

                post(REGISTER_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(requestBody)

        ).andExpect(
                status().isCreated()
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow();

        String token = loginAndGetToken(
                email,
                OLD_PASSWORD
        );

        return new TestUser(
                user.getId(),
                email,
                token
        );
    }

    // ========================================
    // HELPER: LOGIN AND GET JWT
    // ========================================

    private String loginAndGetToken(
            String email,
            String password
    ) throws Exception {

        MvcResult result = mockMvc.perform(

                post(LOGIN_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                loginBody(email, password)
                        )

        ).andExpect(
                status().isOk()
        ).andExpect(
                jsonPath("$.success").value(true)
        ).andReturn();

        String responseBody =
                result.getResponse().getContentAsString();

        String token = JsonPath.read(
                responseBody,
                "$.data.token"
        );

        assertThat(token).isNotBlank();

        return token;
    }

    // ========================================
    // HELPER: JSON REQUEST BODIES
    // ========================================

    private String loginBody(
            String email,
            String password
    ) {

        return """
                {
                    "email": "%s",
                    "password": "%s"
                }
                """.formatted(email, password);
    }

    private String passwordBody(
            String currentPassword,
            String newPassword
    ) {

        return """
                {
                    "currentPassword": "%s",
                    "newPassword": "%s"
                }
                """.formatted(
                currentPassword,
                newPassword
        );
    }

    private String bearer(String token) {

        return "Bearer " + token;
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow();
    }

    // ========================================
    // TEST 1: GET AUTHENTICATED USER PROFILE
    // ========================================

    @Test
    void shouldRetrieveAuthenticatedUserProfile()
            throws Exception {

        TestUser user =
                createTestUser("Profile Test User");

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.success").value(true)
        )

        .andExpect(
                jsonPath("$.data.name")
                        .value("Profile Test User")
        )

        .andExpect(
                jsonPath("$.data.email")
                        .value(user.email())
        )

        .andExpect(
                jsonPath("$.data.role").value("USER")
        )

        .andExpect(
                jsonPath("$.data.enabled").value(true)
        )

        .andExpect(
                jsonPath("$.data.password").doesNotExist()
        )

        .andExpect(
                jsonPath("$.data.passwordHash").doesNotExist()
        );
    }

    // ========================================
    // TEST 2: UPDATE PROFILE AND VERIFY DATABASE
    // ========================================

    @Test
    void shouldUpdateProfileAndPersistChanges()
            throws Exception {

        TestUser user =
                createTestUser("Original Name");

        long originalVersion =
                findUser(user.email()).getTokenVersion();

        mockMvc.perform(

                put(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content("""
                                {
                                    "name": "  Updated Name  "
                                }
                                """)

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.data.name")
                        .value("Updated Name")
        );

        User updatedUser =
                findUser(user.email());

        assertThat(updatedUser.getName())
                .isEqualTo("Updated Name");

        assertThat(updatedUser.getEmail())
                .isEqualTo(user.email());

        assertThat(updatedUser.getTokenVersion())
                .isEqualTo(originalVersion);

        // NAME UPDATE MUST NOT INVALIDATE JWT

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.data.name")
                        .value("Updated Name")
        );
    }

    // ========================================
    // TEST 3: INVALID PROFILE INPUTS
    // ========================================

    @Test
    void shouldRejectInvalidProfileNames()
            throws Exception {

        TestUser user =
                createTestUser("Valid Name");

        String[] invalidBodies = {

                """
                {"name": ""}
                """,

                """
                {"name": "    "}
                """,

                """
                {"name": null}
                """,

                """
                {}
                """,

                """
                {"name": "%s"}
                """.formatted("A".repeat(101))
        };

        for (String body : invalidBodies) {

            mockMvc.perform(

                    put(PROFILE_URL)

                            .header(
                                    "Authorization",
                                    bearer(user.token())
                            )

                            .contentType(
                                    MediaType.APPLICATION_JSON
                            )

                            .content(body)

            ).andExpect(
                    status().isBadRequest()
            );
        }

        assertThat(
                findUser(user.email()).getName()
        ).isEqualTo("Valid Name");
    }

    // ========================================
    // TEST 4: UNAUTHORIZED ACCESS
    // ========================================

    @Test
    void shouldRejectRequestsWithoutAuthentication()
            throws Exception {

        mockMvc.perform(

                get(PROFILE_URL)

        ).andExpect(
                status().isUnauthorized()
        );

        mockMvc.perform(

                put(PROFILE_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content("""
                                {"name": "Unauthorized"}
                                """)

        ).andExpect(
                status().isUnauthorized()
        );

        mockMvc.perform(

                put(PASSWORD_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                passwordBody(
                                        OLD_PASSWORD,
                                        NEW_PASSWORD
                                )
                        )

        ).andExpect(
                status().isUnauthorized()
        );
    }

    // ========================================
    // TEST 5: MULTI-USER PROFILE ISOLATION
    // ========================================

    @Test
    void shouldKeepUserProfilesIsolated()
            throws Exception {

        TestUser userA =
                createTestUser("User A");

        TestUser userB =
                createTestUser("User B");

        mockMvc.perform(

                put(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(userA.token())
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content("""
                                {"name": "Updated User A"}
                                """)

        ).andExpect(
                status().isOk()
        );

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(userB.token())
                        )

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.data.name").value("User B")
        )

        .andExpect(
                jsonPath("$.data.email").value(userB.email())
        );

        assertThat(
                findUser(userA.email()).getName()
        ).isEqualTo("Updated User A");

        assertThat(
                findUser(userB.email()).getName()
        ).isEqualTo("User B");
    }

    // ========================================
    // TEST 6: PASSWORD CHANGE AND JWT REVOCATION
    // ========================================

    @Test
    void shouldChangePasswordAndInvalidateOldTokens()
            throws Exception {

        TestUser user =
                createTestUser("Password Test User");

        TestUser otherUser =
                createTestUser("Another User");

        String secondToken = loginAndGetToken(
                user.email(),
                OLD_PASSWORD
        );

        User originalUser =
                findUser(user.email());

        long originalVersion =
                originalUser.getTokenVersion();

        String originalHash =
                originalUser.getPassword();

        // VERIFY ORIGINAL SESSION

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

        ).andExpect(
                status().isOk()
        );

        // CHANGE PASSWORD

        mockMvc.perform(

                put(PASSWORD_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                passwordBody(
                                        OLD_PASSWORD,
                                        NEW_PASSWORD
                                )
                        )

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.success").value(true)
        )

        .andExpect(
                jsonPath("$.data.passwordChanged")
                        .value(true)
        );

        // VERIFY DATABASE STATE

        User updatedUser =
                findUser(user.email());

        assertThat(updatedUser.getTokenVersion())
                .isEqualTo(originalVersion + 1);

        assertThat(updatedUser.getPassword())
                .isNotEqualTo(originalHash);

        assertThat(updatedUser.getPassword())
                .isNotEqualTo(NEW_PASSWORD);

        assertThat(
                passwordEncoder.matches(
                        NEW_PASSWORD,
                        updatedUser.getPassword()
                )
        ).isTrue();

        // BOTH OLD TOKENS MUST BE REJECTED

        for (String token : new String[]{
                user.token(),
                secondToken
        }) {

            mockMvc.perform(

                    get(PROFILE_URL)

                            .header(
                                    "Authorization",
                                    bearer(token)
                            )

            ).andExpect(
                    status().isUnauthorized()
            );

            mockMvc.perform(

                    get(TASKS_URL)

                            .header(
                                    "Authorization",
                                    bearer(token)
                            )

            ).andExpect(
                    status().isUnauthorized()
            );
        }

        // OLD PASSWORD MUST FAIL

        mockMvc.perform(

                post(LOGIN_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                loginBody(
                                        user.email(),
                                        OLD_PASSWORD
                                )
                        )

        ).andExpect(
                status().isUnauthorized()
        );

        // NEW PASSWORD MUST SUCCEED

        String newToken = loginAndGetToken(
                user.email(),
                NEW_PASSWORD
        );

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(newToken)
                        )

        ).andExpect(
                status().isOk()
        );

        mockMvc.perform(

                get(TASKS_URL)

                        .header(
                                "Authorization",
                                bearer(newToken)
                        )

        ).andExpect(
                status().isOk()
        );

        // OTHER USER'S SESSION MUST REMAIN VALID

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(otherUser.token())
                        )

        ).andExpect(
                status().isOk()
        );
    }

    // ========================================
    // TEST 7: INCORRECT CURRENT PASSWORD
    // ========================================

    @Test
    void shouldRejectIncorrectCurrentPassword()
            throws Exception {

        TestUser user =
                createTestUser("Incorrect Password Test");

        User originalUser =
                findUser(user.email());

        long originalVersion =
                originalUser.getTokenVersion();

        String originalHash =
                originalUser.getPassword();

        mockMvc.perform(

                put(PASSWORD_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                passwordBody(
                                        "WrongPassword@123",
                                        NEW_PASSWORD
                                )
                        )

        )

        .andExpect(status().isBadRequest())

        .andExpect(
                jsonPath("$.success").value(false)
        )

        .andExpect(
                jsonPath("$.message")
                        .value("Current password is incorrect")
        );

        User unchangedUser =
                findUser(user.email());

        assertThat(unchangedUser.getTokenVersion())
                .isEqualTo(originalVersion);

        assertThat(unchangedUser.getPassword())
                .isEqualTo(originalHash);

        // FAILED CHANGE MUST NOT LOG USER OUT

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

        ).andExpect(
                status().isOk()
        );
    }

    // ========================================
    // TEST 8: REJECT INVALID NEW PASSWORDS
    // ========================================

    @Test
    void shouldRejectInvalidNewPasswords()
            throws Exception {

        TestUser user =
                createTestUser("Password Validation Test");

        User originalUser =
                findUser(user.email());

        long originalVersion =
                originalUser.getTokenVersion();

        String originalHash =
                originalUser.getPassword();

        String[] invalidPasswords = {

                "",

                "       ",

                "abc",

                OLD_PASSWORD,

                "A".repeat(73)
        };

        for (String newPassword : invalidPasswords) {

            mockMvc.perform(

                    put(PASSWORD_URL)

                            .header(
                                    "Authorization",
                                    bearer(user.token())
                            )

                            .contentType(
                                    MediaType.APPLICATION_JSON
                            )

                            .content(
                                    passwordBody(
                                            OLD_PASSWORD,
                                            newPassword
                                    )
                            )

            ).andExpect(
                    status().isBadRequest()
            );
        }

        User unchangedUser =
                findUser(user.email());

        assertThat(unchangedUser.getTokenVersion())
                .isEqualTo(originalVersion);

        assertThat(unchangedUser.getPassword())
                .isEqualTo(originalHash);
    }

    // ========================================
    // TEST 9: BCRYPT UTF-8 BYTE LIMIT
    // ========================================

    @Test
    void shouldRejectPasswordExceeding72Utf8Bytes()
            throws Exception {

        TestUser user =
                createTestUser("Unicode Password Test");

        long originalVersion =
                findUser(user.email()).getTokenVersion();

        // 37 CHARACTERS BUT 74 UTF-8 BYTES

        String unicodePassword =
                "\u00E9".repeat(37);

        mockMvc.perform(

                put(PASSWORD_URL)

                        .header(
                                "Authorization",
                                bearer(user.token())
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                passwordBody(
                                        OLD_PASSWORD,
                                        unicodePassword
                                )
                        )

        ).andExpect(
                status().isBadRequest()
        );

        assertThat(
                findUser(user.email()).getTokenVersion()
        ).isEqualTo(originalVersion);
    }

    // ========================================
    // TEST 10: DISABLED ACCOUNT
    // ========================================

    @Test
    void shouldRejectDisabledAccount()
            throws Exception {

        TestUser testUser =
                createTestUser("Disabled Account Test");

        User user =
                findUser(testUser.email());

        // DISABLE ACCOUNT DIRECTLY IN TEST DATABASE

        user.setEnabled(false);

        userRepository.saveAndFlush(user);

        // EXISTING JWT MUST BE REJECTED

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(testUser.token())
                        )

        ).andExpect(
                status().isUnauthorized()
        );

        mockMvc.perform(

                get(TASKS_URL)

                        .header(
                                "Authorization",
                                bearer(testUser.token())
                        )

        ).andExpect(
                status().isUnauthorized()
        );

        // DISABLED ACCOUNT MUST NOT LOG IN

        mockMvc.perform(

                post(LOGIN_URL)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(
                                loginBody(
                                        testUser.email(),
                                        OLD_PASSWORD
                                )
                        )

        ).andExpect(
                status().isUnauthorized()
        );
    }

    // ========================================
    // TEST 11: MOBILE REGISTRATION
    // ========================================

    @Test
    void shouldIssueValidJwtForMobileRegistration()
            throws Exception {

        String email =
                UUID.randomUUID() + "@example.com";

        MvcResult result = mockMvc.perform(

                post("/api/auth/register/mobile")

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content("""
                                {
                                    "name": "Mobile User",
                                    "email": "%s",
                                    "password": "%s"
                                }
                                """.formatted(
                                email,
                                OLD_PASSWORD
                        ))

        )

        .andExpect(status().isCreated())

        .andExpect(
                jsonPath("$.success").value(true)
        )

        .andReturn();

        String responseBody =
                result.getResponse().getContentAsString();

        String token = JsonPath.read(
                responseBody,
                "$.data.token"
        );

        assertThat(token).isNotBlank();

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer(token)
                        )

        )

        .andExpect(status().isOk())

        .andExpect(
                jsonPath("$.data.email").value(email)
        );

        assertThat(
                findUser(email).getTokenVersion()
        ).isZero();
    }

    // ========================================
    // TEST 12: INVALID JWT
    // ========================================

    @Test
    void shouldRejectInvalidJwt()
            throws Exception {

        mockMvc.perform(

                get(PROFILE_URL)

                        .header(
                                "Authorization",
                                bearer("invalid-test-token")
                        )

        ).andExpect(
                status().isUnauthorized()
        );

        mockMvc.perform(

                get(TASKS_URL)

                        .header(
                                "Authorization",
                                bearer("invalid-test-token")
                        )

        ).andExpect(
                status().isUnauthorized()
        );
    }
}