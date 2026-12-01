# ---------- Stage 1: build the jar ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
# Download dependencies first so this layer is cached between builds
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

# ---------- Stage 2: small runtime image ----------
# JRE only (no compiler, no Maven) on Alpine -> smaller image, fewer CVEs for Trivy
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Install the latest security patches of the Alpine packages
# (the base image can be a few days behind, e.g. an OpenSSL fix found by Trivy)
RUN apk upgrade --no-cache

# Run as a dedicated non-root user (fixes Sonar rule docker:S6471 from Lab 3)
# Numeric UID/GID so Kubernetes/hosts can verify it is not root (Hadolint DL3066)
RUN addgroup -S -g 10001 taskflow && adduser -S -u 10001 -G taskflow -H -s /sbin/nologin taskflow
COPY --from=build --chown=10001:10001 /build/target/taskflow.jar app.jar
USER 10001:10001

EXPOSE 8080
# Docker marks the container unhealthy if the app stops answering
HEALTHCHECK --interval=15s --timeout=3s --start-period=40s --retries=3 \
  CMD ["wget", "-q", "--spider", "http://localhost:8080/actuator/health/liveness"]

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
