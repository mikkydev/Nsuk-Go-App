import "./MeetupCard.css";

// Floating card for a 1-on-1 meeting with a lecturer.
// lecturer = { name, department, time, office, status, photo (optional) }
function MeetupCard({ lecturer }) {
  // If there is no photo, show the first letter of the name
  const firstLetter = lecturer.name.charAt(0);

  return (
    <aside className="meetup-card">
      <div className="meetup-card-top">
        <span className="meetup-card-label">DIRECT 1-ON-1 MEETUP</span>
        <span className="meetup-card-status">
          <span className="status-dot"></span>
          {lecturer.status}
        </span>
      </div>

      <div className="meetup-card-person">
        {lecturer.photo ? (
          <img className="meetup-card-avatar" src={lecturer.photo} alt={lecturer.name} />
        ) : (
          <div className="meetup-card-avatar meetup-card-initial">{firstLetter}</div>
        )}
        <div>
          <p className="meetup-card-name">{lecturer.name}</p>
          <p className="meetup-card-dept">{lecturer.department}</p>
        </div>
      </div>

      <div className="meetup-card-info">
        <span className="meetup-card-time">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {lecturer.time}
        </span>
        <span className="meetup-card-office">{lecturer.office}</span>
      </div>

      <div className="meetup-card-actions">
        <button type="button" className="meetup-btn meetup-btn-primary">
          Book Office Visit
        </button>
        <button type="button" className="meetup-btn meetup-btn-secondary">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <rect x="2" y="6" width="13" height="12" rx="2" />
            <path d="M15 10l7-4v12l-7-4" />
          </svg>
          Join Call
        </button>
      </div>
    </aside>
  );
}

export default MeetupCard;