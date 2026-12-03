import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Login.css'
import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    setPersistence,
    browserLocalPersistence,
    signOut
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";   // FIX: was missing
import { auth, db } from "../config/firebase"        // FIX: db was missing
import NavigationBar from "./components/navBar"
import Footer from './components/Footer';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EmailIcon from '@mui/icons-material/Email';

// ---------- Validation patterns ----------
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// TODO: replace with the exact matric pattern from Signup.jsx.
// This one is only based on your placeholder "ft22bcmp0222".
const MATRIC_REGEX = /^[a-z]{2}\d{2}[a-z]{4}\d{4}$/i;

// ---------- Friendly messages for Firebase error codes ----------
function getFriendlyError(error) {
    switch (error.code) {
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
            // Same message for all three so we never reveal if an email is registered
            return "Invalid email or password.";
        case "auth/too-many-requests":
            return "Too many login attempts. Please wait a few minutes and try again.";
        case "auth/network-request-failed":
            return "Network problem. Check your internet connection and try again.";
        case "auth/user-disabled":
            return "This account has been disabled. Contact the administrator.";
        default:
            return "Something went wrong. Please try again.";
    }
}

function Login(){

    const navigate = useNavigate()
    const [identifier, setIdentifier] = useState("")
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [message, setMessage] = useState({ type: "", text: "" }) // type: "error" | "success"
    const [identifierInvalid, setIdentifierInvalid] = useState(false)

    const showError = (text) => setMessage({ type: "error", text })

    const handleLogin = async (e) => {
        e.preventDefault()
        if (isLoading) return   // stops double submissions

        setMessage({ type: "", text: "" })
        setIdentifierInvalid(false)

        // normalise: trim + lowercase
        const value = identifier.trim().toLowerCase()

        // ---- validation ----
        if (!value || !password) {
            showError("Please enter your email and password.")
            setIdentifierInvalid(!value)
            return
        }

        if (!value.includes("@")) {
            setIdentifierInvalid(true)
            if (MATRIC_REGEX.test(value)) {
                // Firebase cannot sign in with a matric number (see notes below)
                showError("Matric number login is not available yet. Please sign in with your email.")
            } else {
                showError("Enter a valid email address or matric number.")
            }
            return
        }

        if (!EMAIL_REGEX.test(value)) {
            setIdentifierInvalid(true)
            showError("Please enter a valid email address.")
            return
        }

        setIsLoading(true)

        try{
            await setPersistence(auth, browserLocalPersistence);
            const userLoggingIn = await signInWithEmailAndPassword(
                auth,
                value,
                password,
            )
            console.log("logged in successfully", userLoggingIn.user.uid);

            // Get the authenticated user's profile from Firestore
            const userRef = doc(db, "users", userLoggingIn.user.uid);
            const userProfile = await getDoc(userRef);

            if (!userProfile.exists()) {
                console.error("No Firestore profile for uid:", userLoggingIn.user.uid)
                await signOut(auth)
                showError("Your profile was not found. Contact the administrator.")
                return;
            }

            // Get the user's role
            const userData = userProfile.data();
            const userRole =
                typeof userData.role === "string"
                    ? userData.role.toLowerCase().trim()
                    : "";

            // Redirect according to role
            if (userRole === "student") {
               navigate("/studentDashboard");
            }
            else if (userRole === "lecturer") {
                navigate("/lecturerDashboard");
            }
            else if (userRole === "courserep") {
                navigate("/courseRepDashboard");
            }
            else if (userRole === "admin") {
                navigate("/adminDashboard");
            }
            else {
                console.error("Invalid role:", userData.role)
                await signOut(auth)
                showError("Your account has an invalid role. Contact the administrator.")
            }

        }catch(error){
            console.error("Login error:", error.code, error);
            showError(getFriendlyError(error))
        }finally{
            setIsLoading(false)   // button always comes back
        }
    }

    const handleForgotPassword = async (e) => {
        e.preventDefault()
        if (isLoading) return

        const value = identifier.trim().toLowerCase()
        setIdentifierInvalid(false)

        if (!value) {
            setIdentifierInvalid(true)
            showError("Enter your email address first, then click Forgot Password.")
            return
        }
        if (!EMAIL_REGEX.test(value)) {
            setIdentifierInvalid(true)
            showError(
                value.includes("@")
                    ? "Please enter a valid email address."
                    : "Password reset needs your email address, not your matric number."
            )
            return
        }

        try{
            await sendPasswordResetEmail(auth, value)
        }catch(error){
            console.error("Reset error:", error.code, error)
            // Only show real problems; hide "user-not-found" so emails can't be probed
            if (error.code === "auth/network-request-failed") {
                showError("Network problem. Check your internet connection and try again.")
                return
            }
            if (error.code === "auth/too-many-requests") {
                showError("Too many requests. Please wait a few minutes and try again.")
                return
            }
        }
        setMessage({
            type: "success",
            text: "If an account exists for that email, a password reset link has been sent."
        })
    }

    return(
        <>
            <NavigationBar/>

            <form className="LoginAuth" onSubmit={handleLogin} noValidate>
                <h3 className='login'>LOGIN</h3>
                <p className='login-para'>Sign into in your acamedic portal</p>
               <label htmlFor="email">
                    <p id="emailpara">Email or Matric No</p>

                    <div className="input-container">
                        <EmailIcon className="input-icon"  fontSize='small'/>

                        <input
                            type="text"
                            placeholder="example@gmail.com or ft22bcmp0222"
                            id="email"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            className={identifierInvalid ? "input-invalid" : ""}
                            aria-invalid={identifierInvalid}
                            autoComplete="username"
                            disabled={isLoading}
                        />
                    </div>
                </label>

                <label htmlFor="password">
                    <br />
                    <div id='passInput'>
                        <p id='passwordPara'>Password</p>
                        <Link to="#" className='forgotPasskey' onClick={handleForgotPassword}>
                            Forgot Password?
                        </Link>
                    </div>

                    <div className="password-container">
                        <LockOutlinedIcon className="input-icon" />

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            disabled={isLoading}
                        />

                        <button
                            type="button"
                            className="password-eye-btn"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword
                                ? <VisibilityOffIcon className="password-eye" />
                                : <VisibilityIcon className="password-eye" />}
                        </button>
                    </div>
                </label>

                <button className='home_login' type="submit" disabled={isLoading}>
                    {isLoading ? "SIGNING IN..." : "LOGIN"}
                    <ArrowForwardIcon className="btnIconInLogin" />
                </button>

                <p
                    className={`errorMessage ${message.type === "success" ? "successMessage" : ""}`}
                    role={message.type === "error" ? "alert" : "status"}
                    aria-live="polite"
                >
                    {message.text}
                </p>
                <br />
                <div><hr id='hrline' /></div>
                <Link to={'/SignUp'} className='donthave'>Don't have a account? Sign up</Link>
            </form>

            <Footer/>
        </>
    )
}
export default Login;