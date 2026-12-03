
import { useState, useEffect, useRef } from "react";
import { auth, db } from "../config/firebase";

import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
} from "firebase/firestore";

import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import NotificationsIcon from "@mui/icons-material/Notifications";
import VideoCallIcon from "@mui/icons-material/VideoCall";
import ForumIcon from "@mui/icons-material/Forum";
import CampaignIcon from "@mui/icons-material/Campaign";
import PersonIcon from "@mui/icons-material/Person";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";

import useRoleGuard from "./hooks/useRoleGuard";
import { findClashes, clashingIds } from "./utils/clashes";

import {
  sampleSession,
  sampleBroadcasts,
} from "../pages/data/sampleData";

import DashboardLayout from "./components/dashboard/DashboardLayout";
import StatCard from "../pages/components/dashboard/StatCard";
import StatusBadge from "../pages/components/dashboard/StatusBadge";
import EmptyState from "./components/dashboard/EmptyState";
import LoadingState from "./components/dashboard/LoadingState";
import TimetableWeek, {
  weekDays,
} from "./components/dashboard/TimetableWeek";

// Meetup status badge colours
const meetupTone = {
  approved: "clear",
  pending: "warning",
  rejected: "critical",
};

// Convert time to minutes
function toMinutes(time = "00:00") {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// Convert minutes to hours label
function hoursLabel(minutes) {
  const hours = minutes / 60;
  return hours + (hours === 1 ? " hr" : " hrs");
}

// Convert Course Rep day values to full weekday names
function normalizeTimetableDay(day = "") {
  const days = {
    MON: "Monday",
    TUE: "Tuesday",
    WED: "Wednesday",
    THU: "Thursday",
    FRI: "Friday",
    SAT: "Saturday",
    SUN: "Sunday",
  };

  const value = String(day).trim();

  return (
    days[value.toUpperCase()] ||
    value.charAt(0).toUpperCase() +
      value.slice(1).toLowerCase()
  );
}

// Generate lecturer initials
function initials(name = "Lecturer") {
  return name
    .replace(/^(Dr|Mrs|Mr|Prof)\.?\s*/i, "")
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// Safely read announcement read status
function getSavedAnnouncementReads(studentId) {
  try {
    const saved = localStorage.getItem(
      `readAnnouncements_${studentId}`
    );

    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not read saved announcements:", error);
    return [];
  }
}

function StudentDashboard() {
  const navigate = useNavigate();

  const { profile, loading } = useRoleGuard("student");

  const [page, setPage] = useState("home");

  const now = new Date();

  const todayName = now.toLocaleDateString("en-US", {
    weekday: "long",
  });

  const nowTime = now.toTimeString().slice(0, 5);

  const [selectedDay, setSelectedDay] = useState(
    weekDays.includes(todayName) ? todayName : "Monday"
  );

  // Live timetable data
  const [timetable, setTimetable] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [timetableError, setTimetableError] = useState("");

  // Firestore data
  const [meetups, setMeetups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState([]);
  const [lecturers, setLecturers] = useState([]);

  // Live notification popup
  const [toast, setToast] = useState(null);

  const hasLoadedNotifications = useRef(false);
  const hasLoadedAnnouncements = useRef(false);
  const notificationTimer = useRef(null);

  // Booking form
  const [lecturerId, setLecturerId] = useState("");
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [formMessage, setFormMessage] = useState("");

  // Logout
  async function userSignOut() {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Sign out error:", error);
      alert("Error signing out.");
    }
  }

  // Load Admin-approved/published lectures
  useEffect(() => {
    setTimetableLoading(true);
    setTimetableError("");

    const publishedQuery = query(
      collection(db, "timetable"),
      where("status", "==", "published")
    );

    const unsubscribe = onSnapshot(
      publishedQuery,
      (snapshot) => {
        const publishedLectures = snapshot.docs.map((item) => {
          const data = item.data();

          return {
            id: item.id,
            ...data,
            code: data.courseCode || data.code || "",
            title: data.courseTitle || data.title || "",
            day: normalizeTimetableDay(data.day),
            lecturer: data.lecturer || "",
            venue: data.venue || "",
            start: data.start || "",
            end: data.end || "",
          };
        });

        publishedLectures.sort((a, b) => {
          const dayDifference =
            weekDays.indexOf(a.day) - weekDays.indexOf(b.day);

          return dayDifference !== 0
            ? dayDifference
            : a.start.localeCompare(b.start);
        });

        setTimetable(publishedLectures);
        setTimetableLoading(false);
      },
      (error) => {
        console.error("Could not load published timetable:", error);

        setTimetableError(
          "Unable to load the published timetable. Please check your connection and Firestore permissions."
        );

        setTimetableLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // Load lecturers from Firestore
  useEffect(() => {
    const q = query(
      collection(db, "users"),
      where("role", "==", "lecturer")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setLecturers(list);

        setLecturerId((current) =>
          list.some((lecturer) => lecturer.id === current)
            ? current
            : list[0]?.id || ""
        );
      },
      (error) => {
        console.error("Could not load lecturers:", error);
      }
    );

    return unsubscribe;
  }, []);

  // Listen for this student's meetup requests
  useEffect(() => {
    const studentId = profile?.uid || auth.currentUser?.uid;

    if (!studentId) return;

    const q = query(
      collection(db, "meetups"),
      where("studentId", "==", studentId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setMeetups(list);
      },
      (error) => {
        console.error("Could not load meetup requests:", error);
      }
    );

    return unsubscribe;
  }, [profile?.uid]);

  // Listen for ordinary notifications
  useEffect(() => {
    const studentId = profile?.uid || auth.currentUser?.uid;

    if (!studentId) return;

    hasLoadedNotifications.current = false;

    const q = query(
      collection(db, "notifications"),
      where("userId", "==", studentId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        // Show popup only for notifications received after initial load
        if (hasLoadedNotifications.current) {
          const newNotifications = snapshot
            .docChanges()
            .filter((change) => change.type === "added");

          if (newNotifications.length > 0) {
            const latest = newNotifications[0].doc.data();

            setToast({
              title: latest.title || "New Notification",
              message:
                latest.message || "You have received a new update.",
            });

            clearTimeout(notificationTimer.current);

            notificationTimer.current = setTimeout(() => {
              setToast(null);
            }, 6000);
          }
        }

        hasLoadedNotifications.current = true;
        setNotifications(list);
      },
      (error) => {
        console.error("Could not load notifications:", error);
      }
    );

    return () => {
      unsubscribe();
      clearTimeout(notificationTimer.current);
    };
  }, [profile?.uid]);

  // Listen for Admin announcements
  useEffect(() => {
    const studentId = profile?.uid || auth.currentUser?.uid;

    if (!studentId) return;

    hasLoadedAnnouncements.current = false;

    // Restore this student's saved read announcements
    setReadAnnouncementIds(
      getSavedAnnouncementReads(studentId)
    );

    const unsubscribe = onSnapshot(
      collection(db, "announcements"),
      (snapshot) => {
        const records = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .filter((item) => {
            const audience = String(
              item.audience || ""
            ).toLowerCase();

            return (
              item.status === "published" &&
              ["everyone", "student"].includes(audience)
            );
          });

        records.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        // Show popup for newly published announcements
        if (hasLoadedAnnouncements.current) {
          const newAnnouncement = snapshot.docChanges().find(
            (change) =>
              change.type === "added" &&
              records.some(
                (announcement) =>
                  announcement.id === change.doc.id
              )
          );

          if (newAnnouncement) {
            const announcement = newAnnouncement.doc.data();

            setToast({
              title: announcement.title || "New Announcement",
              message:
                announcement.message ||
                "A new academic announcement is available.",
            });

            clearTimeout(notificationTimer.current);

            notificationTimer.current = setTimeout(() => {
              setToast(null);
            }, 6000);
          }
        }

        hasLoadedAnnouncements.current = true;
        setAnnouncements(records);
      },
      (error) => {
        console.error("Could not load announcements:", error);
      }
    );

    return () => {
      unsubscribe();
      clearTimeout(notificationTimer.current);
    };
  }, [profile?.uid]);

  if (loading) return <LoadingState />;

  // TIMETABLE DATA
  const sortedWeek = [...timetable].sort((a, b) => {
    const dayDifference =
      weekDays.indexOf(a.day) - weekDays.indexOf(b.day);

    return dayDifference !== 0
      ? dayDifference
      : a.start.localeCompare(b.start);
  });

  const clashes = findClashes(timetable);
  const clashIds = clashingIds(clashes);

  // NEXT CLASS
  const todayClasses = sortedWeek.filter(
    (entry) => entry.day === todayName
  );

  const nextToday = todayClasses.find(
    (entry) => entry.start > nowTime
  );

  const todayIndex = weekDays.indexOf(todayName);

  const laterThisWeek = sortedWeek.find(
    (entry) => weekDays.indexOf(entry.day) > todayIndex
  );

  const nextClass = nextToday || laterThisWeek || sortedWeek[0];

  let nextLabel = "";

  if (nextClass && nextToday) {
    const minutesAway =
      toMinutes(nextToday.start) - toMinutes(nowTime);

    nextLabel =
      minutesAway < 60
        ? "Next in " + minutesAway + " mins"
        : "Next in " +
          Math.floor(minutesAway / 60) +
          " hr " +
          (minutesAway % 60) +
          " mins";
  } else if (nextClass) {
    nextLabel = "Next: " + nextClass.day + " " + nextClass.start;
  }

  // STATISTICS
  const enrolledCourses = new Set(
    timetable.map((entry) => entry.code)
  ).size;

  const weeklyMinutes = timetable.reduce(
    (total, entry) =>
      total + (toMinutes(entry.end) - toMinutes(entry.start)),
    0
  );

  const teachingDays = new Set(
    timetable.map((entry) => entry.day)
  ).size;

  const activeMeetups = meetups.filter(
    (meetup) => meetup.status !== "rejected"
  );

  const bookedNames = [
    ...new Set(activeMeetups.map((meetup) => meetup.lecturer)),
  ].join(" & ");

  // Combined unread count
  const unreadNotifications = notifications.filter(
    (notification) => !notification.read
  ).length;

  const unreadAnnouncements = announcements.filter(
    (announcement) =>
      !readAnnouncementIds.includes(announcement.id)
  ).length;

  const unreadCount =
    unreadNotifications + unreadAnnouncements;

  // Mark notifications AND announcements as read
  async function markAllRead() {
    try {
      const unreadItems = notifications.filter(
        (item) => !item.read
      );

      await Promise.all(
        unreadItems.map((item) =>
          updateDoc(doc(db, "notifications", item.id), {
            read: true,
          })
        )
      );

      const announcementIds = announcements.map(
        (announcement) => announcement.id
      );

      const studentId = profile?.uid || auth.currentUser?.uid;

      if (studentId) {
        localStorage.setItem(
          `readAnnouncements_${studentId}`,
          JSON.stringify(announcementIds)
        );
      }

      setReadAnnouncementIds(announcementIds);
    } catch (error) {
      console.error("Could not mark items as read:", error);
      alert("Unable to update notifications. Please try again.");
    }
  }

  // LECTURER BOOKING
  const chosenLecturer = lecturers.find(
    (lecturer) => lecturer.id === lecturerId
  );

  async function bookMeetup(event) {
    event.preventDefault();

    if (!auth.currentUser) {
      setFormMessage("Please sign in again before booking.");
      return;
    }

    if (!chosenLecturer || !slot || !reason.trim()) {
      setFormMessage("Please complete all booking details.");
      return;
    }

    try {
      const booking = {
        studentId: auth.currentUser.uid,
        student: profile?.name || "Student",
        matric: profile?.matric || "Not provided",
        lecturerId: chosenLecturer.id,
        lecturer: chosenLecturer.name || "Lecturer",
        course: "General consultation",
        slot,
        date: slot,
        time: "To be confirmed",
        reason: reason.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, "meetups"), booking);

      setSlot("");
      setReason("");
      setFormMessage("Meetup request successfully sent!");
    } catch (error) {
      console.error("Booking error:", error);

      setFormMessage(
        "Booking failed. Check Firestore rules and try again."
      );
    }
  }

  // SIDEBAR
  const sections = [
    {
      heading: "Academic operations",
      items: [
        {
          id: "home",
          label: "Timetable & Matrix",
          icon: <CalendarMonthIcon />,
        },
        {
          id: "clashes",
          label: "Clash Detector",
          icon: <WarningAmberIcon />,
          badge:
            clashes.length > 0
              ? clashes.length +
                (clashes.length === 1 ? " Clash" : " Clashes")
              : null,
        },
        {
          id: "meetups",
          label: "Book Lecturer",
          icon: <EventAvailableIcon />,
        },
        {
          id: "notifications",
          label: "Notifications",
          icon: <NotificationsIcon />,
          badge: unreadCount > 0 ? unreadCount : null,
        },
        {
          id: "announcements",
          label: "Announcements",
          icon: <CampaignIcon />,
          badge:
            unreadAnnouncements > 0
              ? unreadAnnouncements
              : null,
        },
        {
          id: "video",
          label: "Video Meet Room",
          icon: <VideoCallIcon />,
          soon: true,
        },
        {
          id: "messages",
          label: "Messages & Directory",
          icon: <ForumIcon />,
          soon: true,
        },
      ],
    },
  ];

  const footerSections = [
    {
      heading: "Student portal",
      items: [
        {
          id: "profile",
          label: "My Profile & Courses",
          icon: <PersonIcon />,
          soon: true,
        },
        {
          id: "help",
          label: "Help Desk & Rules",
          icon: <HelpOutlinedIcon />,
          soon: true,
        },
      ],
    },
  ];

  // TIMETABLE TIMELINE
  function buildTimeline() {
    const dayEntries = sortedWeek.filter(
      (entry) => entry.day === selectedDay
    );

    const dayClashes = clashes.filter(
      (clash) => clash.first.day === selectedDay
    );

    const shown = new Set();
    const items = [];

    dayEntries.forEach((entry) => {
      if (shown.has(entry.id)) return;

      const clash = dayClashes.find(
        (item) =>
          item.first.id === entry.id ||
          item.second.id === entry.id
      );

      if (clash) {
        shown.add(clash.first.id);
        shown.add(clash.second.id);

        const start =
          clash.first.start < clash.second.start
            ? clash.first.start
            : clash.second.start;

        const end =
          clash.first.end > clash.second.end
            ? clash.first.end
            : clash.second.end;

        items.push({
          key: clash.id,
          type: "clash",
          clash,
          start,
          end,
        });
      } else {
        shown.add(entry.id);

        items.push({
          key: entry.id,
          type: "class",
          entry,
          start: entry.start,
          end: entry.end,
        });
      }
    });

    return items;
  }

  function CourseDetails({ entry }) {
    return (
      <>
        <p className="nx-classcard__title">
          {entry.code} - {entry.title}
        </p>

        <div className="nx-classcard__meta">
          <span>{entry.lecturer}</span>
          <span>{entry.venue}</span>
        </div>
      </>
    );
  }

  const timeline = buildTimeline();

  const timetableCard = (
    <section className="nx-card">
      <div className="nx-card__head">
        <h2 className="nx-card__title">Timetable</h2>

        {clashes.length > 0 && (
          <StatusBadge tone="critical">
            Clashes shown in red
          </StatusBadge>
        )}
      </div>

      {timetableLoading ? (
        <p className="nx-muted">Loading published timetable...</p>
      ) : timetableError ? (
        <p style={{ color: "red" }}>{timetableError}</p>
      ) : timetable.length === 0 ? (
        <EmptyState
          title="No published lectures yet"
          text="Approved lectures from your Course Representative will appear here."
        />
      ) : null}

      {!timetableLoading &&
        !timetableError &&
        timetable.length > 0 && (
          <>
            <div className="nx-tabs" role="tablist">
              {weekDays.map((day) => (
                <button
                  key={day}
                  role="tab"
                  aria-selected={selectedDay === day}
                  className={
                    "nx-tab" +
                    (selectedDay === day ? " nx-tab--active" : "") +
                    (day === todayName ? " nx-tab--today" : "")
                  }
                  onClick={() => setSelectedDay(day)}
                >
                  {day.slice(0, 3)}
                </button>
              ))}

              <button
                role="tab"
                aria-selected={selectedDay === "Week"}
                className={
                  "nx-tab" +
                  (selectedDay === "Week" ? " nx-tab--active" : "")
                }
                onClick={() => setSelectedDay("Week")}
              >
                Week
              </button>
            </div>

            {selectedDay === "Week" ? (
              <TimetableWeek
                entries={timetable}
                clashIds={clashIds}
              />
            ) : (
              <div className="nx-timeline">
                {timeline.length === 0 && (
                  <EmptyState
                    title={"No classes on " + selectedDay}
                    text="Pick another day or open the Week tab."
                  />
                )}

                {timeline.map((item) => (
                  <div
                    className="nx-timeline__item"
                    key={item.key}
                  >
                    <div
                      className={
                        "nx-time" +
                        (item.type === "clash"
                          ? " nx-time--clash"
                          : "")
                      }
                    >
                      <p className="nx-time__start">
                        {item.start}
                      </p>

                      <p className="nx-time__end">
                        {item.end}
                      </p>

                      {item.type === "clash" && (
                        <StatusBadge tone="critical">
                          Clash
                        </StatusBadge>
                      )}
                    </div>

                    {item.type === "class" ? (
                      <div className="nx-classcard">
                        <CourseDetails entry={item.entry} />

                        <p className="nx-muted">
                          {hoursLabel(
                            toMinutes(item.entry.end) -
                              toMinutes(item.entry.start)
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="nx-overlap">
                        <p className="nx-overlap__title">
                          Overlap detected: two classes at the
                          same time
                        </p>

                        <div className="nx-overlap__pair">
                          <div className="nx-overlap__course">
                            <CourseDetails
                              entry={item.clash.first}
                            />
                          </div>

                          <div className="nx-overlap__course">
                            <CourseDetails
                              entry={item.clash.second}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
    </section>
  );

  // BOOKING CARD
  const bookingCard = (
    <section className="nx-card">
      <div className="nx-card__head">
        <h2 className="nx-card__title">Book a lecturer</h2>

        {chosenLecturer && (
          <StatusBadge
            tone={
              chosenLecturer.status === "Away"
                ? "neutral"
                : "clear"
            }
          >
            {chosenLecturer.status || "Available"}
          </StatusBadge>
        )}
      </div>

      <form className="nx-stack" onSubmit={bookMeetup}>
        <div className="nx-field">
          <label htmlFor="lecturer">Lecturer</label>

          <select
            id="lecturer"
            className="nx-input"
            value={lecturerId}
            onChange={(event) => {
              setLecturerId(event.target.value);
              setSlot("");
            }}
          >
            {lecturers.length === 0 ? (
              <option value="">No lecturers found</option>
            ) : (
              lecturers.map((lecturer) => (
                <option key={lecturer.id} value={lecturer.id}>
                  {lecturer.name || lecturer.email || "Lecturer"}
                </option>
              ))
            )}
          </select>
        </div>

        {chosenLecturer && (
          <div className="nx-advisor">
            <div
              className={
                "nx-avatar" +
                (chosenLecturer.status === "Away"
                  ? " nx-avatar--away"
                  : "")
              }
            >
              {initials(chosenLecturer.name || "Lecturer")}
            </div>

            <div>
              <p className="nx-row__title">
                {chosenLecturer.name || "Lecturer"}
              </p>

              <p className="nx-muted">
                {chosenLecturer.department ||
                  "Department not specified"}
              </p>
            </div>
          </div>
        )}

        <div className="nx-field">
          <label>Open consultation windows</label>

          <div className="nx-slots">
            {(
              chosenLecturer?.slots?.length
                ? chosenLecturer.slots
                : [
                    "Monday 10:00 AM",
                    "Tuesday 12:00 PM",
                    "Wednesday 2:00 PM",
                  ]
            ).map((availableSlot) => (
              <button
                type="button"
                key={availableSlot}
                className={
                  "nx-slotbtn" +
                  (slot === availableSlot
                    ? " nx-slotbtn--chosen"
                    : "")
                }
                onClick={() => setSlot(availableSlot)}
                aria-pressed={slot === availableSlot}
              >
                {availableSlot}
              </button>
            ))}
          </div>
        </div>

        <div className="nx-field">
          <label htmlFor="reason">What is it about?</label>

          <input
            id="reason"
            className="nx-input"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Project topic approval"
          />
        </div>

        <button
          type="submit"
          className="nx-btn nx-btn--primary nx-btn--block"
          disabled={!chosenLecturer || !slot || !reason.trim()}
        >
          Book consultation
        </button>

        {formMessage && (
          <p className="nx-muted">{formMessage}</p>
        )}
      </form>
    </section>
  );

  // BROADCASTS
  const broadcastsCard = (
    <section className="nx-card">
      <div className="nx-card__head">
        <h2 className="nx-card__title">Rep broadcasts</h2>
      </div>

      <div className="nx-board">
        {sampleBroadcasts.map((broadcast) => (
          <div className="nx-board__item" key={broadcast.id}>
            <p>{broadcast.text}</p>

            <p className="nx-muted">
              {broadcast.from} | {broadcast.time}
            </p>
          </div>
        ))}
      </div>
    </section>
  );

  // HOME PAGE
  const firstName = (profile?.name || "Student").split(" ")[0];

  const homePage = (
    <>
      <div className="nx-notice">
        Your timetable loads Admin-approved lectures from
        Firestore. Lecturer booking requests, notifications and
        Admin announcements are connected.
      </div>

      <section className="nx-card nx-hero">
        <div className="nx-hero__main">
          <div className="nx-hero__tags">
            {profile?.faculty && (
              <span className="nx-tag">{profile.faculty}</span>
            )}

            {profile?.department && (
              <span className="nx-tag">{profile.department}</span>
            )}

            {profile?.Student_current_level && (
              <span className="nx-tag">
                Level {profile.Student_current_level}
              </span>
            )}

            {profile?.matric && (
              <span className="nx-tag">{profile.matric}</span>
            )}
          </div>

          <h1 className="nx-hero__title">
            Welcome back, {firstName}
          </h1>

          {nextClass && (
            <div className="nx-next">
              <span className="nx-next__label">{nextLabel}</span>

              <p className="nx-next__title">
                {nextClass.code} - {nextClass.title}
              </p>

              <p className="nx-muted">
                {nextClass.venue} | {nextClass.lecturer} |{" "}
                {nextClass.start} - {nextClass.end}
              </p>
            </div>
          )}
        </div>

        <div className="nx-hero__actions">
          <button
            className="nx-btn nx-btn--primary"
            onClick={() => setPage("clashes")}
          >
            Check my clashes
          </button>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={() => setPage("meetups")}
          >
            Book a lecturer
          </button>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={() => setPage("announcements")}
          >
            View announcements
            {unreadAnnouncements > 0 &&
              ` (${unreadAnnouncements})`}
          </button>
        </div>
      </section>

      <div className="nx-grid nx-grid--stats">
        <StatCard
          label="ENROLLED COURSES"
          value={enrolledCourses}
          hint="From your timetable"
        />

        <StatCard
          label="WEEKLY LECTURE HOURS"
          value={weeklyMinutes / 60}
          unit="hrs"
          hint={"Across " + teachingDays + " days"}
        />

        <StatCard
          label="ACTIVE SCHEDULE CLASHES"
          value={clashes.length}
          tone={clashes.length > 0 ? "critical" : "clear"}
          hint={
            clashes.length > 0
              ? clashes[0].first.code +
                " vs " +
                clashes[0].second.code
              : "No overlaps"
          }
        >
          {clashes.length > 0 && (
            <button
              className="nx-btn nx-btn--danger"
              onClick={() => setPage("clashes")}
            >
              View clashes
            </button>
          )}
        </StatCard>

        <StatCard
          label="BOOKED CONSULTATIONS"
          value={activeMeetups.length}
          hint={bookedNames || "None yet"}
        />
      </div>

      <div className="nx-columns">
        {timetableCard}

        <div className="nx-stack">
          {bookingCard}
          {broadcastsCard}
        </div>
      </div>
    </>
  );

  // CLASHES PAGE
  const clashesPage = (
    <>
      <h1 className="nx-page-title">Clash Detector</h1>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">
            Timetable clash check
          </h2>

          {clashes.length > 0 ? (
            <StatusBadge tone="critical">
              {clashes.length} detected
            </StatusBadge>
          ) : (
            <StatusBadge tone="clear">All clear</StatusBadge>
          )}
        </div>

        <div className="nx-stack">
          {clashes.length === 0 && (
            <EmptyState
              title="No clashes found"
              text="None of your classes overlap this week."
            />
          )}

          {clashes.map((clash) => (
            <div
              key={clash.id}
              className="nx-row nx-row--clash"
            >
              <div className="nx-row__main">
                <p className="nx-row__title">
                  {clash.first.code} overlaps {clash.second.code}
                </p>

                <p className="nx-muted">
                  {clash.first.day}: {clash.first.start}-
                  {clash.first.end} ({clash.first.venue}) and{" "}
                  {clash.second.start}-{clash.second.end} (
                  {clash.second.venue})
                </p>
              </div>

              <StatusBadge tone="critical">
                Critical clash
              </StatusBadge>
            </div>
          ))}
        </div>

        {clashes.length > 0 && (
          <p className="nx-muted" style={{ marginTop: "1rem" }}>
            To fix a clash, ask your course representative to
            submit a timetable correction.
          </p>
        )}
      </section>
    </>
  );

  // MEETUPS PAGE
  const meetupsPage = (
    <>
      <h1 className="nx-page-title">Book Lecturer</h1>

      <div className="nx-notice">
        Choose a lecturer and submit a consultation request.
        Your request status updates here when the lecturer responds.
      </div>

      <div className="nx-grid nx-grid--two">
        {bookingCard}

        <section className="nx-card">
          <div className="nx-card__head">
            <h2 className="nx-card__title">My requests</h2>
          </div>

          <div className="nx-stack">
            {meetups.length === 0 && (
              <EmptyState
                title="No requests yet"
                text="Pick a lecturer and a time to send one."
              />
            )}

            {meetups.map((meetup) => (
              <div key={meetup.id} className="nx-row">
                <div className="nx-row__main">
                  <p className="nx-row__title">
                    {meetup.lecturer} | {meetup.slot || meetup.date}
                  </p>

                  <p className="nx-muted">{meetup.reason}</p>
                </div>

                <StatusBadge
                  tone={meetupTone[meetup.status] || "neutral"}
                >
                  {meetup.status || "pending"}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );

  // ANNOUNCEMENTS PAGE
  const announcementsPage = (
    <>
      <h1 className="nx-page-title">Announcements</h1>

      <div className="nx-notice">
        Stay updated with academic information and notices
        published by the University Administrator.
      </div>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">
            Academic announcements
          </h2>

          {unreadAnnouncements > 0 && (
            <StatusBadge tone="warning">
              {unreadAnnouncements} new
            </StatusBadge>
          )}
        </div>

        <div className="nx-stack">
          {announcements.length === 0 && (
            <EmptyState
              title="No announcements yet"
              text="New announcements from the Administrator will appear here."
            />
          )}

          {announcements.map((announcement) => {
            const isRead = readAnnouncementIds.includes(
              announcement.id
            );

            return (
              <div
                className="nx-row"
                key={announcement.id}
              >
                <div className="nx-row__main">
                  <p className="nx-row__title">
                    {announcement.title || "Announcement"}
                  </p>

                  <p>{announcement.message}</p>

                  <p className="nx-muted">
                    Published by{" "}
                    {announcement.createdByName ||
                      "Administrator"}
                    {" | "}
                    {announcement.createdAt?.toDate
                      ? announcement.createdAt
                          .toDate()
                          .toLocaleString()
                      : "Recently published"}
                  </p>
                </div>

                <StatusBadge
                  tone={isRead ? "clear" : "warning"}
                >
                  {isRead ? "Read" : "New"}
                </StatusBadge>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );

  // NOTIFICATIONS PAGE
  const combinedUpdates = [
    ...notifications.map((item) => ({
      ...item,
      type: "notification",
    })),

    ...announcements.map((item) => ({
      ...item,
      type: "announcement",
      read: readAnnouncementIds.includes(item.id),
    })),
  ].sort(
    (a, b) =>
      (b.createdAt?.toMillis?.() || 0) -
      (a.createdAt?.toMillis?.() || 0)
  );

  const notificationsPage = (
    <>
      <h1 className="nx-page-title">Notifications</h1>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Latest updates</h2>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark all as read
          </button>
        </div>

        <div className="nx-stack">
          {combinedUpdates.length === 0 && (
            <EmptyState
              title="No notifications"
              text="Lecturer replies, timetable changes and academic announcements will show up here."
            />
          )}

          {combinedUpdates.map((item) => (
            <div
              className="nx-row"
              key={`${item.type}-${item.id}`}
            >
              <div className="nx-row__main">
                <p className="nx-row__title">
                  {item.type === "announcement"
                    ? `📢 ${item.title || "Announcement"}`
                    : item.title || "Notification"}
                </p>

                <p>
                  {item.message ||
                    item.text ||
                    "You have a new update."}
                </p>

                <p className="nx-muted">
                  {item.createdAt?.toDate
                    ? item.createdAt.toDate().toLocaleString()
                    : item.time || "Just now"}
                </p>
              </div>

              {!item.read && (
                <StatusBadge tone="warning">
                  Unread
                </StatusBadge>
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  );

  // PAGE ROUTING
  const pages = {
    home: homePage,
    clashes: clashesPage,
    meetups: meetupsPage,
    notifications: notificationsPage,
    announcements: announcementsPage,
  };

  return (
    <>
      {/* LIVE NOTIFICATION POPUP */}
      {toast && (
        <div
          role="alert"
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            zIndex: 99999,
            background: "#166534",
            color: "#ffffff",
            padding: "18px",
            borderRadius: "10px",
            width: "300px",
            maxWidth: "85vw",
            boxShadow: "0 5px 20px rgba(0,0,0,0.2)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              marginBottom: "8px",
            }}
          >
            <strong>{toast.title}</strong>

            <button
              onClick={() => setToast(null)}
              aria-label="Close notification"
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                fontSize: "22px",
                cursor: "pointer",
              }}
            >
              ×
            </button>
          </div>

          <p>{toast.message}</p>

          <button
            onClick={() => {
              setToast(null);
              setPage("notifications");
            }}
            style={{
              marginTop: "12px",
              background: "#ffffff",
              color: "#166534",
              border: "none",
              borderRadius: "6px",
              padding: "8px 12px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            View notifications
          </button>
        </div>
      )}

      <DashboardLayout
        sections={sections}
        footerSections={footerSections}
        activeId={page}
        onNavigate={setPage}
        user={{
          name: profile?.name || "Student",
          detail: profile?.matric || "Student",
        }}
        sessionLabel={sampleSession}
        unreadCount={unreadCount}
        onLogout={userSignOut}
      >
        {pages[page] || homePage}
      </DashboardLayout>
    </>
  );
}

export default StudentDashboard;
