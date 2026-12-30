
import { useEffect, useState } from "react";
import {
  Users,
  BriefcaseBusiness,
  Search,
  RefreshCw,
  FileText,
  Download,
  MapPin,
  CalendarDays,
  Building2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Hourglass,
  ChevronDown
} from "lucide-react";

import { API_BASE_URL } from "../services/api";

const OPPORTUNITIES_API = `${API_BASE_URL}/opportunities`;
const APPLICATIONS_API = `${API_BASE_URL}/applications`;

const statuses = ["Pending", "Shortlisted", "Rejected", "Selected"];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700",
  Shortlisted: "bg-blue-50 text-blue-700",
  Rejected: "bg-red-50 text-red-700",
  Selected: "bg-emerald-50 text-emerald-700"
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "Not available";

  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};

export default function OrganizerApplicants() {
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOpportunityId, setSelectedOpportunityId] = useState("");
  const [applications, setApplications] = useState([]);

  const [loadingOpportunities, setLoadingOpportunities] = useState(true);
  const [loadingApplications, setLoadingApplications] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const token = localStorage.getItem("campusconnect_token");

  const apiRequest = async (url, options = {}) => {
    if (!token) {
      throw new Error("Please log in again.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  };

  // Load opportunities.
  const fetchOpportunities = async () => {
    try {
      setLoadingOpportunities(true);
      setError("");

      const data = await apiRequest(`${OPPORTUNITIES_API}?limit=100`);

      const items = data.opportunities || [];
      setOpportunities(items);

      if (items.length > 0) {
        setSelectedOpportunityId((current) => {
          if (current && items.some((item) => item._id === current)) {
            return current;
          }

          return items[0]._id;
        });
      } else {
        setSelectedOpportunityId("");
        setApplications([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingOpportunities(false);
    }
  };

  // Load applicants for selected opportunity.
  const fetchApplicants = async (opportunityId) => {
    if (!opportunityId) {
      setApplications([]);
      return;
    }

    try {
      setLoadingApplications(true);
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `${APPLICATIONS_API}/opportunity/${opportunityId}`
      );

      setApplications(data.applications || []);
    } catch (err) {
      setApplications([]);
      setError(err.message);
    } finally {
      setLoadingApplications(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  useEffect(() => {
    if (selectedOpportunityId) {
      fetchApplicants(selectedOpportunityId);
    }
  }, [selectedOpportunityId]);

  // Update an applicant's status.
  const handleStatusChange = async (applicationId, status) => {
    try {
      setUpdatingId(applicationId);
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `${APPLICATIONS_API}/${applicationId}/status`,
        {
          method: "PUT",
          body: JSON.stringify({ status })
        }
      );

      if (data.application) {
        setApplications((previous) =>
          previous.map((item) =>
            item._id === applicationId ? data.application : item
          )
        );
      } else {
        await fetchApplicants(selectedOpportunityId);
      }

      setSuccess(data.message || "Application status updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  // Download resume through the authenticated API.
  const handleResumeDownload = async (application) => {
    try {
      setDownloadingId(application._id);
      setError("");

      const response = await fetch(
        `${APPLICATIONS_API}/${application._id}/resume`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Resume download failed.");
      }

      const blob = await response.blob();
      const fileUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = fileUrl;
      link.download =
        application.resume?.originalName || "Applicant_Resume";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId("");
    }
  };

  const selectedOpportunity = opportunities.find(
    (item) => item._id === selectedOpportunityId
  );

  const filteredApplications = applications.filter((application) => {
    const applicant = application.applicant || {};
    const searchText = search.trim().toLowerCase();

    return (
      !searchText ||
      applicant.name?.toLowerCase().includes(searchText) ||
      applicant.email?.toLowerCase().includes(searchText) ||
      applicant.college?.toLowerCase().includes(searchText) ||
      applicant.branch?.toLowerCase().includes(searchText)
    );
  });

  const countByStatus = (status) =>
    applications.filter((item) => item.status === status).length;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Organizer Workspace
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Applicant Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Review applicants and manage application decisions.
          </p>
        </div>

        <button
          onClick={() => {
            fetchOpportunities();
            if (selectedOpportunityId) {
              fetchApplicants(selectedOpportunityId);
            }
          }}
          disabled={loadingOpportunities || loadingApplications}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loadingOpportunities || loadingApplications
                ? "animate-spin"
                : ""
            }
          />
          Refresh
        </button>
      </header>

      {/* Error and success messages */}
      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          {success}
        </div>
      )}

      {/* Opportunity selector */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Select Opportunity
        </label>

        <div className="relative">
          <BriefcaseBusiness
            size={19}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <select
            value={selectedOpportunityId}
            onChange={(event) =>
              setSelectedOpportunityId(event.target.value)
            }
            disabled={loadingOpportunities || opportunities.length === 0}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
          >
            {opportunities.length === 0 && (
              <option value="">No opportunities available</option>
            )}

            {opportunities.map((item) => (
              <option key={item._id} value={item._id}>
                {item.title} — {item.organization}
              </option>
            ))}
          </select>

          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>

        {selectedOpportunity && (
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
            <span className="flex items-center gap-2">
              <Building2 size={15} />
              {selectedOpportunity.organization}
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays size={15} />
              Deadline: {formatDate(selectedOpportunity.deadline)}
            </span>

            <span className="flex items-center gap-2">
              <MapPin size={15} />
              {selectedOpportunity.location || "Location not specified"}
            </span>
          </div>
        )}
      </section>

      {/* Summary cards */}
      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { title: "Total Applicants", count: applications.length },
          { title: "Pending", count: countByStatus("Pending") },
          { title: "Shortlisted", count: countByStatus("Shortlisted") },
          { title: "Selected", count: countByStatus("Selected") },
          { title: "Rejected", count: countByStatus("Rejected") }
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <p className="text-sm text-slate-500">{item.title}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {item.count}
            </p>
          </div>
        ))}
      </section>

      {/* Applicant list heading and search */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Applicants
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {applications.length} application(s) received
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search applicants..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Loading */}
        {(loadingApplications || loadingOpportunities) && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <RefreshCw
              size={27}
              className="mx-auto animate-spin text-indigo-600"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading applicants...
            </p>
          </div>
        )}

        {/* Empty state */}
        {!loadingApplications &&
          !loadingOpportunities &&
          filteredApplications.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
              <Users
                size={34}
                className="mx-auto text-slate-300"
              />

              <h3 className="mt-4 font-bold text-slate-800">
                {applications.length === 0
                  ? "No applicants yet"
                  : "No matching applicants"}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {applications.length === 0
                  ? "Applications for this opportunity will appear here."
                  : "Try searching with another name, email or college."}
              </p>
            </div>
          )}

        {/* Applicant cards */}
        {!loadingApplications && filteredApplications.length > 0 && (
          <div className="space-y-4">
            {filteredApplications.map((application) => {
              const applicant = application.applicant || {};
              const status = application.status || "Pending";

              return (
                <article
                  key={application._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">

                    {/* Applicant information */}
                    <div className="flex gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                        <Users size={22} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-slate-900">
                          {applicant.name || "Applicant"}
                        </h3>

                        <p className="mt-1 break-all text-sm text-slate-500">
                          {applicant.email || "Email not available"}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                          {applicant.college && (
                            <span>{applicant.college}</span>
                          )}

                          {applicant.branch && (
                            <span>{applicant.branch}</span>
                          )}

                          {applicant.semester && (
                            <span>Semester {applicant.semester}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Status selector */}
                    <div className="w-full lg:w-52">
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Application Status
                      </label>

                      <select
                        value={status}
                        disabled={updatingId === application._id}
                        onChange={(event) =>
                          handleStatusChange(
                            application._id,
                            event.target.value
                          )
                        }
                        className={`w-full rounded-xl border-0 px-3 py-2.5 text-sm font-semibold outline-none disabled:opacity-50 ${
                          statusStyles[status] || statusStyles.Pending
                        }`}
                      >
                        {statuses.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>

                      {updatingId === application._id && (
                        <p className="mt-1 text-xs text-slate-400">
                          Updating status...
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Cover letter */}
                  {application.coverLetter && (
                    <div className="mt-5 rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Cover Letter
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {application.coverLetter}
                      </p>
                    </div>
                  )}

                  {/* Resume and application date */}
                  <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Applied on
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        {formatDate(application.createdAt)}
                      </p>

                      <p className="mt-3 flex items-center gap-2 break-all text-sm text-slate-600">
                        <FileText
                          size={16}
                          className="shrink-0 text-indigo-600"
                        />
                        {application.resume?.originalName ||
                          "Resume not available"}
                      </p>
                    </div>

                    <button
                      onClick={() => handleResumeDownload(application)}
                      disabled={
                        downloadingId === application._id ||
                        !application.resume?.storedName
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {downloadingId === application._id ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <Download size={16} />
                      )}

                      Download Resume
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
