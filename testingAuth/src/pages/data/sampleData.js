// SAMPLE DATA - replace each export with a Firestore query later.
// Keeping it all in one file makes it easy to find and swap.

// TODO(firestore): collection "timetable" filtered by the student's department + level
export const sampleTimetable = [
  { id: "t1", day: "Monday", start: "08:00", end: "10:00", code: "CSC 301", title: "Operating Systems", venue: "LT 1", lecturer: "Dr. A. Musa" },
  { id: "t2", day: "Monday", start: "12:00", end: "14:00", code: "CSC 305", title: "Database Design", venue: "Lab 2", lecturer: "Mrs. H. Bello" },
  { id: "t3", day: "Tuesday", start: "10:00", end: "12:00", code: "MTH 303", title: "Numerical Analysis", venue: "LT 3", lecturer: "Prof. I. Danladi" },
  { id: "t4", day: "Wednesday", start: "09:00", end: "11:00", code: "CSC 307", title: "Software Engineering", venue: "LT 1", lecturer: "Dr. A. Musa" },
  { id: "t5", day: "Wednesday", start: "10:00", end: "12:00", code: "CSC 309", title: "Computer Networks", venue: "Lab 1", lecturer: "Mr. S. Garba" },
  { id: "t6", day: "Thursday", start: "14:00", end: "16:00", code: "GST 301", title: "Entrepreneurship", venue: "LT 5", lecturer: "Dr. K. Aliyu" },
  { id: "t7", day: "Friday", start: "08:00", end: "10:00", code: "CSC 311", title: "Compiler Construction", venue: "LT 2", lecturer: "Mrs. H. Bello" },
  { id: "t8", day: "Friday", start: "13:00", end: "15:00", code: "CSC 305", title: "Database Design (Practical)", venue: "Lab 2", lecturer: "Mrs. H. Bello" },
];

// TODO(firestore): collection "users" where role == "lecturer", plus their consultation slots
export const sampleLecturers = [
  { id: "l1", name: "Dr. A. Musa", department: "Computer Science", status: "In office", slots: ["Mon 15:00", "Wed 14:00", "Thu 11:00"] },
  { id: "l2", name: "Mrs. H. Bello", department: "Computer Science", status: "In office", slots: ["Tue 13:00", "Fri 10:30"] },
  { id: "l3", name: "Mr. S. Garba", department: "Computer Science", status: "Away", slots: ["Thu 09:00"] },
];

// TODO(firestore): collection "meetups" where studentId == current user
export const sampleMeetups = [
  { id: "m1", lecturer: "Dr. A. Musa", slot: "Mon 15:00", reason: "Project topic approval", status: "approved" },
  { id: "m2", lecturer: "Mrs. H. Bello", slot: "Fri 10:30", reason: "Database assignment feedback", status: "pending" },
  { id: "m3", lecturer: "Mr. S. Garba", slot: "Thu 09:00", reason: "Lab report clarification", status: "rejected" },
];

// TODO(firestore): collection "notifications" where userId == current user
export const sampleNotifications = [
  { id: "n1", text: "Dr. A. Musa approved your meetup for Mon 15:00.", time: "2 hours ago", read: false },
  { id: "n2", text: "CSC 309 venue changed to Lab 1 on Wednesday.", time: "Yesterday", read: false },
  { id: "n3", text: "Mr. S. Garba declined your meetup request.", time: "2 days ago", read: true },
];

// TODO(firestore): current academic session (settings document)
export const sampleSession = "Academic Session 2026/2027 - Harmattan";

// TODO(firestore): collection "broadcasts" posted by the course rep of the student's class
export const sampleBroadcasts = [
  { id: "b1", from: "Course Rep", text: "CSC 309 test moved to Thursday. Bring your calculators.", time: "1 hour ago" },
  { id: "b2", from: "Course Rep", text: "Submit the CSC 305 ERD assignment before Friday 4 PM.", time: "Yesterday" },
];