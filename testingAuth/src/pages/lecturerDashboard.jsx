
import { useState, useEffect, useRef } from "react";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import NotificationsIcon from "@mui/icons-material/Notifications";
import PersonIcon from "@mui/icons-material/Person";
import CampaignIcon from "@mui/icons-material/Campaign";
import DashboardIcon from "@mui/icons-material/Dashboard";

import { auth, db } from "../config/firebase";

import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

import useRoleGuard from "./hooks/useRoleGuard";

import DashboardLayout from "./components/dashboard/DashboardLayout";
import StatCard from "../pages/components/dashboard/StatCard";
import StatusBadge from "../pages/components/dashboard/StatusBadge";
import EmptyState from "./components/dashboard/EmptyState";
import LoadingState from "./components/dashboard/LoadingState";

// Timetable day helper
function normalizeTimetableDay(day = "") {
  const value = String(day).trim().toLowerCase();

  const dayMap = {
    mon: "Monday", monday: "Monday",
    tue: "Tuesday", tues: "Tuesday", tuesday: "Tuesday",
    wed: "Wednesday", wednesday: "Wednesday",
    thu: "Thursday", thur: "Thursday", thurs: "Thursday", thursday: "Thursday",
    fri: "Friday", friday: "Friday",
    sat: "Saturday", saturday: "Saturday",
    sun: "Sunday", sunday: "Sunday",
  };

  return dayMap[value] || (value ? value.charAt(0).toUpperCase() + value.slice(1) : "");
}

function normalizeMatchValue(value = "") {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ");
}

const weekDayOrder = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const statusTone = {
  pending: "warning",
  approved: "clear",
  rejected: "critical",
};

export default function LecturerDashboard() {
  const navigate = useNavigate();
  const { profile, loading } = useRoleGuard("lecturer");

  const [page, setPage] = useState("overview");
  const [selectedDay, setSelectedDay] = useState("Monday");

  const [meetups, setMeetups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState([]);

  const [announcementToast, setAnnouncementToast] = useState(null);

  const [timetable, setTimetable] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [timetableError, setTimetableError] = useState("");

  const hasLoadedAnnouncements = useRef(false);
  const announcementTimer = useRef(null);

  // Listen for Admin-approved timetable entries assigned to this lecturer.
  useEffect(() => {
    if (!profile?.uid) {
      setTimetable([]);
      setTimetableLoading(false);
      return;
    }

    setTimetableLoading(true);
    setTimetableError("");

    const publishedQuery = query(
      collection(db, "timetable"),
      where("status", "==", "published")
    );

    const unsubscribe = onSnapshot(
      publishedQuery,
      (snapshot) => {
        const lecturerNameValue = normalizeMatchValue(profile?.name);
        const lecturerEmailValue = normalizeMatchValue(profile?.email);

        const assignedLectures = snapshot.docs
          .map((item) => {
            const data = item.data();

            return {
              id: item.id,
              ...data,
              code: data.courseCode || data.code || "",
              title: data.courseTitle || data.title || "",
              day: normalizeTimetableDay(data.day || ""),
              start: data.start || "",
              end: data.end || "",
              venue: data.venue || "",
              level: data.level || "",
              lecturer: data.lecturer || "",
            };
          })
          .filter((lecture) => {
            const lectureName = normalizeMatchValue(lecture.lecturer);
            const lectureEmail = normalizeMatchValue(lecture.lecturerEmail);

            return (
              lecture.lecturerId === profile.uid ||
              (lecturerNameValue && lectureName === lecturerNameValue) ||
              (lecturerEmailValue && lectureEmail === lecturerEmailValue)
            );
          });

        assignedLectures.sort((a, b) => {
          const dayDifference =
            (weekDayOrder[a.day] || 99) - (weekDayOrder[b.day] || 99);

          if (dayDifference !== 0) return dayDifference;

          return String(a.start).localeCompare(String(b.start));
        });

        setTimetable(assignedLectures);
        setTimetableLoading(false);
        setTimetableError("");
      },
      (error) => {
        console.error("Error loading lecturer timetable:", error);
        setTimetableError(
          "Unable to load your timetable. Please refresh and try again."
        );
        setTimetableLoading(false);
      }
    );

    return unsubscribe;
  }, [profile?.uid, profile?.name, profile?.email]);

  // Listen for meetup requests addressed to this lecturer
  useEffect(() => {
    if (!profile?.uid) return;

    const requestsQuery = query(
      collection(db, "meetups"),
      where("lecturerId", "==", profile.uid)
    );

    const unsubscribe = onSnapshot(
      requestsQuery,
      (snapshot) => {
        const requests = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        requests.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setMeetups(requests);
      },
      (error) => {
        console.error("Error loading meetup requests:", error);
      }
    );

    return unsubscribe;
  }, [profile?.uid]);

  // Load lecturer's own notifications from Firestore
  useEffect(() => {
    if (!profile?.uid) return;

    const notificationsQuery = query(
      collection(db, "notifications"),
      where("userId", "==", profile.uid)
    );

    const unsubscribe = onSnapshot(
      notificationsQuery,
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

        setNotifications(list);
      },
      (error) => {
        console.error("Error loading lecturer notifications:", error);
      }
    );

    return unsubscribe;
  }, [profile?.uid]);

  // Load live Admin announcements for lecturers
  useEffect(() => {
    if (!profile?.uid) {
      setAnnouncements([]);
      setReadAnnouncementIds([]);
      return;
    }

    hasLoadedAnnouncements.current = false;
    setAnnouncementToast(null);

    // Load previously read announcements for this lecturer
    try {
      const savedReads = JSON.parse(
        localStorage.getItem(`readAnnouncements_${profile.uid}`) || "[]"
      );

      setReadAnnouncementIds(
        Array.isArray(savedReads) ? savedReads : []
      );
    } catch (error) {
      console.error("Could not load saved announcement reads:", error);
      setReadAnnouncementIds([]);
    }

    const unsubscribe = onSnapshot(
      collection(db, "announcements"),
      (snapshot) => {
        const records = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .filter((item) => {
            const audience = String(item.audience || "").toLowerCase();

            return (
              item.status === "published" &&
              ["everyone", "lecturer"].includes(audience)
            );
          });

        records.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        // Show a popup only for announcements added after initial loading
        if (hasLoadedAnnouncements.current) {
          const newAnnouncement = snapshot.docChanges().find(
            (change) =>
              change.type === "added" &&
              records.some((item) => item.id === change.doc.id)
          );

          if (newAnnouncement) {
            const announcement = newAnnouncement.doc.data();

            setAnnouncementToast({
              title: announcement.title || "New Announcement",
              message:
                announcement.message ||
                "A new academic announcement is available.",
            });

            clearTimeout(announcementTimer.current);

            announcementTimer.current = setTimeout(() => {
              setAnnouncementToast(null);
            }, 6000);
          }
        }

        hasLoadedAnnouncements.current = true;
        setAnnouncements(records);
      },
      (error) => {
        console.error("Error loading lecturer announcements:", error);
      }
    );

    return () => {
      unsubscribe();
      clearTimeout(announcementTimer.current);
    };
  }, [profile?.uid]);

  // Logout
  async function handleLogout() {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error(error);
      alert("Unable to log out. Please try again.");
    }
  }

  // Approve or reject meetup and notify student
  async function updateMeetup(id, newStatus) {
    const selectedMeetup = meetups.find((item) => item.id === id);

    if (!selectedMeetup) {
      alert("Meetup request not found.");
      return;
    }

    if (!selectedMeetup.studentId) {
      alert("Student ID is missing from this meetup request.");
      console.error("Missing studentId:", selectedMeetup);
      return;
    }

    if (!["approved", "rejected"].includes(newStatus)) {
      return;
    }

    try {
      await updateDoc(doc(db, "meetups", id), {
        status: newStatus,
        respondedAt: serverTimestamp(),
      });

      await addDoc(collection(db, "notifications"), {
        userId: selectedMeetup.studentId,
        meetupId: id,

        title:
          newStatus === "approved"
            ? "Meetup Request Approved"
            : "Meetup Request Rejected",

        message:
          "Your lecturer " +
          (profile?.name || "Lecturer") +
          " has " +
          newStatus +
          " your meetup request.",

        status: newStatus,
        read: false,
        createdAt: serverTimestamp(),
      });

      alert(
        newStatus === "approved"
          ? "Meetup approved and student notified!"
          : "Meetup rejected and student notified!"
      );
    } catch (error) {
      console.error("Unable to update meetup or notify student:", error);

      alert(
        "The meetup status may have been updated, but notification delivery failed. Check Firestore rules and the console."
      );
    }
  }

  // Mark notifications and announcements as read
  async function markAllRead() {
    try {
      const unread = notifications.filter((item) => !item.read);

      await Promise.all(
        unread.map((item) =>
          updateDoc(doc(db, "notifications", item.id), {
            read: true,
          })
        )
      );

      // Save announcement read status separately for this lecturer
      const announcementIds = announcements.map((item) => item.id);

      setReadAnnouncementIds(announcementIds);

      if (profile?.uid) {
        localStorage.setItem(
          `readAnnouncements_${profile.uid}`,
          JSON.stringify(announcementIds)
        );
      }
    } catch (error) {
      console.error("Could not mark notifications as read:", error);
      alert("Unable to update notifications.");
    }
  }

  if (loading) return <LoadingState />;

  const lecturerName = profile?.name || "Lecturer";
  const firstName = lecturerName.split(" ")[0];

  // Unread count includes notifications and announcements
  const unreadCount =
    notifications.filter((item) => !item.read).length +
    announcements.filter(
      (item) => !readAnnouncementIds.includes(item.id)
    ).length;

  const pendingCount = meetups.filter(
    (item) => item.status === "pending"
  ).length;

  const todayName = new Date().toLocaleDateString("en-US", {
    weekday: "long",
  });

  const todaysClasses = timetable.filter(
    (item) => item.day === todayName
  );

  const selectedClasses = timetable.filter(
    (item) => item.day === selectedDay
  );

  // SIDEBAR
  const sections = [
    {
      heading: "Lecturer workspace",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: <DashboardIcon />,
        },
        {
          id: "timetable",
          label: "My Timetable",
          icon: <CalendarMonthIcon />,
        },
        {
          id: "meetups",
          label: "Meetup Requests",
          icon: <EventAvailableIcon />,
          badge: pendingCount > 0 ? pendingCount + " Pending" : null,
        },
        {
          id: "notifications",
          label: "Notifications",
          icon: <NotificationsIcon />,
          badge: unreadCount > 0 ? String(unreadCount) : null,
        },
        {
          id: "announcements",
          label: "Announcements",
          icon: <CampaignIcon />,
          badge:
            announcements.filter(
              (item) => !readAnnouncementIds.includes(item.id)
            ).length > 0
              ? String(
                  announcements.filter(
                    (item) => !readAnnouncementIds.includes(item.id)
                  ).length
                )
              : null,
        },
      ],
    },
  ];

  const footerSections = [
    {
      heading: "Account",
      items: [
        {
          id: "profile",
          label: "My Profile",
          icon: <PersonIcon />,
        },
      ],
    },
  ];

  // OVERVIEW PAGE
  const overviewPage = (
    <>
      <div className="nx-notice">
        Your teaching timetable, meetup requests, notifications and
        announcements are connected to Firebase.
      </div>

      <section className="nx-card nx-hero">
        <div className="nx-hero__main">
          <div className="nx-hero__tags">
            <span className="nx-tag">Lecturer Portal</span>

            {profile?.department && (
              <span className="nx-tag">{profile.department}</span>
            )}
          </div>

          <h1 className="nx-hero__title">
            Welcome back, {firstName}
          </h1>

          <p className="nx-muted">
            Manage your teaching schedule and student consultation requests.
          </p>
        </div>

        <div className="nx-hero__actions">
          <button
            className="nx-btn nx-btn--primary"
            onClick={() => setPage("timetable")}
          >
            View timetable
          </button>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={() => setPage("meetups")}
          >
            Review requests
          </button>
        </div>
      </section>

      <div className="nx-grid nx-grid--stats">
        <StatCard
          label="ASSIGNED LECTURES"
          value={timetable.length}
          hint="Scheduled this week"
        />

        <StatCard
          label="TODAY'S LECTURES"
          value={todaysClasses.length}
          hint="Based on today's schedule"
        />

        <StatCard
          label="PENDING REQUESTS"
          value={pendingCount}
          tone={pendingCount > 0 ? "warning" : "clear"}
          hint="Awaiting your response"
        />

        <StatCard
          label="APPROVED MEETUPS"
          value={
            meetups.filter((item) => item.status === "approved").length
          }
          hint="Consultations approved"
        />
      </div>

      <div className="nx-columns">
        <section className="nx-card">
          <div className="nx-card__head">
            <h2 className="nx-card__title">Today's Schedule</h2>

            <button
              className="nx-btn nx-btn--secondary"
              onClick={() => setPage("timetable")}
            >
              Full timetable
            </button>
          </div>

          <div className="nx-stack">
            {timetableLoading ? (
              <LoadingState />
            ) : timetableError ? (
              <p className="nx-muted">{timetableError}</p>
            ) : todaysClasses.length === 0 ? (
              <EmptyState
                title="No lectures scheduled today"
                text="Enjoy your free day. Your next teaching session will appear here."
              />
            ) : (
              todaysClasses.map((item) => (
                <div className="nx-row" key={item.id}>
                  <div className="nx-row__main">
                    <p className="nx-row__title">
                      {item.code} — {item.title}
                    </p>

                    <p className="nx-muted">
                      {item.start} - {item.end} | {item.venue} | {item.level}
                    </p>
                  </div>

                  <StatusBadge tone="clear">Scheduled</StatusBadge>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="nx-card">
          <div className="nx-card__head">
            <h2 className="nx-card__title">Recent Meetup Requests</h2>

            <button
              className="nx-btn nx-btn--secondary"
              onClick={() => setPage("meetups")}
            >
              View all
            </button>
          </div>

          <div className="nx-stack">
            {meetups
              .filter((item) => item.status === "pending")
              .slice(0, 3)
              .map((item) => (
                <div className="nx-row" key={item.id}>
                  <div className="nx-row__main">
                    <p className="nx-row__title">{item.student}</p>

                    <p className="nx-muted">
                      {item.course} | {item.date}
                    </p>
                  </div>

                  <StatusBadge tone="warning">Pending</StatusBadge>
                </div>
              ))}

            {pendingCount === 0 && (
              <EmptyState
                title="No pending requests"
                text="New student requests will appear here."
              />
            )}
          </div>
        </section>
      </div>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Department Announcements</h2>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={() => setPage("announcements")}
          >
            View announcements
          </button>
        </div>

        <div className="nx-stack">
          {announcements.length === 0 ? (
            <EmptyState
              title="No announcements yet"
              text="New announcements from the Admin will appear here."
            />
          ) : (
            announcements.slice(0, 3).map((item) => (
              <div className="nx-board__item" key={item.id}>
                <p className="nx-row__title">
                  {item.title || "Announcement"}
                </p>

                <p>{item.message}</p>

                <p className="nx-muted">
                  {item.createdAt?.toDate
                    ? item.createdAt.toDate().toLocaleString()
                    : "Recently published"}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );

  // TIMETABLE PAGE
  const timetablePage = (
    <>
      <h1 className="nx-page-title">My Teaching Timetable</h1>

      <div className="nx-notice">
        This timetable shows lectures approved by the Admin and assigned to your lecturer profile.
      </div>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Weekly Schedule</h2>

          <StatusBadge tone="clear">
            {timetable.length} Lectures
          </StatusBadge>
        </div>

        <div className="nx-tabs" role="tablist">
          {days.map((day) => (
            <button
              key={day}
              role="tab"
              aria-selected={selectedDay === day}
              className={
                "nx-tab" +
                (selectedDay === day ? " nx-tab--active" : "")
              }
              onClick={() => setSelectedDay(day)}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="nx-stack">
          {timetableLoading ? (
            <LoadingState />
          ) : timetableError ? (
            <p className="nx-muted">{timetableError}</p>
          ) : timetable.length === 0 ? (
            <EmptyState
              title="No assigned lectures yet"
              text="Published lectures assigned to your lecturer profile will appear here. Check that the lecturer name submitted by the Course Rep matches your profile name."
            />
          ) : selectedClasses.length === 0 ? (
            <EmptyState
              title={"No lectures on " + selectedDay}
              text="Select another day to view your teaching schedule."
            />
          ) : (
            selectedClasses.map((item) => (
              <div className="nx-row" key={item.id}>
                <div className="nx-row__main">
                  <p className="nx-row__title">
                    {item.code} — {item.title}
                  </p>

                  <p className="nx-muted">
                    {item.level} | {item.venue}
                  </p>

                  <p className="nx-muted">
                    {item.start} - {item.end}
                  </p>
                </div>

                <StatusBadge tone="clear">Scheduled</StatusBadge>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );

  // MEETUPS PAGE
  const meetupsPage = (
    <>
      <h1 className="nx-page-title">Student Meetup Requests</h1>

      <div className="nx-notice">
        These requests are loaded from Firebase. Approving or rejecting a
        request updates its status and sends a notification to the student.
      </div>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Consultation Requests</h2>

          <StatusBadge tone={pendingCount > 0 ? "warning" : "clear"}>
            {pendingCount} Pending
          </StatusBadge>
        </div>

        <div className="nx-stack">
          {meetups.length === 0 && (
            <EmptyState
              title="No meetup requests"
              text="Student consultation requests will appear here."
            />
          )}

          {meetups.map((item) => (
            <div className="nx-row" key={item.id}>
              <div className="nx-row__main">
                <p className="nx-row__title">
                  {item.student || "Student"}
                </p>

                <p className="nx-muted">
                  {item.matric || "No matric number"} |{" "}
                  {item.course || "General consultation"}
                </p>

                <p className="nx-muted">
                  {item.date || "Date not provided"}
                  {item.time && item.time !== "Requested time"
                    ? " at " + item.time
                    : ""}
                </p>

                <p>{item.reason || "No reason provided."}</p>

                {item.status === "pending" && (
                  <div className="nx-hero__actions">
                    <button
                      className="nx-btn nx-btn--primary"
                      onClick={() => updateMeetup(item.id, "approved")}
                    >
                      Approve
                    </button>

                    <button
                      className="nx-btn nx-btn--secondary"
                      onClick={() => updateMeetup(item.id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>

              <StatusBadge tone={statusTone[item.status] || "warning"}>
                {item.status || "pending"}
              </StatusBadge>
            </div>
          ))}
        </div>
      </section>
    </>
  );

  // NOTIFICATIONS PAGE
  // Combines ordinary notifications and Admin announcements
  const combinedNotifications = [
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
          <h2 className="nx-card__title">Latest Updates</h2>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark all as read
          </button>
        </div>

        <div className="nx-stack">
          {combinedNotifications.length === 0 && (
            <EmptyState
              title="No notifications"
              text="Notifications and announcements sent to you will appear here."
            />
          )}

          {combinedNotifications.map((item) => (
            <div
              className="nx-row"
              key={`${item.type}-${item.id}`}
            >
              <div className="nx-row__main">
                <p className="nx-row__title">
                  {item.type === "announcement"
                    ? "📢 " + (item.title || "Announcement")
                    : item.title || "Notification"}
                </p>

                <p>
                  {item.message || item.text || "You have a new update."}
                </p>

                <p className="nx-muted">
                  {item.createdAt?.toDate
                    ? item.createdAt.toDate().toLocaleString()
                    : "Just now"}
                </p>
              </div>

              {!item.read && (
                <StatusBadge tone="warning">Unread</StatusBadge>
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  );

  // ANNOUNCEMENTS PAGE
  const announcementsPage = (
    <>
      <h1 className="nx-page-title">Announcements</h1>

      <div className="nx-notice">
        Important updates published by the Admin for lecturers and the university community.
      </div>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Department Updates</h2>

          <StatusBadge tone="clear">
            {announcements.length} Announcements
          </StatusBadge>
        </div>

        <div className="nx-stack">
          {announcements.length === 0 ? (
            <EmptyState
              title="No announcements yet"
              text="When the Admin publishes announcements for lecturers or everyone, they will appear here."
            />
          ) : (
            announcements.map((item) => {
              const isRead = readAnnouncementIds.includes(item.id);

              return (
                <div className="nx-row" key={item.id}>
                  <div className="nx-row__main">
                    <p className="nx-row__title">
                      {item.title || "Announcement"}
                    </p>

                    <p>{item.message}</p>

                    <p className="nx-muted">
                      Posted by {item.createdByName || "Administrator"}
                    </p>

                    <p className="nx-muted">
                      {item.createdAt?.toDate
                        ? item.createdAt.toDate().toLocaleString()
                        : "Recently published"}
                    </p>
                  </div>

                  <StatusBadge tone={isRead ? "clear" : "warning"}>
                    {isRead ? "Read" : "New"}
                  </StatusBadge>
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );

  // PROFILE PAGE
  const profilePage = (
    <>
      <h1 className="nx-page-title">My Profile</h1>

      <section className="nx-card">
        <div className="nx-card__head">
          <h2 className="nx-card__title">Lecturer Information</h2>

          <StatusBadge tone="clear">Signed in</StatusBadge>
        </div>

        <div className="nx-stack">
          <div className="nx-row">
            <div className="nx-row__main">
              <p className="nx-muted">Full name</p>
              <p className="nx-row__title">{lecturerName}</p>
            </div>
          </div>

          <div className="nx-row">
            <div className="nx-row__main">
              <p className="nx-muted">Email address</p>
              <p className="nx-row__title">
                {profile?.email || "Not provided"}
              </p>
            </div>
          </div>

          <div className="nx-row">
            <div className="nx-row__main">
              <p className="nx-muted">Department</p>
              <p className="nx-row__title">
                {profile?.department || "Not provided"}
              </p>
            </div>
          </div>

          <div className="nx-row">
            <div className="nx-row__main">
              <p className="nx-muted">Account role</p>
              <p className="nx-row__title">Lecturer</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );

  // PAGE ROUTING
  const pages = {
    overview: overviewPage,
    timetable: timetablePage,
    meetups: meetupsPage,
    notifications: notificationsPage,
    announcements: announcementsPage,
    profile: profilePage,
  };

  return (
    <DashboardLayout
      brand="Nsuk Go"
      brandSub="Lecturer Portal"
      sections={sections}
      footerSections={footerSections}
      activeId={page}
      onNavigate={setPage}
      user={{
        name: lecturerName,
        detail: profile?.email || "Lecturer",
      }}
      sessionLabel="Lecturer Dashboard"
      unreadCount={unreadCount}
      onLogout={handleLogout}
    >
      {announcementToast && (
        <div
          className="nx-notice"
          role="status"
          style={{
            marginBottom: "16px",
            borderLeft: "4px solid #16a34a",
          }}
        >
          <strong>
            📢 {announcementToast.title}
          </strong>

          <p>{announcementToast.message}</p>

          <button
            className="nx-btn nx-btn--secondary"
            onClick={() => {
              setAnnouncementToast(null);
              setPage("announcements");
            }}
          >
            View announcement
          </button>
        </div>
      )}

      {pages[page] || overviewPage}
    </DashboardLayout>
  );
}
