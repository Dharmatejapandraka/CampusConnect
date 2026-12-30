
import { useEffect, useState } from "react";
import {
  FileText,
  BriefcaseBusiness,
  CalendarDays,
  Building2,
  Clock3,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Hourglass
} from "lucide-react";

import { API_BASE_URL } from "../services/api";

const API_URL = `${API_BASE_URL}/applications`;

const statusStyles = {
  Pending: {
    className: "bg-amber-50 text-amber-700",
    icon: Hourglass
  },
  Shortlisted: {
    className: "bg-blue-50 text-blue-700",
    icon: CheckCircle2
  },
  Rejected: {
    className: "bg-red-50 text-red-700",
    icon: XCircle
  },
  Selected: {
    className: "bg-emerald-50 text-emerald-700",
    icon: CheckCircle2
  }
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("campusconnect_token");

      if (!token) {
        throw new Error("Please log in again to view your applications.");
      }

      const response = await fetch(`${API_URL}/my-applications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load your applications."
        );
      }

      setApplications(
        Array.isArray(data.applications)
          ? data.applications
          : Array.isArray(data)
            ? data
            : []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const filters = [
    "All",
    "Pending",
    "Shortlisted",
    "Selected",
    "Rejected"
  ];

  const filteredApplications =
    activeFilter === "All"
      ? applications
      : applications.filter(
          (application) => application.status === activeFilter
        );

  const counts = {
    All: applications.length,
    Pending: applications.filter((a) => a.status === "Pending").length,
    Shortlisted: applications.filter((a) => a.status === "Shortlisted").length,
    Selected: applications.filter((a) => a.status === "Selected").length,
    Rejected: applications.filter((a) => a.status === "Rejected").length
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Page heading */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-indigo-600">
            Career Opportunities
          </p>

          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            My Applications
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track your submitted applications and selection progress.
          </p>
        </div>

        <button
          onClick={fetchApplications}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`rounded-2xl border p-4 text-left transition ${
              activeFilter === filter
                ? "border-indigo-300 bg-indigo-50"
                : "border-slate-200 bg-white hover:border-indigo-200"
            }`}
          >
            <p className="text-sm text-slate-500">
              {filter === "All" ? "Total Applications" : filter}
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {counts[filter]}
            </p>
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-indigo-600"
          />
          <p className="mt-4 text-sm text-slate-500">
            Loading your applications...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-3 text-red-700">
            <AlertCircle size={22} />
            <p className="font-semibold">{error}</p>
          </div>

          <button
            onClick={fetchApplications}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && filteredApplications.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
            <FileText size={30} className="text-indigo-600" />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            {applications.length === 0
              ? "No applications yet"
              : "No applications in this category"}
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            {applications.length === 0
              ? "Explore opportunities and submit your first application to track your progress here."
              : `You currently have no ${activeFilter.toLowerCase()} applications.`}
          </p>
        </div>
      )}

      {/* Application cards */}
      {!loading && !error && filteredApplications.length > 0 && (
        <div className="space-y-5">
          {filteredApplications.map((application) => {
            const opportunity = application.opportunity || {};
            const status = application.status || "Pending";
            const statusConfig =
              statusStyles[status] || statusStyles.Pending;
            const StatusIcon = statusConfig.icon;

            return (
              <article
                key={application._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                  <div className="flex gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                      <BriefcaseBusiness
                        size={23}
                        className="text-indigo-600"
                      />
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {opportunity.title || "Opportunity details unavailable"}
                      </h2>

                      <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                        <Building2 size={15} />
                        {opportunity.organization || "Organization not available"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${statusConfig.className}`}
                  >
                    <StatusIcon size={14} />
                    {status}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Category
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {opportunity.category || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Application Date
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <CalendarDays size={15} className="text-slate-400" />
                      {formatDate(application.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Duration
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Clock3 size={15} className="text-slate-400" />
                      {opportunity.duration || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Uploaded Resume
                  </p>

                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                    <FileText size={17} className="shrink-0 text-indigo-600" />
                    <span className="break-all">
                      {application.resume?.originalName || "Resume information unavailable"}
                    </span>
                  </div>
                </div>

                {application.coverLetter && (
                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Cover Letter
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {application.coverLetter}
                    </p>
                  </div>
                )}

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-400">
                    Application ID: {application._id}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
  