# Intelli-Campus — Complete Learning & Architecture Guide

This guide explains **how every part of Intelli-Campus works from end to end**, so you can understand the codebase, present it confidently in your viva/PPT, and extend it easily.

---

## 1. High-Level Request Flow

Every user action in the browser follows this 5-step path:

```text
React Page / Component (src/modules/<role>/pages/*.jsx)
   │  calls service helper (e.g. eventService, timetableService, aiCallingService)
   ▼
Axios Client (src/shared/services/api.js)
   │  automatically attaches header: Authorization: Bearer <JWT_TOKEN>
   ▼
Express Router (backend/app.js -> backend/modules/*/routes/*.js)
   │  runs authenticate -> authorize('admin' | 'teacher' | 'student') -> controller
   ▼
Controller + Utils (backend/modules/*/controllers/*.js & backend/utils/*.js)
   │  validates role/ownership, reads/writes MongoDB via Mongoose models
   ▼
MongoDB + Disk Uploads (uploads/events/, uploads/timetables/) + External APIs (OmniDimension, SMTP)
```

---

## 2. Authentication & Role-Based Access Control (RBAC)

- **Login (`POST /api/auth/login`)**: Requires `email`, `password`, and `role` (`admin`, `teacher`, or `student`).
- **JWT Token**: Signed with `JWT_SECRET` containing `{ id, role }`. Managed via `src/shared/utils/authStorage.js` (`sessionStorage` per tab so multiple roles stay isolated across tabs, with `localStorage` fallback when opening a new tab) and wired by `AuthContext` (`src/context/AuthContext.jsx`).
- **Backend Guards (`backend/middleware/auth.js`)**:
  - `authenticate`: Verifies the JWT and sets `req.userId` and `req.userRole`.
  - `authorize(...roles)`: Returns `403 Insufficient permissions` if `req.userRole` is not in `roles`.
  - `attachUser`: Loads the full Mongoose user document into `req.user` (used when checking `departmentId`).
- **Frontend Guards**: `App.jsx` wraps `/admin/*`, `/teacher/*`, and `/student/*` routes in `ProtectedRoute` so users can only access their own portal.

---

## 3. Portal Layouts & Why They Differ

Understanding the 3 portal layouts saves a lot of debugging time:
- **Admin (`src/modules/admin/layouts/AdminLayout.jsx`)**:
  - Uses React Router's `<Outlet />` for nested child routes (`adminRoutes.jsx`).
  - Therefore, Admin pages return a `<div>` directly — they must **not** wrap themselves in `<AdminLayout>`.
  - Sidebar items come from `adminNavItems` in `AdminLayout.jsx`.
  - Includes a Light/Dark Mode toggle button in the top-right header.
- **Teacher (`src/modules/teacher/layouts/TeacherLayout.jsx`)**:
  - Wraps `{children}` with `<TeacherSidebar />` + `<TeacherNavbar />`.
  - Each Teacher page wraps its JSX in `<TeacherLayout>`.
- **Student (`src/modules/student/layouts/StudentLayout.jsx`)**:
  - Wraps `{children}` with `<StudentNavbar />` and layout shell.

---

## 4. Events, Announcements & Multi-Channel Automation

### A. Creating an Event (`AdminEvents.jsx` & `TeacherEvents.jsx`)
1. **Clash Detection (`POST /api/events/check-clash`)**: As soon as Date + Time + Venue are filled, the form checks for overlapping events in the same venue/scope and warns/blocks creation if there is a conflict.
2. **Two Separate Upload Controls (`src/shared/components/ScheduleDocumentUpload.jsx`)**:
   - **Auto-Fill from CSV**: Calls `POST /api/events/parse-document`. `backend/utils/documentParser.js` reads the CSV and extracts `title`, `description`, `date`, `time`, `venue`, `priority`, and `category` to fill the form inputs. It does **not** attach the CSV as a student download.
   - **Upload File for Students & Teachers**: Attaches a PDF, Excel, Word, or image file as the downloadable circular (`documentPath`, `documentName`). If it is an Excel/CSV file, it also parses `scheduleTable` (`{ columns, rows }`) so students/teachers see an inline formatted table inside their Announcements page.
3. **Audience & Call Targeting (`backend/modules/events/models/Event.js`)**:
   - `targetAudience` (`'both' | 'student' | 'teacher'`): Controls **who sees the announcement** in Student Announcements (`/student/announcements`) and Teacher Announcements (`/teacher/announcements`). Filtered server-side in `getEvents` (`eventController.js`).
   - `callTarget` (`'student' | 'teacher' | 'both' | 'none'`): Controls **who receives automated AI voice calls** (`dispatchEventAutomations` in `backend/utils/eventAutomation.js`). Choosing `'none'` skips creating `Campaign`, `CallLog`, and `VoiceReminder` records while still delivering in-app notifications, emails, and calendar invites.

### B. Automation Dispatch (`backend/utils/eventAutomation.js`)
When an event is created, `dispatchEventAutomations`:
1. Resolves target recipients (`students`, `teachers`, or both).
2. Creates in-app `Notification` records.
3. Generates an `.ics` calendar file (`buildIcsContent`) and sends **two separate emails** via `nodemailer` SMTP: an event announcement email and a calendar invite (`sendSeparateCalendarInvite`).
4. If calls are enabled (`callTarget !== 'none'`), calculates the call window from event priority (`High`: 60m before, max 3 attempts; `Medium`: 30m before, max 2 attempts; `Low`: 15m before, 1 attempt) and queues `Campaign` + `CallLog` + `VoiceReminder` entries. A background interval (`startEventCallScheduler`) triggers due calls via OmniDimension.

---

## 5. Role-Isolated Timetables (`AdminTimetables.jsx`)

- **Purpose**: Admin can upload two completely separate weekly timetables — one for **Students** (`targetRole: 'student'`) and one for **Class Teachers** (`targetRole: 'teacher'`) — in **PDF**, **Excel/CSV** (`.xlsx`, `.xls`, `.csv`), or **Image** (`.jpg`, `.jpeg`, `.png`) format.
- **Backend (`backend/modules/timetables/`)**:
  - `POST /api/timetables` saves the file to `uploads/timetables/`, extracts text via `pdf-parse` v2 (`new PDFParse({ data: buffer }).getText()`) or spreadsheet rows via `parseScheduleFromBuffer`, parses weekday rows (`Mon`–`Sat`) into `grid: { columns, rows }`, and builds `dailySchedule`.
  - **Faculty-Specific Extraction**: `parseFacultySubjectMap` + `extractDailyScheduleFromGrid` detect faculty names in the timetable title/subtitle/filename (e.g., `"Prajna Timetable"`) and filter `dailySchedule` to only the subjects that faculty teaches.
  - `GET /api/timetables` and `GET /api/timetables/:id/document` enforce strict role checks (students get `403` on teacher files and vice versa).
  - Deleting a timetable in Admin immediately clears it from Student and Teacher dashboards (no stale mock fallback).
- **Frontend**:
  - **Student Dashboard (`StudentDashboard.jsx`)**: Renders the Student timetable inside the **Weekly Class Timetable** grid card (parsed `<table>`, `<img>` for image uploads, or `<iframe>` for non-tabular PDFs).
  - **Teacher Dashboard (`TeacherTimetable.jsx`)**: Renders the uploaded Class Teacher timetable and populates the `MON`–`SAT` day cards with `dailySchedule` slots alongside `/api/courses/teacher` courses (where `buildTeacherStudentFilter` ensures any student enrolled in a teacher's course appears in their `Students` count and roster).

---

## 6. AI Voice Agent (`VoiceAgentPanel.jsx` & `aiCallingController.js`)

- **Who Admin Can Call**: Unlike Teachers (who can only call Students in their own department), Admin can target **Students**, **Teachers**, or **Both**, or place a **Quick Single Call** to any phone number (`makeTestCall` defaults `priority` to `Low` and forwards top-level `custom_instructions` + `call_context` to OmniDimension `/calls/dispatch`).
- **Drafts**: 5 pre-written instruction templates (Attendance, Exam/Timetable, Fee Clearance, Faculty Briefing, Placement Drive) plus **Save current as draft** (`localStorage`).
- **Live Status Sync (`POST /api/ai-calling/sync`) & Webhook (`POST /api/ai-calling/webhook`)**:
  - Queries OmniDimension for active calls and updates `CallLog.status` (`Calling` → `Completed`, `Hung Up`, `No Answer`, or `Failed`), along with `ChannelEngagement`, `VoiceReminder`, and `Campaign` status.
- **Call History & Risk Follow-Up**: Tab 2 shows all real `CallLog` records across campaigns with status/search filters plus `PredictiveRiskRadar` for low-attendance outreach.

---

## 7. Clubs & Recruitment (`TeacherClubs.jsx`, `StudentClubs.jsx`, `AdminClubs.jsx`)

- **Teachers** can create a new Club (which also publishes an announcement to Students), post Club Events (e.g., hackathons, cultural events), and toggle Recruitment Open/Closed + review student applications (`Accept` / `Reject`).
- **Students** can browse clubs, apply for open recruitment roles, or register for club events.
- **Admins** can view and manage all clubs across the campus.

---

## 8. Analytics, Settings & Dark Mode

- **Admin Analytics (`AdminAnalytics.jsx`)**: Aggregates live counts from `/api/admin/analytics`, `/api/admin/users`, `/api/departments`, `/api/ai-calling/campaigns`, and `/api/events`, renders Recharts graphs (including `Rs.` channel cost comparisons in `ChannelEffectivenessChart.jsx`), and exports a CSV summary (`Export CSV`).
- **Nitte Branding & Theming (`src/shared/utils/theme.js`, `tailwind.config.js`, `src/styles/globals.css`)**:
  - Uses the official Nitte logo (`public/nitte-logo.png`), Nitte Navy (`#0B2C5D`), and gold accents across the Landing Page, Auth pages, and Admin/Teacher/Student shells, with full `html.dark` Dark Mode persistence initialized in `src/main.jsx`.
