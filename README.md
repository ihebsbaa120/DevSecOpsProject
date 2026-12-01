# TaskFlow — DevSecOps CI/CD project

TaskFlow is a task manager (Spring Boot REST API + web page + PostgreSQL) used to build a
secure CI/CD pipeline: secret scanning, Dockerfile/IaC checks, tests and coverage, SAST,
image scanning, SBOM, DAST, image signing and monitoring with Prometheus and Grafana.

## Project structure

```
.github/workflows/ci.yml        the whole CI/CD pipeline (one job: build-and-deploy)
dockerfile                      how the Docker image is built
pom.xml                         Maven project (dependencies, JaCoCo)
src/main/java/...               the application
src/main/resources/             application.properties + web page (static/)
src/test/java/...               13 unit tests
monitoring/                     docker-compose.yml, prometheus.yml, alert rules, Grafana
.checkov.yml, .zap/rules.tsv    scanner settings
docs/                           project report (PDF)
```

## Run it

Requirements: Docker Desktop.

```powershell
cd monitoring
copy .env.example .env          # then edit .env and choose your passwords
docker compose up -d --build
```

| Service | URL |
|---|---|
| TaskFlow | http://localhost:8080 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin / password from `.env`) → Dashboards → TaskFlow |

Run only the tests: `mvn verify`

## GitHub secrets for the pipeline

| Secret | Value |
|---|---|
| `SONAR_TOKEN` | SonarCloud → My Account → Security → Generate token |
| `SONAR_ORGANIZATION` | SonarCloud organization key |
| `SONAR_PROJECT_KEY` | SonarCloud project key |
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token |

In SonarCloud, turn off **Automatic Analysis** (Administration → Analysis Method).
