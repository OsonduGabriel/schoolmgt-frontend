import AttendanceManager from "../attendance/AttendanceManager";

// Teachers can mark and correct attendance but cannot delete records
// (the backend returns 403 for DELETE /attendance/:id unless the user is an admin).
export default function TeacherAttendance() {
  return <AttendanceManager canDelete={false} />;
}
