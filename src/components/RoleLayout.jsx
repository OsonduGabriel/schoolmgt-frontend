import { NavLink, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";

// TEMPORARY shared shell (sidebar + top bar) for every role, built on the
// `shell` styles from step 2. Sanni's DashboardLayout/Sidebar replaces it; the
// pages themselves are layout-agnostic.
//   links: [{ to, label, end? }]   base: "/admin" (the role's home; password lives at `${base}/password`)
export default function RoleLayout({ title, links, base }) {
  const { user, school, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="shell__side">
        <div className="shell__logo">PandaEdu</div>
        {school && <div className="shell__school" title={school.name}>{school.name}</div>}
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
          <h1>{title}</h1>
          <div>
            <span>{user.firstName} {user.lastName}</span>
            <NavLink to={`${base}/password`} className="shell__textlink">Change password</NavLink>
            <button className="btn btn--outline btn--sm" onClick={logout}>Logout</button>
          </div>
        </header>
        <div className="shell__content"><Outlet /></div>
      </div>
    </div>
  );
}
