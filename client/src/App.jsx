
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";

import Home from "./pages/Home";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ResourceHub from "./pages/ResourceHub";
import Opportunities from "./pages/Opportunities";
import MyApplications from "./pages/MyApplications";
import OrganizerApplicants from "./pages/OrganizerApplicants";
import Profile from "./pages/Profile";
import ProjectCollaboration from "./pages/ProjectCollaboration";
import StudyPlanner from "./pages/StudyPlanner";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />

          {/* Protected pages */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/resources" element={<ResourceHub />} />
              <Route path="/opportunities" element={<Opportunities />} />

              <Route
                path="/organizer/applicants"
                element={<OrganizerApplicants />}
              />

              <Route
                path="/my-applications"
                element={<MyApplications />}
              />

              {/* Project Collaboration */}
              <Route
                path="/projects"
                element={<ProjectCollaboration />}
              />
              {/* Study Planner */}
<Route
  path="/study-planner"
  element={<StudyPlanner />}
/>
            </Route>
          </Route>

          {/* 404 */}
          <Route
            path="*"
            element={
              <div className="flex min-h-screen items-center justify-center text-2xl font-bold">
                404 - Page Not Found
              </div>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
