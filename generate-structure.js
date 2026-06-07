import fs from "fs";
import path from "path";

const structure = {
  src: {
    assets: {
      images: {},
      icons: {},
      logos: {},
      fonts: {},
    },

    components: {
      layout: [
        "Sidebar.jsx",
        "Navbar.jsx",
        "DashboardLayout.jsx",
        "PageHeader.jsx",
        "Footer.jsx",
      ],

      dashboard: [
        "StatsCard.jsx",
        "RevenueChart.jsx",
        "AppointmentChart.jsx",
        "RecentPatients.jsx",
        "RecentTransactions.jsx",
        "ScheduleCard.jsx",
        "ClinicOverview.jsx",
      ],

      patients: [
        "PatientCard.jsx",
        "PatientProfile.jsx",
        "PatientTimeline.jsx",
        "PatientMedicalHistory.jsx",
        "PatientTable.jsx",
      ],

      doctors: [
        "DoctorCard.jsx",
        "DoctorSchedule.jsx",
        "DoctorAvailability.jsx",
        "DoctorTable.jsx",
      ],

      appointments: [
        "AppointmentCard.jsx",
        "AppointmentTable.jsx",
        "AppointmentCalendar.jsx",
        "AppointmentStatus.jsx",
      ],

      billing: [
        "InvoiceCard.jsx",
        "InvoiceTable.jsx",
        "PaymentCard.jsx",
        "BillingStats.jsx",
      ],

      prescriptions: [
        "PrescriptionForm.jsx",
        "PrescriptionTable.jsx",
        "MedicineSearch.jsx",
      ],

      reports: [
        "RevenueReport.jsx",
        "PatientAnalytics.jsx",
        "AppointmentAnalytics.jsx",
      ],

      forms: [
        "LoginForm.jsx",
        "DoctorForm.jsx",
        "PatientForm.jsx",
        "AppointmentForm.jsx",
        "BillingForm.jsx",
      ],

      tables: [
        "DataTable.jsx",
        "TablePagination.jsx",
        "TableSearch.jsx",
      ],

      charts: [
        "LineChart.jsx",
        "PieChart.jsx",
        "AreaChart.jsx",
        "BarChart.jsx",
      ],

      ui: [
        "Button.jsx",
        "Input.jsx",
        "Modal.jsx",
        "Loader.jsx",
        "Badge.jsx",
        "Dropdown.jsx",
        "SearchBar.jsx",
        "Avatar.jsx",
        "Card.jsx",
      ],
    },

    pages: {
      auth: [
        "Login.jsx",
        "Register.jsx",
        "ForgotPassword.jsx",
        "ResetPassword.jsx",
      ],

      dashboard: ["Dashboard.jsx"],

      patients: [
        "PatientList.jsx",
        "AddPatient.jsx",
        "EditPatient.jsx",
        "PatientDetails.jsx",
      ],

      doctors: [
        "DoctorList.jsx",
        "AddDoctor.jsx",
        "EditDoctor.jsx",
        "DoctorDetails.jsx",
      ],

      appointments: [
        "AppointmentList.jsx",
        "AddAppointment.jsx",
        "CalendarView.jsx",
      ],

      prescriptions: [
        "PrescriptionList.jsx",
        "AddPrescription.jsx",
      ],

      billing: [
        "InvoiceList.jsx",
        "AddInvoice.jsx",
        "PaymentList.jsx",
      ],

      reports: [
        "RevenueReports.jsx",
        "PatientReports.jsx",
        "AppointmentReports.jsx",
      ],

      settings: [
        "GeneralSettings.jsx",
        "ClinicSettings.jsx",
        "RolePermissions.jsx",
        "SubscriptionPlans.jsx",
      ],
    },

    routes: [
      "AppRoutes.jsx",
      "PrivateRoute.jsx",
      "AuthRoute.jsx",
    ],

    redux: [
      "store.js",
      "authSlice.js",
      "patientSlice.js",
      "doctorSlice.js",
      "appointmentSlice.js",
      "billingSlice.js",
    ],

    services: [
      "axiosInstance.js",
      "authService.js",
      "patientService.js",
      "doctorService.js",
      "appointmentService.js",
      "billingService.js",
    ],

    hooks: [
      "useAuth.js",
      "useFetch.js",
      "usePermission.js",
      "useDebounce.js",
    ],

    utils: [
      "helpers.js",
      "constants.js",
      "validators.js",
      "permissions.js",
      "formatDate.js",
      "formatCurrency.js",
    ],

    styles: [
      "globals.css",
      "sidebar.css",
      "navbar.css",
      "dashboard.css",
    ],

    _rootFiles: [
      "App.jsx",
      "main.jsx",
      "index.css",
    ],
  },
};

function createStructure(base, obj) {
  Object.entries(obj).forEach(([key, value]) => {

    // ROOT FILES
    if (key === "_rootFiles") {
      value.forEach((file) => {
        const filePath = path.join(base, file);

        if (!fs.existsSync(filePath)) {

          let content = "";

          // JSX FILES
          if (file.endsWith(".jsx")) {

            const componentName = file.replace(".jsx", "");

            content = `export default function ${componentName}() {
  return (
    <div>
      ${componentName}
    </div>
  );
}
`;

          } else {
            content = "";
          }

          fs.writeFileSync(filePath, content);
        }
      });

      return;
    }

    const currentPath = path.join(base, key);

    // ARRAY => FILES
    if (Array.isArray(value)) {

      fs.mkdirSync(currentPath, { recursive: true });

      value.forEach((file) => {

        const filePath = path.join(currentPath, file);

        if (!fs.existsSync(filePath)) {

          let content = "";

          // JSX COMPONENT TEMPLATE
          if (file.endsWith(".jsx")) {

            const componentName = file.replace(".jsx", "");

            content = `export default function ${componentName}() {
  return (
    <div>
      ${componentName}
    </div>
  );
}
`;

          } else {
            content = "";
          }

          fs.writeFileSync(filePath, content);
        }
      });

    }

    // OBJECT => FOLDER
    else if (typeof value === "object") {

      fs.mkdirSync(currentPath, { recursive: true });

      createStructure(currentPath, value);

    }

  });
}

createStructure(".", structure);

console.log("✅ Professional HealthPlix Style Structure Created Successfully!");