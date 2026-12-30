export default function PassBar({ value }) {
  if (value === null || value === undefined) return "-";
  return (
    <span className="sa-rate">
      <span className="sa-bar"><span style={{ width: `${value}%` }} className={value < 50 ? "is-low" : ""} /></span>
      {value}%
    </span>
  );
}
