
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Search,
  Upload,
  Download,
  Bookmark,
  Trash2,
  FileText,
  Plus,
  X,
  Filter,
  LoaderCircle,
  RefreshCw
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const categories = [
  "Notes",
  "Question Papers",
  "Lab Manuals",
  "Assignments",
  "Books",
  "Interview Preparation",
  "Other"
];

const initialForm = {
  title: "",
  description: "",
  subject: "",
  department: "",
  semester: "",
  category: "Notes",
  visibility: "college",
  file: null
};

function getToken() {
  return localStorage.getItem("campusconnect_token");
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export default function ResourceHub() {
  const navigate = useNavigate();

  const [resources, setResources] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [semester, setSemester] = useState("");
  const [department, setDepartment] = useState("");

  const [showUpload, setShowUpload] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      let endpoint = "/resources";

      if (activeTab === "mine") {
        endpoint = "/resources/my-uploads";
      } else if (activeTab === "bookmarks") {
        endpoint = "/resources/bookmarks";
      }

      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      if (semester) params.set("semester", semester);
      if (department) params.set("department", department);

      const query = params.toString();
      const data = await apiRequest(
        `${endpoint}${query ? `?${query}` : ""}`
      );

      setResources(
        Array.isArray(data.resources) ? data.resources : []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, category, semester, department]);

  useEffect(() => {
    const timer = setTimeout(fetchResources, 350);
    return () => clearTimeout(timer);
  }, [fetchResources]);

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!form.file) {
      setError("Please select a PDF file.");
      return;
    }

    if (form.file.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }

    if (form.file.size > 10 * 1024 * 1024) {
      setError("PDF size must be less than 10 MB.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== null && value !== "") {
          formData.append(key, value);
        }
      });

      const data = await apiRequest("/resources/upload", {
        method: "POST",
        body: formData
      });

      setMessage(data.message || "Resource uploaded successfully.");
      setForm(initialForm);
      setShowUpload(false);
      setActiveTab("mine");

      await fetchResources();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleBookmark = async (id) => {
    try {
      await apiRequest(`/resources/${id}/bookmark`, {
        method: "PUT"
      });

      await fetchResources();
    } catch (err) {
      setError(err.message);
    }
  };

  
const handleDownload = async (resource) => {
    try {
        setError("");
        setMessage("");

        const token = getToken();

        const response = await fetch(
            `${API_URL}/resources/${resource._id}/download`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            throw new Error(
                errorData.message || "Unable to download PDF."
            );
        }

        const contentType = response.headers.get("content-type") || "";

        // Support existing Cloudinary resources.
        if (contentType.includes("application/json")) {
            const data = await response.json();

            if (!data.fileUrl) {
                throw new Error("Download URL was not returned.");
            }

            window.open(
                data.fileUrl,
                "_blank",
                "noopener,noreferrer"
            );

            return;
        }

        // Download new locally stored PDF files.
        const blob = await response.blob();

        if (!blob.size) {
            throw new Error("The downloaded PDF is empty.");
        }

        const objectUrl = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = resource.fileName || "resource.pdf";

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.URL.revokeObjectURL(objectUrl);

        setMessage("PDF downloaded successfully.");

    } catch (err) {
        console.error("Resource Download Error:", err);
        setError(err.message || "Unable to download resource.");
    }
};

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this resource?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/resources/${id}`, {
        method: "DELETE"
      });

      setMessage("Resource deleted successfully.");
      await fetchResources();
    } catch (err) {
      setError(err.message);
    }
  };

  const formatSize = (bytes = 0) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const tabs = [
    { id: "all", label: "All Resources" },
    { id: "mine", label: "My Uploads" },
    { id: "bookmarks", label: "Bookmarks" }
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="rounded-xl border border-slate-200 p-2 hover:bg-slate-50"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="rounded-xl bg-indigo-600 p-2 text-white">
              <BookOpen size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Academic Resource Hub
              </h1>
              <p className="text-xs text-slate-500">
                Learn, share and grow together
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setError("");
              setShowUpload(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Upload Resource</span>
            <span className="sm:hidden">Upload</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {/* Introduction */}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white md:p-9">
          <div className="flex items-center gap-2 text-indigo-200">
            <BookOpen size={20} />
            Student Learning Community
          </div>

          <h2 className="mt-3 text-3xl font-bold">
            Your Academic Library
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">
            Discover study materials, share knowledge and access
            academic resources contributed by fellow students.
          </p>
        </section>

        {/* Messages */}
        {error && (
          <div className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={18} />
            </button>
          </div>
        )}

        {message && (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
            <button onClick={() => setMessage("")} aria-label="Dismiss message">
              <X size={18} />
            </button>
          </div>
        )}

        {/* Search and filters */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources, subjects or topics..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Filter size={17} />
            Filters
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">All Categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                <option key={item} value={item}>
                  Semester {item}
                </option>
              ))}
            </select>

            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Filter by department (e.g. IT)"
              className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <button
            onClick={() => {
              setSearch("");
              setCategory("");
              setSemester("");
              setDepartment("");
            }}
            className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Clear all filters
          </button>
        </section>

        {/* Tabs */}
        <section className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchResources}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </section>

        {/* Resource cards */}
        <section className="mt-6">
          {loading ? (
            <div className="flex min-h-48 items-center justify-center gap-3 text-indigo-600">
              <LoaderCircle className="animate-spin" size={23} />
              Loading resources...
            </div>
          ) : resources.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <FileText className="mx-auto text-slate-300" size={45} />

              <h3 className="mt-4 font-bold text-slate-800">
                No resources found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Try changing your filters or upload a new resource.
              </p>

              <button
                onClick={() => setShowUpload(true)}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Upload First Resource
              </button>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-500">
                {resources.length} resource(s) found
              </p>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {resources.map((resource) => (
                  <article
                    key={resource._id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
                      <div className="rounded-xl bg-red-50 p-3 text-red-600">
                        <FileText size={24} />
                      </div>

                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                        {resource.category}
                      </span>
                    </div>

                    <div className="p-5">
                      <h3 className="line-clamp-2 text-lg font-bold text-slate-900">
                        {resource.title}
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                        {resource.description || "No description provided."}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
                          {resource.subject}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
                          Semester {resource.semester}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
                          {resource.department}
                        </span>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="truncate pr-2">
                            By {resource.uploaderName}
                          </span>
                          <span>{formatSize(resource.fileSize)}</span>
                        </div>

                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => handleDownload(resource)}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                          >
                            <Download size={16} />
                            Download
                          </button>

                          <button
                            onClick={() => handleBookmark(resource._id)}
                            title="Toggle bookmark"
                            className={`rounded-xl border p-3 ${
                              resource.isBookmarked
                                ? "border-amber-200 bg-amber-50 text-amber-600"
                                : "border-slate-200 text-slate-500 hover:bg-slate-50"
                            }`}
                          >
                            <Bookmark
                              size={18}
                              fill={resource.isBookmarked ? "currentColor" : "none"}
                            />
                          </button>

                          {activeTab === "mine" && (
                            <button
                              onClick={() => handleDelete(resource._id)}
                              title="Delete resource"
                              className="rounded-xl border border-red-200 p-3 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Upload modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Upload Academic Resource
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Share useful learning material with students.
                </p>
              </div>

              <button
                onClick={() => setShowUpload(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close upload form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Resource Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Example: Computer Networks Unit 1 Notes"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the resource..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Subject *
                  </label>
                  <input
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Computer Networks"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Department *
                  </label>
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="IT"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Semester *
                  </label>
                  <select
                    required
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-500"
                  >
                    <option value="">Select Semester</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                      <option key={item} value={item}>
                        Semester {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-500"
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Resource Visibility *
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={`cursor-pointer rounded-xl border p-4 ${
                    form.visibility === "college"
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-slate-200"
                  }`}>
                    <input
                      type="radio"
                      name="visibility"
                      value="college"
                      checked={form.visibility === "college"}
                      onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                      className="mr-2 accent-indigo-600"
                    />
                    <span className="text-sm font-semibold">My College</span>
                    <p className="mt-1 text-xs text-slate-500">
                      Share with students from your college.
                    </p>
                  </label>

                  <label className={`cursor-pointer rounded-xl border p-4 ${
                    form.visibility === "global"
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-slate-200"
                  }`}>
                    <input
                      type="radio"
                      name="visibility"
                      value="global"
                      checked={form.visibility === "global"}
                      onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                      className="mr-2 accent-indigo-600"
                    />
                    <span className="text-sm font-semibold">Global</span>
                    <p className="mt-1 text-xs text-slate-500">
                      Share with students across colleges.
                    </p>
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select PDF File *
                </label>

                <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-indigo-500 hover:bg-indigo-50/50">
                  <Upload size={27} className="text-indigo-600" />

                  <span className="mt-2 text-sm font-semibold text-slate-700">
                    {form.file ? form.file.name : "Choose PDF file"}
                  </span>

                  <span className="mt-1 text-xs text-slate-400">
                    PDF only · Maximum 10 MB
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setForm({
                      ...form,
                      file: e.target.files?.[0] || null
                    })}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={18} />
                    Upload Resource
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
