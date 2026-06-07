import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth, can } from "../context/AuthContext";

import Login           from "../pages/auth/Login";
import Register        from "../pages/auth/Register";
import Dashboard       from "../pages/dashboard/Dashboard";
import AddAppointment  from "../pages/appointments/AddAppointment";
import AppointmentList from "../pages/appointments/AppointmentList";
import PatientList     from "../pages/patients/PatientList";
import PatientDetails  from "../pages/patients/PatientDetails";
import PatientReports  from "../pages/reports/PatientReports";
import InvoiceList     from "../pages/billing/InvoiceList";
import FollowupList    from "../pages/followups/FollowupList";
import TaxMaster         from "../pages/tax/TaxMaster";
import ParticularsMAster from "../pages/particulars/ParticularsMAster";
import StaffList       from "../pages/staff/StaffList";
import RoleManagement  from "../pages/roles/RoleManagement";
import Settings           from "../pages/settings/Settings";
import AppointmentBookings from "../pages/bookings/AppointmentBookings";

function GuestRoute({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : children;
}

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// Staff permission guard — doctors (no permissions object) always pass
function PermissionRoute({ children, permKey }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!can(user, permKey, 'view')) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function AppRoutes() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login"    element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

        <Route path="/dashboard"
          element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

        <Route path="/patients"
          element={<PermissionRoute permKey="patients"><PatientList /></PermissionRoute>} />
        <Route path="/patients/:id"
          element={<PermissionRoute permKey="patients"><PatientDetails /></PermissionRoute>} />

        <Route path="/consultations"
          element={<PermissionRoute permKey="appointments"><AppointmentList /></PermissionRoute>} />
        <Route path="/consultations/create"
          element={<PermissionRoute permKey="appointments"><AddAppointment /></PermissionRoute>} />

        <Route path="/reports"
          element={<PermissionRoute permKey="reports"><PatientReports /></PermissionRoute>} />

        <Route path="/billing"
          element={<PermissionRoute permKey="billing"><InvoiceList /></PermissionRoute>} />

        <Route path="/followups"
          element={<PermissionRoute permKey="followups"><FollowupList /></PermissionRoute>} />

        <Route path="/tax"
          element={<PermissionRoute permKey="tax"><TaxMaster /></PermissionRoute>} />

        <Route path="/particulars"
          element={<PermissionRoute permKey="particulars"><ParticularsMAster /></PermissionRoute>} />

        <Route path="/staff"
          element={<PermissionRoute permKey="staff"><StaffList /></PermissionRoute>} />

        <Route path="/roles"
          element={<PermissionRoute permKey="roles"><RoleManagement /></PermissionRoute>} />

        <Route path="/settings"
          element={<PermissionRoute permKey="settings"><Settings /></PermissionRoute>} />

        <Route path="/appointments"
          element={<PermissionRoute permKey="appointments"><AppointmentBookings /></PermissionRoute>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
