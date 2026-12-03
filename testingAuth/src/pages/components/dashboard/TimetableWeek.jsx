export const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function TimetableWeek({ entries, clashIds = new Set() }) {
  return (
    <div className="nx-scroll">
      <div className="nx-week">
        {weekDays.map((day) => {
          const dayEntries = entries
            .filter((entry) => entry.day === day)
            .sort((a, b) => a.start.localeCompare(b.start));

          return (
            <div className="nx-week__day" key={day}>
              <h3 className="nx-week__dayname">{day}</h3>

              {dayEntries.length === 0 && <p className="nx-week__free">No classes</p>}

              {dayEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={"nx-slot" + (clashIds.has(entry.id) ? " nx-slot--clash" : "")}
                >
                  <p className="nx-slot__code">{entry.code}</p>
                  <p className="nx-slot__title">{entry.title}</p>
                  <p className="nx-slot__meta">{entry.start} - {entry.end}</p>
                  <p className="nx-slot__meta">{entry.venue} | {entry.lecturer}</p>
                  {clashIds.has(entry.id) && <p className="nx-slot__alert">Clash detected</p>}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}