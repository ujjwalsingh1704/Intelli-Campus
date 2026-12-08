export const MOCK_DASHBOARD_STATS = {
  upcomingEvents: 4,
  assignmentDeadlines: 3,
  activeReminders: 2,
  voiceNotifications: 3,
  attendanceRate: 81,
  enrolledCourses: 6,
  attendancePrediction: {
    predictedAttendance14Days: 79,
    recordsCount: 68,
    recommendedAction:
      "Attend all CS301 and MA201 lectures this week to stay above 85%.",
  },
  upcomingAssignments: [
    {
      _id: "mock-a1",
      title: "Neural Network Backprop Lab",
      course: "CS301 · Machine Learning",
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "mock-a2",
      title: "B+ Tree Indexing Report",
      course: "CS304 · Database Systems",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "mock-a3",
      title: "Eigenvalues & SVD Problem Set",
      course: "MA201 · Linear Algebra",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

export const MOCK_SUBJECT_ATTENDANCE = [
  {
    id: "cs301",
    code: "CS301",
    title: "Machine Learning",
    instructor: "Dr. A. Mehta",
    attended: 14,
    total: 20,
    rate: 70,
  },
  {
    id: "ma201",
    code: "MA201",
    title: "Linear Algebra",
    instructor: "Prof. R. Kapoor",
    attended: 15,
    total: 19,
    rate: 79,
  },
  {
    id: "cs304",
    code: "CS304",
    title: "Database Systems",
    instructor: "Dr. S. Nair",
    attended: 16,
    total: 20,
    rate: 80,
  },
  {
    id: "cs302",
    code: "CS302",
    title: "Operating Systems",
    instructor: "Prof. V. Rao",
    attended: 18,
    total: 20,
    rate: 90,
  },
  {
    id: "cs305",
    code: "CS305",
    title: "Computer Networks",
    instructor: "Dr. K. Iyer",
    attended: 17,
    total: 19,
    rate: 89,
  },
  {
    id: "hs102",
    code: "HS102",
    title: "Technical Communication",
    instructor: "Ms. P. Verma",
    attended: 11,
    total: 12,
    rate: 92,
  },
];

// Each class slot is 55 minutes, starting 9:00 AM and ending 4:20 PM, with Break & Lunch columns.
export const TIMETABLE_COLUMNS = [
  { id: "s1", label: "9:00 – 9:55", type: "class" },
  { id: "s2", label: "9:55 – 10:50", type: "class" },
  { id: "b1", label: "10:50 – 11:05", type: "break", title: "Break" },
  { id: "s3", label: "11:05 – 12:00", type: "class" },
  { id: "s4", label: "12:00 – 12:55", type: "class" },
  { id: "b2", label: "12:55 – 1:35", type: "break", title: "Lunch" },
  { id: "s5", label: "1:35 – 2:30", type: "class" },
  { id: "s6", label: "2:30 – 3:25", type: "class" },
  { id: "s7", label: "3:25 – 4:20", type: "class" },
];

export const TIMETABLE_ROWS = [
  {
    day: "Mon",
    slots: {
      s1: { code: "CS301", name: "Machine Learning", room: "LH-201" },
      s2: { code: "MA201", name: "Linear Algebra", room: "LH-104" },
      s3: { code: "CS304", name: "Database Systems", room: "LH-202" },
      s4: { code: "CS302", name: "Operating Systems", room: "LH-205" },
      s5: { code: "CS305", name: "Computer Networks", room: "Lab-3" },
      s6: { code: "CS305", name: "Networks Lab", room: "Lab-3" },
      s7: { code: "HS102", name: "Tech Comm", room: "LH-101" },
    },
  },
  {
    day: "Tue",
    slots: {
      s1: { code: "CS302", name: "Operating Systems", room: "LH-205" },
      s2: { code: "CS301", name: "Machine Learning", room: "LH-201" },
      s3: { code: "MA201", name: "Linear Algebra", room: "LH-104" },
      s4: { code: "CS305", name: "Computer Networks", room: "LH-203" },
      s5: { code: "CS304", name: "DBMS Lab", room: "Lab-1" },
      s6: { code: "CS304", name: "DBMS Lab", room: "Lab-1" },
      s7: null,
    },
  },
  {
    day: "Wed",
    slots: {
      s1: { code: "MA201", name: "Linear Algebra", room: "LH-104" },
      s2: { code: "CS304", name: "Database Systems", room: "LH-202" },
      s3: { code: "CS301", name: "ML Lab", room: "AI-Lab" },
      s4: { code: "CS301", name: "ML Lab", room: "AI-Lab" },
      s5: { code: "HS102", name: "Tech Comm", room: "LH-101" },
      s6: { code: "CS302", name: "Operating Systems", room: "LH-205" },
      s7: { code: "CS305", name: "Computer Networks", room: "LH-203" },
    },
  },
  {
    day: "Thu",
    slots: {
      s1: { code: "CS304", name: "Database Systems", room: "LH-202" },
      s2: { code: "CS305", name: "Computer Networks", room: "LH-203" },
      s3: { code: "CS302", name: "OS Lab", room: "Lab-2" },
      s4: { code: "CS302", name: "OS Lab", room: "Lab-2" },
      s5: { code: "CS301", name: "Machine Learning", room: "LH-201" },
      s6: { code: "MA201", name: "Linear Algebra", room: "LH-104" },
      s7: null,
    },
  },
  {
    day: "Fri",
    slots: {
      s1: { code: "CS305", name: "Computer Networks", room: "LH-203" },
      s2: { code: "HS102", name: "Tech Comm", room: "LH-101" },
      s3: { code: "CS301", name: "Machine Learning", room: "LH-201" },
      s4: { code: "CS304", name: "Database Systems", room: "LH-202" },
      s5: { code: "MA201", name: "Tutorial", room: "LH-104" },
      s6: { code: "CS302", name: "Operating Systems", room: "LH-205" },
      s7: { code: "MENTOR", name: "Faculty Mentoring", room: "CR-12" },
    },
  },
];

const SLOT_TIMES = [
  "9:00 AM - 9:55 AM",
  "9:55 AM - 10:50 AM",
  "11:05 AM - 12:00 PM",
  "12:00 PM - 12:55 PM",
  "1:35 PM - 2:30 PM",
  "2:30 PM - 3:25 PM",
  "3:25 PM - 4:20 PM",
];

function buildMockAttendanceLogs() {
  const logs = [];
  const baseDate = new Date("2026-12-08T00:00:00");

  MOCK_SUBJECT_ATTENDANCE.forEach((subject, sIdx) => {
    const absentCount = subject.total - subject.attended;
    // Spread absent sessions across the subject's total classes
    const absentIndices = new Set();
    for (let a = 0; a < absentCount; a++) {
      absentIndices.add(Math.floor(((a + 1) * subject.total) / (absentCount + 1)));
    }

    for (let i = 0; i < subject.total; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();

      logs.push({
        id: `${subject.id}-${i + 1}`,
        courseCode: subject.code,
        subjectName: subject.title,
        date: `${dd}-${mm}-${yyyy}`,
        timeSlot: SLOT_TIMES[(sIdx + i) % SLOT_TIMES.length],
        status: absentIndices.has(i) ? "absent" : "present",
      });
    }
  });

  return logs;
}

export const MOCK_RECENT_ATTENDANCE = buildMockAttendanceLogs();

export function classesNeededForTarget(attended, total, targetPct = 85) {
  if (total === 0) return 0;
  const current = (attended / total) * 100;
  if (current >= targetPct) return 0;
  const ratio = targetPct / 100;
  return Math.ceil((ratio * total - attended) / (1 - ratio));
}
