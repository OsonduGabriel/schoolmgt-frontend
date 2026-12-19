import LayoutRenderer from "../../layout/LayoutRenderer.jsx";

// One report card drawn from grading-scheme data with the chosen layout.
export default function SchemeReportCard({ card, layout, showPrint = true }) {
  return (
    <div className="rc">
      {showPrint && (
        <div className="rc-actions no-print">
          <button className="btn btn--outline btn--sm" onClick={() => window.print()}>Print</button>
        </div>
      )}
      {!card.summary?.hasResults && (
        <p className="notice no-print" role="status">No marks have been entered for this student in {card.term.name}, {card.term.session}.</p>
      )}
      <LayoutRenderer layout={layout} data={card} />
    </div>
  );
}
