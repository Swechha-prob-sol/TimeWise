# TimeWise — Smart Goal Planner, Countdown Calendar & Productivity Assistant

**Phase 1 (foundation):** architecture, PostgreSQL schema, auth, responsive layouts, light/dark mode,
working dashboard on real data, and the reusable `DigitalCountdown` component.

## Stack
- **Frontend:** React 18 (Vite), JavaScript, Tailwind CSS, React Router, Recharts, FullCalendar
- **Backend:** Node.js + Express (layered: routes → controllers → services → models), Zod validation
- **Database:** PostgreSQL 13+ (`server/db/schema.sql`, applied automatically on start)
- **Auth:** bcrypt password hashing, JWT in an httpOnly SameSite cookie, revocable via `token_version`

## Setup
Requirements: Node 20+, PostgreSQL 13+.

```bash
# 1. Database (either use your own Postgres, or: docker compose up -d)
createdb timewise

# 2. Configure the server
cp server/.env.example server/.env      # then edit DATABASE_URL and set a long random JWT_SECRET

# 3. Install
npm run install:all

# 4. Run (two terminals)
npm run dev:server     # API on http://localhost:4000 (creates tables on first start)
npm run dev:client     # App on http://localhost:5173 (proxies /api to the server)
```

Open http://localhost:5173 and create an account.

**Production-style single server:** `npm run build && npm start` — Express serves the built app and the API
on one port. Set `COOKIE_SECURE=true` behind HTTPS.

## Project layout
```
server/src/  config/ db/ middleware/ routes/ controllers/ services/ models/ validators/ utils/
server/db/schema.sql
client/src/  components/{ui,layout,dashboard} pages/ context/ hooks/ services/ utils/
```

## Timezones & countdowns
Deadlines are stored as UTC instants (`timestamptz`). The user's IANA timezone decides how days, streaks and
times are shown. `DigitalCountdown` never decrements a stored number: every clock derives its value from the
deadline and one shared 1-second ticker (`hooks/useNow.js`), so it stays accurate after refresh or sleep and
updates instantly when a deadline changes.

## Implemented in Phase 1
Auth, categories (8 defaults seeded per user), goals/tasks/notes/notifications APIs, dashboard summary,
productivity records + streak calculation, recurring-task spawning, Quick Add (task/goal), settings
(name, timezone, theme), phone/tablet/desktop layouts. Calendar, Goals, Tasks, Countdown Wall, Upcoming,
Roadmap, Notes and Analytics pages are navigable placeholders for later phases (their database tables and
core endpoints already exist).
