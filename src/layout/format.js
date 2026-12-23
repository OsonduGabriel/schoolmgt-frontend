// Display-only helpers shared by the layout engine and the older report pages.
// Nothing here calculates a mark: the server's numbers are only formatted.

// 2012-03-04 -> 04/03/2012
export function formatDate(value) {
  if (!value) return "";
  const [y, m, d] = String(value).slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : String(value);
}

// 1 -> 1st, 2 -> 2nd, 11 -> 11th. Null stays "-" (the rank itself always comes from the server).
export function ordinal(n) {
  if (n === null || n === undefined) return "-";
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}

// Roll number = last two digits of the registration number (same rule as the server: utils/reportData.js)
export function rollNumber(admissionNumber) {
  const digits = /(\d+)\D*$/.exec(String(admissionNumber ?? ""))?.[1];
  return digits ? digits.slice(-2).padStart(2, "0") : null;
}
