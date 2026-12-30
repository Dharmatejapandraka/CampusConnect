
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  CalendarDays,
  Clock,
  BookOpen,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  X,
  Loader2,
  ClipboardList,
  TrendingUp,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from "lucide-react";

import api from "../services/api";

const categories = [
  "Study Session",
  "Assignment",
  "Exam",
  "Revision",
  "Personal Task"
];

const priorities = ["Low", "Medium", "High"];

const emptyForm = {
  title: "",
  description: "",
  subject: "",
  category: "Study Session",
  scheduledDate: new Date().toLocaleDateString("en-CA"),
  startTime: "",
  durationMinutes: 60,
  priority: "Medium",
  reminder: false
};

const priorityStyles = {
  Low: "bg-slate-100 text-slate-600",
  Medium: "bg-amber-50 text-amber-700",
  High: "bg-red-50 text-red-700"
};

const categoryStyles = {
  "Study Session": "bg-indigo-50 text-indigo-700",
  Assignment: "bg-purple-50 text-purple-700",
  Exam: "bg-red-50 text-red-700",
  Revision: "bg-emerald-50 text-emerald-700",
  "Personal Task": "bg-orange-50 text-orange-700"
};

export default function StudyPlanner() {
  const [plans, setPlans] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
    totalStudyHours: 0,
    completionPercentage: 0
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const getStartOfWeek = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  const day = result.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  result.setDate(result.getDate() + difference);
  return result;
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const [weekStart, setWeekStart] = useState(() =>
  getStartOfWeek(new Date())
);

const [selectedDate, setSelectedDate] = useState(() =>
  getDateKey(new Date())
);

  const loadPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [plansResponse, statsResponse] = await Promise.all([
        api.get("/study-plans"),
        api.get("/study-plans/stats/summary")
      ]);

      setPlans(plansResponse.data.studyPlans || []);
      setStats(
        statsResponse.data.stats || {
          total: 0,
          completed: 0,
          pending: 0,
          totalStudyHours: 0,
          completionPercentage: 0
        }
      );
    } catch (err) {
      console.error("Study Planner loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your study plans. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (plan) => {
    setEditingId(plan._id);

    setForm({
      title: plan.title || "",
      description: plan.description || "",
      subject: plan.subject || "",
      category: plan.category || "Study Session",
      scheduledDate: plan.scheduledDate
        ? new Date(plan.scheduledDate).toLocaleDateString("en-CA")
        : "",
      startTime: plan.startTime || "",
      durationMinutes: plan.durationMinutes || 60,
      priority: plan.priority || "Medium",
      reminder: Boolean(plan.reminder)
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.subject.trim() || !form.scheduledDate) {
      setError("Please enter the title, subject and date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        title: form.title.trim(),
        subject: form.subject.trim(),
        description: form.description.trim(),
        durationMinutes: Number(form.durationMinutes)
      };

      if (editingId) {
        await api.put(`/study-plans/${editingId}`, payload);
        setSuccess("Study plan updated successfully.");
      } else {
        await api.post("/study-plans", payload);
        setSuccess("Study plan created successfully.");
      }

      closeForm();
      await loadPlans();
    } catch (err) {
      console.error("Study plan save error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save study plan."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (plan) => {
    const newStatus =
      plan.status === "Completed" ? "Pending" : "Completed";

    try {
      setError("");

      await api.patch(`/study-plans/${plan._id}/status`, {
        status: newStatus
      });

      setPlans((previous) =>
        previous.map((item) =>
          item._id === plan._id
            ? {
                ...item,
                status: newStatus,
                completedAt:
                  newStatus === "Completed"
                    ? new Date().toISOString()
                    : null
              }
            : item
        )
      );

      await loadPlans();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update task status."
      );
    }
  };

  const deletePlan = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this study plan?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/study-plans/${id}`);

      setSuccess("Study plan deleted successfully.");
      await loadPlans();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete study plan."
      );
    }
  };

  const filteredPlans = plans.filter((plan) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      plan.title?.toLowerCase().includes(searchText) ||
      plan.subject?.toLowerCase().includes(searchText) ||
      plan.description?.toLowerCase().includes(searchText);

    const matchesCategory =
      !categoryFilter || plan.category === categoryFilter;

    const matchesStatus =
      !statusFilter || plan.status === statusFilter;

    const matchesPriority =
      !priorityFilter || plan.priority === priorityFilter;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus &&
      matchesPriority
    );
  });

  const today = new Date().toLocaleDateString("en-CA");

  const todaysPlans = plans.filter(
    (plan) =>
      new Date(plan.scheduledDate).toLocaleDateString("en-CA") === today
  );

  const upcomingPlans = plans.filter(
    (plan) =>
      new Date(plan.scheduledDate).toLocaleDateString("en-CA") > today &&
      plan.status === "Pending"
  );

  const statCards = [
    {
      title: "Total Tasks",
      value: stats.total,
      icon: ClipboardList,
      color: "bg-indigo-50 text-indigo-600"
    },
    {
      title: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600"
    },
    {
      title: "Pending",
      value: stats.pending,
      icon: Clock,
      color: "bg-amber-50 text-amber-600"
    },
    {
      title: "Study Hours",
      value: `${stats.totalStudyHours || 0}h`,
      icon: TrendingUp,
      color: "bg-purple-50 text-purple-600"
    }
  ];

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-center">
          <Loader2
            size={38}
            className="mx-auto animate-spin text-indigo-600"
          />
          <p className="mt-3 text-sm text-slate-500">
            Loading Study Planner...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 p-3 sm:p-5 md:p-9">
      {/* Page Header */}
      <div className="mb-6 flex flex-col items-stretch justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-indigo-600">
            <CalendarDays size={17} />
            Personal Productivity
          </div>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Study Planner
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Plan your learning, organize tasks and achieve your academic goals.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 sm:w-auto"
        >
          <Plus size={19} />
          Add Study Task
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5"
            >
              <div className={`inline-flex rounded-xl p-3 ${stat.color}`}>
                <Icon size={19} className="sm:h-[22px] sm:w-[22px]" />
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900 sm:mt-4 sm:text-3xl">
                {stat.value}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {stat.title}
              </p>
            </div>
          );
        })}
      </div>

      {/* Progress */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:mt-6 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">
              Overall Progress
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your completed study tasks
            </p>
          </div>

          <span className="text-xl font-bold text-indigo-600 sm:text-2xl">
            {stats.completionPercentage || 0}%
          </span>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
            style={{
              width: `${stats.completionPercentage || 0}%`
            }}
          />
        </div>
      </div>

      {/* Today and Upcoming */}
      <div className="mt-5 grid gap-4 sm:mt-6 sm:gap-5 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <CalendarDays size={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Today's Tasks</h3>
              <p className="text-xs text-slate-500">
                {formatDate(new Date())}
              </p>
            </div>
            <span className="ml-auto rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {todaysPlans.length}
            </span>
          </div>

          {todaysPlans.length === 0 ? (
            <p className="mt-5 text-sm text-slate-400">
              No tasks scheduled for today.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {todaysPlans.slice(0, 4).map((plan) => (
                <div
                  key={plan._id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="truncate font-medium text-slate-700">
                    {plan.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {plan.startTime || "No time"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Clock size={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Upcoming Tasks</h3>
              <p className="text-xs text-slate-500">
                Future pending tasks
              </p>
            </div>
            <span className="ml-auto rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              {upcomingPlans.length}
            </span>
          </div>

          {upcomingPlans.length === 0 ? (
            <p className="mt-5 text-sm text-slate-400">
              No upcoming tasks.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {upcomingPlans.slice(0, 4).map((plan) => (
                <div
                  key={plan._id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="truncate font-medium text-slate-700">
                    {plan.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatDate(plan.scheduledDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

          {/* Weekly Calendar */}
<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 sm:mt-8 sm:p-5 md:p-6">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 className="text-xl font-bold text-slate-900">
        Weekly Calendar
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        View your study schedule from Monday to Sunday.
      </p>
    </div>

    <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
      <button
        onClick={() => {
          setWeekStart((previous) => addDays(previous, -7));
        }}
        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
        title="Previous week"
      >
        <ChevronLeft size={19} />
      </button>

      <button
        onClick={() => {
          const today = new Date();
          setWeekStart(getStartOfWeek(today));
          setSelectedDate(getDateKey(today));
        }}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
      >
        Today
      </button>

      <button
        onClick={() => {
          setWeekStart((previous) => addDays(previous, 7));
        }}
        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
        title="Next week"
      >
        <ChevronRight size={19} />
      </button>
    </div>
  </div>

  <p className="mt-4 text-sm font-semibold text-slate-700">
    {weekStart.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    })}
    {" — "}
    {addDays(weekStart, 6).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    })}
  </p>

  <div className="mt-5 overflow-x-auto pb-2"><div className="grid min-w-[490px] grid-cols-7 gap-2">
    {Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      const dateKey = getDateKey(date);
      const isSelected = selectedDate === dateKey;
      const isToday = dateKey === getDateKey(new Date());

      const dayPlans = plans.filter(
        (plan) =>
          getDateKey(new Date(plan.scheduledDate)) === dateKey
      );

      return (
        <button
          key={dateKey}
          onClick={() => setSelectedDate(dateKey)}
          className={`min-h-24 rounded-xl border p-2 text-center transition sm:p-3 ${
            isSelected
              ? "border-indigo-500 bg-indigo-50"
              : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
          }`}
        >
          <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
            {date.toLocaleDateString("en-US", {
              weekday: "short"
            })}
          </p>

          <p
            className={`mt-2 text-lg font-bold ${
              isSelected
                ? "text-indigo-700"
                : isToday
                ? "text-emerald-600"
                : "text-slate-800"
            }`}
          >
            {date.getDate()}
          </p>

          <div className="mt-2 flex justify-center gap-1">
            {dayPlans.length > 0 && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                {dayPlans.length} task{dayPlans.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </button>
      );
    })}
  </div></div>

  {/* Selected Date Tasks */}
  <div className="mt-6 border-t border-slate-100 pt-5">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-bold text-slate-900">
        Tasks for{" "}
        {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
          "en-IN",
          {
            weekday: "long",
            day: "numeric",
            month: "long"
          }
        )}
      </h3>

      <button
        onClick={openCreateForm}
        className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
      >
        <Plus size={15} />
        Add Task
      </button>
    </div>

    {plans.filter(
      (plan) =>
        getDateKey(new Date(plan.scheduledDate)) === selectedDate
    ).length === 0 ? (
      <p className="mt-4 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-400">
        No tasks scheduled for this date.
      </p>
    ) : (
      <div className="mt-4 space-y-3">
        {plans
          .filter(
            (plan) =>
              getDateKey(new Date(plan.scheduledDate)) === selectedDate
          )
          .sort((a, b) =>
            (a.startTime || "").localeCompare(b.startTime || "")
          )
          .map((plan) => (
            <div
              key={plan._id}
              className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-semibold text-slate-800">
                    {plan.title}
                  </h4>

                  <span
                    className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                      categoryStyles[plan.category] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {plan.category}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {plan.subject}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock size={13} />
                    {plan.startTime || "Time not set"}
                  </span>

                  <span>{plan.durationMinutes} minutes</span>

                  <span
                    className={
                      plan.status === "Completed"
                        ? "font-semibold text-emerald-600"
                        : "font-semibold text-amber-600"
                    }
                  >
                    {plan.status}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 sm:shrink-0">
                <button
                  onClick={() => openEditForm(plan)}
                  title="Edit task"
                  className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <Pencil size={17} />
                </button>

                <button
                  onClick={() => toggleStatus(plan)}
                  title="Change status"
                  className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                >
                  {plan.status === "Completed" ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <Circle size={18} />
                  )}
                </button>
              </div>
            </div>
          ))}
      </div>
    )}
  </div>
</div>

      {/* Task List */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 sm:mt-8 sm:p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Study Tasks
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage your personal study schedule.
            </p>
          </div>

          <button
            onClick={loadPlans}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {/* Filters */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
          <div className="relative col-span-2 xl:col-span-1">
            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-w-0 w-full rounded-xl border border-slate-200 px-2 py-2.5 text-xs outline-none focus:border-indigo-500 sm:px-3 sm:text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-w-0 w-full rounded-xl border border-slate-200 px-2 py-2.5 text-xs outline-none focus:border-indigo-500 sm:px-3 sm:text-sm"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="min-w-0 w-full rounded-xl border border-slate-200 px-2 py-2.5 text-xs outline-none focus:border-indigo-500 sm:px-3 sm:text-sm"
          >
            <option value="">All Priorities</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority} Priority
              </option>
            ))}
          </select>
        </div>

        {/* Tasks */}
        <div className="mt-6 space-y-3">
          {filteredPlans.length === 0 ? (
            <div className="py-12 text-center">
              <BookOpen
                size={42}
                className="mx-auto text-slate-300"
              />
              <h3 className="mt-3 font-semibold text-slate-700">
                No study tasks found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Create a study task or change your filters.
              </p>
              <button
                onClick={openCreateForm}
                className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create First Task
              </button>
            </div>
          ) : (
            filteredPlans.map((plan) => (
              <div
                key={plan._id}
                className={`rounded-xl border p-4 transition hover:shadow-sm ${
                  plan.status === "Completed"
                    ? "border-emerald-100 bg-emerald-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex min-w-0 flex-wrap items-start gap-3">
                  <button
                    onClick={() => toggleStatus(plan)}
                    title="Change task status"
                    className="mt-1 shrink-0 text-emerald-600"
                  >
                    {plan.status === "Completed" ? (
                      <CheckCircle2 size={22} />
                    ) : (
                      <Circle size={22} className="text-slate-300" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 basis-[calc(100%-3rem)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-semibold ${
                          plan.status === "Completed"
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {plan.title}
                      </h3>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          categoryStyles[plan.category] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {plan.category}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {plan.subject}
                    </p>

                    {plan.description && (
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {plan.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={14} />
                        {formatDate(plan.scheduledDate)}
                      </span>

                      {plan.startTime && (
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {plan.startTime}
                        </span>
                      )}

                      <span>
                        {plan.durationMinutes} min
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 font-semibold ${
                          priorityStyles[plan.priority]
                        }`}
                      >
                        {plan.priority}
                      </span>

                      <span
                        className={
                          plan.status === "Completed"
                            ? "font-semibold text-emerald-600"
                            : "font-semibold text-amber-600"
                        }
                      >
                        {plan.status}
                      </span>
                    </div>
                  </div>

                  <div className="ml-auto flex shrink-0 gap-1">
                    <button
                      onClick={() => openEditForm(plan)}
                      title="Edit task"
                      className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deletePlan(plan._id)}
                      title="Delete task"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-2 sm:p-4">
          <div className="my-auto max-h-[96vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl sm:max-h-[90vh]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-4 sm:p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit Study Task" : "Create Study Task"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add your study schedule and academic activities.
                </p>
              </div>

              <button
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Task Title *
                </label>
                <input
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(e) => updateForm("title", e.target.value)}
                  placeholder="Example: Complete DSA Arrays"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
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
                    onChange={(e) => updateForm("subject", e.target.value)}
                    placeholder="Example: Data Structures"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => updateForm("category", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) =>
                    updateForm("description", e.target.value)
                  }
                  placeholder="Add details about your study task..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Scheduled Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.scheduledDate}
                    onChange={(e) =>
                      updateForm("scheduledDate", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      updateForm("startTime", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    required
                    value={form.durationMinutes}
                    onChange={(e) =>
                      updateForm("durationMinutes", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) => updateForm("priority", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  >
                    {priorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={form.reminder}
                  onChange={(e) =>
                    updateForm("reminder", e.target.checked)
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
                <span className="text-sm font-medium text-slate-700">
                  Enable reminder preference
                </span>
              </label>

              <p className="text-xs text-slate-400">
                When enabled for an exam, an email reminder is sent five minutes before its scheduled start time.
              </p>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto sm:py-2.5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto sm:py-2.5"
                >
                  {saving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {editingId ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
