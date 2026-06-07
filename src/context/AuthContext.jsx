import { createContext, useContext, useState, useCallback } from "react";
import { setApiToken } from "../api";

const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const u = readUser();
    if (u) setApiToken(u.api_token || null);
    return u;
  });

  const login = useCallback((userData) => {
    localStorage.setItem("user", JSON.stringify(userData));
    setApiToken(userData.api_token || null);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("user");
    setApiToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser(prev => {
      const next = { ...prev, ...partial };
      localStorage.setItem("user", JSON.stringify(next));
      if (partial.api_token !== undefined) setApiToken(next.api_token || null);
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// Convenience helpers
export function doctorName(user) {
  if (!user) return "Doctor";
  if (user.role === "Staff" || user.permissions) return user.name || "Staff";
  const n = user.doctor_name || "";
  return n.startsWith("Dr.") ? n : `Dr. ${n}`;
}

export function clinicName(user) {
  return user?.clinic_name || "Clinic";
}

// Returns the doctor_id that scopes all data for this user
export function getDoctorId(user) {
  if (!user) return null;
  return user.doctor_id || user.id || null;
}

/**
 * Check if a user can perform an action on a feature.
 * Doctors always return true. Staff check permissions[feature][action].
 * Supports both old boolean format and new {view,add,edit,delete} format.
 */
export function can(user, feature, action = 'view') {
  if (!user) return false;
  if (user.role === 'Doctor' || !user.permissions) return true;
  const fp = user.permissions?.[feature];
  if (fp === undefined || fp === null) return false;
  if (typeof fp === 'boolean') return fp;
  return !!fp[action];
}

/** Check if a user has at least one permission related to that module. */
export function hasAnyPermission(user, feature) {
  if (!user) return false;
  if (user.role === 'Doctor' || !user.permissions) return true;
  const fp = user.permissions?.[feature];
  if (fp === undefined || fp === null) return false;
  if (typeof fp === 'boolean') return fp;
  return Object.values(fp).some(val => !!val);
}

/** Hook version of can() — reads user from AuthContext automatically. */
export function useCan(feature, action = 'view') {
  const { user } = useContext(AuthContext);
  return can(user, feature, action);
}

/** Hook version of hasAnyPermission() */
export function useHasAnyPermission(feature) {
  const { user } = useContext(AuthContext);
  return hasAnyPermission(user, feature);
}

