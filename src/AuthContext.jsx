import { createContext, useContext, useEffect, useState } from "react";
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence
} from "firebase/auth";
import { auth } from "./firebase";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let mounted = true;
    let unsubscribe = () => {};

    async function startAuthListener() {
      try {
        await setPersistence(auth, browserLocalPersistence);
        if (!mounted) return;
        unsubscribe = onAuthStateChanged(
          auth,
          (currentUser) => {
            if (!mounted) return;
            setUser(currentUser);
            setLoading(false);
          },
          (error) => {
            console.error("Firebase auth listener:", error);
            if (!mounted) return;
            setAuthError(error.message || "Authentication service error.");
            setLoading(false);
          }
        );
      } catch (error) {
        console.error("Firebase auth setup:", error);
        if (!mounted) return;
        setAuthError(error.message || "Firebase authentication setup failed.");
        setLoading(false);
      }
    }

    startAuthListener();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, authError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
