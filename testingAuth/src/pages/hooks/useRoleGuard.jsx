import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
// Keep the SAME firebase import line you already have in your file.
// From src/pages/hooks/ the path is usually "../../config/firebase".
import { auth, db } from "../../config/firebase";

// Where each role lands after login.
// Ordinary admins go to /adminDashboard. The separate Super Admin page
// (/superAdmin) is NOT used here.
const roleRoutes = {
  student: "/studentDashboard",
  lecturer: "/lecturerDashboard",
  courserep: "/courseRepDashboard",
  admin: "/adminDashboard",
};

// "  Student " -> "student". Anything that is not text becomes "".
function cleanRole(role) {
  if (typeof role !== "string") return "";
  return role.toLowerCase().trim();
}

// Usage: const { profile, loading } = useRoleGuard("student");
function useRoleGuard(requiredRole) {
  const navigate = useNavigate();

  // profile starts as an empty object (not null) so a dashboard that reads
  // profile.name never crashes while the user is being redirected.
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Turns false when the hook is cleaned up, so late callbacks do nothing.
    let isCurrent = true;
    const wantedRole = cleanRole(requiredRole);

    // Finish loading with no profile, then send the user somewhere else.
    function leaveTo(path) {
      setProfile({});
      setLoading(false);
      navigate(path, { replace: true });
    }

    const stopListening = onAuthStateChanged(auth, async (user) => {
      // 1. Not logged in
      if (!user) {
        if (!isCurrent) return;
        leaveTo("/login");
        return;
      }

      try {
        // 2. Get the Firestore profile
        const userSnap = await getDoc(doc(db, "users", user.uid));
        if (!isCurrent) return; // hook was cleaned up while we were waiting

        // 3. Logged in but no profile document
        if (!userSnap.exists()) {
          console.error("No Firestore profile for uid:", user.uid);
          leaveTo("/login");
          return;
        }

        const userData = userSnap.data();
        const userRole = cleanRole(userData.role);
        const ownRoute = roleRoutes[userRole];

        // 4. Role is missing or not one we know
        if (!ownRoute) {
          console.error("Unknown role:", userData.role);
          leaveTo("/login");
          return;
        }

        // 5. Known role, but wrong dashboard: send them to their own
        if (wantedRole && userRole !== wantedRole) {
          leaveTo(ownRoute);
          return;
        }

        // 6. All good
      setProfile({
        uid: user.uid,
        email: user.email,
        ...userData,
      });
        setLoading(false);
      } catch (error) {
        // 7. Firestore or network error
        if (!isCurrent) return;
        console.error("useRoleGuard error:", error);
        leaveTo("/login");
      }
    });

    // Cleanup: ignore late callbacks and stop listening to auth changes.
    return () => {
      isCurrent = false;
      stopListening();
    };
  }, [requiredRole, navigate]);

  return { profile, loading };
}

export default useRoleGuard;