# AGENTS.md — AI Coding Agent Guide for Intelli-Campus

Read this file first before modifying code. It documents the architecture, conventions, role-isolation invariants, and known gotchas in this repository.

---

## 1. Architecture Overview
- **Frontend**: React 18 + Vite (`src/`), served on `http://localhost:5173`. API base client is `src/shared/services/api.js` (attaches `Bearer <token>` from tab-isolated `src/shared/utils/authStorage.js`), and domain endpoints live in `src/shared/services/campusService.js`.
- **Backend**: Node.js ESM + Express (`backend/`), served on `http://localhost:5001/api`. Entrypoints: `backend/server.js` (connects MongoDB, starts `startEventCallScheduler` & `startClassReminderScheduler`, runs an iframe proxy on `:5005`) and `backend/app.js` (mounts `/api/*`).
- **Database**: MongoDB via Mongoose. Connection readiness is guarded by `requireDb` in `backend/app.js`.

---

## 2. Backend Modules (`backend/modules/`)
15 modules mounted in `backend/app.js`:
- `auth` (`/api/auth`): JWT login/register (`email`, `password`, `role` required at login).
- `admin` (`/api/admin`), `departments` (`/api/departments`), `analytics` (`/api/admin/analytics`).
- `teacher` (`/api/teacher`), `student` (`/api/student`): `teacherController.js` uses `buildTeacherStudentFilter` to include both `Course.enrolledStudents` and `departmentId` students.
- `events` (`/api/events`): Clash detection, CSV/PDF parsing (`parseDocument`), file attachments (`uploads/events/`), `targetAudience` (`student` | `teacher` | `both`), `callTarget` (`student` | `teacher` | `both` | `none`), and `dispatchEventAutomations` (`backend/utils/eventAutomation.js`).
- `timetables` (`/api/timetables`): Separate timetable uploads (`uploads/timetables/`) for `targetRole: 'student'` vs `'teacher'` in `.pdf`, `.xlsx`, `.xls`, `.csv`, `.jpg`, `.jpeg`, `.png`. Uses `pdf-parse` v2 (`PDFParse`) and `xlsx` (`parseScheduleFromBuffer`), extracts `dailySchedule` (filtering by faculty name when present in title/subtitle/filename), enforces 403 cross-role blocking on document download, and clears student/teacher views immediately on delete.
- `ai-calling` (`/api/ai-calling`): OmniDimension outbound calling (`createCampaign`, `getCampaigns`, `getCampaignDetails` -> `{ campaign, logs }`, `makeTestCall` defaulting to `Low` priority, `syncCallLogs`, and public `POST /webhook`). Sends top-level `custom_instructions` plus `call_context` to OmniDimension `/calls/dispatch`.
- `clubs` (`/api/clubs`), `assignments` (`/api/assignments`), `courses` (`/api/courses`), `attendance` (`/api/attendance`), `academics` (`/api/academics`), `notifications` (`/api/notifications`), `voice-agent` (`/api/voice`, `/api/voice-agent`).

---

## 3. Critical Conventions & Gotchas (Do Not Break)
1. **Auth Middleware Names**: `backend/middleware/auth.js` exports `authenticate`, `authorize(...roles)`, and `attachUser` (NOT `verifyToken` or `requireRole`).
2. **Active Admin Sidebar**: The active Admin sidebar navigation array is `adminNavItems` inside `src/modules/admin/layouts/AdminLayout.jsx`, NOT `AdminSidebar.jsx`. Also, `AdminLayout` renders `<Outlet />` — pages under `adminRoutes.jsx` must **not** wrap themselves in `<AdminLayout>`.
3. **Teacher Sidebar**: `TeacherLayout.jsx` uses `src/modules/teacher/components/TeacherSidebar.jsx` and wraps children directly.
4. **Campaign Details Field**: `GET /api/ai-calling/campaigns/:id` returns `{ campaign, logs }` (`logs`, not `calls`). `Campaign.purpose` is an enum in `backend/modules/ai-calling/models/Campaign.js` — keep UI dropdown options aligned with the schema enum.
5. **Admin vs Teacher Voice Recipients**: In `aiCallingController.js` (`createCampaign`), `admin` is allowed to target `['student', 'teacher']`, whereas `teacher` is restricted to `['student']` within their own `departmentId`.
6. **Timetable Role Isolation**: Never return `teacher` timetables to `student` users or `student` timetables to `teacher` users in `timetableController.js` (`getTimetables` & `downloadTimetableDocument`).
7. **Event Upload Separation**: In `src/shared/components/ScheduleDocumentUpload.jsx`, **Auto-Fill from CSV** only parses `.csv` to fill form metadata and must **not** set `file` (recipient attachment). **Upload File for Students & Teachers** sets `file` (and parses `scheduleTable` if Excel/CSV).
8. **Dark Mode, Branding & Route Persistence**: `tailwind.config.js` maps semantic colors (`surface`, `card`, `ink`, `muted`, `line`, `primary`) to CSS variables defined in `src/styles/globals.css` (`:root` with Nitte Navy `#0B2C5D` sidebar and `html.dark`). Theme state is applied via `src/shared/utils/theme.js` and initialized in `src/main.jsx`. `src/shared/utils/authStorage.js` isolates each browser tab's `ic_token`/`ic_user` in `sessionStorage` (with `localStorage` fallback for new tabs), and `api.js` + `GuestRoute.jsx` + `LoginPage.jsx` preserve `ic_last_route` across refresh/re-login.
9. **Student Mock Data**: Do not overwrite `src/modules/student/data/studentCoursesData.js` unless explicitly requested.

---

## 4. Verification Commands
- **Frontend production build**: `npm run build`
- **End-to-end backend suite** (requires backend running on `:5001`): `node datasets/run_e2e_tests.mjs`
