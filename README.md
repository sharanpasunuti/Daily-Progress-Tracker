# Daily Progress Tracker

A full-stack productivity application to organize tasks, plan daily activities, track focused work sessions, and prioritize tasks based on urgency.

## Features

- User registration and login with bcrypt password hashing and JWT authentication.
- User-specific task creation, editing, deletion and status tracking.
- Task filters for Pending, In Progress and Completed tasks.
- Daily planner with schedule creation, editing, deletion and overlapping-time validation.
- Focus timer with Start, Pause, Resume and Stop controls.
- Focus session recovery after refreshing the browser.
- Dashboard analytics for task counts, completion rate and total focus time.
- Smart task prioritization based on selected priority, deadline urgency, overdue status and in-progress status.

## Technology

- Frontend: HTML, CSS and Vanilla JavaScript
- Backend: Node.js and Express
- Database: MongoDB with Mongoose
- Authentication: JSON Web Tokens and bcryptjs

## Project structure

```text
Daily-Progress-Tracker/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── css/
│   ├── js/
│   ├── dashboard.html
│   ├── login.html
│   ├── register.html
│   ├── tasks.html
│   ├── planner.html
│   └── timer.html
└── README.md
```

## Requirements

- Node.js (LTS recommended)
- npm
- MongoDB Community Server running locally, or a MongoDB connection URI

## Setup

1. Clone the repository:

   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   cd Daily-Progress-Tracker/backend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a private environment file by copying `.env.example` to `.env`.

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Update `backend/.env` with your MongoDB URI and a long, random JWT secret. Never commit `.env`.

5. Start the backend:

   ```bash
   npm run dev
   ```

6. Open the application:

   ```text
   http://localhost:5000
   ```

The Express server serves the frontend and API from the same origin, so do not use Live Server on port 5500 for this project.

## API endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get current authenticated user |

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks` | Get current user's tasks |
| GET | `/api/tasks/prioritized` | Get tasks ranked by priority score |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Daily planner

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/planner` | Create schedule |
| GET | `/api/planner?date=YYYY-MM-DD` | Get schedules for a date |
| PUT | `/api/planner/:id` | Update schedule |
| DELETE | `/api/planner/:id` | Delete schedule |

### Focus timer

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/focus/start` | Start a focus session |
| GET | `/api/focus` | Get recent focus sessions |
| GET | `/api/focus/summary` | Get total focus time |
| PATCH | `/api/focus/:id/pause` | Pause session |
| PATCH | `/api/focus/:id/resume` | Resume session |
| PATCH | `/api/focus/:id/stop` | Stop session |

Protected endpoints require:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Smart prioritization logic

Tasks are ranked using a simple explainable score:

- High priority: +30
- Medium priority: +20
- Low priority: +10
- Overdue: +50 plus an additional overdue-days component (capped at 10 days)
- Due today: +40
- Due tomorrow: +35
- Due within 2–3 days: +25
- Due within 4–7 days: +15
- Due after 7 days: +5
- In Progress: +5

Completed tasks are excluded from recommendations. The dashboard shows the five highest-scoring active tasks and the reasons contributing to each score.

## Before publishing

- Keep `.env` private.
- Do not commit `node_modules`.
- Replace the example JWT secret with a private random value.
- Test registration, login, task operations, planner conflict handling, timer controls and dashboard links locally.
