
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  BriefcaseBusiness,
  FileText,
  Users,
  CalendarDays,
  LogOut,
  Menu,
  X,
  UserCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navigation = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
    available: true
  },
  {
    title: "Academic Resources",
    icon: BookOpen,
    path: "/resources",
    available: true
  },
  {
    title: "Opportunities",
    icon: BriefcaseBusiness,
    path: "/opportunities",
    available: true
  },
  {
    title: "My Applications",
    icon: FileText,
    path: "/my-applications",
    available: true
  },
  {
    title: "Manage Applications",
    icon: Users,
    path: "/organizer/applicants",
    available: true,
    organizerOnly: true
  },
  {
    title: "Project Collaboration",
    icon: Users,
    path: "/projects",
    available: true
  },
  {
    title: "Study Planner",
    icon: CalendarDays,
    path: "/study-planner",
    available: true
  },
  {
    title: "Profile",
    icon: UserCircle,
    path: "/profile",
    available: true
  }
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* Mobile top navigation */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-indigo-600 p-2 text-white">
            <GraduationCap size={21} />
          </div>

          <span className="font-bold text-slate-900">
            CampusConnect
          </span>
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          onClick={closeMobileMenu}
          className="fixed inset-0 z-40 bg-slate-950/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white p-5 transition-transform duration-200 md:sticky md:top-0 md:z-30 md:h-screen md:w-64 md:translate-x-0 ${
          mobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="mb-9 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-2 text-white">
            <GraduationCap size={25} />
          </div>

          <span className="text-lg font-bold text-slate-900">
            CampusConnect
          </span>

          <button
            onClick={closeMobileMenu}
            className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation heading */}
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        {/* Navigation links */}
        <nav className="flex flex-1 flex-col gap-2 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;

            // Organizer and admin access
            if (
              item.organizerOnly &&
              !["organizer", "admin"].includes(user?.role)
            ) {
              return null;
            }

            if (!item.available) {
              return (
                <div
                  key={item.title}
                  className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400"
                >
                  <Icon size={19} />

                  <span className="flex-1">
                    {item.title}
                  </span>

                  <span className="text-[10px] font-medium">
                    Soon
                  </span>
                </div>
              );
            }

            return (
              <NavLink
                key={item.title}
                to={item.path}
                end={item.path === "/dashboard"}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-indigo-50 font-semibold text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-indigo-700"
                  }`
                }
              >
                <Icon size={19} />
                {item.title}
              </NavLink>
            );
          })}
        </nav>

        {/* User information */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <UserCircle
              size={30}
              className="shrink-0 text-indigo-600"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.name || "Student"}
              </p>

              <p className="truncate text-xs text-slate-500">
                {user?.email || "Student Account"}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main page content */}
      <main className="min-w-0 flex-1 md:h-screen md:overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
