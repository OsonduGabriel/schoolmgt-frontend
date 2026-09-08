import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const LINKS = [
  { to: "/", label: "Overview", end: true },
  { to: "/students", label: "Students" },
  { to: "/teachers", label: "Teachers" },
  { to: "/classes", label: "Classes" },
  { to: "/subjects", label: "Subjects" },
  { to: "/attendance", label: "Attendance" },
  { to: "/results", label: "Results" },
];

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <div className="wordmark">Registry</div>
          <div className="wordmark-sub">School records</div>
        </div>
        <ul className="nav-group">
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="sidebar-footer">
          <div>{user.firstName} {user.lastName}</div>
          <span className="role-pill">{user.role}</span>
          <div>
            <button className="signout" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
