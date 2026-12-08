export const MOCK_DASHBOARD_STATS = {
  upcomingEvents: 4,
  assignmentDeadlines: 3,
  activeReminders: 2,
  voiceNotifications: 3,
  attendanceRate: 83,
  enrolledCourses: 6,
  attendancePrediction: {
    predictedAttendance14Days: 81,
    recordsCount: 112,
    recommendedAction:
      "Attend 22EC72, 22EC74, and 22ECG73 lectures this week to stay above 85%.",
  },
  upcomingAssignments: [
    {
      _id: "mock-a1",
      title: "5G NR & Massive MIMO Analysis",
      course: "22EC72 · LTE and Beyond 5G",
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "mock-a2",
      title: "Backpropagation & MLP Lab",
      course: "22EC74 · Artificial Neural Networks",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "mock-a3",
      title: "ARM Cortex-M Interrupts Assignment",
      course: "22EC71 · ARM Programming and Optimization",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

// 3 subjects intentionally below 85% to match the dashboard & attendance alerts
export const MOCK_SUBJECT_ATTENDANCE = [
  {
    id: "22ec72",
    code: "22EC72",
    title: "LTE and Beyond 5G",
    instructor: "Dr. Parameshachari B D",
    attended: 14,
    total: 20,
    rate: 70,
  },
  {
    id: "22ec74",
    code: "22EC74",
    title: "Artificial Neural Networks",
    instructor: "Ms. Prajna K B",
    attended: 15,
    total: 19,
    rate: 79,
  },
  {
    id: "22ecg73",
    code: "22ECG73",
    title: "Information Theory and Coding",
    instructor: "Mr. Keerthi Kumar M",
    attended: 16,
    total: 20,
    rate: 80,
  },
  {
    id: "22ec71",
    code: "22EC71",
    title: "ARM Programming and Optimization",
    instructor: "Mr. Pradeep Kumar",
    attended: 18,
    total: 20,
    rate: 90,
  },
  {
    id: "22ecl75",
    code: "22ECL75",
    title: "Power Electronics Lab",
    instructor: "Ms. Ayesha S & Dr. Manohara H T",
    attended: 17,
    total: 19,
    rate: 89,
  },
  {
    id: "22ecp77",
    code: "22ECP77",
    title: "Project Phase-I",
    instructor: "Dr. Vinaykumar R & Dr. Bharathi C",
    attended: 11,
    total: 12,
    rate: 92,
  },
];

// NMIT ECE VII(C) Time Table: 9:00 AM - 4:15 PM, 55-min classes + Break (9:55-10:05) & Lunch (11:55-12:35)
export const TIMETABLE_COLUMNS = [
  { id: "s1", label: "9:00 – 9:55", type: "class" },
  { id: "b1", label: "9:55 – 10:05", type: "break", title: "Break" },
  { id: "s2", label: "10:05 – 11:00", type: "class" },
  { id: "s3", label: "11:00 – 11:55", type: "class" },
  { id: "b2", label: "11:55 – 12:35", type: "break", title: "Lunch" },
  { id: "s4", label: "12:35 – 1:30", type: "class" },
  { id: "s5", label: "1:30 – 2:25", type: "class" },
  { id: "s6", label: "2:25 – 3:20", type: "class" },
  { id: "s7", label: "3:20 – 4:15", type: "class" },
];

export const TIMETABLE_ROWS = [
  {
    day: "Mon",
    slots: {
      s1: { code: "22ECE76X", name: "Elective (VLSI/OFC/OR/CNS)", room: "226/324/325/326" },
      s2: { code: "22EC72", name: "LTE and Beyond 5G", room: "Dr. Parameshachari B D" },
      s3: { code: "22ECG73", name: "Info Theory & Coding", room: "Mr. Keerthi Kumar M" },
      s4: { code: "22EC74", name: "Artificial Neural Networks", room: "Ms. Prajna K B" },
      s5: { code: "22EC71", name: "ARM Programming", room: "Mr. Pradeep Kumar" },
      s6: { code: "CES", name: "CES Activity", room: "ECE Dept" },
      s7: { code: "JLC", name: "Japanese Language", room: "Dr. Kshama Shetty" },
    },
  },
  {
    day: "Tue",
    slots: {
      s1: { code: "22EC72", name: "LTE and Beyond 5G", room: "Dr. Parameshachari B D" },
      s2: { code: "22ECL75", name: "Power Electronics Lab (C1)", room: "Ms. Ayesha S + Dr. Manohara" },
      s3: { code: "22ECL75", name: "Power Electronics Lab (C1)", room: "Ms. Ayesha S + Dr. Manohara" },
      s4: { code: "22EC74", name: "Artificial Neural Networks", room: "Ms. Prajna K B" },
      s5: { code: "LLC", name: "LLC Session", room: "ECE Dept" },
      s6: { code: "22ECP77", name: "Project Phase-I", room: "Dr. Vinaykumar & Dr. Bharathi" },
      s7: { code: "JLC", name: "Dept. Meet / JLC", room: "Dr. Kshama Shetty" },
    },
  },
  {
    day: "Wed",
    slots: {
      s1: { code: "22ECE76X", name: "Elective (VLSI/OFC/OR/CNS)", room: "226/324/325/326" },
      s2: { code: "22EC72", name: "LTE and Beyond 5G", room: "Dr. Parameshachari B D" },
      s3: { code: "22ECG73", name: "Info Theory & Coding", room: "Mr. Keerthi Kumar M" },
      s4: { code: "22EC71", name: "ARM Programming", room: "Mr. Pradeep Kumar" },
      s5: { code: "22ECP77", name: "Project Phase-I", room: "Dr. Vinaykumar & Dr. Bharathi" },
      s6: { code: "22ECP77", name: "Project Phase-I", room: "Dr. Vinaykumar & Dr. Bharathi" },
      s7: { code: "JLC", name: "Japanese Language", room: "Dr. Kshama Shetty" },
    },
  },
  {
    day: "Thu",
    slots: {
      s1: { code: "22ECE76X", name: "Elective (VLSI/OFC/OR/CNS)", room: "226/324/325/326" },
      s2: { code: "22ECL75", name: "Power Electronics Lab (C2)", room: "Dr. Rajani N + Dr. Kushalatha" },
      s3: { code: "22ECL75", name: "Power Electronics Lab (C2)", room: "Dr. Rajani N + Dr. Kushalatha" },
      s4: { code: "22EC71", name: "ARM Programming", room: "Mr. Pradeep Kumar" },
      s5: { code: "LIBRARY", name: "Library Hour", room: "Central Library" },
      s6: { code: "MENTOR", name: "Mentoring / JLC", room: "Dr. Harshavardhana M N" },
      s7: { code: "JLC", name: "Mentoring / JLC", room: "Dr. Kshama Shetty" },
    },
  },
  {
    day: "Fri",
    slots: {
      s1: { code: "22EC74", name: "Artificial Neural Networks", room: "Ms. Prajna K B" },
      s2: { code: "22ECG73", name: "Info Theory & Coding", room: "Mr. Keerthi Kumar M" },
      s3: { code: "IPC", name: "IPC Session", room: "ECE Dept" },
      s4: { code: "IPC", name: "IPC Session", room: "ECE Dept" },
      s5: { code: "22ECL75", name: "Power Electronics Lab (C3)", room: "Dr. Raghunatha R + Mr. Subhra C" },
      s6: { code: "22ECL75", name: "Power Electronics Lab (C3)", room: "Dr. Raghunatha R + Mr. Subhra C" },
      s7: { code: "JLC", name: "Japanese Language", room: "Dr. Kshama Shetty" },
    },
  },
  {
    day: "Sat",
    slots: {
      s1: { code: "22ECE76X", name: "Elective (VLSI/OFC/OR/CNS)", room: "226/324/325/326" },
      s2: { code: "22EC71", name: "ARM Programming", room: "Mr. Pradeep Kumar" },
      s3: { code: "22EC74", name: "Artificial Neural Networks", room: "Ms. Prajna K B" },
      s4: { code: "22EC72", name: "LTE and Beyond 5G", room: "Dr. Parameshachari B D" },
      s5: { code: "22ECG73", name: "Info Theory & Coding", room: "Mr. Keerthi Kumar M" },
      s6: { code: "22ECL75", name: "Power Electronics / LA", room: "ECE Dept" },
      s7: { code: "JLC", name: "LA / PD / JLC", room: "Dr. Kshama Shetty" },
    },
  },
];

const SLOT_TIMES = [
  "9:00 AM - 9:55 AM",
  "10:05 AM - 11:00 AM",
  "11:00 AM - 11:55 AM",
  "12:35 PM - 1:30 PM",
  "1:30 PM - 2:25 PM",
  "2:25 PM - 3:20 PM",
  "3:20 PM - 4:15 PM",
];

function buildMockAttendanceLogs() {
  const logs = [];
  const baseDate = new Date("2026-12-08T00:00:00");

  MOCK_SUBJECT_ATTENDANCE.forEach((subject, sIdx) => {
    const absentCount = subject.total - subject.attended;
    const absentIndices = new Set();
    for (let a = 0; a < absentCount; a++) {
      absentIndices.add(
        Math.floor(((a + 1) * subject.total) / (absentCount + 1))
      );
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

export const MOCK_ACADEMIC_MARKS = [
  {
    code: "22EC71",
    title: "ARM Programming and Optimization",
    credits: 4,
    mse1: 13,
    mse2: 14,
    la: 18,
    see: 43,
  },
  {
    code: "22EC72",
    title: "LTE and Beyond 5G",
    credits: 4,
    mse1: 12,
    mse2: 11,
    la: 16,
    see: 39,
  },
  {
    code: "22ECG73",
    title: "Information Theory and Coding",
    credits: 4,
    mse1: 10,
    mse2: 11,
    la: 15,
    see: 36,
  },
  {
    code: "22EC74",
    title: "Artificial Neural Networks",
    credits: 4,
    mse1: 13,
    mse2: 12,
    la: 17,
    see: 41,
  },
  {
    code: "22ECL75",
    title: "Power Electronics Lab",
    credits: 3,
    mse1: 14,
    mse2: 14,
    la: 19,
    see: 45,
  },
  {
    code: "22ECP77",
    title: "Project Phase-I",
    credits: 1,
    mse1: 14,
    mse2: 15,
    la: 19,
    see: 46,
  },
];

export function classesNeededForTarget(attended, total, targetPct = 85) {
  if (total === 0) return 0;
  const current = (attended / total) * 100;
  if (current >= targetPct) return 0;
  const ratio = targetPct / 100;
  return Math.ceil((ratio * total - attended) / (1 - ratio));
}
