// One number with a label, e.g. "Enrolled courses: 8".
// tone: "default" | "critical" | "clear". children = optional extra content (button, avatars).
export default function StatCard({ label, value, unit, hint, tone = "default", children }) {
  return (
    <div className={"nx-stat nx-stat--" + tone}>
      <p className="nx-stat__label">{label}</p>
      <p className="nx-stat__value">
        {value}
        {unit && <span className="nx-stat__unit"> {unit}</span>}
      </p>
      {hint && <p className="nx-stat__hint">{hint}</p>}
      {children}
    </div>
  );
}