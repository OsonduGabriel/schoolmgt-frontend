import { NavLink, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";

// TEMPORARY layout so the Students page can be used now.
// Sanni's DashboardLayout/Sidebar replaces this; the pages are layout-agnostic.
const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/students", label: "Students" },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <aside className="shell__side">
        <div className="shell__logo">PandaEdu</div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}
              className={({ isActive }) => "shell__link" + (isActive ? " is-active" : "")}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="shell__main">
        <header className="shell__top">
          <h1>Admin Dashboard</h1>
          <div>
            <span>{user.firstName} {user.lastName}</span>
            <button className="btn btn--outline btn--sm" onClick={logout}>Logout</button>
          </div>
        </header>
        <div className="shell__content"><Outlet /></div>
      </div>
    </div>
  );
}
