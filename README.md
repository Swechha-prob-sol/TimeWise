# TimeWise — Smart Goal Planner, Countdown Calendar & Productivity Assistant

TimeWise is a full-stack personal productivity command centre built to manage daily tasks, short-term & long-term goals, deadlines, milestones, reminders, and habit consistency.

---

## 🚀 Key Features

### 1. 📅 Interactive Full Calendar
- **Views:** Monthly (`dayGridMonth`), Weekly (`timeGridWeek`), and Daily (`timeGridDay`) calendar views with date navigation and "Today" quick-jump.
- **Unified Timeline:** Automatically aggregates events, goals (deadlines), daily tasks (due times), and milestones in one cohesive feed.
- **Color Coded:** Visual category colors applied to all calendar items.
- **Direct Scheduling:** Click any date cell to view the day's agenda or quick-add tasks and events directly on that date.
- **Drag & Drop Rescheduling:** Drag tasks, goals, or events across dates to reschedule them; changes persist immediately to PostgreSQL.
- **Multi-Filter Toolbar:** Filter calendar items by category, priority (Low, Medium, High, Critical), or item type.

### 2. 🎯 Goals & Target Management
- **Short-Term & Long-Term Goals:** Set titles, descriptions, target deadlines, categories, priorities, and rich personal notes.
- **Independent Digital Watch Countdowns:** Every goal features an independent digital watch countdown clock.
- **Goal Actions:** Create, edit, delete, duplicate (with milestones cloned), pause/resume, and mark completed.
- **Progress Tracking:** Automatic progress calculation derived from completed milestones, or manual override percentage slider.
- **Filtering & Search:** Real-time search, category filter, priority filter, and status tabs (All, Active, Paused, Completed, Overdue).
- **Views:** Toggle between modern Card Grid and compact Table/List views.

### 3. ✓ Daily Task Manager
- **Daily To-Dos:** Add tasks with exact due times, priorities, categories, and descriptions.
- **Recurrence Engine:** Support for daily, weekly, monthly, and custom recurring schedules.
- **Status Segregation:** Separate status tracking for Pending, In Progress, Completed, and Overdue.
- **One-Click Completion:** Check off tasks to record progress and fuel your daily productivity streak.

### 4. ⏱️ Digital Watch Countdown System (`DigitalCountdown`)
- **Realistic LED / Seven-Segment Display:** Styled like a modern digital wristwatch with glowing numbers (cyan for normal, amber for approaching, orange/pulse for urgent, red for overdue, emerald for completed).
- **Sub-Second Precision:** Updates every second from a synchronized ticker (`useNow`); never decrements an arbitrary counter.
- **Timezone-Aware:** Stored as UTC `timestamptz` and formatted according to the user's local IANA timezone.
- **Universal Reusability:** The identical component powers the Dashboard, Countdown Wall, Upcoming Deadlines, Milestone Roadmap, Calendar details, and Goal detail modals.

### 5. 🧱 Digital Countdown Wall
- **Target Projection:** Dedicated card wall showcasing all active and upcoming goals.
- **Sort & Prioritize:** Sort by nearest deadline, highest priority, lowest progress, or urgency.
- **Urgency Highlights:** Goals with deadlines within 24 hours glow with pulsing amber/orange warnings.

### 6. 🚩 Milestone Roadmap
- **Stepping-Stone Decomposition:** Break complex goals into sequential milestones (e.g. Dataset Collection → Exploration → Training → Evaluation → Deployment).
- **Per-Milestone Digital Clocks:** Every milestone has its own independent digital watch countdown.
- **Auto-Sync:** Checking off a milestone automatically updates the parent goal's progress bar.
- **Overdue Milestone Detection:** Flag and isolate overdue milestones across all projects.

### 7. 📝 Notes & Quick Reminders
- **Idea Capture:** Write ideas, meeting notes, and quick reminders.
- **Goal Linkage:** Link any note directly to an existing goal.
- **1-Click Conversion:** Convert any note into an active Task or Goal with a single click.
- **Pin & Search:** Pin critical notes to the top and perform instant full-text search.

### 8. 🏷️ Categories & Color System
- **Default Categories:** Academics, Projects, Coding & DSA, Career & Placements, Personal Goals, Health & Fitness, Important Events, and Other.
- **Custom Categories:** Add, edit, recolor, and delete custom categories in Settings.
- **Visual Consistency:** Category colors sync across calendar events, goal badges, tasks, and countdown cards.

### 9. ⏳ Upcoming Deadlines
- **Chronological Buckets:** Automatically categorizes upcoming targets into Due Today, Due Tomorrow, Due This Week, Due Next Week, Due This Month, and Overdue.
- **Individual Digital Countdowns:** Every row includes an active digital watch clock.

### 10. 📊 Productivity Analytics & Daily Accountability
- **Daily Accountability Engine:** Calculates planned, completed, pending, and overdue tasks at the end of each day and stores immutable audit logs in PostgreSQL.
- **Productivity Streaks:** Current streak, longest streak, and milestone badge tiers (3d, 7d, 15d, 30d).
- **180-Day Activity Heatmap:** GitHub-style contribution matrix showing daily task velocity.
- **Visual Charts:** Recharts weekly velocity bar charts, category breakdown pie charts, and on-time completion gauges.

### 11. 🔔 Smart Reminders & In-App Notification Center
- **In-App Notification Center:** Unread count badge, notification history, mark as read, mark all read, and snooze (15 mins).
- **Synthesized Audio Chimes:** Built-in Web Audio API dual-harmonic chime alert (no external audio files required).
- **Browser Push Permission:** Built-in browser notification permission toggle.
- **Background Dispatcher:** Node.js background scheduler runs every 30 seconds to dispatch pending reminders and detect overdue targets.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, FullCalendar, Recharts, Lucide Icons |
| **Backend** | Node.js, Express, Zod, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors |
| **Database** | PostgreSQL 13+ (connection pooling via `pg`, UTC timestamps, relational integrity) |
| **Audio / Notifications** | Web Audio API (synthesized chime), Browser Notifications API |

---

## 📁 Project Architecture

```
TimeWise/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── components/         # DigitalCountdown, QuickAddModal, NotificationModal, layout, dashboard, ui
│   │   ├── context/            # AuthContext, ThemeContext, QuickAddContext, NotificationContext
│   │   ├── hooks/              # useNow, useAsync
│   │   ├── pages/              # Dashboard, Calendar, Goals, Tasks, CountdownWall, Upcoming, Roadmap, Notes, Analytics, Settings, Auth
│   │   ├── services/           # api.js (centralized fetch wrapper with credentials)
│   │   └── utils/              # sound.js, time.js
│   ├── index.html
│   └── tailwind.config.js
├── server/                     # Node.js + Express Backend
│   ├── db/
│   │   └── schema.sql          # PostgreSQL DDL schema & indexes
│   ├── src/
│   │   ├── config/             # Environment variable parsing
│   │   ├── controllers/        # auth, goal, task, milestone, calendar, reminder, misc
│   │   ├── db/                 # pool.js, migrate.js, setup.js
│   │   ├── middleware/         # auth (JWT cookie), validate (Zod), errorHandler
│   │   ├── models/             # user, goal, task, milestone, event, reminder, note, notification, category
│   │   ├── routes/             # Central Express router
│   │   ├── services/           # authService, dashboardService, productivityService, reminderService, analyticsService
│   │   └── validators/         # Zod schemas for all mutations
│   ├── test-e2e.js             # End-to-end integration test suite
│   └── .env.example
├── docker-compose.yml          # Optional local PostgreSQL container
└── README.md
```

---

## ⚙️ Setup & Running Instructions

### Prerequisites
- **Node.js** v18+ or v20+
- **PostgreSQL** 13+ (running locally or via Docker)

### 1. Database Configuration
Ensure PostgreSQL is running. Create the `timewise` database:
```bash
createdb -U postgres timewise
```
*(Or use `docker compose up -d` to spin up a local PostgreSQL 16 container).*

### 2. Server Environment Setup
In the `server/` directory, create your `.env` file from the example:
```bash
# In server/
cp .env.example .env
```
Ensure `DATABASE_URL` matches your PostgreSQL connection:
```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgres://timewise:change-me@localhost:5432/timewise
JWT_SECRET=your-secure-random-secret-key-at-least-32-chars
CLIENT_ORIGIN=http://localhost:5173
COOKIE_SECURE=false
```

### 3. Run Migrations & Database Initialization
```bash
cd server
npm run migrate
```

### 4. Start the Application

#### Development Mode (Two Terminals):
```bash
# Terminal 1: Backend API (port 4000)
npm run dev:server

# Terminal 2: React Frontend (port 5173)
npm run dev:client
```
Open **`http://localhost:5173`** in your browser.

#### Production Single-Server Mode:
```bash
# Build the client bundle and serve both frontend & API on port 4000:
npm run build
npm start
```
Open **`http://localhost:4000`**.

### 5. Running the Automated Test Suite
```bash
cd server
node test-e2e.js
```
Runs end-to-end verification across registration, goal creation, milestone progress auto-calculation, daily tasks, calendar drag-and-drop, notes, reminder dispatching, and analytics telemetry.
