# Intelli-Campus

**Intelli-Campus** is a full-stack smart campus management and multi-channel communication platform built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend. It connects **Admins**, **Teachers**, and **Students** through role-isolated portals featuring automated **AI Voice Calling (OmniDimension)**, **SMTP Email & `.ics` Calendar Invites**, **PDF/CSV Timetable & Exam Parsing**, **Clubs & Recruitment**, **Attendance & Academics**, and **Live Analytics**.

---

## Key Features

### Admin Portal (`/admin/*`)
- **User & Department Management**: Create, search, and filter Students, Teachers, and Admins by department, role, and status (`AdminUsers.jsx`, `AdminDepartments.jsx`).
- **Events & Announcements**: Create campus events with clash detection, **CSV Auto-Fill** (`ScheduleDocumentUpload`), separate student/teacher attachment upload, **Show Event To** (`both` / `student` / `teacher`), and **Send Voice Calls To** (`student` / `teacher` / `both` / `none`).
- **Class Timetables (PDF, Excel & Image)**: Upload separate **Student** and **Class Teacher** timetables (`AdminTimetables.jsx`) in `.pdf`, `.xlsx`, `.xls`, `.csv`, or `.jpg`/`.jpeg`/`.png` with strict role isolation, immediate delete sync, and automatic faculty-specific subject extraction (`dailySchedule`).
- **AI Voice Agent**: Launch outbound voice campaigns to **Students**, **Teachers**, or **Both**, place quick single calls (defaulting test calls to `Low` priority), pass custom instructions to OmniDimension, save reusable instruction drafts, sync live call statuses, and inspect call history & attendance risk (`VoiceAgentPanel.jsx`).
- **Multi-Tab Role Isolation**: Each browser tab maintains its own `sessionStorage` auth session (`src/shared/utils/authStorage.js`), allowing Admin, Teacher, and Student portals to stay open and refresh independently in separate tabs.
- **Platform Analytics & Settings**: Live user, department, event, and voice-campaign charts (`Rs.` cost comparison) with CSV export (`AdminAnalytics.jsx`), plus persistent settings, Nitte/NMIT branding (`public/nitte-logo.png`), and working **Light / Dark Mode** (`AppearanceSettings.jsx`).

### Teacher Portal (`/teacher/*`)
- **Dashboard & Teaching Timetable**: View courses, assignments, 1-hour prior class reminders, and the Admin-uploaded **Class Teacher Timetable** (`TeacherDashboard.jsx`, `TeacherTimetable.jsx`).
- **Classes, Assignments & Attendance**: Manage courses, grade assignment submissions, and track student attendance.
- **Events & Announcements**: Create class/department events with CSV auto-fill + separate PDF attachment, and view Admin announcements in **Announcements** (`/teacher/announcements`).
- **Clubs & Recruitment**: Create student clubs, post club events (hackathons, cultural fests), and manage club recruitment applications (`TeacherClubs.jsx`).

### Student Portal (`/student/*`)
- **Dashboard & Weekly Timetable Grid**: View attendance stats, upcoming assignments, and the Admin-uploaded **Student Weekly Class Timetable** inside the dashboard grid (`StudentDashboard.jsx`).
- **Exam & Class Announcements**: Filterable announcements (`All`, `Academic`, `Exams`, `Lab Exam`, `SEE Exam`, `Class`, `Club`) with inline parsed schedules and downloadable circular documents (`StudentEvents.jsx`).
- **Clubs, Academics & Attendance**: Discover newly created clubs, apply for club recruitment, view marks, and track attendance.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router 7, Tailwind CSS 3, Axios, Recharts, Framer Motion, Lucide React |
| **Backend** | Node.js (ESM), Express 4, MongoDB & Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `multer` |
| **Parsing & Messaging** | `pdf-parse` (PDF text extraction), `xlsx` (CSV/Excel parsing), `nodemailer` (SMTP + `.ics` calendar invites) |
| **Voice AI** | OmniDimension REST API (`/calls/dispatch`) + Webhook (`/api/ai-calling/webhook`) |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
npm install --prefix backend
```

### 2. Configure Environment (`backend/.env`)
Ensure `backend/.env` is configured with your MongoDB URI, JWT secret, SMTP credentials (optional for live email/calendar invites), and OmniDimension API key (optional; mocks calls if omitted):
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/intelli-campus
JWT_SECRET=your_jwt_secret
OMNIDIMENSION_API_KEY=your_omnidimension_key
OMNIDIMENSION_AGENT_ID=your_agent_id
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

### 3. Seed Demo Data (Optional)
```bash
npm run seed --prefix backend
```
Demo login credentials:
- **Admin**: `admin@campus.edu` / `admin123`
- **Teacher**: `teacher@campus.edu` / `teacher123`
- **Student**: `student@campus.edu` / `student123` (`Ujjwal Singh`)
- **Additional Faculty**: `prajna@campus.edu` (`Prajna KB`)

### 4. Run Development Servers
```bash
# Terminal 1 — Backend API (http://localhost:5001/api)
npm run dev:server

# Terminal 2 — Frontend Vite App (http://localhost:5173)
npm run dev
```

### 5. Build & Verify
```bash
npm run build
node datasets/run_e2e_tests.mjs
```

---

## Project Structure
```text
Intelli-Campus/
├── backend/
│   ├── app.js                 # Express app & /api route mounting
│   ├── server.js              # DB connect, schedulers & OmniDimension proxy
│   ├── middleware/auth.js     # authenticate, authorize, attachUser
│   ├── modules/               # 15 domain modules (auth, admin, teacher, student, events, timetables, ai-calling, clubs, ...)
│   └── utils/                 # documentParser.js, eventAutomation.js, classReminderScheduler.js
├── src/
│   ├── main.jsx               # Theme initialization & React root
│   ├── App.jsx                # Top-level role-protected routing
│   ├── shared/                # Reusable UI components, campusService.js, api.js, theme.js
│   └── modules/
│       ├── admin/             # AdminLayout, pages, VoiceAgentPanel, settings/
│       ├── teacher/           # TeacherLayout, TeacherSidebar, pages, TeacherTimetable
│       └── student/           # StudentLayout, pages (Dashboard, Announcements, Clubs, Academics)
└── datasets/                  # Sample CSV, Student/Teacher PDF timetables & E2E test suite
```
