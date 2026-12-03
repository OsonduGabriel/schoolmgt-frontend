import useAuth from "../hooks/useAuth";

// Temporary stand-in until Sanni's DashboardLayout exists. Delete after merging.
export default function TempDashboard({ title }) {
  const { user, logout } = useAuth();
  return (
    <div className="temp-dash">
      <header className="temp-dash__bar">
        <h1>{title}</h1>
        <div>
          <span>{user.firstName} {user.lastName} ({user.role})</span>
          <button className="btn btn--outline" onClick={logout}>Logout</button>
        </div>
      </header>
      <main className="temp-dash__body">
        <p>Signed in as {user.email}. Real content comes in the next steps.</p>
      </main>
    </div>
  );
}
