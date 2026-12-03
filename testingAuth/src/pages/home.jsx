import "./home.css";
import nsukLandingPage from "../assets/nsuk_go_landing_Page_footer.png"

import { useNavigate,Link } from "react-router-dom";

// import Footer from "./components/Footer";
import arrowRightpics from "../assets/arrow_right.png"
import CalendarPic from "../assets/calendar.png"
import NavigationBar from "./components/navBar";
import Timetable from "./components/Timetable/TimeTable";

// MUI Icons Imports
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import ShieldIcon from '@mui/icons-material/Shield';
// import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamIcon from '@mui/icons-material/Videocam';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

function Home() {

    const navigate = useNavigate();

    return (
       <>
            <NavigationBar/>
            <br />
            <br />
            <div className="home_heroSection">
                <div className="calender_section">
                    <img src={CalendarPic} alt="calendar pics" id="calendar_icon" />
                    <p>NSUK Academic Intelligence v1.0 · Live Dispatch</p>
                </div>
                <br />
                <div className="home_welcome">
                    <p>WELCOME TO</p>
                    {/* <img src={arrowRightpics} alt="arrowpicsicon" className="sidePics" /> */}
                </div>
                <br /><br />

                <h1 className="hero_sectionHeads">
                    The Next <em id="em_styling">Generation</em> <br />
                </h1>

                <p className="home_hero_section_description">
                    Automated academic timetable scheduling, zero conflict detection,
                    and direct 1-on-1 lecturer meetups built specifically for
                    Nasarawa State University <br /> (NSUK).
                </p>
                <br />
                <hr id="hr_one" />

                <div className="home_button">
                    <button className="btn_primary">
                        <VideocamIcon style={{ fontSize: '18px', marginRight: '8px', verticalAlign: 'middle' }} />
                        Explore Live Timetable
                    </button>
                    <button className="btn_outline" id="color">
                        Check Class Clashes
                    </button>
                    <button className="btn_outline" id="color2">
                        <CalendarMonthIcon style={{ fontSize: '18px', marginRight: '8px', verticalAlign: 'middle' }} />
                        Book Lecturer Session
                    </button>
                </div>
            </div>
            <Timetable/>

            {/* next section */}
            <div className="mainContent">

                <h6>ARCHITECTED FOR HIGER LEARNING</h6>
                <div className="head_para">
                    <h3>Engineered to Eliminate Scheduling Friction</h3>
                    <p className="sub_main">
                        Replacing outdated spreedsheets with Dynamic constraint
                        progation, algorithm room assignment, and instantaneous
                        communication channels.
                    </p>
                </div>
                <div className="boxes">
                    <div className="box_one">
                        {/* You can replace this img with an MUI icon if you have one for architecture */}
                        <div className="icon_placeholder" style={{color: '#16a34a', background: '#dcfce7'}}>
                            <SchoolIcon />
                        </div>
                        <p>CORE ARICHITECTURE</p>
                        <h4>Smart Timetable Scheduling</h4>
                        <p className="boxone_para">
                            Real-time synchronization acroos high_capacity lecture 
                            Halls , faculty complexes, and multi-department course enrollments.Automated schedule
                            generation confront to lecturer availabilty windows, departmental constraints, and student
                            year groups in milliseconds.
                        </p> 
                    </div>
                    
                    {/* Added Box Two */}
                    <div className="box_one">
                        <div className="icon_placeholder" style={{color: '#ef4444', background: '#fee2e2'}}>
                            <ShieldIcon />
                        </div>
                        <p>CONTINUOUS GUARDIAN</p>
                        <h4>Intelligent Clash Detection</h4>
                        <p className="boxone_para">
                            Instant algorithmic detection of lecture double-bookings, student cohort room overlaps, and lecturer capacity limit violations before timetables are released.
                        </p>
                        <div className="box_badge">
                            <CheckCircleIcon style={{fontSize: '16px', color: '#16a34a'}} /> <span>Real-time spatial conflict verification</span>
                        </div>
                    </div>

                    {/* Added Box Three */}
                    <div className="box_one">
                        <div className="icon_placeholder" style={{color: '#16a34a', background: '#dcfce7'}}>
                            <InfoOutlinedIcon/>
                        </div>
                        <p>LIAISON INFRASTRUCTURE</p>
                        <h4>Direct Lecturer Meetup</h4>
                        <p className="boxone_para">
                            Request in-person consultations, verify office hours presence, or initiate direct liaison-based engaged talks with course lecturers without paperwork delays.
                        </p>
                        <div className="box_badge">
                            <ScheduleIcon style={{fontSize: '16px', color: '#64748b'}} /> <span>Synced to verified office hours</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Roles Section */}
            <div className="roles_section">
                <h5>MULTI-TIER GOVERNANCE</h5>
                <h2>Role-Tailored Portals for Every Campus Member</h2>
                <p className="roles_sub">Custom operational views tailored to institutional responsibilities, security tiers, and academic requirements.</p>
                
                <div className="roles_grid">
                    <div className="role_card">
                        <div className="role_icon"><PersonIcon /></div>
                        <h4>Students</h4>
                        <p>Personalized weekly schedule, exam timing for carry-overs, and meetup bookings.</p>
                        <a><Link to="/login">Student View →</Link></a>
                    </div>
                    <div className="role_card">
                        <div className="role_icon"><MenuBookIcon /></div>
                        <h4>Course Reps</h4>
                        <p>Broadcast urgent class cancellations, adjust lecture notifications, and track attendance.</p>
                        <a><Link to="/login">Rep Console →</Link></a>
                    </div>
                    <div className="role_card">
                        <div className="role_icon"><SchoolIcon /></div>
                        <h4>Lecturers</h4>
                        <p>Configure consultation office windows, confirm lecture presence, and manage requests.</p>
                        <a><Link to="/login">Faculty Hub →</Link></a>
                    </div>
                    <div className="role_card">
                        <div className="role_icon"><BusinessIcon /></div>
                        <h4>Sub-Admins</h4>
                        <p>Departmental coordination, venue capacity constraints, and timetable submissions.</p>
                        <br/>
                        <a><Link to="/login">Department Control →</Link></a>
                    </div>
                    <div className="role_card">
                        <div className="role_icon"><AccountBalanceIcon /></div>
                        <h4>Head Admins</h4>
                        <p>Full university-wide publication access, clash audit trailing, and registry audit logs.</p>
                        <a><Link to="/login">Registry Ops →</Link></a>
                    </div>
                </div>
            </div>

            {/* Simulator Section */}
            <div className="simulator_container">
                <div className="sim_inner">
                    <p className="sim_badge">INSTANT SIMULATOR <span className="live_dot">● Live Engine Ready</span></p>
                    <h3>Try the Collision Detection Engine</h3>
                    <p className="sim_desc">Pair two courses below to test near-time room capacity, faculty overlap, and scheduling availability.</p>
                    
                    <div className="sim_inputs">
                        <div className="input_group">
                            <label>Primary Course Selection</label>
                            <select>
                                <option>CSC 201: Data Structures (Hall A, 10:00 AM)</option>
                            </select>
                        </div>
                        <div className="input_group">
                            <label>Target Comparative Slot</label>
                            <select>
                                <option>PHY 205: Modern Physics (Hall B, 10:00 AM)</option>
                            </select>
                        </div>
                    </div>
                    
                    <button className="sim_btn">Execute Algorithmic Clash Scan</button>
                    
                    <div className="sim_result">
                        <p style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <WarningAmberIcon style={{color: '#e11d48'}} /> 
                            <strong>Venue Collision Flagged: Hall B Overlap</strong>
                        </p>
                        <p style={{fontSize: '12px', marginTop: '5px', marginLeft: '32px'}}>PHY 205 and CSC 201 are both assigned to Hall B at 10:00 AM on Tuesdays. Capacity exceeded by 140 seats.</p>
                        <p style={{fontSize: '12px', marginTop: '10px', marginLeft: '32px', fontStyle: 'italic', color: '#ea580c'}}>Automated Suggestion: Reassign PHY 205 to Central Auditorium at 12:00 PM</p>
                    </div>
                </div>
            </div>

            {/* Testimonial Section */}
            <div className="testimonial_section">
                <div className="test_image">
                    <img src={nsukLandingPage} alt="Students on campus" />
                    <div className="image_badge">🏫 NSUK Main Campus, Keffi</div>
                </div>
                <div className="test_content">
                    <h6>ACADEMIC EXCELLENCE & TRUST</h6>
                    <h2>Built For Lecturers, Admins & 15,000+ Students.</h2>
                    <p className="quote">
                        "Nsuk Go completely eliminated the weekly panic of lecture venue clashes for Computer Science and Mathematics students. Course reps no longer have to run across campus looking for free theatres."
                    </p>
                    <div className="author">
                        <div className="author_avatar"><PersonIcon style={{color: '#16a34a'}}/></div>
                        <div>
                            <p className="author_name">Dr. Emmanuel Adams</p>
                            <p className="author_title">Faculty of Computer Science, NSUK</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* CTA Section */}
            <div className="cta_banner">
                <div className="cta_left">
                    <p>GET STARTED IN 60 SECONDS</p>
                    <h2>Ready for Seamless Academic Planning?</h2>
                    <p className="cta_desc">Login with your NSUK student matriculation number or staff portal credentials to access your live timetable matrix and lecturer office windows.</p>
                </div>
                <div className="cta_buttons">
                    <button className="btn_white">Access Portal with Matric No.</button>
                    <button className="btn_outline">Faculty Staff Sign In</button>
                </div>
            </div>

            {/* Footer */}
            <footer className="footer">
                <div className="footer_top">
                    <div className="footer_brand">
                        <h4>Nsuk Go Platform</h4>
                        <p>Automated conflict resolution, high-precision academic scheduling, and faculty liaison infrastructure for tertiary institutions.</p>
                        <div className="footer_badges">
                            <span>● Clash Engine Active</span>
                            <span>● Sync Frequency: Sub-second</span>
                        </div>
                    </div>
                    
                    <div className="footer_links">
                        <div>
                            <h5>PLATFORM</h5>
                            <a href="#">Home</a>
                            <a href="#">Features</a>
                            <a href="#">Schedule Matrix</a>
                            <a href="#">Services & APIs</a>
                        </div>
                        <div>
                            <h5>INSTITUTION</h5>
                            <a href="#">About Nsuk Go</a>
                            <a href="#">Academic Registry</a>
                            <a href="#">Departmental Liaisons</a>
                            <a href="#">Room Allocation Logs</a>
                        </div>
                        <div>
                            <h5>SYSTEM STATUS</h5>
                            <a href="#"><span style={{color: '#16a34a'}}>● Operational (99.98%)</span></a>
                            <a href="#">Zero unresolved timetable collisions reported across active faculty brackets.</a>
                        </div>
                    </div>
                </div>
                
                <div className="footer_bottom">
                    <p>© 2025 Nsuk Go Scheduler, Nasarawa State University Academic Affairs.</p>
                    <div className="footer_legal">
                        <a href="#">Privacy Policy</a>
                        <a href="#">Terms of Scheduling</a>
                        <a href="#">Security Standards</a>
                    </div>
                </div>
            </footer>

       </>
        
    )
}

export default Home;