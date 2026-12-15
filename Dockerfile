
# BASE IMAGE - JAVA 25 LTS
FROM eclipse-temurin:25-jre-jammy

# WORKING DIRECTORY
WORKDIR /app

# CREATE NON-ROOT USER
RUN groupadd --system taskflow && \
    useradd --system --gid taskflow taskflow

# COPY EXECUTABLE JAR
COPY --chown=taskflow:taskflow \
    target/taskflow-backend-0.0.1-SNAPSHOT.jar \
    app.jar

# RUN AS RESTRICTED USER
USER taskflow

# APPLICATION PORT
EXPOSE 8080

# PRODUCTION PROFILE
ENV SPRING_PROFILES_ACTIVE=prod

# START APPLICATION
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
