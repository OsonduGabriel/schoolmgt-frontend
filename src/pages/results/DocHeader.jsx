// The heading shared by the report card and the transcript: the country and ministry lines
// (English on the left, French on the right), the school's name, address and telephone number,
// then a rule. Edit COUNTRY_LINES (or set it to null) for a school outside Cameroon.
const COUNTRY_LINES = {
  left: ["REPUBLIC OF CAMEROON", "MINISTRY OF SECONDARY EDUCATION"],
  right: ["REPUBLIQUE DU CAMEROUN", "MINISTERE DES ENSEIGNEMENTS SECONDAIRES"],
};

function SchoolLines({ school, align }) {
  const contact = [school?.address, school?.phone ? `Tel: ${school.phone}` : null].filter(Boolean).join(" - ");
  return (
    <div className={`rc-head__col rc-head__col--${align}`}>
      {COUNTRY_LINES && COUNTRY_LINES[align].map((line) => <div key={line}>{line}</div>)}
      <div className="rc-head__school">{school?.name || "School"}</div>
      {contact && <div>{contact}</div>}
    </div>
  );
}

export default function DocHeader({ school, title }) {
  return (
    <header className="rc-head">
      <div className="rc-head__row">
        <SchoolLines school={school} align="left" />
        <SchoolLines school={school} align="right" />
      </div>
      <hr className="rc-head__rule" />
      <h3 className="rc-title">{title}</h3>
    </header>
  );
}

// 2012-03-04 -> 04/03/2012 (display only)
export function formatDate(value) {
  if (!value) return "";
  const [y, m, d] = String(value).slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : String(value);
}

// 1 -> 1st, 2 -> 2nd, 11 -> 11th (display only; the rank itself comes from the server)
export function ordinal(n) {
  if (n === null || n === undefined) return "-";
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}
