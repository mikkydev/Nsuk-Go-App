
import { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import HomeIcon from "@mui/icons-material/Home";
import PeopleIcon from "@mui/icons-material/People";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CampaignIcon from "@mui/icons-material/Campaign";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";

import { auth, db } from "../config/firebase";

import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

import useRoleGuard from "./hooks/useRoleGuard";
import DashboardLayout from "./components/dashboard/DashboardLayout";
import StatCard from "../pages/components/dashboard/StatCard";
import EmptyState from "./components/dashboard/EmptyState";

// Convert MON to Monday, TUE to Tuesday, etc.
function normalizeDay(day) {
  const days = {
    MON: "monday",
    TUE: "tuesday",
    WED: "wednesday",
    THU: "thursday",
    FRI: "friday",
    SAT: "saturday",
    SUN: "sunday",
  };

  return (
    days[String(day || "").trim().toUpperCase()] ||
    String(day || "").trim().toLowerCase()
  );
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeLevel(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace("level", "")
    .replace("l", "");
}

function findConflictReason(a, b) {
  if (a.id === b.id) return "";

  if (normalizeDay(a.day) !== normalizeDay(b.day)) {
    return "";
  }

  if (!a.start || !a.end || !b.start || !b.end) {
    return "";
  }

  const overlaps = a.start < b.end && a.end > b.start;

  if (!overlaps) return "";

  const sameVenue =
    normalizeText(a.venue) === normalizeText(b.venue);

  const sameLecturer =
    normalizeText(a.lecturer) === normalizeText(b.lecturer);

  const sameClass =
    normalizeText(a.department) === normalizeText(b.department) &&
    normalizeLevel(a.level) === normalizeLevel(b.level);

  return [
    sameVenue && "Same venue",
    sameLecturer && "Same lecturer",
    sameClass && "Same class",
  ]
    .filter(Boolean)
    .join(", ");
}

const courseInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  background: "#fff",
  color: "#111827",
  font: "inherit",
};

export default function AdminDashboard() {
  const navigate = useNavigate();

  const { profile, loading } = useRoleGuard("admin");

  const [activeSection, setActiveSection] = useState("overview");

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [timetable, setTimetable] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [timetableError, setTimetableError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // MEETUP MONITORING STATES
  const [meetups, setMeetups] = useState([]);
  const [meetupsLoading, setMeetupsLoading] = useState(false);
  const [meetupsError, setMeetupsError] = useState("");
  const [meetupUsers, setMeetupUsers] = useState([]);
  const [meetupFilter, setMeetupFilter] = useState("all");

  // COURSE MANAGEMENT STATES
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");
  const [courseSearch, setCourseSearch] = useState("");
  const [courseSaving, setCourseSaving] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseMessage, setCourseMessage] = useState("");
  const [courseError, setCourseError] = useState("");
  const [courseForm, setCourseForm] = useState({
    courseCode: "",
    courseTitle: "",
    department: "",
    level: "",
    semester: "First Semester",
  });

  // ANNOUNCEMENT MANAGEMENT STATES
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const [announcementsError, setAnnouncementsError] = useState("");
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState(null);
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    message: "",
    audience: "everyone",
  });

  // SIDEBAR
  const sections = [
    {
      heading: "Administration",
      items: [
        { id: "overview", label: "Overview", icon: <HomeIcon /> },
        { id: "users", label: "User Management", icon: <PeopleIcon /> },
        { id: "courses", label: "Courses", icon: <MenuBookIcon /> },
        {
          id: "timetable",
          label: "Timetable Approval",
          icon: <CalendarMonthIcon />,
        },
        {
          id: "clashes",
          label: "Clash Management",
          icon: <WarningAmberIcon />,
        },
      ],
    },
    {
      heading: "Communication",
      items: [
        {
          id: "announcements",
          label: "Announcements",
          icon: <CampaignIcon />,
        },
        {
          id: "meetups",
          label: "Meetups",
          icon: <EventAvailableIcon />,
        },
      ],
    },
  ];

  // FETCH USERS
  useEffect(() => {
    if (activeSection !== "users") return;

    let isMounted = true;

    async function loadUsers() {
      try {
        setUsersLoading(true);
        setUsersError("");

        const querySnapshot = await getDocs(collection(db, "users"));

        const usersList = querySnapshot.docs.map((userDoc) => ({
          id: userDoc.id,
          ...userDoc.data(),
        }));

        if (isMounted) {
          setUsers(usersList);
        }
      } catch (error) {
        console.error("Error fetching users:", error);

        if (isMounted) {
          setUsersError(
            "Unable to load users. Please check your Firestore permissions."
          );
        }
      } finally {
        if (isMounted) {
          setUsersLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, [activeSection]);

  // REAL-TIME TIMETABLE LISTENER
  useEffect(() => {
    if (
      activeSection !== "timetable" &&
      activeSection !== "clashes"
    ) {
      return;
    }

    setTimetableLoading(true);
    setTimetableError("");

    const unsubscribe = onSnapshot(
      collection(db, "timetable"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort((a, b) => {
          const days = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
          ];

          const dayDifference =
            days.indexOf(normalizeDay(a.day)) -
            days.indexOf(normalizeDay(b.day));

          if (dayDifference !== 0) return dayDifference;

          return (a.start || "").localeCompare(b.start || "");
        });

        setTimetable(records);
        setTimetableLoading(false);
      },
      (error) => {
        console.error("Timetable error:", error);

        setTimetableError(
          "Unable to load timetable. Check your Firestore permissions."
        );

        setTimetableLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeSection]);

  // REAL-TIME COURSE COLLECTION
  useEffect(() => {
    if (activeSection !== "courses") return;

    setCoursesLoading(true);
    setCoursesError("");

    const unsubscribe = onSnapshot(
      collection(db, "courses"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort((a, b) =>
          (a.courseCode || "").localeCompare(b.courseCode || "")
        );
        setCourses(records);
        setCoursesLoading(false);
      },
      (error) => {
        console.error("Courses error:", error);
        setCoursesError(
          "Unable to load courses. Check your Firestore permissions."
        );
        setCoursesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeSection]);

  // REAL-TIME ANNOUNCEMENTS COLLECTION
  useEffect(() => {
    if (activeSection !== "announcements") return;

    setAnnouncementsLoading(true);
    setAnnouncementsError("");

    const unsubscribe = onSnapshot(
      collection(db, "announcements"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort((a, b) => {
          const dateA = a.createdAt?.seconds || 0;
          const dateB = b.createdAt?.seconds || 0;
          return dateB - dateA;
        });

        setAnnouncements(records);
        setAnnouncementsLoading(false);
      },
      (error) => {
        console.error("Announcements error:", error);
        setAnnouncementsError(
          "Unable to load announcements. Check your Firestore permissions."
        );
        setAnnouncementsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeSection]);

  // REAL-TIME ADMIN MEETUP MONITORING
  useEffect(() => {
    if (activeSection !== "meetups") return;

    setMeetupsLoading(true);
    setMeetupsError("");

    let meetupsLoaded = false;
    let usersLoaded = false;

    const checkLoading = () => {
      if (meetupsLoaded && usersLoaded) {
        setMeetupsLoading(false);
      }
    };

    const unsubscribeMeetups = onSnapshot(
      collection(db, "meetups"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort((a, b) => {
          const dateA = a.createdAt?.seconds || 0;
          const dateB = b.createdAt?.seconds || 0;

          return dateB - dateA;
        });

        setMeetups(records);

        meetupsLoaded = true;
        checkLoading();
      },
      (error) => {
        console.error("Meetups error:", error);

        setMeetupsError(
          "Unable to load meetup requests. Check Firestore permissions."
        );

        setMeetupsLoading(false);
      }
    );

    const unsubscribeUsers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setMeetupUsers(records);

        usersLoaded = true;
        checkLoading();
      },
      (error) => {
        console.error("Meetup users error:", error);

        setMeetupsError(
          "Unable to load user details for meetup requests."
        );

        setMeetupsLoading(false);
      }
    );

    return () => {
      unsubscribeMeetups();
      unsubscribeUsers();
    };
  }, [activeSection]);

  // LOGOUT
  async function handleLogout() {
    await signOut(auth);
    navigate("/login");
  }

  // ADMIN PROFILE
  const admin = {
    name: profile?.name || "System Administrator",
    detail: profile?.email || "Admin Account",
  };

  // LIVE COUNTS
  const totalStudents = users.filter(
    (user) => user.role === "student"
  ).length;

  const totalLecturers = users.filter(
    (user) => user.role === "lecturer"
  ).length;

  const totalCourseReps = users.filter(
    (user) => user.role === "courseRep"
  ).length;

  const publishedLectures = timetable.filter(
    (lecture) => lecture.status === "published"
  );

  const pendingLectures = timetable.filter(
    (lecture) => lecture.status === "pending"
  );

  // ADMIN STATISTICS
  const adminStats = [
    {
      label: "Total Students",
      value: String(totalStudents),
      hint: "Registered students",
    },
    {
      label: "Lecturers",
      value: String(totalLecturers),
      hint: "Registered lecturers",
    },
    {
      label: "Course Reps",
      value: String(totalCourseReps),
      hint: "Assigned representatives",
    },
    {
      label: "Pending Lectures",
      value: String(pendingLectures.length),
      hint: "Awaiting approval",
    },
  ];

  // APPROVE LECTURE
  async function handleApproveLecture(lecture) {
    setActionMessage("");
    setActionError("");

    const conflict = publishedLectures.find((existing) => {
      return findConflictReason(lecture, existing) !== "";
    });

    if (conflict) {
      setActionError(
        `Cannot approve ${lecture.courseCode}. It clashes with ${conflict.courseCode}. Check the Clash Management section.`
      );
      return;
    }

    try {
      setProcessingId(lecture.id);

      await updateDoc(doc(db, "timetable", lecture.id), {
        status: "published",
        approvedBy: auth.currentUser.uid,
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setActionMessage(
        `${lecture.courseCode} has been approved and published successfully.`
      );
    } catch (error) {
      console.error("Approval error:", error);

      setActionError(
        "Unable to approve lecture. Check your Firestore permissions."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // REJECT LECTURE
  async function handleRejectLecture(lecture) {
    const confirmed = window.confirm(
      `Are you sure you want to reject ${lecture.courseCode}?`
    );

    if (!confirmed) return;

    setActionMessage("");
    setActionError("");

    try {
      setProcessingId(lecture.id);

      await updateDoc(doc(db, "timetable", lecture.id), {
        status: "rejected",
        rejectedBy: auth.currentUser.uid,
        rejectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setActionMessage(
        `${lecture.courseCode} has been rejected.`
      );
    } catch (error) {
      console.error("Rejection error:", error);

      setActionError(
        "Unable to reject lecture. Check your Firestore permissions."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // DELETE LECTURE
  async function handleDeleteLecture(lecture) {
    const confirmed = window.confirm(
      `Delete ${lecture.courseCode} from the timetable permanently?`
    );

    if (!confirmed) return;

    setActionMessage("");
    setActionError("");

    try {
      setProcessingId(lecture.id);

      await deleteDoc(doc(db, "timetable", lecture.id));

      setActionMessage(
        `${lecture.courseCode} has been deleted.`
      );
    } catch (error) {
      console.error("Delete error:", error);

      setActionError(
        "Unable to delete lecture. Check your Firestore permissions."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // COURSE FORM HANDLERS
  function handleCourseInput(event) {
    const { name, value } = event.target;
    setCourseForm((current) => ({ ...current, [name]: value }));
  }

  function resetCourseForm() {
    setCourseForm({
      courseCode: "",
      courseTitle: "",
      department: "",
      level: "",
      semester: "First Semester",
    });
    setEditingCourseId(null);
    setCourseMessage("");
    setCourseError("");
  }

  function startCourseEdit(course) {
    setEditingCourseId(course.id);
    setCourseForm({
      courseCode: course.courseCode || "",
      courseTitle: course.courseTitle || "",
      department: course.department || "",
      level: course.level || "",
      semester: course.semester || "First Semester",
    });
    setCourseMessage("");
    setCourseError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveCourse(event) {
    event.preventDefault();
    setCourseMessage("");
    setCourseError("");

    const courseCode = courseForm.courseCode.trim().toUpperCase();
    const courseTitle = courseForm.courseTitle.trim();
    const department = courseForm.department.trim();
    const level = courseForm.level.trim();
    const semester = courseForm.semester;

    if (!courseCode || !courseTitle || !department || !level || !semester) {
      setCourseError("Please complete all course fields.");
      return;
    }

    const duplicate = courses.find(
      (course) =>
        normalizeText(course.courseCode) === normalizeText(courseCode) &&
        course.id !== editingCourseId
    );

    if (duplicate) {
      setCourseError("A course with this course code already exists.");
      return;
    }

    const courseData = {
      courseCode,
      courseTitle,
      department,
      level,
      semester,
      updatedAt: serverTimestamp(),
    };

    try {
      setCourseSaving(true);

      if (editingCourseId) {
        await updateDoc(doc(db, "courses", editingCourseId), courseData);
        setCourseMessage(`${courseCode} has been updated successfully.`);
      } else {
        await addDoc(collection(db, "courses"), {
          ...courseData,
          createdAt: serverTimestamp(),
          createdBy: auth.currentUser?.uid || "",
        });
        setCourseMessage(`${courseCode} has been added successfully.`);
      }

      setCourseForm({
        courseCode: "",
        courseTitle: "",
        department: "",
        level: "",
        semester: "First Semester",
      });
      setEditingCourseId(null);
    } catch (error) {
      console.error("Save course error:", error);
      setCourseError(
        "Unable to save course. Check your Firestore rules and try again."
      );
    } finally {
      setCourseSaving(false);
    }
  }

  async function handleDeleteCourse(course) {
    const confirmed = window.confirm(
      `Delete ${course.courseCode} - ${course.courseTitle}? This cannot be undone.`
    );
    if (!confirmed) return;

    setCourseMessage("");
    setCourseError("");

    try {
      await deleteDoc(doc(db, "courses", course.id));
      if (editingCourseId === course.id) resetCourseForm();
      setCourseMessage(`${course.courseCode} has been deleted.`);
    } catch (error) {
      console.error("Delete course error:", error);
      setCourseError("Unable to delete course. Check your Firestore rules.");
    }
  }

  // ANNOUNCEMENT FORM HANDLERS
  function handleAnnouncementInput(event) {
    const { name, value } = event.target;
    setAnnouncementForm((current) => ({ ...current, [name]: value }));
  }

  function resetAnnouncementForm() {
    setAnnouncementForm({ title: "", message: "", audience: "everyone" });
    setEditingAnnouncementId(null);
    setAnnouncementMessage("");
    setAnnouncementError("");
  }

  function startAnnouncementEdit(announcement) {
    setEditingAnnouncementId(announcement.id);
    setAnnouncementForm({
      title: announcement.title || "",
      message: announcement.message || "",
      audience: announcement.audience || "everyone",
    });
    setAnnouncementMessage("");
    setAnnouncementError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveAnnouncement(event) {
    event.preventDefault();
    setAnnouncementMessage("");
    setAnnouncementError("");

    const title = announcementForm.title.trim();
    const message = announcementForm.message.trim();
    const audience = announcementForm.audience;

    if (!title || !message || !audience) {
      setAnnouncementError("Please provide a title, message and target audience.");
      return;
    }

    const announcementData = {
      title,
      message,
      audience,
      status: "published",
      updatedAt: serverTimestamp(),
    };

    try {
      setAnnouncementSaving(true);

      if (editingAnnouncementId) {
        await updateDoc(
          doc(db, "announcements", editingAnnouncementId),
          announcementData
        );
        setAnnouncementMessage("Announcement updated successfully.");
      } else {
        await addDoc(collection(db, "announcements"), {
          ...announcementData,
          createdAt: serverTimestamp(),
          createdBy: auth.currentUser?.uid || "",
          createdByName: profile?.name || "Administrator",
        });
        setAnnouncementMessage("Announcement published successfully.");
      }

      setAnnouncementForm({ title: "", message: "", audience: "everyone" });
      setEditingAnnouncementId(null);
    } catch (error) {
      console.error("Save announcement error:", error);
      setAnnouncementError(
        "Unable to publish announcement. Check your Firestore rules and try again."
      );
    } finally {
      setAnnouncementSaving(false);
    }
  }

  async function handleDeleteAnnouncement(announcement) {
    const confirmed = window.confirm(
      `Delete the announcement "${announcement.title}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setAnnouncementMessage("");
    setAnnouncementError("");

    try {
      await deleteDoc(doc(db, "announcements", announcement.id));
      if (editingAnnouncementId === announcement.id) resetAnnouncementForm();
      setAnnouncementMessage("Announcement deleted successfully.");
    } catch (error) {
      console.error("Delete announcement error:", error);
      setAnnouncementError(
        "Unable to delete announcement. Check your Firestore rules."
      );
    }
  }

  // FIND USER DETAILS FOR A MEETUP
  function getMeetupUser(userId) {
    return meetupUsers.find((user) => user.id === userId);
  }

  // FORMAT BOOKING DATE
  function formatMeetupDate(timestamp) {
    if (!timestamp) return "Not specified";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Not specified";
    }

    return date.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  // LECTURE DISPLAY
  function renderLecture(lecture, showActions = false) {
    return (
      <div className="nx-row" key={lecture.id}>
        <div className="nx-row__main">
          <strong className="nx-row__title">
            {lecture.courseCode || "No course code"} -{" "}
            {lecture.courseTitle || "Untitled course"}
          </strong>

          <p className="nx-muted">
            {lecture.day} | {lecture.start} - {lecture.end}
          </p>

          <p className="nx-muted">
            Lecturer: {lecture.lecturer || "Not specified"}
          </p>

          <p className="nx-muted">
            Venue: {lecture.venue || "Not specified"}
          </p>

          <p className="nx-muted">
            {lecture.department || "Department not specified"} |{" "}
            {lecture.level || "Level not specified"}
          </p>

          <p className="nx-muted">
            Submitted by: {lecture.postedByName || "Course Representative"}
          </p>
        </div>

        {showActions ? (
          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <button
              type="button"
              disabled={processingId === lecture.id}
              onClick={() => handleApproveLecture(lecture)}
            >
              {processingId === lecture.id ? "Please wait..." : "Approve"}
            </button>

            <button
              type="button"
              disabled={processingId === lecture.id}
              onClick={() => handleRejectLecture(lecture)}
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="nx-tag">
            {lecture.status || "Unknown"}
          </span>
        )}
      </div>
    );
  }

  // DISPLAY CONTENT
  function renderContent() {
    switch (activeSection) {
      case "overview":
        return (
          <>
            <div className="nx-hero">
              <div className="nx-hero__main">
                <span className="nx-tag">SYSTEM ADMINISTRATOR</span>

                <h2 className="nx-hero__title">
                  Welcome back, {admin.name}
                </h2>

                <p>
                  Manage users, review lecture submissions and monitor
                  academic activities.
                </p>
              </div>
            </div>

            <div className="nx-grid nx-grid--stats">
              {adminStats.map((stat) => (
                <StatCard
                  key={stat.label}
                  label={stat.label}
                  value={stat.value}
                  hint={stat.hint}
                />
              ))}
            </div>

            <div className="nx-card">
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Timetable Approval
                </h3>

                <button
                  className="nx-btn nx-btn--secondary"
                  onClick={() => setActiveSection("timetable")}
                >
                  Review Lectures
                </button>
              </div>

              <p className="nx-muted">
                {pendingLectures.length} lecture submission(s)
                awaiting your review.
              </p>
            </div>
          </>
        );

      case "users":
        return (
          <>
            <h2>User Management</h2>

            <p>
              View registered students, lecturers and course representatives.
            </p>

            {usersLoading ? (
              <p>Loading users...</p>
            ) : usersError ? (
              <EmptyState
                title="Unable to load users"
                text={usersError}
              />
            ) : users.length === 0 ? (
              <EmptyState
                title="No users found"
                text="No registered users were found in Firestore."
              />
            ) : (
              <div className="nx-card">
                <div className="nx-stack">
                  {users.map((user) => (
                    <div className="nx-row" key={user.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {user.name || "Unnamed User"}
                        </strong>

                        <p className="nx-muted">
                          {user.email || "No email"}
                        </p>

                        <p className="nx-muted">
                          {user.matric || "No matric number"} ·{" "}
                          {user.role || "No role"}
                        </p>
                      </div>

                      <span className="nx-tag">
                        {user.role || "Unknown"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        );

      case "courses": {
        const filteredCourses = courses.filter((course) => {
          const search = normalizeText(courseSearch);
          return (
            !search ||
            normalizeText(course.courseCode).includes(search) ||
            normalizeText(course.courseTitle).includes(search) ||
            normalizeText(course.department).includes(search) ||
            normalizeText(course.level).includes(search)
          );
        });

        return (
          <>
            <h2>Course Management</h2>
            <p>Add, update, search and manage courses offered by each department.</p>

            {courseMessage && (
              <p style={{ color: "green", background: "#dcfce7", padding: "12px", borderRadius: "8px" }}>
                {courseMessage}
              </p>
            )}
            {courseError && (
              <p style={{ color: "red", background: "#fee2e2", padding: "12px", borderRadius: "8px" }}>
                {courseError}
              </p>
            )}

            <div className="nx-card" style={{ marginTop: "20px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  {editingCourseId ? "Edit Course" : "Add New Course"}
                </h3>
              </div>

              <form onSubmit={handleSaveCourse}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Course Code</span>
                    <input name="courseCode" value={courseForm.courseCode} onChange={handleCourseInput} placeholder="e.g. CSC 301" required style={courseInputStyle} />
                  </label>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Course Title</span>
                    <input name="courseTitle" value={courseForm.courseTitle} onChange={handleCourseInput} placeholder="e.g. Operating Systems" required style={courseInputStyle} />
                  </label>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Department</span>
                    <input name="department" value={courseForm.department} onChange={handleCourseInput} placeholder="e.g. Computer Science" required style={courseInputStyle} />
                  </label>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Level</span>
                    <select name="level" value={courseForm.level} onChange={handleCourseInput} required style={courseInputStyle}>
                      <option value="">Select level</option>
                      <option value="100L">100L</option>
                      <option value="200L">200L</option>
                      <option value="300L">300L</option>
                      <option value="400L">400L</option>
                      <option value="500L">500L</option>
                    </select>
                  </label>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Semester</span>
                    <select name="semester" value={courseForm.semester} onChange={handleCourseInput} required style={courseInputStyle}>
                      <option value="First Semester">First Semester</option>
                      <option value="Second Semester">Second Semester</option>
                    </select>
                  </label>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
                  <button className="nx-btn" type="submit" disabled={courseSaving}>
                    {courseSaving ? "Saving..." : editingCourseId ? "Update Course" : "Add Course"}
                  </button>
                  {editingCourseId && (
                    <button className="nx-btn nx-btn--secondary" type="button" onClick={resetCourseForm}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="nx-card" style={{ marginTop: "24px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">Course Catalogue ({courses.length})</h3>
              </div>
              <input
                value={courseSearch}
                onChange={(event) => setCourseSearch(event.target.value)}
                placeholder="Search course code, title, department or level..."
                style={{ ...courseInputStyle, width: "100%", marginBottom: "18px" }}
              />

              {coursesLoading ? (
                <p>Loading courses...</p>
              ) : coursesError ? (
                <EmptyState title="Unable to load courses" text={coursesError} />
              ) : filteredCourses.length === 0 ? (
                <EmptyState
                  title={courses.length === 0 ? "No courses added yet" : "No matching courses"}
                  text={courses.length === 0 ? "Use the form above to add your first departmental course." : "Try another search term."}
                />
              ) : (
                <div className="nx-stack">
                  {filteredCourses.map((course) => (
                    <div className="nx-row" key={course.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">{course.courseCode} - {course.courseTitle}</strong>
                        <p className="nx-muted">{course.department} | {course.level}</p>
                        <p className="nx-muted">{course.semester}</p>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button className="nx-btn nx-btn--secondary" type="button" onClick={() => startCourseEdit(course)}>Edit</button>
                        <button type="button" onClick={() => handleDeleteCourse(course)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );
      }

      case "timetable":
        return (
          <>
            <h2>Timetable Approval</h2>

            <p>
              Review lecture schedules submitted by Course Representatives.
              Approve valid schedules or reject incorrect submissions.
            </p>

            {actionMessage && (
              <p
                style={{
                  color: "green",
                  background: "#dcfce7",
                  padding: "12px",
                  borderRadius: "8px",
                  marginTop: "12px",
                }}
              >
                {actionMessage}
              </p>
            )}

            {actionError && (
              <p
                style={{
                  color: "red",
                  background: "#fee2e2",
                  padding: "12px",
                  borderRadius: "8px",
                  marginTop: "12px",
                }}
              >
                {actionError}
              </p>
            )}

            <div className="nx-card" style={{ marginTop: "20px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Pending Approval ({pendingLectures.length})
                </h3>
              </div>

              {timetableLoading ? (
                <p>Loading submissions...</p>
              ) : timetableError ? (
                <EmptyState
                  title="Unable to load submissions"
                  text={timetableError}
                />
              ) : pendingLectures.length === 0 ? (
                <EmptyState
                  title="No pending submissions"
                  text="Course Rep lecture submissions will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {pendingLectures.map((lecture) =>
                    renderLecture(lecture, true)
                  )}
                </div>
              )}
            </div>

            <div className="nx-card" style={{ marginTop: "24px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Published Timetable ({publishedLectures.length})
                </h3>
              </div>

              {timetableLoading ? (
                <p>Loading timetable...</p>
              ) : publishedLectures.length === 0 ? (
                <EmptyState
                  title="No published lectures"
                  text="Approved lectures will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {publishedLectures.map((lecture) =>
                    renderLecture(lecture, false)
                  )}

                  {publishedLectures.map((lecture) => (
                    <div
                      key={`delete-${lecture.id}`}
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "-12px",
                        marginBottom: "12px",
                      }}
                    >
                      <button
                        type="button"
                        disabled={processingId === lecture.id}
                        onClick={() => handleDeleteLecture(lecture)}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nx-card" style={{ marginTop: "24px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  Rejected Submissions
                </h3>
              </div>

              {timetable.filter(
                (lecture) => lecture.status === "rejected"
              ).length === 0 ? (
                <EmptyState
                  title="No rejected submissions"
                  text="Rejected lectures will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {timetable
                    .filter((lecture) => lecture.status === "rejected")
                    .map((lecture) => renderLecture(lecture))}
                </div>
              )}
            </div>
          </>
        );

      case "clashes": {
        const clashPairs = [];
        const activeLectures = timetable.filter(
          (lecture) => lecture.status !== "rejected"
        );

        for (let i = 0; i < activeLectures.length; i++) {
          for (let j = i + 1; j < activeLectures.length; j++) {
            const a = activeLectures[i];
            const b = activeLectures[j];

            const reason = findConflictReason(a, b);

            if (reason) {
              clashPairs.push({
                a,
                b,
                reason,
              });
            }
          }
        }

        return (
          <>
            <h2>Clash Management</h2>

            <p>
              Review timetable conflicts detected in pending and published
              lecture submissions.
            </p>

            {timetableLoading ? (
              <p>Checking timetable...</p>
            ) : timetableError ? (
              <EmptyState
                title="Unable to check clashes"
                text={timetableError}
              />
            ) : clashPairs.length === 0 ? (
              <EmptyState
                title="No timetable clashes"
                text="No overlapping venue, lecturer or class schedules were detected."
              />
            ) : (
              <div className="nx-card">
                <div className="nx-stack">
                  {clashPairs.map((pair, index) => (
                    <div className="nx-row" key={index}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">
                          {pair.a.courseCode} and {pair.b.courseCode}
                        </strong>

                        <p className="nx-muted">
                          {pair.a.day}: {pair.a.start} - {pair.a.end}
                        </p>

                        <p className="nx-muted">
                          Conflicting with: {pair.b.courseCode} (
                          {pair.b.start} - {pair.b.end})
                        </p>

                        <p className="nx-muted">
                          Reason: {pair.reason}
                        </p>

                        <p className="nx-muted">
                          Status: {pair.a.status} / {pair.b.status}
                        </p>
                      </div>

                      <span className="nx-tag">Clash</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        );
      }

      case "announcements":
        return (
          <>
            <h2>Announcements</h2>
            <p>Publish important academic updates and choose who should receive them.</p>

            {announcementMessage && (
              <p style={{ color: "green", background: "#dcfce7", padding: "12px", borderRadius: "8px" }}>
                {announcementMessage}
              </p>
            )}
            {announcementError && (
              <p style={{ color: "red", background: "#fee2e2", padding: "12px", borderRadius: "8px" }}>
                {announcementError}
              </p>
            )}

            <div className="nx-card" style={{ marginTop: "20px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  {editingAnnouncementId ? "Edit Announcement" : "Create Announcement"}
                </h3>
              </div>

              <form onSubmit={handleSaveAnnouncement}>
                <div style={{ display: "grid", gap: "14px" }}>
                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Announcement Title</span>
                    <input
                      name="title"
                      value={announcementForm.title}
                      onChange={handleAnnouncementInput}
                      placeholder="e.g. Resumption Date Announcement"
                      required
                      maxLength={120}
                      style={courseInputStyle}
                    />
                  </label>

                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Message</span>
                    <textarea
                      name="message"
                      value={announcementForm.message}
                      onChange={handleAnnouncementInput}
                      placeholder="Write the announcement details here..."
                      required
                      rows={5}
                      style={{ ...courseInputStyle, resize: "vertical" }}
                    />
                  </label>

                  <label style={{ display: "grid", gap: "6px" }}>
                    <span>Target Audience</span>
                    <select
                      name="audience"
                      value={announcementForm.audience}
                      onChange={handleAnnouncementInput}
                      style={courseInputStyle}
                    >
                      <option value="everyone">Everyone</option>
                      <option value="student">Students only</option>
                      <option value="lecturer">Lecturers only</option>
                      <option value="courseRep">Course Representatives only</option>
                    </select>
                  </label>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
                  <button className="nx-btn" type="submit" disabled={announcementSaving}>
                    {announcementSaving
                      ? "Publishing..."
                      : editingAnnouncementId
                        ? "Update Announcement"
                        : "Publish Announcement"}
                  </button>
                  {editingAnnouncementId && (
                    <button className="nx-btn nx-btn--secondary" type="button" onClick={resetAnnouncementForm}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="nx-card" style={{ marginTop: "24px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">Published Announcements ({announcements.length})</h3>
              </div>

              {announcementsLoading ? (
                <p>Loading announcements...</p>
              ) : announcementsError ? (
                <EmptyState title="Unable to load announcements" text={announcementsError} />
              ) : announcements.length === 0 ? (
                <EmptyState
                  title="No announcements yet"
                  text="Your published announcements will appear here."
                />
              ) : (
                <div className="nx-stack">
                  {announcements.map((announcement) => (
                    <div className="nx-row" key={announcement.id}>
                      <div className="nx-row__main">
                        <strong className="nx-row__title">{announcement.title}</strong>
                        <p className="nx-muted" style={{ whiteSpace: "pre-wrap" }}>
                          {announcement.message}
                        </p>
                        <p className="nx-muted">
                          Audience: {announcement.audience === "everyone"
                            ? "Everyone"
                            : announcement.audience === "courseRep"
                              ? "Course Representatives"
                              : announcement.audience === "student"
                                ? "Students"
                                : "Lecturers"}
                        </p>
                        <span className="nx-tag">{announcement.status || "published"}</span>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          className="nx-btn nx-btn--secondary"
                          type="button"
                          onClick={() => startAnnouncementEdit(announcement)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(announcement)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );

      // ADMIN MEETUP MONITORING
      case "meetups": {
        const filteredMeetups =
          meetupFilter === "all"
            ? meetups
            : meetups.filter(
                (meetup) =>
                  normalizeText(meetup.status) === meetupFilter
              );

        const pendingMeetups = meetups.filter(
          (meetup) => normalizeText(meetup.status) === "pending"
        );

        const approvedMeetups = meetups.filter(
          (meetup) => normalizeText(meetup.status) === "approved"
        );

        const rejectedMeetups = meetups.filter(
          (meetup) => normalizeText(meetup.status) === "rejected"
        );

        return (
          <>
            <h2>Lecturer-Student Meetups</h2>

            <p>
              Monitor lecturer and student booking requests across the platform.
            </p>

            <div className="nx-grid nx-grid--stats">
              <StatCard
                label="Total Requests"
                value={String(meetups.length)}
                hint="All meetup requests"
              />

              <StatCard
                label="Pending"
                value={String(pendingMeetups.length)}
                hint="Awaiting lecturer response"
              />

              <StatCard
                label="Approved"
                value={String(approvedMeetups.length)}
                hint="Accepted requests"
              />

              <StatCard
                label="Rejected"
                value={String(rejectedMeetups.length)}
                hint="Declined requests"
              />
            </div>

            <div className="nx-card" style={{ marginTop: "20px" }}>
              <div className="nx-card__head">
                <h3 className="nx-card__title">
                  All Meetup Requests ({filteredMeetups.length})
                </h3>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                  marginBottom: "20px",
                }}
              >
                {["all", "pending", "approved", "rejected"].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    className={
                      meetupFilter === filter
                        ? "nx-btn"
                        : "nx-btn nx-btn--secondary"
                    }
                    onClick={() => setMeetupFilter(filter)}
                  >
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </button>
                ))}
              </div>

              {meetupsLoading ? (
                <p>Loading meetup requests...</p>
              ) : meetupsError ? (
                <EmptyState
                  title="Unable to load meetups"
                  text={meetupsError}
                />
              ) : filteredMeetups.length === 0 ? (
                <EmptyState
                  title="No meetup requests found"
                  text={
                    meetupFilter === "all"
                      ? "Student booking requests will appear here."
                      : `There are currently no ${meetupFilter} meetup requests.`
                  }
                />
              ) : (
                <div className="nx-stack">
                  {filteredMeetups.map((meetup) => {
                    const student = getMeetupUser(meetup.studentId);
                    const lecturer = getMeetupUser(meetup.lecturerId);

                    const status = normalizeText(meetup.status);

                    return (
                      <div className="nx-row" key={meetup.id}>
                        <div className="nx-row__main">
                          <strong className="nx-row__title">
                            {student?.name || "Unknown Student"}
                          </strong>

                          <p className="nx-muted">
                            Student Email: {student?.email || "Not available"}
                          </p>

                          <p className="nx-muted">
                            Matric Number: {student?.matric || "Not available"}
                          </p>

                          <p className="nx-muted">
                            Lecturer:{" "}
                            {lecturer?.name ||
                              meetup.lecturer ||
                              "Unknown Lecturer"}
                          </p>

                          <p className="nx-muted">
                            Lecturer Email: {lecturer?.email || "Not available"}
                          </p>

                          <p className="nx-muted">
                            Request Date: {formatMeetupDate(meetup.createdAt)}
                          </p>

                          {meetup.meetingDate && (
                            <p className="nx-muted">
                              Meeting Date: {meetup.meetingDate}
                            </p>
                          )}

                          {meetup.meetingTime && (
                            <p className="nx-muted">
                              Meeting Time: {meetup.meetingTime}
                            </p>
                          )}

                          {meetup.message && (
                            <p className="nx-muted">
                              Message: {meetup.message}
                            </p>
                          )}
                        </div>

                        <span className="nx-tag">
                          {status
                            ? status.charAt(0).toUpperCase() + status.slice(1)
                            : "Unknown"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        );
      }

      default:
        return <p>Select a section from the sidebar.</p>;
    }
  }

  // CONDITIONAL RETURN AFTER ALL HOOKS
  if (loading) {
    return <p>Loading Admin Dashboard...</p>;
  }

  return (
    <DashboardLayout
      brand="Nsuk Go"
      brandSub="Admin Portal"
      sections={sections}
      activeId={activeSection}
      onNavigate={(section) => {
        setActionMessage("");
        setActionError("");
        setActiveSection(section);
      }}
      user={admin}
      sessionLabel="Administrator Dashboard"
      unreadCount={0}
      onLogout={handleLogout}
    >
      {renderContent()}
    </DashboardLayout>
  );
}
