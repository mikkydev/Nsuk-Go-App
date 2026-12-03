import "./courseCard.css";

// One cell of the timetable.
// `type` decides how it looks: "course", "free", "collision" or "meetup"
function CourseCard({ type, code, venue, lecturer, label, courses, note, onAutoFix }) {
  // Empty slot, for example "Assembly Free"
  if (type === "free") {
    return (
      <div className="course-card course-card-free">
        <span className="free-label">{label}</span>
      </div>
    );
  }

  // Two classes at the same time
  if (type === "collision") {
    return (
      <div className="course-card course-card-collision">
        <div className="collision-top">
          <span className="collision-title">COLLISION</span>
          <span className="collision-dot"></span>
        </div>
        <p className="collision-courses">{courses}</p>
        <p className="card-venue">{venue}</p>
        <button type="button" className="autofix-button" onClick={onAutoFix}>
          Auto-Fix Conflict
        </button>
      </div>
    );
  }

  // Free window where students can meet a lecturer
  if (type === "meetup") {
    return (
      <div className="course-card course-card-meetup">
        <span className="meetup-title">MEETUP WINDOW</span>
        <p className="meetup-venue">{venue}</p>
        <p className="meetup-note">{note}</p>
      </div>
    );
  }

  // Normal class
  return (
    <div className="course-card">
      <p className="card-code">{code}</p>
      <p className="card-venue">{venue}</p>
      {lecturer && <p className="card-lecturer">{lecturer}</p>}
    </div>
  );
}

export default CourseCard;