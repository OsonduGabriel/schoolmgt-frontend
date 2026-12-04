// Counts for a list of attendance records.
// "Attendance rate" counts Late as attended (Present + Late) / total.
// If the school counts it differently, change it here only.
export function summarize(records) {
  const counts = { Present: 0, Absent: 0, Late: 0 };
  records.forEach((r) => {
    if (counts[r.status] !== undefined) counts[r.status] += 1;
  });

  const total = counts.Present + counts.Absent + counts.Late;
  const rate = total === 0 ? null : Math.round(((counts.Present + counts.Late) / total) * 100);

  return { ...counts, total, rate };
}
