
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  MapPin,
  CalendarDays,
  BriefcaseBusiness,
  Trophy,
  Presentation,
  Code2,
  Bookmark,
  BookmarkCheck,
  Clock3,
  IndianRupee,
  ArrowUpRight,
  X,
  Filter,
  Building2,
  Plus,
  RefreshCw,
  Pencil,
  FileUp,
  Trash2
} from "lucide-react";

import { API_BASE_URL } from "../services/api";

const API_URL = `${API_BASE_URL}/opportunities`;

const categories = [
  "All Categories",
  "Internship",
  "Hackathon",
  "Workshop",
  "Coding Contest"
];

const modes = [
  "All Modes",
  "Remote",
  "Online",
  "Hybrid",
  "Offline"
];

const categoryIcons = {
  Internship: BriefcaseBusiness,
  Hackathon: Trophy,
  Workshop: Presentation,
  "Coding Contest": Code2
};

const categoryColors = {
  Internship: "bg-purple-50 text-purple-700",
  Hackathon: "bg-orange-50 text-orange-700",
  Workshop: "bg-teal-50 text-teal-700",
  "Coding Contest": "bg-blue-50 text-blue-700"
};

const emptyForm = {
  title: "",
  organization: "",
  category: "Internship",
  mode: "Remote",
  location: "",
  stipend: "",
  duration: "",
  deadline: "",
  skills: "",
  description: "",
  applyLink: ""
};

const formatDate = (date) => {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};

export default function Opportunities() {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [mode, setMode] = useState("All Modes");
  const [location, setLocation] = useState("");
  const [activeTab, setActiveTab] = useState("All Opportunities");

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("campusconnect_opportunity_bookmarks") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  // Application form states
const [showApplicationForm, setShowApplicationForm] = useState(false);
const [applicationCoverLetter, setApplicationCoverLetter] = useState("");
const [resumeFile, setResumeFile] = useState(null);
const [submittingApplication, setSubmittingApplication] = useState(false);
const [applicationError, setApplicationError] = useState("");
const [applicationSuccess, setApplicationSuccess] = useState("");

  const token = localStorage.getItem("campusconnect_token");

  let currentUser = null;

  try {
    currentUser = JSON.parse(
      localStorage.getItem("campusconnect_user") || "null"
    );
  } catch {
    currentUser = null;
  }

  const userRole = currentUser?.role || "student";
  const canManage = ["organizer", "admin"].includes(userRole);

  // Common API request function
  const apiRequest = async (url, options = {}) => {
    if (!token) {
      throw new Error("Please login again to continue.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "API request failed");
    }

    return data;
  };

  // Fetch real opportunities from MongoDB
  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `${API_URL}?limit=50`
      );

      setOpportunities(data.opportunities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  // Save bookmarks locally
  useEffect(() => {
    localStorage.setItem(
      "campusconnect_opportunity_bookmarks",
      JSON.stringify(bookmarks)
    );
  }, [bookmarks]);

  // Filter real opportunities
  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((item) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        item.title?.toLowerCase().includes(searchText) ||
        item.organization?.toLowerCase().includes(searchText) ||
        (item.skills || []).some((skill) =>
          skill.toLowerCase().includes(searchText)
        );

      const matchesCategory =
        category === "All Categories" ||
        item.category === category;

      const matchesMode =
        mode === "All Modes" ||
        item.mode === mode;

      const matchesLocation =
        !location.trim() ||
        item.location?.toLowerCase().includes(
          location.trim().toLowerCase()
        );

      const matchesTab =
        activeTab === "All Opportunities" ||
        (activeTab === "Bookmarked" &&
          bookmarks.includes(item._id)) ||
        (activeTab === "Featured" && item.featured);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesMode &&
        matchesLocation &&
        matchesTab
      );
    });
  }, [
    opportunities,
    search,
    category,
    mode,
    location,
    activeTab,
    bookmarks
  ]);

  const clearFilters = () => {
    setSearch("");
    setCategory("All Categories");
    setMode("All Modes");
    setLocation("");
    setActiveTab("All Opportunities");
  };

  const toggleBookmark = (id) => {
    setBookmarks((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // Check listing ownership
  const canManageOpportunity = (item) => {
    if (userRole === "admin") return true;

    const creatorId = item.createdBy?._id || item.createdBy;
    const userId = currentUser?._id || currentUser?.id;

    return (
      userRole === "organizer" &&
      creatorId &&
      userId &&
      creatorId.toString() === userId.toString()
    );
  };

  // Open create form
  const openCreateForm = () => {
    setEditingOpportunity(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (item) => {
    setEditingOpportunity(item);

    setForm({
      title: item.title || "",
      organization: item.organization || "",
      category: item.category || "Internship",
      mode: item.mode || "Remote",
      location: item.location || "",
      stipend: item.stipend || "",
      duration: item.duration || "",
      deadline: item.deadline
        ? new Date(item.deadline).toISOString().split("T")[0]
        : "",
      skills: (item.skills || []).join(", "),
      description: item.description || "",
      applyLink: item.applyLink || ""
    });

    setFormError("");
    setShowForm(true);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Create or update opportunity
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        ...form,
        skills: form.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean)
      };

      const isEditing = Boolean(editingOpportunity);

      const url = isEditing
        ? `${API_URL}/${editingOpportunity._id}`
        : API_URL;

      await apiRequest(url, {
        method: isEditing ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });

      setShowForm(false);
      setForm(emptyForm);
      setEditingOpportunity(null);

      await fetchOpportunities();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete opportunity
  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(`${API_URL}/${item._id}`, {
        method: "DELETE"
      });

      setSelectedOpportunity(null);
      await fetchOpportunities();
    } catch (err) {
      setError(err.message);
    }
  };

  // Submit student application with resume and cover letter
  const handleApply = async (event) => {
    event.preventDefault();

    if (!selectedOpportunity?._id) {
      setApplicationError("Please select an opportunity.");
      return;
    }

    if (!resumeFile) {
      setApplicationError("Please upload your resume.");
      return;
    }

    if (!token) {
      setApplicationError("Please log in again to continue.");
      return;
    }

    try {
      setSubmittingApplication(true);
      setApplicationError("");
      setApplicationSuccess("");

      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("opportunityId", selectedOpportunity._id);
      formData.append("coverLetter", applicationCoverLetter);

      const response = await fetch(`${API_BASE_URL}/applications`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit application.");
      }

      setApplicationSuccess(
        data.message || "Application submitted successfully."
      );
      setApplicationCoverLetter("");
      setResumeFile(null);
      setShowApplicationForm(false);
    } catch (err) {
      setApplicationError(err.message || "Failed to submit application.");
    } finally {
      setSubmittingApplication(false);
    }
  };

  const stats = [
    {
      title: "Internships",
      count: opportunities.filter(
        (item) => item.category === "Internship"
      ).length,
      icon: BriefcaseBusiness,
      color: "bg-purple-50 text-purple-600"
    },
    {
      title: "Hackathons",
      count: opportunities.filter(
        (item) => item.category === "Hackathon"
      ).length,
      icon: Trophy,
      color: "bg-orange-50 text-orange-600"
    },
    {
      title: "Workshops",
      count: opportunities.filter(
        (item) => item.category === "Workshop"
      ).length,
      icon: Presentation,
      color: "bg-teal-50 text-teal-600"
    },
    {
      title: "Coding Contests",
      count: opportunities.filter(
        (item) => item.category === "Coding Contest"
      ).length,
      icon: Code2,
      color: "bg-blue-50 text-blue-600"
    }
  ];

  return (
    <div className="min-h-screen p-5 md:min-h-0 md:p-9">

      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Build your future
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">
            Opportunities
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Discover internships, hackathons and learning opportunities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700">
            {opportunities.length} Opportunities
          </div>

          {canManage && (
            <button
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={18} />
              Create Opportunity
            </button>
          )}

          <button
            onClick={fetchOpportunities}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
            title="Refresh opportunities"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white md:p-9">
        <div className="flex items-center gap-2 text-indigo-100">
          <BriefcaseBusiness size={19} />
          Student Career Hub
        </div>

        <h2 className="mt-4 max-w-2xl text-3xl font-bold md:text-4xl">
          Find opportunities.
          <br />
          Shape your future.
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100 md:text-base">
          Explore career opportunities, participate in competitions
          and develop skills that help you grow.
        </p>
      </section>

      {/* Category summary */}
      <section className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5"
            >
              <div className={`inline-flex rounded-xl p-2 sm:p-3 ${item.color}`}>
                <Icon size={22} />
              </div>

              <p className="mt-2 text-xl font-bold text-slate-900 sm:mt-4 sm:text-2xl">
                {item.count}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {item.title}
              </p>
            </div>
          );
        })}
      </section>

      {/* Search and filters */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="relative">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search opportunities, companies or skills..."
            className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="mb-3 mt-5 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Filter size={17} />
          Filters
        </div>

        <div className="grid grid-cols-3 gap-2 md:gap-3">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={mode}
            onChange={(event) => setMode(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            {modes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Filter by location..."
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <button
          onClick={clearFilters}
          className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          Clear all filters
        </button>
      </section>

      {/* Tabs */}
      <section className="mt-8">
        <div className="flex flex-wrap gap-2">
          {["All Opportunities", "Featured", "Bookmarked"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                activeTab === tab
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
              {tab === "Bookmarked" && ` (${bookmarks.length})`}
            </button>
          ))}
        </div>
      </section>

      {/* Opportunity results */}
      <section className="mt-6">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchOpportunities}
              className="ml-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mb-5">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">
              {filteredOpportunities.length}
            </span>{" "}
            opportunities found
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-indigo-600"
              size={32}
            />
            <p className="mt-4 text-sm text-slate-500">
              Loading opportunities from MongoDB...
            </p>
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <Search size={35} className="mx-auto text-slate-300" />

            <h3 className="mt-4 font-bold text-slate-800">
              No opportunities found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filters.
            </p>

            <button
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {filteredOpportunities.map((item) => {
              const Icon =
                categoryIcons[item.category] || BriefcaseBusiness;

              const saved = bookmarks.includes(item._id);

              return (
                <article
                  key={item._id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-white p-3 text-indigo-600 shadow-sm">
                        <Icon size={23} />
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          {item.organization}
                        </p>

                        <p className="mt-0.5 text-xs font-medium text-slate-400">
                          {item.category}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleBookmark(item._id)}
                      aria-label={
                        saved ? "Remove bookmark" : "Bookmark opportunity"
                      }
                      className={`rounded-xl border p-2.5 transition ${
                        saved
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                          : "border-slate-200 bg-white text-slate-500 hover:text-indigo-600"
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck size={19} />
                      ) : (
                        <Bookmark size={19} />
                      )}
                    </button>
                  </div>

                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.title}
                      </h3>

                      {item.featured && (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                          Featured
                        </span>
                      )}
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
                      {item.description}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <MapPin size={16} className="shrink-0 text-slate-400" />
                        {item.location || "Not specified"}
                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Building2 size={16} className="shrink-0 text-slate-400" />
                        {item.mode}
                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <IndianRupee size={16} className="shrink-0 text-slate-400" />
                        {item.stipend
  ? item.stipend.replace(/^\?/, "\u20B9")
  : "Not specified"}
                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Clock3 size={16} className="shrink-0 text-slate-400" />
                        {item.duration || "Not specified"}
                      </div>
                    </div>

                    <div className="mt-5">
                      <p className="text-xs font-semibold text-slate-500">
                        REQUIRED SKILLS
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {(item.skills || []).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <CalendarDays size={15} />
                        Deadline: {formatDate(item.deadline)}
                      </div>

                      <button
                        onClick={() => setSelectedOpportunity(item)}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        View Details
                        <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowForm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingOpportunity
                    ? "Edit Opportunity"
                    : "Create Opportunity"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Publish an opportunity for CampusConnect students.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Opportunity Title *
                  </label>
                  <input
                    required
                    name="title"
                    value={form.title}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                    placeholder="Frontend Developer Internship"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Organization *
                  </label>
                  <input
                    required
                    name="organization"
                    value={form.organization}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                    placeholder="Company name"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    {categories.slice(1).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Mode *
                  </label>
                  <select
                    name="mode"
                    value={form.mode}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    {modes.slice(1).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {[
                  ["location", "Location", "India / Vijayawada"],
                  ["stipend", "Stipend / Compensation", "\u20B915,000/month"],
                  ["duration", "Duration", "3 Months"]
                ].map(([name, label, placeholder]) => (
                  <div key={name}>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      {label}
                    </label>
                    <input
                      name={name}
                      value={form[name]}
                      onChange={handleFormChange}
                      placeholder={placeholder}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                    />
                  </div>
                ))}

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Application Deadline *
                  </label>
                  <input
                    required
                    type="date"
                    name="deadline"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.deadline}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Required Skills (comma separated)
                </label>
                <input
                  name="skills"
                  value={form.skills}
                  onChange={handleFormChange}
                  placeholder="React, Node.js, MongoDB"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  placeholder="Describe this opportunity..."
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Application Link
                </label>
                <input
                  type="url"
                  name="applyLink"
                  value={form.applyLink}
                  onChange={handleFormChange}
                  placeholder="https://example.com/apply"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingOpportunity
                      ? "Update Opportunity"
                      : "Publish Opportunity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details modal */}
      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedOpportunity(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="opportunity-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${categoryColors[selectedOpportunity.category] || "bg-slate-100 text-slate-700"}`}>
                  {selectedOpportunity.category}
                </span>

                <h2
                  id="opportunity-title"
                  className="mt-3 text-xl font-bold text-slate-900"
                >
                  {selectedOpportunity.title}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedOpportunity.organization}
                </p>
              </div>

              <button
                onClick={() => setSelectedOpportunity(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold text-slate-800">
                About this opportunity
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {selectedOpportunity.description}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedOpportunity.location || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Mode</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedOpportunity.mode}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Compensation</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedOpportunity.stipend
  ? selectedOpportunity.stipend.replace(/^\?/, "\u20B9")
  : "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Duration</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedOpportunity.duration || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Deadline</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(selectedOpportunity.deadline)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedOpportunity.status || "Active"}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-500">
                REQUIRED SKILLS
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {(selectedOpportunity.skills || []).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {userRole === "student" && (
  <button
    onClick={() => {
      setApplicationError("");
      setApplicationSuccess("");
      setApplicationCoverLetter("");
      setResumeFile(null);
      setShowApplicationForm(true);
    }}
    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700"
  >
    Apply Now
    <ArrowUpRight size={17} />
  </button>
)}

              {canManageOpportunity(selectedOpportunity) && (
                <>
                  <button
                    onClick={() => {
                      const item = selectedOpportunity;
                      setSelectedOpportunity(null);
                      openEditForm(item);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(selectedOpportunity)}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </>
              )}
            </div>

            <button
              onClick={() => setSelectedOpportunity(null)}
              className="mt-4 w-full rounded-xl border border-slate-200 py-3 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}

{showApplicationForm && selectedOpportunity && (
  <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/60 p-4">
    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">

      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">
          Submit Application
        </h2>

        <button
          onClick={() => setShowApplicationForm(false)}
          className="rounded-lg p-2 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <p className="mb-4 text-sm text-slate-500">
        Applying for:
        <span className="ml-1 font-semibold text-slate-800">
          {selectedOpportunity.title}
        </span>
      </p>

      {applicationError && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {applicationError}
        </div>
      )}

      <form onSubmit={handleApply}>
        
{/* Resume Upload */}
<div className="mb-5">
  <label className="mb-2 block text-sm font-semibold text-slate-700">
    Upload Resume *
  </label>

  <div className="rounded-xl border-2 border-dashed border-slate-300 p-5">
    <div className="flex items-center gap-3">
      <FileUp size={28} className="text-indigo-600" />

      <div className="flex-1">
        <p className="text-sm font-semibold text-slate-700">
          Choose your resume
        </p>
        <p className="text-xs text-slate-500">
          PDF, DOC or DOCX · Maximum 5 MB
        </p>
      </div>
    </div>

    <input
      type="file"
      accept=".pdf,.doc,.docx"
      onChange={(event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

        if (!allowedTypes.includes(file.type)) {
          setApplicationError("Please select a PDF, DOC or DOCX file.");
          event.target.value = "";
          setResumeFile(null);
          return;
        }

        if (file.size > 5 * 1024 * 1024) {
          setApplicationError("Resume must be smaller than 5 MB.");
          event.target.value = "";
          setResumeFile(null);
          return;
        }

        setApplicationError("");
        setResumeFile(file);
      }}
      className="mt-4 block w-full text-sm text-slate-600"
    />

    {resumeFile && (
      <p className="mt-3 text-sm font-medium text-green-700">
        Selected: {resumeFile.name}
      </p>
    )}
  </div>
</div>

        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Cover Letter
        </label>

        <textarea
          rows={6}
          maxLength={3000}
          value={applicationCoverLetter}
          onChange={(event) =>
            setApplicationCoverLetter(event.target.value)
          }
          placeholder="Tell the organizer why you are suitable for this opportunity..."
          className="w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-indigo-500"
        />

        <p className="mt-2 text-xs text-slate-400">
          {applicationCoverLetter.length}/3000 characters
        </p>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setShowApplicationForm(false)}
            className="rounded-xl border px-4 py-3 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submittingApplication}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submittingApplication
              ? "Submitting..."
              : "Submit Application"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

    </div>
  );
}
