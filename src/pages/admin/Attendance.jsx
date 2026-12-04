import AttendanceManager from "../attendance/AttendanceManager";

// Admins can mark, correct and delete attendance records.
export default function AdminAttendance() {
  return <AttendanceManager canDelete />;
}
