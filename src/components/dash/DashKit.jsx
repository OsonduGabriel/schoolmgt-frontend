import { Link } from "react-router-dom";

// Small pieces shared by the teacher and student dashboards (same look as the admin one).

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

export const longToday = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const ICONS = {
  students: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 5v1h14v-1c0-3-3-5-7-5Z",
  classes: "M3 5h8v6H3V5Zm10 0h8v6h-8V5ZM3 13h8v6H3v-6Zm10 0h8v6h-8v-6Z",
  subjects: "M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3V3Zm3 2v11h9V6a1 1 0 0 0-1-1H8Zm0 13a1 1 0 0 0 0 2h9v-2H8Z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 5h-2v6l5 3 1-1.7-4-2.3V7Z",
  cross: "M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4Z",
  chart: "M4 20V10h4v10H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4Z",
};

// A coloured stat card. Pass `to` to make it a link, leave it out for a plain card.
export function StatTile({ to, label, value, tone, icon, loading }) {
  const inner = (
    <>
      <span className="dash-stat__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26"><path d={ICONS[icon]} fill="currentColor" /></svg>
      </span>
      <span className="dash-stat__body">
        <span className="dash-stat__n">{loading ? "…" : value ?? "–"}</span>
        <span className="dash-stat__l">{label}</span>
      </span>
    </>
  );
  return to ? (
    <Link to={to} className={`dash-stat dash-stat--${tone}`}>{inner}</Link>
  ) : (
    <div className={`dash-stat dash-stat--${tone}`}>{inner}</div>
  );
}

export function PandaMark() {
  return (
    <svg viewBox="0 0 64 64" width="84" height="84" aria-hidden="true" className="dash-hero__panda">
      <circle cx="16" cy="14" r="8" fill="#111" /><circle cx="48" cy="14" r="8" fill="#111" />
      <circle cx="32" cy="29" r="19" fill="#fff" />
      <ellipse cx="23.5" cy="27" rx="5.2" ry="6.8" fill="#111" transform="rotate(20 23.5 27)" />
      <ellipse cx="40.5" cy="27" rx="5.2" ry="6.8" fill="#111" transform="rotate(-20 40.5 27)" />
      <circle cx="24" cy="27" r="1.9" fill="#fff" /><circle cx="40" cy="27" r="1.9" fill="#fff" />
      <ellipse cx="32" cy="35" rx="3" ry="2.1" fill="#111" />
      <path d="M10 44 Q21 40 32 44 Q43 40 54 44 V59 Q43 55 32 59 Q21 55 10 59 Z" fill="#f5a524" />
      <path d="M12 46 Q21.5 42.7 31 46 V56.5 Q21.5 53.7 12 56.5 Z" fill="#fffaf0" />
      <path d="M33 46 Q42.5 42.7 52 46 V56.5 Q42.5 53.7 33 56.5 Z" fill="#fffaf0" />
      <path d="M32 44 V59" stroke="#d98e12" strokeWidth="1.4" />
      <circle cx="12.5" cy="46.5" r="4" fill="#111" /><circle cx="51.5" cy="46.5" r="4" fill="#111" />
    </svg>
  );
}
