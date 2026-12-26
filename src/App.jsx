import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import useAuth from "./hooks/useAuth";
import { ROLES, homeFor } from "./utils/roles";
import Login from "./pages/auth/Login";
import ChangePassword from "./pages/common/ChangePassword";

import SuperLayout from "./components/SuperLayout";
import Schools from "./pages/super/Schools";
import SchoolDetail from "./pages/super/SchoolDetail";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import Classes from "./pages/admin/Classes";
import Promotion from "./pages/admin/Promotion";
import SchoolProfile from "./pages/admin/SchoolProfile";
import Subjects from "./pages/admin/Subjects";
import Teachers from "./pages/admin/Teachers";
import AdminAttendance from "./pages/admin/Attendance";
import Users from "./pages/admin/Users";
import AdminResults from "./pages/admin/Results";
import AdminGrading from "./pages/admin/Grading";

import TeacherLayout from "./components/TeacherLayout";
import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherAttendance from "./pages/teacher/Attendance";
import TeacherResults from "./pages/teacher/Results";

import StudentLayout from "./components/StudentLayout";
import StudentDashboard from "./pages/student/Dashboard";
import StudentAttendance from "./pages/student/Attendance";
import StudentResults from "./pages/student/Results";
import StudentTranscript from "./pages/student/Transcript";

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  return <Navigate to={isAuthenticated ? homeFor(user.role) : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />

      {/* Platform owner: manages schools and their admins */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
        <Route path="/super" element={<SuperLayout />}>
          <Route index element={<Schools />} />
          <Route path="schools/:id" element={<SchoolDetail />} />
          <Route path="password" element={<ChangePassword />} />
        </Route>
      </Route>

      {/* School admin: everything inside their own school */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="classes" element={<Classes />} />
          <Route path="promotion" element={<Promotion />} />
          <Route path="school" element={<SchoolProfile />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="students" element={<Students />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="results" element={<AdminResults />} />
          <Route path="grading" element={<AdminGrading />} />
          <Route path="users" element={<Users />} />
          <Route path="password" element={<ChangePassword />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]} />}>
        <Route path="/teacher" element={<TeacherLayout />}>
          <Route index element={<TeacherDashboard />} />
          <Route path="attendance" element={<TeacherAttendance />} />
          <Route path="results" element={<TeacherResults />} />
          <Route path="password" element={<ChangePassword />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="transcript" element={<StudentTranscript />} />
          <Route path="password" element={<ChangePassword />} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
