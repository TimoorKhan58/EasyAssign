# Task Assignment Application

EasyAssign is a task workspace for teams that assign work, track deadlines, and discuss tasks.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Lucide Icons, React Router
- **Backend**: Node.js, Express, Prisma ORM, PostgreSQL

## Setup & Run

### Prerequisites
- Node.js, npm, and a PostgreSQL database

### Steps

1. **Set up the backend.** Set `DATABASE_URL` and `JWT_SECRET` in `server/.env`. Set `EASYASSIGN_ADMIN_EMAIL` and `EASYASSIGN_ADMIN_PASSWORD` when creating the first administrator.
   ```bash
   cd server
   npm ci
   npm run db:push
   npx prisma db seed
   npm run start:simple
   ```

2. **Setup Frontend**
   ```bash
   cd client
   npm install
   npm run dev       # Runs on port 5173
   ```

3. **Sign in** with the administrator account and create staff accounts from the Staff page. The default API URL is `http://localhost:3000/api`.

## Features
- **Admin**: Create and edit tasks, assign staff, change deadlines and priorities, and open a filtered board from the workload dashboard.
- **Staff**: View assigned tasks, move them between board columns, and add comments.
- **Both**: Switch between cards and the board, search tasks, and combine filters.
