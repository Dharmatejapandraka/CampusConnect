
import { Link } from "react-router-dom";
import {
  GraduationCap,
  BookOpen,
  BriefcaseBusiness,
  Users,
  ArrowRight,
  Sparkles,
  Target,
  CalendarDays
} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Academic Resources",
    description: "Discover notes, previous papers and learning materials."
  },
  {
    icon: BriefcaseBusiness,
    title: "Opportunities",
    description: "Explore internships, hackathons and career opportunities."
  },
  {
    icon: Users,
    title: "Project Collaboration",
    description: "Connect with students and build meaningful projects."
  },
  {
    icon: CalendarDays,
    title: "Study Planner",
    description: "Organize assignments, exams and learning goals."
  }
];

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2">
          <div className="rounded-xl bg-indigo-600 p-2 text-white">
            <GraduationCap size={25} />
          </div>
          <span className="text-xl font-bold text-slate-900">
            Campus<span className="text-indigo-600">Connect</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-xl px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700"
          >
            Get Started
          </Link>
        </div>
      </nav>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
              <Sparkles size={16} />
              Your student journey, simplified
            </div>

            <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              Everything students need.
              <span className="text-indigo-600">
                {" "}One platform.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Learn together, discover opportunities, share
              resources and build your future with CampusConnect.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-4 font-semibold text-white shadow-xl shadow-indigo-200 hover:bg-indigo-700"
              >
                Join CampusConnect
                <ArrowRight size={19} />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-slate-200 bg-white px-6 py-4 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Student Login
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-3 text-sm text-slate-500">
              <Target size={19} className="text-indigo-600" />
              Learn. Collaborate. Grow.
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-indigo-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Your student ecosystem
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">
                    Explore & Grow
                  </h2>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                  <GraduationCap size={27} />
                </div>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-4">
                {features.map((feature) => {
                  const Icon = feature.icon;

                  return (
                    <div
                      key={feature.title}
                      className="rounded-2xl bg-slate-50 p-5"
                    >
                      <div className="mb-3 inline-flex rounded-xl bg-indigo-100 p-3 text-indigo-600">
                        <Icon size={22} />
                      </div>
                      <h3 className="font-bold text-slate-800">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {feature.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="text-2xl font-bold text-slate-900">
            Make your student life more productive.
          </h2>
          <p className="mt-3 text-slate-500">
            One connected ecosystem for learning, collaboration and growth.
          </p>
        </section>
      </main>
    </div>
  );
}
