import "./Recommendation.css";

// Green bar under the timetable that shows the algorithm's suggestion
function Recommendation({ text }) {
  return (
    <div className="recommendation">
      <div className="recommendation-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l4.5 4.5L19 7" />
        </svg>
      </div>
      <div>
        <p className="recommendation-title">NSUK Algorithm Recommendation:</p>
        <p className="recommendation-text">{text}</p>
      </div>
    </div>
  );
}

export default Recommendation;