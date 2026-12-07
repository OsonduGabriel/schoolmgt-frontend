import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

// Placeholder inside the shared layout until Sanni's teacher dashboard lands.
export default function TeacherDashboard() {
  const { user, school } = useAuth();
  return (
    <div className="card pad">
      <h2>Welcome, {user.firstName}</h2>
      <p>{school ? `${school.name}. ` : ""}Mark and review attendance from <Link to="/teacher/attendance">Attendance</Link>.</p>
    </div>
  );
}
