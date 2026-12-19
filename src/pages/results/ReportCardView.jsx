import { useMemo } from "react";
import useAuth from "../../hooks/useAuth";
import LayoutRenderer from "../../layout/LayoutRenderer.jsx";
import { LEGACY } from "../../layout/index.js";
import { legacyToCard } from "../../layout/legacyAdapter.js";

// The report card of the earlier results table (CA /40 + Exam /60, grades A-F), in the layout of the
// school's printed card. It is now drawn by the layout renderer from the built-in "classic" layout
// (src/layout/layouts/classic.js), so a school's own design and this card share one engine.
// Nothing is calculated here: every number, rank, position and verdict is the API's.
export default function ReportCardView({ data }) {
  const { school: sessionSchool } = useAuth();
  const card = useMemo(() => legacyToCard(data, sessionSchool), [data, sessionSchool]);

  return (
    <div className="rc">
      <div className="rc-actions no-print">
        <button className="btn btn--outline btn--sm" onClick={() => window.print()}>Print</button>
      </div>
      <LayoutRenderer layout={LEGACY} data={card} />
    </div>
  );
}
