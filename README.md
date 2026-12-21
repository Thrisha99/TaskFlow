# TaskFlow

A full-stack task management and productivity application built with
React, Java Spring Boot, MySQL and Docker.

TaskFlow helps users organize tasks, manage priorities, track progress
and improve personal productivity through an interactive dashboard.
## Live Demo

**[Launch TaskFlow](https://happy-ground-0cabc6200.4.azurestaticapps.net)**

Create an account to explore the application.

TaskFlow is deployed on Microsoft Azure using:

- Azure Static Web Apps — React frontend
- Azure Container Apps — Spring Boot REST API
- Azure Database for MySQL — persistent database
- GitHub Actions — automated testing, image publishing and frontend deployment
- GitHub Container Registry — Docker image storage

All production communication uses HTTPS or TLS.

Note: The first API request may take longer because the backend can scale to zero.

## Features

- User registration and authentication
- JWT-based authorization
- Personal task management
- Task creation, editing and deletion
- Search, filtering, sorting and pagination
- Interactive Kanban board with drag and drop
- Productivity dashboard and task analytics
- Profile and password management
- Light and dark themes
- Responsive user interface
- User-specific data isolation
- Session expiration and token revocation

  ## Application Screenshots

### Productivity Dashboard

![Dashboard](./docs/screenshots/dashboard.png)

### Login and Task Management

| Login | My Tasks |
|---|---|
| ![Login](./docs/screenshots/login.png) | ![Tasks](./docs/screenshots/tasks.png) |

### Kanban Board

![Kanban Board](./docs/screenshots/kanbanBoard.png)

### Task Status Management

| Pending | In Progress | Completed |
|---|---|---|
| ![Pending](./docs/screenshots/pending.png) | ![In Progress](./docs/screenshots/inProgress.png) | ![Completed](./docs/screenshots/completed.png) |

### Light Mode

![Light Mode](./docs/screenshots/LightMode.png)


## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, CSS |
| Backend | Java, Spring Boot, Spring Security |
| Database | MySQL 8.0 |
| Authentication | JWT, BCrypt |
| Database migrations | Flyway |
| Backend testing | JUnit, Testcontainers |
| Frontend testing | Vitest, React Testing Library |
| Deployment | Docker, Docker Compose, Nginx |
| Version control | Git, GitHub |

## System Architecture

### Cloud Deployment Architecture

```mermaid
flowchart TD
    U[User Browser] -->|HTTPS| F[Azure Static Web Apps - React]
    U -->|HTTPS REST API and JWT| B[Azure Container Apps - Spring Boot]
    B -->|JDBC and TLS| D[(Azure Database for MySQL)]

    G[GitHub Repository] --> CI[GitHub Actions]
    CI --> T[Automated Tests and Builds]
    T -->|Frontend Deployment| F
    T --> R[GitHub Container Registry]
    R -->|Manual Image Deployment| B
```

### Local Docker Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React and Nginx]
    B --> C[Spring Boot REST API]
    C --> D[(MySQL Database)]
    D --> E[Persistent Docker Volume]
```

### Cloud Security

- HTTPS communication between frontend and backend
- JWT authentication and BCrypt password hashing
- Restricted database firewall rules
- TLS certificate and hostname verification
- Separate application and database migration accounts
- Azure Container Apps secret references
- CORS restricted to the deployed frontend origin

### Deployment Strategy

- Automated testing and Docker image publishing using GitHub Actions
- Automatic frontend deployment to Azure Static Web Apps
- Backend deployment using versioned container images
- Scale-to-zero backend configuration to reduce idle resource consumption
- Azure Cost Management budget alerts for monitoring expenditure

## Project Structure

```text
TaskFlow/
├── src/
│   ├── main/
│   └── test/
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
├── deploy/
│   ├── mysql-init/
│   ├── compose.yaml
│   └── .env.example
├── pom.xml
├── Dockerfile
└── README.md
```

## Testing

The latest verified local testing results:

| Metric | Result |
|---|---|
| Backend tests | 69 passed |
| Backend failures | 0 |
| Frontend statement coverage | 81.19% |
| Frontend branch coverage | 78.06% |
| Frontend function coverage | 80.33% |
| Frontend line coverage | 82.44% |

### Backend tests

Run from the repository root with Docker Desktop running:

```powershell
.\mvnw.cmd clean test
```

### Frontend tests

Run from the frontend directory:

```powershell
npm ci
npm test
npm run test:coverage
```

## Getting Started

### Prerequisites

- Git
- Java 22 (tested local build version)
- Node.js 24 LTS and npm
- Docker Desktop
- Docker Compose

The backend Docker image uses Java 25 LTS.

### Clone the repository

```powershell
git clone -b Thrisha https://github.com/Thrisha99/TaskFlow.git
cd TaskFlow
```

### Build the backend image

```powershell
.\mvnw.cmd clean package "-DskipTests"
docker build -t taskflow-backend:1.0 .
```

### Build the frontend image

```powershell
cd frontend
npm ci
npm run build
docker build -t taskflow-frontend:1.0 .
cd ..
```

### Configure deployment secrets

For a fresh installation, run:

```powershell
cd deploy

function New-Secret {
    param([int]$Size = 32)

    $bytes = New-Object byte[] $Size
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()

    try {
        $rng.GetBytes($bytes)
        [Convert]::ToBase64String($bytes)
    }
    finally {
        $rng.Dispose()
    }
}

if (-not (Test-Path .env)) {
    @(
        "MYSQL_ROOT_PASSWORD=$(New-Secret)"
        "TASKFLOW_DB_PASSWORD=$(New-Secret)"
        "TASKFLOW_FLYWAY_PASSWORD=$(New-Secret)"
        "TASKFLOW_JWT_SECRET=$(New-Secret 64)"
    ) | Set-Content .env -Encoding ASCII
}
```

Never commit the generated .env file.
Retain the original secrets when reusing an existing database volume.

### Start the application

```powershell
docker compose config --quiet
docker compose up -d
docker compose ps -a
```

Open http://localhost:8081 after the backend finishes starting.

Register a new account to begin using TaskFlow.

### Stop the application

```powershell
docker compose down
```

Database records are preserved in a named Docker volume.

Do not use docker compose down -v unless you intentionally
want to delete the database volume.

## REST API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Authenticate user |
| GET | /api/tasks | Retrieve tasks |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/{id} | Update task |
| DELETE | /api/tasks/{id} | Delete task |
| GET | /api/tasks/statistics | Task analytics |
| GET | /api/users/me | View profile |
| PUT | /api/users/me | Update profile |
| PUT | /api/users/me/password | Change password |

Protected endpoints require a valid JWT.

## Security

- BCrypt password hashing
- JWT authentication and expiration
- Token version-based revocation
- User-specific task authorization
- Environment-based secret configuration
- Restricted database accounts
- Separate Docker networks
- Non-root backend container
- Input validation and exception handling

## Future Roadmap

- GitHub Actions CI/CD
- Cloud deployment and HTTPS
- Calendar integration
- Task reminders
- Recurring tasks
- Team collaboration
- Advanced productivity analytics

## Developer

**Thrisha**

Computer Science and Engineering student and aspiring
full-stack software developer.

GitHub: https://github.com/Thrisha99

## Project Status

Version 1.0 — Developed, tested, containerized and deployed on Microsoft Azure.

The application is publicly accessible through the live demo.

