
import { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import HomeIcon from "@mui/icons-material/Home";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CampaignIcon from "@mui/icons-material/Campaign";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import NotificationsIcon from "@mui/icons-material/Notifications";

import { auth, db } from "../config/firebase";
import useRoleGuard from "./hooks/useRoleGuard";

import DashboardLayout from "./components/dashboard/DashboardLayout";
import CourseRepTimetable from "./components/Timetable/CourseRepTimetable";
import StatCard from "../pages/components/dashboard/StatCard";
import EmptyState from "./components/dashboard/EmptyState";

export default function CourseRepDashboard() {
  const navigate = useNavigate();

  const { profile, loading } = useRoleGuard("courseRep");

  const [activeSection, setActiveSection] = useState("overview");

  const [announcements, setAnnouncements] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [readAnnouncementIds, setReadAnnouncementIds] = useState([]);

  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastDepartment, setBroadcastDepartment] = useState("");
  const [broadcastLevel, setBroadcastLevel] = useState("");
  const [broadcastCourse, setBroadcastCourse] = useState("");

  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const userId = profile?.uid || auth.currentUser?.uid;

  const courseRepName = profile?.name || "Course Representative";

  const profileDepartment =
    profile?.department || profile?.Department || "";

  const profileLevel =
    profile?.Student_current_level || profile?.level || "";

  // Sidebar navigation
  const sections = [
    {
      heading: "Class Management",
      items: [
        { id: "overview", label: "Overview", icon: <HomeIcon /> },
        { id: "timetable", label: "Class Timetable", icon: <CalendarMonthIcon /> },
        { id: "clashes", label: "Report a Clash", icon: <WarningAmberIcon /> },
        { id: "courses", label: "My Courses", icon: <MenuBookIcon /> },
      ],
    },
    {
      heading: "Communication",
      items: [
        { id: "announcements", label: "Announcements", icon: <CampaignIcon /> },
        { id: "notifications", label: "Notifications", icon: <NotificationsIcon /> },
      ],
    },
  ];

  // Load default department and level from the Course Rep profile.
  useEffect(() => {
    if (profile) {
      setBroadcastDepartment(profileDepartment);
      setBroadcastLevel(profileLevel);
    }
  }, [profile]);

  // Load admin announcements.
  useEffect(() => {
    if (!userId) return;

    const announcementQuery = query(
      collection(db, "announcements")
    );

    const unsubscribe = onSnapshot(
      announcementQuery,
      (snapshot) => {
        const data = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .filter(
            (item) =>
              item.status === "published" &&
              ["everyone", "courseRep"].includes(item.audience)
          )
          .sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
          });

        setAnnouncements(data);
      },
      (err) => console.error("Announcement listener error:", err)
    );

    return () => unsubscribe();
  }, [userId]);

  // Load Course Rep's own broadcasts.
  useEffect(() => {
    if (!userId) return;

    const broadcastQuery = query(
      collection(db, "broadcasts"),
      where("courseRepId", "==", userId)
    );

    const unsubscribe = onSnapshot(
      broadcastQuery,
      (snapshot) => {
        const data = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
          });

        setBroadcasts(data);
      },
      (err) => console.error("Broadcast listener error:", err)
    );

    return () => unsubscribe();
  }, [userId]);

  // Load ordinary Firebase notifications.
  useEffect(() => {
    if (!userId) return;

    const notificationQuery = query(
      collection(db, "notifications"),
      where("userId", "==", userId)
    );

    const unsubscribe = onSnapshot(
      notificationQuery,
      (snapshot) => {
        const data = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
          });

        setNotifications(data);
      },
      (err) => console.error("Notification listener error:", err)
    );

    return () => unsubscribe();
  }, [userId]);

  // Load locally read admin announcements.
  useEffect(() => {
    if (!userId) return;

    try {
      const saved = JSON.parse(
        localStorage.getItem(`readAnnouncements_${userId}`) || "[]"
      );

      setReadAnnouncementIds(Array.isArray(saved) ? saved : []);
    } catch {
      setReadAnnouncementIds([]);
    }
  }, [userId]);

  // Unread count combines Firebase notifications and admin announcements.
  const unreadNotifications = notifications.filter(
    (item) => item.read !== true
  ).length;

  const unreadAnnouncements = announcements.filter(
    (item) => !readAnnouncementIds.includes(item.id)
  ).length;

  const unreadCount = unreadNotifications + unreadAnnouncements;

  // Publish a class broadcast.
  async function handleBroadcastSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!broadcastTitle.trim() || !broadcastMessage.trim()) {
      setError("Please enter a title and message.");
      return;
    }

    if (!broadcastDepartment.trim() || !broadcastLevel.trim()) {
      setError("Please enter your class department and level.");
      return;
    }

    if (!userId) {
      setError("Your account information could not be loaded.");
      return;
    }

    try {
      setPosting(true);

      await addDoc(collection(db, "broadcasts"), {
        title: broadcastTitle.trim(),
        message: broadcastMessage.trim(),
        department: broadcastDepartment.trim(),
        level: broadcastLevel.trim(),
        course: broadcastCourse.trim(),
        courseRepId: userId,
        courseRepName: courseRepName,
        status: "published",
        createdAt: serverTimestamp(),
      });

      setBroadcastTitle("");
      setBroadcastMessage("");
      setBroadcastCourse("");

      setSuccess("Your class announcement has been published.");
    } catch (err) {
      console.error("Broadcast error:", err);
      setError("Could not publish announcement. Please try again.");
    } finally {
      setPosting(false);
    }
  }

  // Mark all notifications and admin announcements as read.
  async function markAllRead() {
    try {
      const unreadItems = notifications.filter(
        (item) => item.read !== true
      );

      await Promise.all(
        unreadItems.map((item) =>
          updateDoc(doc(db, "notifications", item.id), {
            read: true,
          })
        )
      );

      const allAnnouncementIds = announcements.map(
        (item) => item.id
      );

      const updatedReadIds = [
        ...new Set([...readAnnouncementIds, ...allAnnouncementIds]),
      ];

      localStorage.setItem(
        `readAnnouncements_${userId}`,
        JSON.stringify(updatedReadIds)
      );

      setReadAnnouncementIds(updatedReadIds);
    } catch (err) {
      console.error("Could not mark notifications as read:", err);
    }
  }

  async function handleLogout() {
    await signOut(auth);
    navigate("/login");
  }

  if (loading) {
    return <p>Loading Course Rep Dashboard...</p>;
  }

  const courseRep = {
    name: courseRepName,
    detail: profile?.email || "Course Rep Account",
  };

  const formatDate = (timestamp) => {
    if (!timestamp?.toDate) return "Just now";

    return timestamp.toDate().toLocaleString();
  };

  function renderContent() {
    switch (activeSection) {
      case "overview":
        return (
          <>
            <div className="nx-hero">
              <div className="nx-hero__main">
                <span className="nx-tag">COURSE REPRESENTATIVE</span>
                <h2 className="nx-hero__title">
                  Welcome back, {courseRep.name}
                </h2>
                <p>
                  Here's what's happening with your class today.
                </p>
              </div>
            </div>

            <div className="nx-grid nx-grid--stats">
              <StatCard
                label="Class Broadcasts"
                value={broadcasts.length}
                hint="Published by you"
              />

              <StatCard
                label="Admin Announcements"
                value={announcements.length}
                hint="Updates from admin"
              />

              <StatCard
                label="Notifications"
                value={unreadCount}
                hint="Unread notifications"
              />

              <StatCard
                label="My Class"
                value={profileLevel || "Not set"}
                hint={profileDepartment || "Department not set"}
              />
            </div>

            <div className="nx-card">
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Latest Admin Announcements
                </h3>

                <button
                  className="nx-btn nx-btn--secondary"
                  onClick={() => setActiveSection("announcements")}
                >
                  View All
                </button>
              </div>

              {announcements.length === 0 ? (
                <EmptyState
                  title="No admin announcements"
                  text="Announcements from your administrator will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {announcements.slice(0, 3).map((item) => (
                    <div className="nx-row" key={item.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title}
                        </strong>
                        <p className="nx-muted">{item.message}</p>
                      </div>

                      <span className="nx-tag">
                        {readAnnouncementIds.includes(item.id)
                          ? "Read"
                          : "New"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nx-card">
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Your Recent Class Broadcasts
                </h3>

                <button
                  className="nx-btn nx-btn--secondary"
                  onClick={() => setActiveSection("announcements")}
                >
                  Manage Broadcasts
                </button>
              </div>

              {broadcasts.length === 0 ? (
                <EmptyState
                  title="No class broadcasts yet"
                  text="Publish an announcement to keep your classmates informed."
                />
              ) : (
                <div className="nx-stack">
                  {broadcasts.slice(0, 3).map((item) => (
                    <div className="nx-row" key={item.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title}
                        </strong>
                        <p className="nx-muted">{item.message}</p>
                        <p className="nx-muted">
                          {item.department} · {item.level}
                        </p>
                      </div>

                      <span className="nx-tag">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );

      case "timetable":
        return <CourseRepTimetable />;

      case "clashes":
        return (
          <>
            <h2>Report a Timetable Clash</h2>
            <p>Report overlapping lectures or scheduling problems.</p>

            <EmptyState
              title="No clash reports yet"
              text="Your submitted timetable clash reports will appear here."
            />
          </>
        );

      case "courses":
        return (
          <>
            <h2>My Courses</h2>
            <p>View the courses assigned to your class.</p>

            <EmptyState
              title="No courses loaded"
              text="Your registered class courses will appear here."
            />
          </>
        );

      case "announcements":
        return (
          <>
            <div className="nx-card">
              <h2>Publish a Class Announcement</h2>
              <p>
                Send important class updates to students in your department
                and level.
              </p>

              {error && (
                <p style={{ color: "red" }}>{error}</p>
              )}

              {success && (
                <p style={{ color: "green" }}>{success}</p>
              )}

              <form
                onSubmit={handleBroadcastSubmit}
                className="nx-stack"
              >
                <div>
                  <label>Announcement Title</label>
                  <input
                    type="text"
                    value={broadcastTitle}
                    onChange={(e) =>
                      setBroadcastTitle(e.target.value)
                    }
                    placeholder="e.g. Departmental Meeting"
                    required
                    className="nx-input"
                  />
                </div>

                <div>
                  <label>Message</label>
                  <textarea
                    value={broadcastMessage}
                    onChange={(e) =>
                      setBroadcastMessage(e.target.value)
                    }
                    placeholder="Write your announcement..."
                    rows="4"
                    required
                    className="nx-input"
                  />
                </div>

                <div>
                  <label>Department</label>
                  <input
                    type="text"
                    value={broadcastDepartment}
                    onChange={(e) =>
                      setBroadcastDepartment(e.target.value)
                    }
                    placeholder="e.g. Computer Science"
                    required
                    className="nx-input"
                  />
                </div>

                <div>
                  <label>Level</label>
                  <input
                    type="text"
                    value={broadcastLevel}
                    onChange={(e) =>
                      setBroadcastLevel(e.target.value)
                    }
                    placeholder="e.g. 300L"
                    required
                    className="nx-input"
                  />
                </div>

                <div>
                  <label>Course (Optional)</label>
                  <input
                    type="text"
                    value={broadcastCourse}
                    onChange={(e) =>
                      setBroadcastCourse(e.target.value)
                    }
                    placeholder="e.g. CMP 421"
                    className="nx-input"
                  />
                </div>

                <button
                  type="submit"
                  className="nx-btn nx-btn--primary"
                  disabled={posting}
                >
                  {posting ? "Publishing..." : "Publish Announcement"}
                </button>
              </form>
            </div>

            <div className="nx-card">
              <h2>Announcements from Admin</h2>
              <p>
                Important updates sent to Course Representatives and everyone.
              </p>

              {announcements.length === 0 ? (
                <EmptyState
                  title="No admin announcements"
                  text="New announcements from the administrator will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {announcements.map((item) => (
                    <div className="nx-row" key={item.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title}
                        </strong>
                        <p>{item.message}</p>
                        <p className="nx-muted">
                          {item.createdByName || "Administrator"} ·{" "}
                          {formatDate(item.createdAt)}
                        </p>
                      </div>

                      <span className="nx-tag">
                        {readAnnouncementIds.includes(item.id)
                          ? "Read"
                          : "New"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nx-card">
              <h2>My Published Class Announcements</h2>

              {broadcasts.length === 0 ? (
                <EmptyState
                  title="No class announcements yet"
                  text="Your published class announcements will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {broadcasts.map((item) => (
                    <div className="nx-row" key={item.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title}
                        </strong>
                        <p>{item.message}</p>
                        <p className="nx-muted">
                          {item.department} · {item.level}
                          {item.course ? ` · ${item.course}` : ""}
                        </p>
                        <p className="nx-muted">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>

                      <span className="nx-tag">Published</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );

      case "notifications":
        return (
          <>
            <div className="nx-card">
              <div className="nx-card__head">
                <div>
                  <h2>Notifications</h2>
                  <p>Stay updated with important information.</p>
                </div>

                <button
                  className="nx-btn nx-btn--secondary"
                  onClick={markAllRead}
                  disabled={unreadCount === 0}
                >
                  Mark All as Read
                </button>
              </div>

              {notifications.length === 0 &&
              announcements.length === 0 ? (
                <EmptyState
                  title="No notifications"
                  text="Your notifications and admin announcements will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {announcements.map((item) => (
                    <div className="nx-row" key={`announcement-${item.id}`}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title}
                        </strong>
                        <p>{item.message}</p>
                        <p className="nx-muted">
                          From Administrator · {formatDate(item.createdAt)}
                        </p>
                      </div>

                      <span className="nx-tag">
                        {readAnnouncementIds.includes(item.id)
                          ? "Read"
                          : "Unread"}
                      </span>
                    </div>
                  ))}

                  {notifications.map((item) => (
                    <div className="nx-row" key={item.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {item.title || "Notification"}
                        </strong>
                        <p>{item.message}</p>
                        <p className="nx-muted">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>

                      <span className="nx-tag">
                        {item.read ? "Read" : "Unread"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );

      default:
        return <p>Select a section from the sidebar.</p>;
    }
  }

  return (
    <DashboardLayout
      brand="Nsuk Go"
      brandSub="Course Rep Portal"
      sections={sections}
      activeId={activeSection}
      onNavigate={setActiveSection}
      user={courseRep}
      sessionLabel="Course Rep Dashboard"
      unreadCount={unreadCount}
      onLogout={handleLogout}
    >
      {renderContent()}
    </DashboardLayout>
  );
}

