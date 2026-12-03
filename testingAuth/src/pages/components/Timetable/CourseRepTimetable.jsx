
import { useEffect, useState } from "react";
import { auth, db } from "../../../config/firebase";

import {
  collection,
  addDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

import CourseCard from "./CourseCard";
import "./TimeTable.css";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI"];

const TIME_SLOTS = [
  { label: "08:00 AM - 10:00 AM", start: "08:00", end: "10:00" },
  { label: "10:00 AM - 12:00 PM", start: "10:00", end: "12:00" },
  { label: "12:00 PM - 02:00 PM", start: "12:00", end: "14:00" },
  { label: "02:00 PM - 04:00 PM", start: "14:00", end: "16:00" },
];

const EMPTY_FORM = {
  code: "",
  title: "",
  lecturer: "",
  venue: "",
  day: "MON",
  start: "08:00",
  end: "10:00",
};

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function formatTime(time) {
  if (!time) return "";

  const [hour, minute] = time.split(":");
  const h = Number(hour);
  const suffix = h >= 12 ? "PM" : "AM";
  const formattedHour = h % 12 || 12;

  return `${formattedHour}:${minute} ${suffix}`;
}

function CourseRepTimetable() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Listen for timetable entries from Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "timetable"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setLectures(records);
        setLoading(false);
      },
      (err) => {
        console.error("Timetable loading error:", err);
        setError("Unable to load timetable. Check your Firebase permissions.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // Check whether the new lecture clashes with an existing lecture
  function findClash(newLecture) {
    return lectures.find((existing) => {
      if (existing.day !== newLecture.day) {
        return false;
      }

      if (!existing.start || !existing.end) {
        return false;
      }

      // Ignore rejected entries
      if (existing.status === "rejected") {
        return false;
      }

      const overlaps =
        newLecture.start < existing.end &&
        newLecture.end > existing.start;

      if (!overlaps) {
        return false;
      }

      const sameVenue =
        normalize(existing.venue) === normalize(newLecture.venue);

      const sameLecturer =
        normalize(existing.lecturer) === normalize(newLecture.lecturer);

      const sameClass =
        normalize(existing.department) === normalize(newLecture.department) &&
        normalize(existing.level) === normalize(newLecture.level);

      if (sameVenue) {
        return {
          ...existing,
          reason: "The venue is already occupied during this period.",
        };
      }

      if (sameLecturer) {
        return {
          ...existing,
          reason: "This lecturer already has another lecture at this time.",
        };
      }

      if (sameClass) {
        return {
          ...existing,
          reason: "Your class already has another lecture at this time.",
        };
      }

      return false;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!auth.currentUser) {
      setError("Please log in again before submitting a lecture.");
      return;
    }

    if (
      !form.code.trim() ||
      !form.title.trim() ||
      !form.lecturer.trim() ||
      !form.venue.trim()
    ) {
      setError("Please fill in all the lecture details.");
      return;
    }

    if (form.start >= form.end) {
      setError("The ending time must be later than the starting time.");
      return;
    }

    const newLecture = {
      code: form.code.trim().toUpperCase(),
      courseCode: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      courseTitle: form.title.trim(),
      lecturer: form.lecturer.trim(),
      venue: form.venue.trim(),
      day: form.day,
      start: form.start,
      end: form.end,
      department: "Computer Science",
      level: "300L",
    };

    const clash = findClash(newLecture);

    if (clash) {
      setError(
        `TIMETABLE CLASH: ${clash.reason || "Time overlap detected"}. Conflicting course: ${
          clash.first?.code || clash.second?.code || "Existing lecture"
        }.`
      );
      return;
    }

    try {
      setSubmitting(true);

      await addDoc(collection(db, "timetable"), {
        ...newLecture,
        postedBy: auth.currentUser.uid,
        postedByName:
          auth.currentUser.displayName ||
          auth.currentUser.email ||
          "Course Representative",
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSuccess(
        "Lecture submitted successfully! It is awaiting Admin approval."
      );

      setForm(EMPTY_FORM);
    } catch (err) {
      console.error("Lecture submission error:", err);
      setError(
        "Lecture could not be submitted. Check your internet connection and Firestore rules."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Build the timetable grid from Firestore records
  function getLectureForSlot(day, slot) {
    return lectures.find(
      (lecture) =>
        lecture.day === day &&
        lecture.start === slot.start &&
        lecture.end === slot.end &&
        lecture.status !== "rejected"
    );
  }

  const myLectures = lectures
    .filter(
      (lecture) => lecture.postedBy === auth.currentUser?.uid
    )
    .sort((a, b) => {
      const dayDifference =
        DAYS.indexOf(a.day) - DAYS.indexOf(b.day);

      return dayDifference || a.start.localeCompare(b.start);
    });

  return (
    <section className="timetable">
      <header className="timetable-header">
        <div className="timetable-title">
          <span className="timetable-dot"></span>

          <h2>300L Computer Science</h2>

          <span className="timetable-badge">
            Semester 2
          </span>
        </div>
      </header>

      {/* Lecture submission form */}
      <div className="nx-card" style={{ marginBottom: "24px" }}>
        <div className="nx-card__head">
          <h3 className="nx-card__title">
            Submit a New Lecture
          </h3>
        </div>

        <p className="nx-muted">
          Add your class lecture details below. The system will check
          for timetable clashes before sending the lecture to the Admin.
        </p>

        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "14px",
              marginTop: "18px",
            }}
          >
            <div>
              <label>Course Code</label>
              <input
                type="text"
                name="code"
                value={form.code}
                onChange={handleChange}
                placeholder="e.g. CMP 421"
                required
                style={{ width: "100%", padding: "12px" }}
              />
            </div>

            <div>
              <label>Course Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Software Engineering"
                required
                style={{ width: "100%", padding: "12px" }}
              />
            </div>

            <div>
              <label>Lecturer</label>
              <input
                type="text"
                name="lecturer"
                value={form.lecturer}
                onChange={handleChange}
                placeholder="e.g. Dr. Danladi"
                required
                style={{ width: "100%", padding: "12px" }}
              />
            </div>

            <div>
              <label>Venue</label>
              <input
                type="text"
                name="venue"
                value={form.venue}
                onChange={handleChange}
                placeholder="e.g. Computer Lab 1"
                required
                style={{ width: "100%", padding: "12px" }}
              />
            </div>

            <div>
              <label>Day</label>
              <select
                name="day"
                value={form.day}
                onChange={handleChange}
                style={{ width: "100%", padding: "12px" }}
              >
                {DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Starting Time</label>
              <select
                name="start"
                value={form.start}
                onChange={handleChange}
                style={{ width: "100%", padding: "12px" }}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {formatTime(slot.start)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Ending Time</label>
              <select
                name="end"
                value={form.end}
                onChange={handleChange}
                style={{ width: "100%", padding: "12px" }}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.end} value={slot.end}>
                    {formatTime(slot.end)}
                  </option>
                ))}
                <option value="18:00">6:00 PM</option>
              </select>
            </div>
          </div>

          {error && (
            <p
              style={{
                color: "#dc2626",
                background: "#fee2e2",
                padding: "12px",
                borderRadius: "8px",
                marginTop: "16px",
              }}
            >
              {error}
            </p>
          )}

          {success && (
            <p
              style={{
                color: "#15803d",
                background: "#dcfce7",
                padding: "12px",
                borderRadius: "8px",
                marginTop: "16px",
              }}
            >
              {success}
            </p>
          )}

          <button
            type="submit"
            className="nx-btn nx-btn--primary"
            disabled={submitting}
            style={{ marginTop: "18px" }}
          >
            {submitting ? "Submitting..." : "Submit Lecture for Approval"}
          </button>
        </form>
      </div>

      {/* Timetable grid */}
      <div className="timetable-scroll">
        <div className="timetable-grid">
          <div className="grid-label">TIME</div>

          {TIME_SLOTS.map((slot) => (
            <div className="grid-time" key={slot.start}>
              {slot.label}
            </div>
          ))}

          {DAYS.map((day) => (
            <div className="timetable-row" key={day}>
              <div className="grid-day">{day}</div>

              {TIME_SLOTS.map((slot) => {
                const lecture = getLectureForSlot(day, slot);

                return (
                  <CourseCard
                    key={`${day}-${slot.start}`}
                    type={lecture ? "course" : "free"}
                    code={lecture?.courseCode || ""}
                    venue={lecture?.venue || ""}
                    lecturer={lecture?.lecturer || ""}
                    label={lecture ? "" : "Free Period"}
                    onAutoFix={() => {}}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Course Rep submissions */}
      <div className="nx-card" style={{ marginTop: "24px" }}>
        <div className="nx-card__head">
          <h3 className="nx-card__title">
            My Lecture Submissions
          </h3>
        </div>

        {loading ? (
          <p>Loading timetable...</p>
        ) : myLectures.length === 0 ? (
          <p className="nx-muted">
            You have not submitted any lectures yet.
          </p>
        ) : (
          <div className="nx-stack">
            {myLectures.map((lecture) => (
              <div className="nx-row" key={lecture.id}>
                <div className="nx-row__main">
                  <strong className="nx-row__title">
                    {lecture.courseCode} — {lecture.courseTitle}
                  </strong>

                  <p className="nx-muted">
                    {lecture.day} · {formatTime(lecture.start)} -{" "}
                    {formatTime(lecture.end)} · {lecture.venue}
                  </p>

                  <p className="nx-muted">
                    Lecturer: {lecture.lecturer}
                  </p>
                </div>

                <span className="nx-tag">
                  {lecture.status || "Pending"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default CourseRepTimetable;
