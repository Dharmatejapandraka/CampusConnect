
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BriefcaseBusiness,
  Users,
  CalendarDays,
  Bell,
  UserCircle,
  Sparkles,
  ArrowRight,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  BarChart3,
  TrendingUp,
  Loader2,
  RefreshCw
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const statCards = [
  {
    key: "total",
    title: "Total Applications",
    icon: FileText,
    color: "bg-indigo-50 text-indigo-600"
  },
  {
    key: "pending",
    title: "Pending",
    icon: Clock,
    color: "bg-amber-50 text-amber-600"
  },
  {
    key: "shortlisted",
    title: "Shortlisted",
    icon: TrendingUp,
    color: "bg-blue-50 text-blue-600"
  },
  {
    key: "selected",
    title: "Selected",
    icon: CheckCircle2,
    color: "bg-emerald-50 text-emerald-600"
  },
  {
    key: "rejected",
    title: "Rejected",
    icon: XCircle,
    color: "bg-red-50 text-red-600"
  }
];

const statusColors = {
  Pending: "bg-amber-500",
  Shortlisted: "bg-blue-500",
  Selected: "bg-emerald-500",
  Rejected: "bg-red-500"
};

const statusTextColors = {
  Pending: "bg-amber-50 text-amber-700",
  Shortlisted: "bg-blue-50 text-blue-700",
  Selected: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-700"
};

export default function Dashboard() {
  const { user, getProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analytics, setAnalytics] = useState(null);

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  // Fetch notifications for the logged-in user
  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true);

      const response = await api.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error("Notification loading error:", error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  // Mark one notification as read
  const markAsRead = async (notificationId) => {
    try {
      await api.put(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await api.put("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications read error:", error);
    }
  };


// Clear one notification
const clearNotification = async (notificationId) => {
  try {
    await api.delete(`/notifications/${notificationId}`);

    setNotifications((previous) =>
      previous.filter(
        (notification) => notification._id !== notificationId
      )
    );

    // Refresh unread count from the server
    await loadNotifications();
  } catch (error) {
    console.error("Clear notification error:", error);
  }
};

// Clear all notifications
const clearAllNotifications = async () => {
  if (!window.confirm("Are you sure you want to clear all notifications?")) {
    return;
  }

  try {
    await api.delete("/notifications/clear-all");

    setNotifications([]);
    setUnreadCount(0);
  } catch (error) {
    console.error("Clear all notifications error:", error);
  }
};


  // Load profile and dashboard analytics
  const loadDashboard = async () => {
    if (user?.role !== "student") return;

    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await api.get("/dashboard/student");

      setAnalytics(response.data.analytics);
    } catch (error) {
      console.error("Dashboard analytics error:", error);

      setAnalyticsError(
        error.response?.data?.message ||
          "Unable to load dashboard analytics."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  };

  // Automatically refresh notifications every 30 seconds
  useEffect(() => {
    loadNotifications();

    const notificationInterval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(notificationInterval);
  }, []);

  // Initialize dashboard
  useEffect(() => {
    let mounted = true;

    const initializeDashboard = async () => {
      try {
        await getProfile();

        if (user?.role === "student") {
          const response = await api.get("/dashboard/student");

          if (mounted) {
            setAnalytics(response.data.analytics);
          }
        }
      } catch (error) {
        if (error.response?.status === 401) {
          logout();
          navigate("/login", { replace: true });
        } else {
          console.error("Dashboard loading error:", error);

          if (mounted && user?.role === "student") {
            setAnalyticsError(
              error.response?.data?.message ||
                "Unable to load dashboard analytics."
            );
          }
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  // Application statistics
  const applicationStats = analytics?.applications || {
    total: 0,
    pending: 0,
    shortlisted: 0,
    selected: 0,
    rejected: 0
  };

  const recentApplications = analytics?.recentApplications || [];

  // Loading screen
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-indigo-600"
            size={40}
          />

          <p className="mt-4 font-medium text-indigo-600">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-5 md:min-h-0 md:p-9">

      {/* Header */}
      <header className="mb-9 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {user?.role === "organizer"
              ? "Organizer Workspace"
              : user?.role === "admin"
                ? "Admin Workspace"
                : "Student Workspace"}
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">
            Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => {
                const nextState = !showNotifications;
                setShowNotifications(nextState);

                if (nextState) {
                  loadNotifications();
                }
              }}
              aria-label="Notifications"
              aria-expanded={showNotifications}
              className="relative rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
            >
              <Bell size={20} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-14 z-50 w-[340px] max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">

                {/* Dropdown Header */}
  
<div className="flex items-center justify-between border-b border-slate-100 p-4">
  <div>
    <h3 className="font-bold text-slate-900">
      Notifications
    </h3>

    <p className="text-xs text-slate-500">
      {unreadCount} unread notifications
    </p>
  </div>

  <div className="flex items-center gap-3">
    {unreadCount > 0 && (
      <button
        onClick={markAllAsRead}
        className="text-xs font-semibold text-indigo-600 hover:underline"
      >
        Mark all read
      </button>
    )}

    {notifications.length > 0 && (
      <button
        onClick={clearAllNotifications}
        className="text-xs font-semibold text-red-600 hover:underline"
      >
        Clear All
      </button>
    )}
  </div>
</div>

                {/* Notification List */}
                <div className="max-h-[400px] overflow-y-auto">

                  {notificationsLoading && notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Bell
                        className="mx-auto text-slate-300"
                        size={30}
                      />

                      <p className="mt-2 text-sm font-semibold text-slate-600">
                        No notifications yet
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        New project updates will appear here.
                      </p>
                    </div>
                  ) : (
                    
notifications.map((notification) => (
  <div
    key={notification._id}
    className={`flex items-start gap-3 border-b border-slate-100 p-4 ${
      !notification.isRead ? "bg-indigo-50/50" : "bg-white"
    }`}
  >
    <button
      onClick={() => {
        if (!notification.isRead) {
          markAsRead(notification._id);
        }
      }}
      className="flex min-w-0 flex-1 items-start gap-3 text-left"
    >
      <span
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
          notification.isRead
            ? "bg-slate-300"
            : "bg-indigo-500"
        }`}
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">
          {notification.title}
        </p>

        <p className="mt-1 text-xs leading-5 text-slate-600">
          {notification.message}
        </p>

        {notification.reason && (
          <div className="mt-2 rounded-lg bg-amber-50 p-2">
            <p className="text-xs font-semibold text-amber-800">
              Reason for leaving
            </p>

            <p className="mt-1 text-xs text-amber-700">
              {notification.reason}
            </p>
          </div>
        )}

        {notification.project?.title && (
          <p className="mt-2 text-xs font-medium text-indigo-600">
            Project: {notification.project.title}
          </p>
        )}

        <p className="mt-2 text-[11px] text-slate-400">
          {new Date(notification.createdAt).toLocaleString()}
        </p>
      </div>
    </button>

    <button
      onClick={() => clearNotification(notification._id)}
      title="Clear notification"
      aria-label="Clear notification"
      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
    >
      <icon name="trash-2" size="sm" />
    </button>
  </div>
))

                  )}

                </div>

                {/* Close Dropdown */}
                <button
                  onClick={() => setShowNotifications(false)}
                  className="w-full border-t border-slate-100 p-3 text-sm font-medium text-slate-500 hover:bg-slate-50"
                >
                  Close
                </button>

              </div>
            )}
          </div>

          {/* Profile Button */}
          <button
            onClick={() => navigate("/profile")}
            className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white p-2"
          >
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt="Profile"
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <UserCircle size={27} className="text-indigo-600" />
            )}

            <span className="hidden text-sm font-semibold text-slate-700 sm:block">
              {user?.name || "User"}
            </span>
          </button>

        </div>
      </header>

      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white shadow-xl shadow-indigo-100 md:p-10">

        <div className="flex items-center gap-2 text-indigo-100">
          <Sparkles size={19} />
          Welcome to CampusConnect
        </div>

        <h2 className="mt-4 text-3xl font-bold md:text-4xl">
          Hello, {user?.name || "User"}! 👋
        </h2>

        <p className="mt-3 max-w-2xl leading-7 text-indigo-100">
          {user?.role === "organizer"
            ? "Manage your opportunities, review student applications and help students discover career opportunities."
            : user?.role === "admin"
              ? "Manage CampusConnect activities, opportunities and student applications."
              : "Your learning journey starts here. Explore resources, discover opportunities and collaborate with students."}
        </p>

        <div className="mt-7 grid gap-3 text-sm sm:grid-cols-2">

          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-indigo-200">College</p>

            <p className="mt-1 font-semibold">
              {user?.college || "Not provided"}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-indigo-200">
              Branch & Semester
            </p>

            <p className="mt-1 font-semibold">
              {user?.branch || "Not provided"} · Semester{" "}
              {user?.semester || "-"}
            </p>
          </div>

        </div>
      </section>

      {/* Student Analytics */}
      {user?.role === "student" && (
        <section className="mt-9">

          <div className="mb-5 hidden flex-wrap items-center justify-between gap-3 md:flex">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Your Application Analytics
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Track your career application progress.
              </p>
            </div>

            <button
              onClick={loadDashboard}
              disabled={analyticsLoading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={analyticsLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {analyticsError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {analyticsError}

              <button
                onClick={loadDashboard}
                className="ml-2 font-bold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Statistics Cards */}
          <div className="hidden grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5 md:grid">

            {statCards.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.key}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={22} />
                    </div>

                    {analyticsLoading && (
                      <Loader2
                        size={16}
                        className="animate-spin text-slate-400"
                      />
                    )}
                  </div>

                  <p className="mt-5 text-3xl font-bold text-slate-900">
                    {applicationStats[stat.key]}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {stat.title}
                  </p>
                </div>
              );
            })}

          </div>

          {/* Active Opportunities */}
          <div className="mt-5 hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:block">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                <BriefcaseBusiness size={25} />
              </div>

              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {analytics?.activeOpportunities ?? "--"}
                </p>

                <p className="text-sm text-slate-500">
                  Active Opportunities Available
                </p>
              </div>

              <button
                onClick={() => navigate("/opportunities")}
                className="ml-auto hidden items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-100 sm:flex"
              >
                Explore
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* Application Status Distribution */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-6 flex items-center gap-2">
              <BarChart3 className="text-indigo-600" size={22} />

              <div>
                <h3 className="font-bold text-slate-900">
                  Application Status Distribution
                </h3>

                <p className="text-sm text-slate-500">
                  Breakdown of your submitted applications.
                </p>
              </div>
            </div>

            {applicationStats.total === 0 ? (
              <div className="py-8 text-center">
                <FileText
                  size={40}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 font-semibold text-slate-700">
                  No applications yet
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Apply for an opportunity to see your analytics here.
                </p>

                <button
                  onClick={() => navigate("/opportunities")}
                  className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Explore Opportunities
                </button>
              </div>
            ) : (
              <div className="space-y-5">

                {["Pending", "Shortlisted", "Selected", "Rejected"].map(
                  (status) => {
                    const key = status.toLowerCase();
                    const count = applicationStats[key] || 0;

                    const percentage = Math.round(
                      (count / applicationStats.total) * 100
                    );

                    return (
                      <div key={status}>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm font-medium text-slate-700">
                            {status}
                          </span>

                          <span className="text-sm font-semibold text-slate-600">
                            {count} ({percentage}%)
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${statusColors[status]}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  }
                )}

              </div>
            )}
          </div>

          {/* Recent Applications */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900">
                  Recent Applications
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Your latest opportunity applications.
                </p>
              </div>

              <button
                onClick={() => navigate("/my-applications")}
                className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View All
                <ArrowRight size={16} />
              </button>
            </div>

            {recentApplications.length === 0 ? (
              <div className="py-8 text-center">
                <FileText
                  size={38}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm text-slate-500">
                  You haven't submitted any applications yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">

                {recentApplications.slice(0, 2).map((application) => (
                  <div
                    key={application._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold text-slate-800">
                        {application.opportunity?.title ||
                          "Opportunity unavailable"}
                      </h4>

                      <p className="mt-1 text-sm text-slate-500">
                        {application.opportunity?.organization || "Organization"}
                        {" · "}
                        {application.opportunity?.category || "Opportunity"}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Applied on{" "}
                        {new Date(application.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        statusTextColors[application.status] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {application.status}
                    </span>
                  </div>
                ))}

              </div>
            )}

          </div>

        </section>
      )}

      {/* Profile */}
      <section className="mt-9 hidden rounded-2xl border border-slate-200 bg-white p-6 md:block">

        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            Your Profile
          </h3>

          <button
            onClick={() => navigate("/profile")}
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            Edit Profile
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">

          <div>
            <p className="text-sm text-slate-500">Full Name</p>
            <p className="mt-1 font-semibold text-slate-800">
              {user?.name || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Email</p>
            <p className="mt-1 break-all font-semibold text-slate-800">
              {user?.email || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">College</p>
            <p className="mt-1 font-semibold text-slate-800">
              {user?.college || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Branch</p>
            <p className="mt-1 font-semibold text-slate-800">
              {user?.branch || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Semester</p>
            <p className="mt-1 font-semibold text-slate-800">
              {user?.semester || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Account Role</p>
            <p className="mt-1 font-semibold capitalize text-indigo-600">
              {user?.role || "Student"}
            </p>
          </div>

        </div>

        {/* Skills */}
        <div className="mt-6">
          <p className="text-sm text-slate-500">
            Technical Skills
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {user?.skills?.length ? (
              user.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="text-sm text-slate-400">
                No skills added yet.
              </span>
            )}
          </div>
        </div>

      </section>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} CampusConnect. All rights reserved.
      </footer>

    </div>
  );
}
