import { NavLink, Outlet } from "react-router-dom";
import * as authHook from "../hooks/useAuth";
import { COLORS } from "../pages/attendance/attendanceUi";

// Works whether useAuth was exported as default or as a named export
const useAuth = authHook.useAuth ?? authHook.default;

// TEMPORARY shell for the student pages, like AdminLayout.
// Replace with Sanni's DashboardLayout and role-based Sidebar when it exists.
export default function StudentLayout() {
  const { user, logout } = useAuth();

  const linkStyle = ({ isActive }) => ({
    padding: "8px 14px",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: 14,
    color: isActive ? COLORS.navy : "#fff",
    background: isActive ? COLORS.amber : "transparent",
    fontWeight: isActive ? 700 : 400,
  });

  return (
    <div style={{ minHeight: "100vh", background: COLORS.grey }}>
      <header
        style={{
          background: COLORS.navy,
          color: "#fff",
          padding: "12px 24px",
          display: "flex",
          alignItems: "center",
          gap: 24,
          flexWrap: "wrap",
        }}
      >
        <strong style={{ fontSize: 18 }}>PandaEdu</strong>
        <nav style={{ display: "flex", gap: 8, flex: 1 }}>
          <NavLink to="/student" end style={linkStyle}>
            Dashboard
          </NavLink>
          <NavLink to="/student/attendance" style={linkStyle}>
            My attendance
          </NavLink>
        </nav>
        <span style={{ fontSize: 14 }}>
          {user ? `${user.firstName} ${user.lastName}` : ""}
        </span>
        <button
          type="button"
          onClick={logout}
          style={{
            padding: "7px 14px",
            borderRadius: 8,
            border: "1px solid #fff",
            background: "transparent",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </header>

      <main style={{ padding: 24, maxWidth: 1000, margin: "0 auto" }}>
        <Outlet />
      </main>
    </div>
  );
}
