import { useState } from "react";
import "./signup.css";
import { Link } from "react-router-dom";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import Footer from "./components/Footer";
import NavigationBar from "./components/navBar";

// ---------- Things you can edit easily ----------
// Faculty -> list of departments. Add the real NSUK faculties/departments here.
const FACULTIES = {
    "Natural And Applied Science": ["Computer Science"],
};
const LEVELS = ["100", "200", "300", "400"];

// ---------- Validation patterns ----------
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Loose on purpose so real matric numbers are not rejected: letters, digits, "/" and "-"
const MATRIC_REGEX = /^[a-z0-9][a-z0-9/-]{4,24}$/i;

const emptyForm = {
    role: "",
    name: "",
    matric: "",
    email: "",
    faculty: "",
    department: "",
    level: "",
    password: "",
    confirmPassword: "",
    agreed: false,
};

// Checks the form and returns an object like { email: "message", ... }
function validate(form) {
    const errors = {};

    if (form.role !== "student" && form.role !== "lecturer") {
        errors.role = "Please choose student or lecturer.";
    }
    if (form.name.trim().length < 3) {
        errors.name = "Enter your full name.";
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
        errors.email = "Enter a valid email address.";
    }
    if (!form.faculty) {
        errors.faculty = "Select your faculty.";
    }
    if (!form.department) {
        errors.department = "Select your department.";
    }
    if (form.role === "student") {
        if (form.matric.trim() && !MATRIC_REGEX.test(form.matric.trim())) {
            errors.matric = "Matric number format looks wrong. Leave it empty if you do not have one yet.";
        }
        if (!form.level) {
            errors.level = "Select your current level.";
        }
    }
    if (form.password.length < 8) {
        errors.password = "Password must be at least 8 characters.";
    }
    if (form.confirmPassword !== form.password) {
        errors.confirmPassword = "Passwords do not match.";
    }
    if (!form.agreed) {
        errors.agreed = "You must agree to the terms to continue.";
    }
    return errors;
}

// Turns Firebase error codes into messages a student can understand
function getFriendlyError(error) {
    switch (error.code) {
        case "auth/email-already-in-use":
            return "An account with this email already exists. Try logging in instead.";
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/weak-password":
            return "That password is too weak. Use at least 8 characters.";
        case "auth/network-request-failed":
            return "Network problem. Check your internet connection and try again.";
        case "auth/too-many-requests":
            return "Too many attempts. Please wait a few minutes and try again.";
        case "permission-denied":
            return "Your profile could not be saved. Please contact the administrator.";
        default:
            return "Something went wrong. Please try again.";
    }
}

function SignUp() {
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState({ type: "", text: "" }); // type: "error" | "success"
    const [isLoading, setIsLoading] = useState(false);

    const isStudent = form.role === "student";
    const departments = FACULTIES[form.faculty] || [];

    // Updates one field and clears that field's old error
    const updateField = (field, value) => {
        setForm((previous) => {
            const next = { ...previous, [field]: value };
            // changing faculty invalidates the chosen department
            if (field === "faculty") next.department = "";
            return next;
        });
        setErrors((previous) => ({ ...previous, [field]: "" }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return; // stops double submissions

        setMessage({ type: "", text: "" });

        const formErrors = validate(form);
        setErrors(formErrors);
        if (Object.keys(formErrors).length > 0) {
            setMessage({ type: "error", text: "Please fix the highlighted fields." });
            return;
        }

        setIsLoading(true);

        const email = form.email.trim().toLowerCase();
        let createdUser = null;
        let profileSaved = false;

        try {
            // 1. Create the login account in Firebase Authentication
            const userCredentials = await createUserWithEmailAndPassword(auth, email, form.password);
            createdUser = userCredentials.user;

            // 2. Build the profile. Fields only for students are added below,
            //    because Firestore rejects "undefined" values.
            const profile = {
                email: email,
                name: form.name.trim(),
                role: form.role,
                faculty: form.faculty,
                department: form.department,
            };
            if (isStudent) {
                profile.matric = form.matric.trim().toLowerCase();
                profile.level = form.level;                   // read by the student dashboard
                profile.Student_current_level = form.level;   // kept for the existing profile structure
            }

            // 3. Save the profile in Firestore
            await setDoc(doc(db, "users", createdUser.uid), profile);
            profileSaved = true;
        } catch (error) {
            console.error("Signup error:", error.code || error);

            // If the login account was created but the profile was not saved,
            // remove the account so the user can try again with the same email.
            if (createdUser && !profileSaved) {
                try {
                    await createdUser.delete();
                } catch (cleanupError) {
                    console.error("Could not remove the unfinished account:", cleanupError);
                }
            }

            setMessage({ type: "error", text: getFriendlyError(error) });
            setIsLoading(false);
            return;
        }

        // Firebase signs the new user in automatically. Sign out so they log in
        // normally and the Login page sends them to the right dashboard.
        try {
            await signOut(auth);
        } catch (signOutError) {
            console.error("Sign out after signup failed:", signOutError);
        }

        setForm(emptyForm);
        setErrors({});
        setMessage({ type: "success", text: "Account created successfully. You can now log in." });
        setIsLoading(false);
    };

    // Small helpers so the JSX below stays short
    const inputClass = (field) => "signup-input" + (errors[field] ? " signup-input--invalid" : "");
    const showError = (field) =>
        errors[field] ? <p className="signup-error" id={`${field}-error`}>{errors[field]}</p> : null;

    return (
        <>
            <NavigationBar />

            <form className="signup-box" onSubmit={handleSubmit} noValidate>
                <h3 id="signupheading">Sign Up | NSUK Go</h3>

                <p id="signupSubOne" className="disclaimer">Create your profile to access schedule features.</p>
                <p className="disclaimer">You are required to sign up with the role you hold in the institution.</p>

                {/* role */}
                <fieldset className="signup-fieldset">
                    <legend className="signup-label">I am a</legend>
                    <div className="signup-choices">
                        <label className="signup-choice">
                            <input
                                type="radio"
                                name="role"
                                checked={form.role === "student"}
                                onChange={() => updateField("role", "student")}
                            />
                            Student
                        </label>
                        <label className="signup-choice">
                            <input
                                type="radio"
                                name="role"
                                checked={form.role === "lecturer"}
                                onChange={() => updateField("role", "lecturer")}
                            />
                            Lecturer
                        </label>
                    </div>
                    {showError("role")}
                </fieldset>

                {/* full name */}
                <div className="signup-field">
                    <label className="signup-label" htmlFor="name">Full Name (Surname First)</label>
                    <input
                        type="text"
                        id="name"
                        className={inputClass("name")}
                        placeholder="e.g ibrahim musa danburoba"
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        autoComplete="name"
                        aria-invalid={Boolean(errors.name)}
                        disabled={isLoading}
                    />
                    {showError("name")}
                </div>

                {/* matric number: students only */}
                {isStudent && (
                    <div className="signup-field">
                        <label className="signup-label" htmlFor="userId">Matriculation Number (optional)</label>
                        <input
                            type="text"
                            id="userId"
                            className={inputClass("matric")}
                            placeholder="e.g ft22bcmp0222"
                            value={form.matric}
                            onChange={(e) => updateField("matric", e.target.value)}
                            aria-invalid={Boolean(errors.matric)}
                            disabled={isLoading}
                        />
                        {showError("matric")}
                    </div>
                )}

                {/* email */}
                <div className="signup-field">
                    <label className="signup-label" htmlFor="emailForSignUp">Email</label>
                    <input
                        type="email"
                        id="emailForSignUp"
                        className={inputClass("email")}
                        placeholder="example@gmail.com"
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        autoComplete="email"
                        aria-invalid={Boolean(errors.email)}
                        disabled={isLoading}
                    />
                    {showError("email")}
                </div>

                {/* faculty */}
                <div className="signup-field">
                    <label className="signup-label" htmlFor="Faculty_Selection">Faculty</label>
                    <select
                        id="Faculty_Selection"
                        className={inputClass("faculty")}
                        value={form.faculty}
                        onChange={(e) => updateField("faculty", e.target.value)}
                        aria-invalid={Boolean(errors.faculty)}
                        disabled={isLoading}
                    >
                        <option value="">-- please choose an option --</option>
                        {Object.keys(FACULTIES).map((faculty) => (
                            <option key={faculty} value={faculty}>{faculty}</option>
                        ))}
                    </select>
                    {showError("faculty")}
                </div>

                {/* department: depends on the faculty chosen above */}
                <div className="signup-field">
                    <label className="signup-label" htmlFor="Department_Selection">Department</label>
                    <select
                        id="Department_Selection"
                        className={inputClass("department")}
                        value={form.department}
                        onChange={(e) => updateField("department", e.target.value)}
                        aria-invalid={Boolean(errors.department)}
                        disabled={isLoading || !form.faculty}
                    >
                        <option value="">
                            {form.faculty ? "-- please choose an option --" : "-- choose a faculty first --"}
                        </option>
                        {departments.map((department) => (
                            <option key={department} value={department}>{department}</option>
                        ))}
                    </select>
                    {showError("department")}
                </div>

                {/* current level: students only */}
                {isStudent && (
                    <fieldset className="signup-fieldset">
                        <legend className="signup-label">Current level</legend>
                        <div className="signup-choices">
                            {LEVELS.map((level) => (
                                <label key={level} className="signup-choice">
                                    <input
                                        type="radio"
                                        name="studentCurrentLevel"
                                        value={level}
                                        checked={form.level === level}
                                        onChange={() => updateField("level", level)}
                                        disabled={isLoading}
                                    />
                                    {level}
                                </label>
                            ))}
                        </div>
                        {showError("level")}
                    </fieldset>
                )}

                {/* passwords */}
                <div className="signup-field">
                    <label className="signup-label" htmlFor="signUpPassword">Password</label>
                    <input
                        type="password"
                        id="signUpPassword"
                        className={inputClass("password")}
                        placeholder="at least 8 characters"
                        value={form.password}
                        onChange={(e) => updateField("password", e.target.value)}
                        autoComplete="new-password"
                        aria-invalid={Boolean(errors.password)}
                        disabled={isLoading}
                    />
                    {showError("password")}
                </div>

                <div className="signup-field">
                    <label className="signup-label" htmlFor="confirmPassword">Confirm Password</label>
                    <input
                        type="password"
                        id="confirmPassword"
                        className={inputClass("confirmPassword")}
                        placeholder="type the password again"
                        value={form.confirmPassword}
                        onChange={(e) => updateField("confirmPassword", e.target.value)}
                        autoComplete="new-password"
                        aria-invalid={Boolean(errors.confirmPassword)}
                        disabled={isLoading}
                    />
                    {showError("confirmPassword")}
                </div>

                {/* terms */}
                <div className="signup-field">
                    <label className="signup-choice">
                        <input
                            type="checkbox"
                            checked={form.agreed}
                            onChange={(e) => updateField("agreed", e.target.checked)}
                            disabled={isLoading}
                        />
                        I agree to the terms and conditions related to this website
                    </label>
                    {showError("agreed")}
                </div>

                <button type="submit" id="btnToCreateAccount" disabled={isLoading}>
                    {isLoading ? "Creating account..." : "Create Account"}
                </button>

                <p
                    className={`signup-message ${message.type ? `signup-message--${message.type}` : ""}`}
                    role={message.type === "error" ? "alert" : "status"}
                    aria-live="polite"
                >
                    {message.text}
                </p>

                <Link to={"/login"} className="forExistingUserlink">Already have an account? Login</Link>
            </form>

            <Footer />
        </>
    );
}
export default SignUp;