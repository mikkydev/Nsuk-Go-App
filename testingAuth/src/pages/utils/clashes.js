// Finds timetable clashes: two classes on the same day whose times overlap.
// Times are "HH:MM" strings, so normal string comparison works.
export function findClashes(entries) {
  const clashes = [];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];

      const sameDay = a.day === b.day;
      const overlap = a.start < b.end && b.start < a.end;

      if (sameDay && overlap) {
        clashes.push({ id: a.id + "-" + b.id, first: a, second: b });
      }
    }
  }

  return clashes;
}

// Returns the ids of every entry that is part of a clash (used to highlight cards).
export function clashingIds(clashes) {
  const ids = new Set();
  clashes.forEach((c) => {
    ids.add(c.first.id);
    ids.add(c.second.id);
  });
  return ids;
}