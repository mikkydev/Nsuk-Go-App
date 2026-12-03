import { useState } from "react";
import CourseCard from "./CourseCard";
import MeetupCard from "./MeetupCard";
import Recommendation from "./Recommendation";
import "./TimeTable.css";
import danladiPhoto from "../../../assets/danladi.png";

// Tabs at the top right of the card
const TABS = ["CSC 200L", "MTH 200L", "PHY 200L"];

// Column headers
const TIME_SLOTS = ["08:00 - 10:00", "10:00 - 12:00", "12:00 - 02:00", "02:00 - 04:00"];

// Timetable data. Later you can replace this with data from your backend.
const SCHEDULE = [
  {
    day: "MON",
    slots: [
      { type: "course", code: "CSC 201", venue: "Faculty Hall A", lecturer: "Prof. Joshua" },
      { type: "course", code: "MTH 201", venue: "Auditorium II", lecturer: "Dr. Bello" },
      { type: "free", label: "Assembly Free" },
      { type: "course", code: "GST 222", venue: "New Lecture Theatre" },
    ],
  },
  {
    day: "TUE",
    slots: [
      { type: "course", code: "STA 211", venue: "Lab 04" },
      { type: "collision", courses: "PHY 201 × MTH 203", venue: "Double Room: Hall B" },
      { type: "course", code: "CSC 205", venue: "Hardware Lab" },
      { type: "meetup", venue: "Faculty Office", note: "Instant Slot Ready" },
    ],
  },
  {
    day: "WED",
    slots: [
      { type: "course", code: "CHM 201", venue: "Chem Lab Annex" },
      { type: "course", code: "CSC 207", venue: "Software Lab 1" },
      { type: "course", code: "PHY 201", venue: "Hall B" },
      { type: "free", label: "Free" },
    ],
  },
];

const LECTURER = {
  name: "Dr. Danladi A.",
  department: "Dept. of Computer Science",
  time: "Today, 3:30 PM - 4:00 PM",
  office: "Office 14, Block C",
  status: "In Office",
  photo: danladiPhoto,
};

function Timetable() {
  const [activeTab, setActiveTab] = useState(TABS[0]);

  const handleAutoFix = () => {
    // TODO: call your backend clash-fix endpoint here
    console.log("Auto-fix clicked");
  };

  return (
    <section className="timetable">
      {/* Top bar: faculty name + tabs */}
      <header className="timetable-header">
        <div className="timetable-title">
          <span className="timetable-dot"></span>
          <h2>Faculty of Natural &amp; Applied Sciences</h2>
          <span className="timetable-badge">Semester 2 Matrix</span>
        </div>

        <div className="timetable-tabs">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={tab === activeTab ? "tab tab-active" : "tab"}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* The grid scrolls sideways on small screens */}
      <div className="timetable-scroll">
        <div className="timetable-grid">
          {/* Header row */}
          <div className="grid-label">TIME</div>
          {TIME_SLOTS.map((time) => (
            <div key={time} className="grid-time">
              {time}
            </div>
          ))}

          {/* One row per day */}
          {SCHEDULE.map((row) => (
            <DayRow key={row.day} row={row} onAutoFix={handleAutoFix} />
          ))}
        </div>
      </div>

      <Recommendation text="Reallocated PHY 201 to Hall B at 02:00 PM (Zero lecturer collision)." />

      <MeetupCard lecturer={LECTURER} />
    </section>
  );
}

// Small helper component for one day row
function DayRow({ row, onAutoFix }) {
  return (
    <>
      <div className="grid-day">{row.day}</div>
      {row.slots.map((slot, index) => (
        <CourseCard key={row.day + index} {...slot} onAutoFix={onAutoFix} />
      ))}
    </>
  );
}

export default Timetable;