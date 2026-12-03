import Home from "./pages/home"
import Login from "./pages/Login";
import StudentDashboard from "./pages/studentDashboard";
import SignUp from "./pages/signup";
import SuperAdmin from "./pages/admin";
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import LecturerDashboard from "./pages/lecturerDashboard";
import CourseRepDashboard from "./pages/CourseRepDashboard";
import AdminDashboard from "./pages/adminDashboard";
import './app.css';
import NotFoundPage from "./pages/404page";
import { connectAuthEmulator } from "firebase/auth";
import { auth } from "./config/firebase";
import { connectFirestoreEmulator } from "firebase/firestore";


//connectAuthEmulator(auth, "http://127.0.0.1:9099");
//connectFirestoreEmulator(db, "127.0.0.1", 8080);

//connectAuthEmulator(auth, "http://127.0.0.1:9099");


function App() {

  return (
    <>
     
      <BrowserRouter>
       {/* link navigate through the browser */}
        <nav>
          {/* <Link to="/">Home</Link>|{" "}
          <Link to="/Login">Login | sign up</Link> */}
          {/* <Link to="/Dashboard">Dashboard</Link> */}
          {/* firebase authenticate dashboards if user isn't logged in user cant access the dashboard */}
        </nav>
        
        {/* routes tells the browser where the destination is  input url area */}
        <Routes>
          <Route path="/" element={<Home/>} />
          <Route path="/login" element={<Login />} />
          <Route path ="/superAdmin" element={<SuperAdmin/>}/>
          <Route path="/SignUp" element = {<SignUp/>}/>
          <Route path="/lecturerDashboard"element={<LecturerDashboard />}/>

          <Route path="/courseRepDashboard"element={<CourseRepDashboard />}/>
          <Route path="/studentDashboard"element={<StudentDashboard />}/>

          <Route
            path="/adminDashboard"
            element={<AdminDashboard />}
          />
          {/* i would have to create a file for super admin and import the file  */}

          {/* error 404 routes  */}
          <Route path="*" element={<NotFoundPage/>}/>
        </Routes>
      </BrowserRouter>
      

    </>
  )
}

export default App
