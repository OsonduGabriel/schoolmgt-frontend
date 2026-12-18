import AttendanceManager from "../attendance/AttendanceManager";

// Teachers can mark and correct attendance for the classes they are assigned to, but cannot
// delete records (the backend returns 403 for DELETE /attendance/:id unless the user is an admin,
// and 403 for any class the teacher is not assigned to).
export default function TeacherAttendance() {
  return <AttendanceManager canDelete={false} assignedOnly />;
}
