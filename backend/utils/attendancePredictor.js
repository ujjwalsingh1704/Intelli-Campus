import { User } from '../modules/auth/models/User.js';
import { AttendanceRecord } from '../modules/attendance/models/AttendanceRecord.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function percentage(present, total) {
  return total ? Math.round((present / total) * 100) : null;
}

function makePrediction(student, records, now = new Date()) {
  const current = percentage(records.filter((r) => r.status === 'present').length, records.length);
  const recentStart = new Date(now.getTime() - 14 * DAY_MS);
  const previousStart = new Date(now.getTime() - 28 * DAY_MS);
  const recent = records.filter((r) => r.date >= recentStart);
  const previous = records.filter((r) => r.date >= previousStart && r.date < recentStart);
  const recentRate = percentage(recent.filter((r) => r.status === 'present').length, recent.length);
  const previousRate = percentage(previous.filter((r) => r.status === 'present').length, previous.length);
  const trend = recentRate === null || previousRate === null ? null : recentRate - previousRate;
  const predictedAttendance14Days = recentRate === null
    ? null
    : Math.max(0, Math.min(100, Math.round(recentRate + (trend ?? 0))));

  let riskLevel = 'Insufficient data';
  let urgency = 'unknown';
  let recommendedAction = 'Attendance history is not available yet.';
  if (predictedAttendance14Days !== null) {
    riskLevel = predictedAttendance14Days < 70 ? 'Critical Risk' : predictedAttendance14Days < 75 ? 'Warning Risk' : 'Low Risk';
    urgency = predictedAttendance14Days < 70 ? 'high' : predictedAttendance14Days < 75 ? 'medium' : 'normal';
    recommendedAction = predictedAttendance14Days < 70
      ? 'Contact your instructor and student support team.'
      : predictedAttendance14Days < 75
        ? 'Monitor attendance and speak with your instructor.'
        : 'Continue attending scheduled classes.';
  }

  return {
    _id: student._id,
    name: student.name,
    email: student.email,
    studentId: student.studentId || null,
    phone: student.phone || null,
    department: student.departmentId?.name || null,
    year: student.year || null,
    recordsCount: records.length,
    recentAbsencesLast2Weeks: recent.filter((r) => r.status === 'absent').length,
    currentAttendance: current,
    predictedAttendance14Days,
    riskLevel,
    urgency,
    recommendedAction,
  };
}

export async function calculateStudentAttendancePrediction(studentId) {
  const student = await User.findOne({ _id: studentId, role: 'student' }).populate('departmentId', 'name code');
  if (!student) return null;
  const records = await AttendanceRecord.find({ studentId: student._id }).sort({ date: 1 }).lean();
  return makePrediction(student, records);
}

export async function calculatePredictiveAttendanceRisk(departmentId = null) {
  const query = { role: 'student' };
  if (departmentId) query.departmentId = departmentId;
  const students = await User.find(query).populate('departmentId', 'name code').lean();
  const ids = students.map((student) => student._id);
  const records = await AttendanceRecord.find({ studentId: { $in: ids } }).sort({ date: 1 }).lean();
  const byStudent = new Map();
  for (const record of records) {
    const key = record.studentId.toString();
    if (!byStudent.has(key)) byStudent.set(key, []);
    byStudent.get(key).push(record);
  }
  const allReports = students.map((student) => makePrediction(student, byStudent.get(student._id.toString()) || []));
  const atRiskStudents = allReports
    .filter((s) => s.predictedAttendance14Days !== null && s.predictedAttendance14Days < 76)
    .sort((a, b) => a.predictedAttendance14Days - b.predictedAttendance14Days);
  const eligible = allReports.filter((s) => s.predictedAttendance14Days !== null);
  const drops = eligible.filter((s) => s.currentAttendance !== null && s.predictedAttendance14Days < s.currentAttendance);
  const averagePredictedDrop = drops.length
    ? `${(drops.reduce((sum, s) => sum + s.currentAttendance - s.predictedAttendance14Days, 0) / eligible.length).toFixed(1)}%`
    : '0.0%';
  return {
    summary: {
      totalStudentsEvaluated: students.length,
      studentsWithAttendanceData: eligible.length,
      criticalCount: atRiskStudents.filter((s) => s.riskLevel === 'Critical Risk').length,
      warningCount: atRiskStudents.filter((s) => s.riskLevel === 'Warning Risk').length,
      averagePredictedDrop,
    },
    atRiskStudents,
    allReports,
  };
}
