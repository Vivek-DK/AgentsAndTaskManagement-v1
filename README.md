# AgentTask Manager

A web app that shares a list of contacts equally between a team of agents. An admin uploads a spreadsheet, every row becomes a task, and each agent sees only the contacts assigned to them.

**[Live site](https://agents-and-task-management-v1.vercel.app)** | **[API](https://agentsandtaskmanagement-v1.onrender.com)**

![Home page with a working demo of how contacts are shared between agents](project_images/landing_page.png)

## Contents

- [Features](#features)
- [How tasks are shared](#how-tasks-are-shared)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Upload format](#upload-format)
- [API reference](#api-reference)
- [Security](#security)
- [Project structure](#project-structure)
- [License](#license)

## Features

**Admins**

- Upload contacts from a CSV or Excel file
- See problem rows with their row number and reason, then fix them or import only the valid rows
- Search tasks and filter them by status
- See how many open and completed tasks each agent has
- Add and remove agents and other admins

**Agents**

- See only their own tasks, with notes for each contact
- Call a contact by tapping the phone number
- Mark each task as To call, Called or Done

## How tasks are shared

| Event | What happens |
| --- | --- |
| A file is uploaded | Rows are split equally between agents. Any left over go to the agents with the fewest open tasks. |
| An agent joins | They receive a share of the tasks nobody has called yet. |
| An agent leaves | Their tasks go to the remaining agents and keep their status. |

When an agent joins or leaves, a contact marked Called or Done stays with its agent unless that agent is the one leaving.

The rules are in [`distributionService.ts`](backend/services/distributionService.ts) and [`rebalance.service.ts`](backend/services/rebalance.service.ts).

## Screenshots

### Admin: agents and their workload

![Admin page listing agents with their open and completed tasks](project_images/admin-dashboard.png)

### Agent: assigned tasks

![Agent page listing assigned contacts with a status for each one](project_images/Agent-dashboard.png)

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios |
| Backend | Node.js, Express 5, TypeScript, Joi, Multer |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens, bcrypt |
| Hosting | Vercel (frontend), Render (backend) |

## Getting started

You need Node.js 20.19+ or 22.12+ and a MongoDB database, either local or on MongoDB Atlas.

### 1. Clone the repository

```bash
git clone https://github.com/Vivek-DK/AgentsAndTaskManagement-v1.git
cd AgentsAndTaskManagement-v1
```

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env` and fill in your own values. `.env` is ignored by Git.

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/agenttask
JWT_SECRET=replace_with_a_long_random_string
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password
```

### 3. Start the backend

```bash
cd backend
npm install
npx ts-node seedAdmin.ts
npm run dev
```

`seedAdmin.ts` creates the first admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Run it once. It does nothing when `NODE_ENV` is `production`.

### 4. Start the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

The app opens at `http://localhost:5173` and sends API requests to `http://localhost:5000`.

If port 5000 is taken, which is common on macOS, set another `PORT` in `backend/.env` and start the frontend with the same port:

```bash
API_PROXY=http://localhost:5001 npm run dev
```

### Production

| Part | Build | Start or output | Settings |
| --- | --- | --- | --- |
| Backend | `npm install && npm run build` | `npm start` | The variables above, with `NODE_ENV=production` |
| Frontend | `npm run build` | `dist/` | `VITE_API_URL`, the backend address ending in `/api` |

Add the frontend address to the allowed origins in `backend/server.ts`.

## Upload format

Files can be `.csv`, `.xlsx` or `.xls`, up to 5 MB. The first row must contain these column names:

| Column | Required value | Example |
| --- | --- | --- |
| `FirstName` | Yes | Rahul |
| `Phone` | Yes, 10 digits. The `+91` country code is accepted. | 9876543210 |
| `Notes` | No, cells can be empty | Follow up on the product demo |

A row is reported instead of imported when:

- the name is missing, or the phone number is not valid
- the phone number already belongs to a task, or appears earlier in the file
- Excel has shortened the number, for example to `9.88E+09`, so its last digits are lost

Sample files are in [`test_files`](test_files).

## API reference

All routes start with `/api`. Every route except login needs an `Authorization: Bearer <token>` header.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/login` | Public | Log in as an admin or agent |
| GET | `/agents` | Admin | List agents |
| POST | `/agents` | Admin | Add an agent |
| DELETE | `/agents/:id` | Admin | Remove an agent and reassign their tasks |
| GET | `/agents/me` | Agent | Get the logged-in agent's profile |
| POST | `/upload` | Admin | Upload a file and share its tasks |
| GET | `/upload/tasks` | Admin | List all tasks |
| GET | `/tasks/agent/:agentId` | Admin | List one agent's tasks |
| GET | `/tasks/my-tasks` | Agent | List the logged-in agent's tasks |
| PATCH | `/tasks/:id/status` | Agent | Set a task to `pending`, `called` or `done` |
| DELETE | `/tasks/:id` | Admin | Delete a task |
| DELETE | `/tasks` | Admin | Delete all tasks |
| GET | `/admin` | Admin | List admins |
| GET | `/admin/me` | Admin | Get the logged-in admin's profile |
| POST | `/admin/create-admin` | Admin | Add an admin |
| POST | `/admin/delete` | Admin | Delete an admin |

## Security

- Passwords are hashed with bcrypt and never returned by the API
- Tokens expire after one day, and stop working as soon as an account is removed
- Every protected route checks the user's role on the server
- Request bodies are validated with Joi
- Requests are rate limited, with a stricter limit on login
- Helmet sets secure HTTP headers, and CORS allows only known origins

## Project structure

```text
backend/
  config/         Environment and database setup
  controllers/    Request handling
  middleware/     Authentication, roles, validation, file upload
  models/         Mongoose models
  routes/         API routes
  services/       Task sharing rules
  utils/          File parsing and error helpers
  validators/     Joi schemas
  seedAdmin.ts    Creates the first admin
  server.ts       Entry point

frontend/src/
  api/            API client
  components/     Shared interface components
  context/        Login, admin data and notifications
  layout/         Navigation and page layouts
  lib/            Helpers
  pages/          Home, login, admin and agent pages
  routes/         Route protection
  types/          Shared types

test_files/       Sample uploads
```

## License

Released under the [MIT License](LICENSE).

## Author

**Vivek D K**, Full Stack Developer

[GitHub](https://github.com/Vivek-DK) | [LinkedIn](https://linkedin.com/in/vivekdk1310) | [Email](mailto:vivek.dkrishnamurthy@gmail.com)
