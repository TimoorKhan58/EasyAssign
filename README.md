# EasyAssign | Team task board and workload dashboard

EasyAssign helps a manager spot who has work due and open the relevant tasks from the same dashboard. Staff can update progress and keep the discussion attached to each task.

## Try the workflow locally

After setup, use separate browser sessions for the administrator and a staff member.

1. As the administrator, assign two tasks to one staff member with different deadlines and priorities.
2. Open that person’s filtered board from the workload dashboard. Check that both tasks appear.
3. As the staff member, move one task to another column and add a comment explaining the change.
4. Refresh the administrator’s board and check the new status and comment. Switch to cards and filter by priority to isolate the urgent item.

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

2. **Start the frontend in a second terminal from the repository root.**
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
