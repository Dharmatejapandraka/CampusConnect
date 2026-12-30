
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Users,
  Code2,
  CalendarDays,
  ExternalLink,
  X,
  RefreshCw,
  Trash2,
  Pencil,
  Send,
  CheckCircle,
  XCircle,
  FolderKanban,
  Filter,
  ArrowUpRight
} from "lucide-react";
import api from "../services/api";

const CATEGORIES = [
  "All Categories",
  "Web Development",
  "App Development",
  "AI / Machine Learning",
  "Data Science",
  "Cybersecurity",
  "IoT",
  "Cloud Computing",
  "Other"
];

const EMPTY_FORM = {
  title: "",
  description: "",
  projectStage: "Idea",
  isLookingForCollaborators: true,
  category: "Web Development",
  techStack: "",
  requiredSkills: "",
  lookingFor: "",
  maxTeamSize: 4,
  visibility: "College",
  deadline: "",
  githubLink: "",
  demoLink: ""
};

const formatDate = (date) => {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value.id || value);
};

const getError = (err) =>
  err.response?.data?.message || err.message || "Something went wrong.";

export default function ProjectCollaboration() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState("All Status");
  const [activeStage, setActiveStage] = useState("Idea");

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [selectedProject, setSelectedProject] = useState(null);
  const [joinMessage, setJoinMessage] = useState("");
  const [joining, setJoining] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const [leaveReason, setLeaveReason] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [processingRequest, setProcessingRequest] = useState("");

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("campusconnect_user") || "null"
      );
    } catch {
      return null;
    }
  });

  const currentUserId = getId(currentUser);

  // Fetch projects
  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/projects");
      setProjects(response.data.projects || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Filter projects
  const filteredProjects = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesSearch =
        !searchText ||
        project.title?.toLowerCase().includes(searchText) ||
        project.description?.toLowerCase().includes(searchText) ||
        (project.techStack || []).some((item) =>
          item.toLowerCase().includes(searchText)
        ) ||
        (project.requiredSkills || []).some((item) =>
          item.toLowerCase().includes(searchText)
        );

      const matchesCategory =
        category === "All Categories" ||
        project.category === category;

      const matchesStatus =
        status === "All Status" ||
        project.status === status;

      const stage =
        project.projectStage ||
        (project.status === "Completed" ? "Completed" : "In Progress");

      const matchesStage =
        activeStage === "All" || stage === activeStage;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus &&
        matchesStage
      );
    });
  }, [projects, search, category, status, activeStage]);

  // Ownership and membership checks
  const isOwner = (project) =>
    project.isOwner ||
    getId(project.owner) === currentUserId;

  const isMember = (project) =>
    project.isMember ||
    (project.members || []).some(
      (member) => getId(member.user) === currentUserId
    );

  const hasRequested = (project) =>
    project.hasRequested ||
    (project.joinRequests || []).some(
      (request) =>
        getId(request.user) === currentUserId &&
        request.status === "Pending"
    );

  // Open create form
  const openCreateForm = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (project) => {
    setEditingProject(project);

    setForm({
      title: project.title || "",
      description: project.description || "",
      projectStage:
        project.projectStage ||
        (project.status === "Completed" ? "Completed" : "In Progress"),
      isLookingForCollaborators:
        project.isLookingForCollaborators ??
        project.status !== "Completed",
      category: project.category || "Web Development",
      techStack: (project.techStack || []).join(", "),
      requiredSkills: (project.requiredSkills || []).join(", "),
      lookingFor: (project.lookingFor || []).join(", "),
      maxTeamSize: project.maxTeamSize || 4,
      visibility: project.visibility || "College",
      deadline: project.deadline
        ? new Date(project.deadline).toISOString().split("T")[0]
        : "",
      githubLink: project.githubLink || "",
      demoLink: project.demoLink || ""
    });

    setFormError("");
    setShowForm(true);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      if (name === "projectStage") {
        return {
          ...previous,
          projectStage: value,
          isLookingForCollaborators:
            value === "Completed"
              ? false
              : previous.isLookingForCollaborators
        };
      }

      return { ...previous, [name]: value };
    });
  };

  // Create or update project
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const toArray = (value) =>
        value.split(",").map((item) => item.trim()).filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        projectStage: form.projectStage,
        isLookingForCollaborators: form.isLookingForCollaborators,
        category: form.category,
        techStack: toArray(form.techStack),
        requiredSkills: toArray(form.requiredSkills),
        lookingFor: toArray(form.lookingFor),
        maxTeamSize: Number(form.maxTeamSize),
        visibility: form.visibility,
        deadline: form.deadline || null,
        githubLink: form.githubLink.trim(),
        demoLink: form.demoLink.trim()
      };

      if (editingProject) {
        await api.put(`/projects/${editingProject._id}`, payload);
      } else {
        await api.post("/projects", payload);
      }

      setShowForm(false);
      setForm(EMPTY_FORM);
      setEditingProject(null);

      await fetchProjects();
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  // Delete project
  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}"?`)) return;

    try {
      await api.delete(`/projects/${project._id}`);
      setSelectedProject(null);
      await fetchProjects();
    } catch (err) {
      setActionError(getError(err));
    }
  };

  // Request to join
  const handleJoin = async () => {
    if (!selectedProject) return;

    try {
      setJoining(true);
      setActionError("");
      setActionSuccess("");

      const response = await api.post(
        `/projects/${selectedProject._id}/join`,
        { message: joinMessage }
      );

      setActionSuccess(
        response.data.message ||
        "Join request submitted successfully."
      );

      setJoinMessage("");
      await fetchProjects();

      const updated = await api.get(
        `/projects/${selectedProject._id}`
      );

      setSelectedProject(updated.data.project || updated.data);
    } catch (err) {
      setActionError(getError(err));
    } finally {
      setJoining(false);
    }
  };

  // Accept or reject join request
  const handleRequestDecision = async (requestId, decision) => {
    try {
      setProcessingRequest(requestId);
      setActionError("");
      setActionSuccess("");

      const response = await api.put(
        `/projects/${selectedProject._id}/requests/${requestId}`,
        {
          action: decision === "Accepted" ? "accept" : "reject"
        }
      );

      setActionSuccess(
        response.data.message ||
        `Request ${decision.toLowerCase()}.`
      );

      await fetchProjects();

      const updated = await api.get(
        `/projects/${selectedProject._id}`
      );

      setSelectedProject(updated.data.project || updated.data);
    } catch (err) {
      setActionError(getError(err));
    } finally {
      setProcessingRequest("");
    }
  };

  // Leave project
  const handleLeave = async () => {
    const reason = leaveReason.trim();

    if (!reason) {
      setActionError("Please provide a reason for leaving the project.");
      return;
    }

    if (reason.length > 500) {
      setActionError("Your reason cannot exceed 500 characters.");
      return;
    }

    if (!window.confirm("Are you sure you want to leave this project?")) {
      return;
    }

    try {
      setLeaving(true);
      setActionError("");
      setActionSuccess("");

      const response = await api.post(
        `/projects/${selectedProject._id}/leave`,
        { reason }
      );

      setActionSuccess(
        response.data.message ||
        "You have left the project successfully."
      );

      setLeaveReason("");
      await fetchProjects();

      const updated = await api.get(
        `/projects/${selectedProject._id}`
      );

      setSelectedProject(updated.data.project || updated.data);
    } catch (err) {
      setActionError(getError(err));
    } finally {
      setLeaving(false);
    }
  };

  const stats = [
    {
      title: "Total Projects",
      count: projects.length,
      icon: FolderKanban,
      color: "bg-indigo-50 text-indigo-600"
    },
    {
      title: "Open Projects",
      count: projects.filter((p) => p.status === "Open").length,
      icon: Code2,
      color: "bg-emerald-50 text-emerald-600"
    },
    {
      title: "My Projects",
      count: projects.filter((p) => isOwner(p) || isMember(p)).length,
      icon: Users,
      color: "bg-violet-50 text-violet-600"
    }
  ];

  const openDetails = async (project) => {
    setSelectedProject(project);
    setJoinMessage("");
    setActionError("");
    setActionSuccess("");
    setLeaveReason("");

    try {
      const response = await api.get(`/projects/${project._id}`);
      setSelectedProject(response.data.project || response.data);
    } catch (err) {
      setActionError(getError(err));
    }
  };

  return (
    <div className="min-h-screen p-3 sm:p-5 md:min-h-0 md:p-9">

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <div>
          <p className="text-sm text-slate-500">
            Build something amazing together
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">
            Project Collaboration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Discover projects, connect with students and build your team.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-sm font-semibold text-white hover:bg-indigo-700 sm:px-4"
          >
            <Plus size={18} />
            Create Project
          </button>

          <button
            onClick={fetchProjects}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
            title="Refresh projects"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 to-violet-600 p-5 text-white sm:rounded-3xl sm:p-7 md:p-9">
        <div className="flex items-center gap-2 text-sm text-indigo-100 sm:text-base">
          <Users size={20} />
          CampusConnect Project Hub
        </div>

        <h2 className="mt-4 text-2xl font-bold sm:text-3xl md:text-4xl">
          Find your team.
          <br />
          Build your next big idea.
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 md:text-base md:leading-7">
          Collaborate with talented students, share ideas, improve your
          technical skills and create real-world projects.
        </p>
      </section>

      {/* Statistics: two columns on mobile */}
      <section className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:gap-4 xl:grid-cols-3">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:rounded-2xl sm:p-5"
            >
              <div className={`inline-flex rounded-xl p-2 sm:p-3 ${item.color}`}>
                <Icon size={20} />
              </div>

              <p className="mt-2 text-xl font-bold text-slate-900 sm:mt-4 sm:text-2xl">
                {item.count}
              </p>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {item.title}
              </p>
            </div>
          );
        })}
      </section>

      {/* Project lifecycle: three cards side by side on mobile */}
      <section className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-3">
        {[
          {
            key: "Idea",
            title: "Project Ideas",
            description: "Explore ideas and build a team",
            icon: "💡"
          },
          {
            key: "In Progress",
            title: "In Progress",
            description: "Collaborate on active projects",
            icon: "🚀"
          },
          {
            key: "Completed",
            title: "Completed",
            description: "Showcase finished work",
            icon: "🏆"
          }
        ].map((item) => {
          const count = projects.filter((project) =>
            (
              project.projectStage ||
              (project.status === "Completed" ? "Completed" : "In Progress")
            ) === item.key
          ).length;

          const active = activeStage === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveStage(active ? "All" : item.key)}
              className={`min-w-0 rounded-xl border p-2 text-left transition sm:rounded-2xl sm:p-5 ${
                active
                  ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100"
                  : "border-slate-200 bg-white hover:border-indigo-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-lg sm:text-2xl">
                  {item.icon}
                </span>

                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:px-3 sm:py-1 sm:text-xs">
                  {count}
                </span>
              </div>

              <h3 className="mt-2 text-[11px] font-bold leading-4 text-slate-900 sm:mt-3 sm:text-base">
                {item.title}
              </h3>

              <p className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block sm:text-sm">
                {item.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Search and filters */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 sm:mt-8 sm:p-5">
        <div className="relative">
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 sm:left-4"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects, technologies or skills..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:py-3.5 sm:pl-12 sm:pr-4"
          />
        </div>

        <div className="mb-3 mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700 sm:mt-5">
          <Filter size={17} />
          Filters
        </div>

        {/* Category and status side by side on mobile */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-w-0 w-full rounded-xl border border-slate-200 bg-white px-2 py-3 text-[11px] outline-none focus:border-indigo-500 sm:px-4 sm:text-sm"
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-w-0 w-full rounded-xl border border-slate-200 bg-white px-2 py-3 text-[11px] outline-none focus:border-indigo-500 sm:px-4 sm:text-sm"
          >
            {[
              "All Status",
              "Open",
              "In Progress",
              "Completed",
              "Cancelled"
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Project results */}
      <section className="mt-6 sm:mt-8">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchProjects}
              className="ml-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mb-5">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">
              {filteredProjects.length}
            </span>{" "}
            projects found
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-indigo-600"
              size={32}
            />
            <p className="mt-4 text-sm text-slate-500">
              Loading projects...
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <FolderKanban
              size={40}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-4 font-bold text-slate-800">
              No projects found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Create a project or try changing your filters.
            </p>

            <button
              onClick={openCreateForm}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create First Project
            </button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 sm:gap-5">
            {filteredProjects.map((project) => (
              <article
                key={project._id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-indigo-200 hover:shadow-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-3 py-3 sm:px-5 sm:py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-white p-2.5 text-indigo-600 shadow-sm sm:p-3">
                      <Code2 size={21} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {project.category}
                      </p>

                      <p className="mt-1 truncate text-xs font-medium text-slate-400">
                        By {project.owner?.name || "CampusConnect Student"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-start gap-2">
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700 sm:px-3 sm:text-xs">
                      {project.projectStage ||
                        (project.status === "Completed"
                          ? "Completed"
                          : "In Progress")}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold sm:px-3 sm:text-xs ${
                        project.isLookingForCollaborators
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {project.isLookingForCollaborators
                        ? "Open to Collaborators"
                        : "Showcase Only"}
                    </span>
                  </div>
                </div>

                <div className="p-3 sm:p-5">
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                    {project.title}
                  </h3>

                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-500">
                    {project.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                    {(project.techStack || []).slice(0, 5).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-600 sm:text-sm">
                      <Users
                        size={16}
                        className="shrink-0 text-slate-400"
                      />
                      {(project.members || []).length}/{project.maxTeamSize} Members
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 sm:text-sm">
                      <CalendarDays
                        size={16}
                        className="shrink-0 text-slate-400"
                      />
                      {formatDate(project.deadline)}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 sm:mt-5">
                    <span className="text-xs font-medium text-slate-500">
                      {isOwner(project)
                        ? "Your Project"
                        : isMember(project)
                          ? "Team Member"
                          : project.visibility}
                    </span>

                    <button
                      onClick={() => openDetails(project)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:gap-2 sm:px-4 sm:text-sm"
                    >
                      View Details
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Create / Edit Project Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4"
          onClick={() => setShowForm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingProject ? "Edit Project" : "Create New Project"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Share your idea and find your team.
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
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Project Title *
                </label>

                <input
                  required
                  name="title"
                  value={form.title}
                  onChange={handleFormChange}
                  maxLength={150}
                  placeholder="AI-powered Student Management System"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description *
                </label>

                <textarea
                  required
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={4}
                  placeholder="Describe your project idea, objectives and features..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Project Section *
                  </label>

                  <select
                    name="projectStage"
                    value={form.projectStage}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="Idea">Project Idea</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed Project</option>
                  </select>
                </div>

                <div className="flex items-center rounded-xl border border-slate-200 px-4 py-3">
                  <input
                    id="collaboration-toggle"
                    type="checkbox"
                    name="isLookingForCollaborators"
                    checked={form.isLookingForCollaborators}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        isLookingForCollaborators: e.target.checked
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />

                  <label
                    htmlFor="collaboration-toggle"
                    className="ml-3 text-sm font-medium text-slate-700"
                  >
                    I'm looking for collaborators
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                    {CATEGORIES.slice(1).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Maximum Team Size *
                  </label>

                  <input
                    required
                    type="number"
                    min="1"
                    max="20"
                    name="maxTeamSize"
                    value={form.maxTeamSize}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Tech Stack
                </label>

                <input
                  name="techStack"
                  value={form.techStack}
                  onChange={handleFormChange}
                  placeholder="React, Node.js, MongoDB"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Required Skills
                </label>

                <input
                  name="requiredSkills"
                  value={form.requiredSkills}
                  onChange={handleFormChange}
                  placeholder="JavaScript, Python, UI Design"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Looking For
                </label>

                <input
                  name="lookingFor"
                  value={form.lookingFor}
                  onChange={handleFormChange}
                  placeholder="Frontend Developer, Backend Developer"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Visibility
                  </label>

                  <select
                    name="visibility"
                    value={form.visibility}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="College">College Only</option>
                    <option value="Global">Global</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Project Deadline
                  </label>

                  <input
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleFormChange}
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    GitHub Link
                  </label>

                  <input
                    type="url"
                    name="githubLink"
                    value={form.githubLink}
                    onChange={handleFormChange}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Demo Link
                  </label>

                  <input
                    type="url"
                    name="demoLink"
                    value={form.demoLink}
                    onChange={handleFormChange}
                    placeholder="https://example.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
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
                    : editingProject
                      ? "Update Project"
                      : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Details Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {selectedProject.category}
                </span>

                <h2 className="mt-3 text-2xl font-bold text-slate-900">
                  {selectedProject.title}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Created by {selectedProject.owner?.name || "Student"}
                </p>
              </div>

              <button
                onClick={() => setSelectedProject(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold text-slate-800">
                About this project
              </h3>

              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">
                {selectedProject.description}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                {selectedProject.projectStage ||
                  (selectedProject.status === "Completed"
                    ? "Completed"
                    : "In Progress")}
              </span>

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  selectedProject.isLookingForCollaborators
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {selectedProject.isLookingForCollaborators
                  ? "Looking for collaborators"
                  : "Not currently recruiting"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Team Members</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {(selectedProject.members || []).length}/
                  {selectedProject.maxTeamSize}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Deadline</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(selectedProject.deadline)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedProject.status}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Visibility</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedProject.visibility}
                </p>
              </div>
            </div>

            {/* Tech Stack */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-800">
                Tech Stack
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {(selectedProject.techStack || []).map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Required Skills */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-800">
                Required Skills
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {(selectedProject.requiredSkills || []).map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Looking For */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-800">
                Looking For
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {(selectedProject.lookingFor || []).map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Links */}
            {(selectedProject.githubLink || selectedProject.demoLink) && (
              <div className="mt-5 flex flex-wrap gap-3">
                {selectedProject.githubLink && (
                  <a
                    href={selectedProject.githubLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Code2 size={17} />
                    GitHub
                    <ExternalLink size={14} />
                  </a>
                )}

                {selectedProject.demoLink && (
                  <a
                    href={selectedProject.demoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Demo
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            )}

            {/* Feedback */}
            {actionError && (
              <div className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {actionError}
              </div>
            )}

            {actionSuccess && (
              <div className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                {actionSuccess}
              </div>
            )}

            {/* Join request */}
            {!isOwner(selectedProject) &&
              !isMember(selectedProject) &&
              !hasRequested(selectedProject) &&
              selectedProject.isLookingForCollaborators === true &&
              selectedProject.status !== "Cancelled" &&
              (selectedProject.members || []).length <
                selectedProject.maxTeamSize && (
                <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                  <h3 className="font-semibold text-slate-800">
                    Interested in joining?
                  </h3>

                  <textarea
                    rows={3}
                    maxLength={500}
                    value={joinMessage}
                    onChange={(e) => setJoinMessage(e.target.value)}
                    placeholder="Introduce yourself and explain how you can contribute..."
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                  />

                  <button
                    onClick={handleJoin}
                    disabled={joining}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Send size={16} />
                    {joining ? "Sending..." : "Request to Join"}
                  </button>
                </div>
              )}

            {hasRequested(selectedProject) && (
              <div className="mt-5 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
                Your join request is pending.
              </div>
            )}

            {/* Leave project */}
            {isMember(selectedProject) &&
              !isOwner(selectedProject) && (
                <div className="mt-5 rounded-xl border border-red-100 bg-red-50/40 p-4">
                  <h3 className="font-semibold text-slate-800">
                    Leave Project
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Please tell the project owner why you are leaving. This
                    reason will be shared privately with the project owner.
                  </p>

                  <textarea
                    rows={3}
                    maxLength={500}
                    value={leaveReason}
                    onChange={(event) => {
                      setLeaveReason(event.target.value);
                      if (actionError) setActionError("");
                    }}
                    placeholder="Enter your reason for leaving this project..."
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                  />

                  <div className="mt-1 text-right text-xs text-slate-400">
                    {leaveReason.length}/500
                  </div>

                  <button
                    onClick={handleLeave}
                    disabled={leaving || !leaveReason.trim()}
                    className="mt-3 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {leaving ? "Leaving..." : "Confirm Leave Project"}
                  </button>
                </div>
              )}

            {/* Owner controls */}
            {isOwner(selectedProject) && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="font-semibold text-slate-800">
                  Manage Project
                </h3>

                <label className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={
                      selectedProject.isLookingForCollaborators === true
                    }
                    onChange={async (event) => {
                      const enabled = event.target.checked;

                      try {
                        await api.put(
                          `/projects/${selectedProject._id}`,
                          { isLookingForCollaborators: enabled }
                        );

                        setSelectedProject((previous) => ({
                          ...previous,
                          isLookingForCollaborators: enabled
                        }));

                        await fetchProjects();
                      } catch (err) {
                        setActionError(getError(err));
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />

                  I'm looking for collaborators
                </label>

                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      const project = selectedProject;
                      setSelectedProject(null);
                      openEditForm(project);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"
                  >
                    <Pencil size={16} />
                    Edit Project
                  </button>

                  <button
                    onClick={() => handleDelete(selectedProject)}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600"
                  >
                    <Trash2 size={16} />
                    Delete Project
                  </button>
                </div>

                <h3 className="mt-6 font-semibold text-slate-800">
                  Join Requests (
                  {(selectedProject.joinRequests || []).filter(
                    (r) => r.status === "Pending"
                  ).length}
                  )
                </h3>

                {(selectedProject.joinRequests || []).filter(
                  (request) => request.status === "Pending"
                ).length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No pending join requests.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {selectedProject.joinRequests
                      .filter((request) => request.status === "Pending")
                      .map((request) => (
                        <div
                          key={request._id}
                          className="rounded-xl border border-slate-200 p-4"
                        >
                          <p className="font-semibold text-slate-800">
                            {request.user?.name || "Student"}
                          </p>

                          <p className="mt-2 text-sm text-slate-600">
                            {request.message || "No message provided."}
                          </p>

                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() =>
                                handleRequestDecision(
                                  request._id,
                                  "Accepted"
                                )
                              }
                              disabled={processingRequest === request._id}
                              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              <CheckCircle size={15} />
                              Accept
                            </button>

                            <button
                              onClick={() =>
                                handleRequestDecision(
                                  request._id,
                                  "Rejected"
                                )
                              }
                              disabled={processingRequest === request._id}
                              className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-50"
                            >
                              <XCircle size={15} />
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setSelectedProject(null)}
              className="mt-6 w-full rounded-xl border border-slate-200 py-3 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
