package com.taskflow;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;

@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "jwt.expiration=900000"
})
class TaskflowBackendApplicationTests {

    private static final MySQLContainer<?> MYSQL_CONTAINER =
            new MySQLContainer<>("mysql:8.0.45")
                    .withDatabaseName("taskflow_context_test")
                    .withUsername("testuser")
                    .withPassword("testpassword");

    static {
        MYSQL_CONTAINER.start();
    }

    @DynamicPropertySource
    static void configureDatabase(
            DynamicPropertyRegistry registry) {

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

    @Test
    void contextLoads() {
    }
}