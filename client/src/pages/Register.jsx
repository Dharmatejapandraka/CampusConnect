
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    college: "",
    branch: "",
    semester: "",
    skills: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const skills = form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      await register({
        ...form,
        semester: Number(form.semester),
        skills
      });

      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputStyle =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-10">

        <Link to="/" className="mb-7 inline-flex items-center gap-2">
          <GraduationCap className="text-indigo-600" size={30} />
          <span className="text-xl font-bold text-slate-900">
            CampusConnect
          </span>
        </Link>

        <div className="mb-7">
          <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <UserPlus size={25} />
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            Create your account
          </h1>

          <p className="mt-2 text-slate-500">
            Join the CampusConnect student community.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <input
            className={inputStyle}
            name="name"
            placeholder="Full name"
            value={form.name}
            onChange={handleChange}
            minLength={2}
            maxLength={60}
            required
          />

          <input
            className={inputStyle}
            name="email"
            type="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <input
            className={inputStyle}
            name="password"
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            required
          />

          <input
            className={inputStyle}
            name="college"
            placeholder="College / University name"
            value={form.college}
            onChange={handleChange}
            required
          />

          <select
            className={inputStyle}
            name="branch"
            value={form.branch}
            onChange={handleChange}
            required
          >
            <option value="">Select your branch</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Computer Science">Computer Science</option>
            <option value="CSE (AI & ML)">CSE (AI & ML)</option>
            <option value="Electronics and Communication">ECE</option>
            <option value="Electrical and Electronics">EEE</option>
            <option value="Mechanical Engineering">Mechanical</option>
            <option value="Civil Engineering">Civil</option>
            <option value="Other">Other</option>
          </select>

          <select
            className={inputStyle}
            name="semester"
            value={form.semester}
            onChange={handleChange}
            required
          >
            <option value="">Select semester</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>

          <input
            className={inputStyle}
            name="skills"
            placeholder="Skills (e.g. Python, React, SQL)"
            value={form.skills}
            onChange={handleChange}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-4 font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Student Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-indigo-600 hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
