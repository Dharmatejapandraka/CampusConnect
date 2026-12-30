
import { useEffect, useMemo, useRef, useState } from "react";

import {
  UserCircle,
  Camera,
  Mail,
  Phone,
  MapPin,
  Users,
  Code2,
  BriefcaseBusiness,
  GraduationCap,
  FileText,
  Upload,
  Download,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Laptop,
  Award,
  UserRound
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

// --------------------------------------------------
// REUSABLE FORM COMPONENTS
// --------------------------------------------------

const Field = ({
  label,
  name,
  value,
  onChange,
  placeholder = "",
  type = "text",
  disabled = false,
  required = false
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      name={name}
      value={value ?? ""}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder || `Enter ${label.toLowerCase()}`}
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500"
    />
  </div>
);

const SelectField = ({
  label,
  name,
  value,
  onChange,
  options
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    <select
      name={name}
      value={value ?? ""}
      onChange={onChange}
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
    >
      <option value="">Select {label}</option>
      {options.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  </div>
);

const TextAreaField = ({
  label,
  value,
  onChange,
  placeholder
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    <textarea
      value={value ?? ""}
      onChange={onChange}
      rows={4}
      placeholder={placeholder || `Enter ${label.toLowerCase()}`}
      className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
    />
  </div>
);


const SectionHeading = ({ description, optional }) => (
  <div className="mb-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      {optional && (
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Optional
        </span>
      )}
    </div>
    <p className="mt-2 text-sm text-slate-500">{description}</p>
  </div>
);


const emptyEducation = {
  institution: "",
  board: "",
  degree: "",
  branch: "",
  yearOfPassing: "",
  percentage: "",
  cgpa: ""
};

const initialForm = {
  name: "",
  college: "",
  branch: "",
  semester: "",
  whatsappNumber: "",
  skills: [],

  personalDetails: {
    dateOfBirth: "",
    gender: "",
    phone: "",
    alternatePhone: "",
    linkedin: "",
    github: "",
    portfolio: "",
    leetcode: "",
    codechef: ""
  },

  guardianDetails: {
    name: "",
    relationship: "",
    phone: ""
  },

  address: {
    addressLine1: "",
    addressLine2: "",
    country: "India",
    state: "",
    district: "",
    city: "",
    pincode: ""
  },

  expertise: {
    codingLevel: "",
    laptopAvailable: ""
  },

  preferences: {
    jobSearchStatus: "",
    expectedCTC: "",
    preferredLocations: [],
    preferredRoles: []
  },

  education: {
    tenth: { ...emptyEducation },
    intermediate: { ...emptyEducation },
    bachelors: { ...emptyEducation },
    masters: { ...emptyEducation }
  },

  experienceStatus: "",
  workExperience: [],
  projects: [],
  achievements: []
};

const sections = [
  { id: "basic", title: "Basic Details", icon: UserRound },
  { id: "contact", title: "Contact Details", icon: Phone },
  { id: "guardian", title: "Parent / Guardian", icon: Users },
  { id: "address", title: "Current Address", icon: MapPin },
  { id: "expertise", title: "Current Expertise", icon: Code2 },
  { id: "preferences", title: "Your Preferences", icon: BriefcaseBusiness },
  { id: "education", title: "Education Details", icon: GraduationCap },
  { id: "experience", title: "Work Experience", icon: Laptop },
  { id: "projects", title: "Projects & Achievements", icon: Award },
  { id: "resume", title: "Resume", icon: FileText }
];

// --------------------------------------------------
// MAIN PROFILE COMPONENT
// --------------------------------------------------

const Profile = () => {
  const {
    user,
    getProfile,
    updateProfile,
    updateProfileImage,
    uploadResume,
    downloadResume,
    deleteResume
  } = useAuth();

  const imageInputRef = useRef(null);
  const resumeInputRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [educationResultTypes, setEducationResultTypes] = useState({
    tenth: "",
    intermediate: "",
    bachelors: "",
    masters: ""
  });
  const [activeSection, setActiveSection] = useState("basic");
  const [mobileView, setMobileView] = useState("sections");
  const [newSkill, setNewSkill] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newRole, setNewRole] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);

  const [previewImage, setPreviewImage] = useState("");
  const [message, setMessage] = useState(null);

  // --------------------------------------------------
  // LOAD PROFILE
  // --------------------------------------------------

  const loadProfile = async () => {
    try {
      const data = await getProfile();
      const profile = data || user || {};

      setEducationResultTypes({
        tenth: profile.education?.tenth?.cgpa ? "CGPA" :
          profile.education?.tenth?.percentage ? "Percentage" : "",
        intermediate: profile.education?.intermediate?.cgpa ? "CGPA" :
          profile.education?.intermediate?.percentage ? "Percentage" : "",
        bachelors: profile.education?.bachelors?.cgpa ? "CGPA" :
          profile.education?.bachelors?.percentage ? "Percentage" : "",
        masters: profile.education?.masters?.cgpa ? "CGPA" :
          profile.education?.masters?.percentage ? "Percentage" : ""
      });

      setForm({
        ...initialForm,
        ...profile,

        personalDetails: {
          ...initialForm.personalDetails,
          ...(profile.personalDetails || {})
        },

        guardianDetails: {
          ...initialForm.guardianDetails,
          ...(profile.guardianDetails || {})
        },

        address: {
          ...initialForm.address,
          ...(profile.address || {})
        },

        expertise: {
          ...initialForm.expertise,
          ...(profile.expertise || {})
        },

        preferences: {
          ...initialForm.preferences,
          ...(profile.preferences || {}),
          preferredLocations:
            profile.preferences?.preferredLocations || [],
          preferredRoles:
            profile.preferences?.preferredRoles || []
        },

        education: {
          ...initialForm.education,
          ...(profile.education || {}),
          tenth: {
            ...emptyEducation,
            ...(profile.education?.tenth || {})
          },
          intermediate: {
            ...emptyEducation,
            ...(profile.education?.intermediate || {})
          },
          bachelors: {
            ...emptyEducation,
            ...(profile.education?.bachelors || {})
          },
          masters: {
            ...emptyEducation,
            ...(profile.education?.masters || {})
          }
        },

        skills: profile.skills || [],
        workExperience: profile.workExperience || [],
        projects: profile.projects || [],
        achievements: profile.achievements || []
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Unable to load your profile."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // Load once when the profile page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --------------------------------------------------
  // FORM UPDATE HELPERS
  // --------------------------------------------------

  const updateRoot = (name, value) => {
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const updateNested = (section, name, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [name]: value
      }
    }));
  };

  const updateEducation = (section, name, value) => {
    setForm((prev) => ({
      ...prev,
      education: {
        ...prev.education,
        [section]: {
          ...prev.education[section],
          [name]: value
        }
      }
    }));
  };

  const updateListItem = (listName, index, name, value) => {
    setForm((prev) => ({
      ...prev,
      [listName]: prev[listName].map((item, i) =>
        i === index ? { ...item, [name]: value } : item
      )
    }));
  };

  // --------------------------------------------------
  // PROFILE COMPLETION
  // Optional sections are excluded.
  // --------------------------------------------------

  const completion = useMemo(() => {
    const checks = [
      Boolean(form.name?.trim()),
      Boolean(user?.email),
      Boolean(form.personalDetails.phone?.trim()),
      Boolean(form.personalDetails.dateOfBirth),
      Boolean(form.personalDetails.gender),
      Boolean(form.guardianDetails.name?.trim()),
      Boolean(form.guardianDetails.phone?.trim()),
      Boolean(form.address.addressLine1?.trim()),
      Boolean(form.address.state?.trim()),
      Boolean(form.address.city?.trim()),
      Boolean(form.address.pincode?.trim()),
      Boolean(form.expertise.codingLevel),
      Boolean(form.expertise.laptopAvailable),
      Boolean(form.college?.trim()),
      Boolean(form.branch?.trim()),
      Boolean(form.semester),
      Boolean(form.education.tenth.institution?.trim()),
      Boolean(form.education.intermediate.institution?.trim()),
      Boolean(form.education.bachelors.institution?.trim()),
      form.skills.length > 0
    ];

    return Math.round(
      (checks.filter(Boolean).length / checks.length) * 100
    );
  }, [form, user]);

  // --------------------------------------------------
  // SAVE SECTION
  // --------------------------------------------------

  const saveSection = async (section) => {
    setSaving(true);
    setMessage(null);

    let payload = {};

    switch (section) {
      case "basic":
        if (!form.name.trim()) {
          setMessage({
            type: "error",
            text: "Please enter your full name."
          });
          setSaving(false);
          return;
        }

        payload = {
          name: form.name.trim(),
          personalDetails: form.personalDetails
        };
        break;

      case "contact":
        const whatsapp = form.whatsappNumber.trim();

const formattedWhatsApp =
  /^\d{10}$/.test(whatsapp)
    ? `+91${whatsapp}`
    : whatsapp;

payload = {
  whatsappNumber: formattedWhatsApp,
  personalDetails: {
    phone: form.personalDetails.phone,
    alternatePhone: form.personalDetails.alternatePhone
  }
};
        break;

      case "guardian":
        payload = { guardianDetails: form.guardianDetails };
        break;

      case "address":
        payload = { address: form.address };
        break;

      case "expertise":
        payload = {
          expertise: form.expertise,
          skills: form.skills
        };
        break;

      case "preferences":
        payload = { preferences: form.preferences };
        break;

      case "education":
        payload = {
          college: form.college,
          branch: form.branch,
          semester: Number(form.semester),
          education: Object.fromEntries(
            Object.entries(form.education).map(([key, educationItem]) => [
              key,
              {
                ...educationItem,
                percentage:
                  educationResultTypes[key] === "Percentage"
                    ? educationItem.percentage
                    : "",
                cgpa:
                  educationResultTypes[key] === "CGPA"
                    ? educationItem.cgpa
                    : ""
              }
            ])
          )
        };

        if (!form.semester) {
          delete payload.semester;
        }
        break;

      case "experience":
        payload = {
          experienceStatus: form.experienceStatus,
          workExperience: form.workExperience
        };
        break;

      case "projects":
        payload = {
          projects: form.projects,
          achievements: form.achievements
        };
        break;

      default:
        setSaving(false);
        return;
    }

    try {
      await updateProfile(payload);

      setMessage({
        type: "success",
        text: `${sections.find(s => s.id === section)?.title} saved successfully.`
      });
      setMobileView("sections");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Unable to save this section."
      });
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // SKILLS
  // --------------------------------------------------

  const addSkill = () => {
    const value = newSkill.trim();

    if (!value) return;

    if (form.skills.some(
      skill => skill.toLowerCase() === value.toLowerCase()
    )) {
      setMessage({
        type: "error",
        text: "This skill has already been added."
      });
      return;
    }

    updateRoot("skills", [...form.skills, value]);
    setNewSkill("");
  };

  const removeSkill = (skill) => {
    updateRoot(
      "skills",
      form.skills.filter(item => item !== skill)
    );
  };

  const addArrayValue = (field, value, clear) => {
    const clean = value.trim();
    if (!clean) return;

    const current = form.preferences[field] || [];

    if (current.some(
      item => item.toLowerCase() === clean.toLowerCase()
    )) return;

    updateNested("preferences", field, [...current, clean]);
    clear("");
  };

  // --------------------------------------------------
  // PROFILE IMAGE
  // --------------------------------------------------

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(file.type)) {
      setMessage({
        type: "error",
        text: "Only JPG, PNG and WEBP images are allowed."
      });
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage({
        type: "error",
        text: "Image size must not exceed 2 MB."
      });
      event.target.value = "";
      return;
    }

    const localUrl = URL.createObjectURL(file);

    setPreviewImage(localUrl);
    setImageLoading(true);

    try {
      await updateProfileImage(file);

      setMessage({
        type: "success",
        text: "Profile picture updated successfully."
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Profile picture upload failed."
      });
    } finally {
      URL.revokeObjectURL(localUrl);
      setPreviewImage("");
      setImageLoading(false);
      event.target.value = "";
    }
  };

  // --------------------------------------------------
  // RESUME
  // --------------------------------------------------

  const hasResume = Boolean(user?.resume?.fileName);

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (![".pdf", ".doc", ".docx"].includes(extension)) {
      setMessage({
        type: "error",
        text: "Only PDF, DOC and DOCX files are accepted."
      });
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({
        type: "error",
        text: "Resume size must not exceed 5 MB."
      });
      event.target.value = "";
      return;
    }

    setResumeLoading(true);

    try {
      await uploadResume(file);

      setMessage({
        type: "success",
        text: "Resume uploaded successfully."
      });
      setMobileView("sections");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Resume upload failed."
      });
    } finally {
      setResumeLoading(false);
      event.target.value = "";
    }
  };

  const handleResumeDownload = async () => {
    setResumeLoading(true);

    try {
      const blob = await downloadResume();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = user?.resume?.fileName || "My_Resume";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Unable to download resume."
      });
    } finally {
      setResumeLoading(false);
    }
  };

  const handleResumeDelete = async () => {
    if (!window.confirm("Are you sure you want to delete your resume?")) {
      return;
    }

    setResumeLoading(true);

    try {
      await deleteResume();

      setMessage({
        type: "success",
        text: "Resume deleted successfully."
      });
      setMobileView("sections");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message ||
          "Unable to delete resume."
      });
    } finally {
      setResumeLoading(false);
    }
  };

  // --------------------------------------------------
  // ADD / REMOVE EXPERIENCE, PROJECTS AND ACHIEVEMENTS
  // --------------------------------------------------

  const addExperience = () => {
    updateRoot("workExperience", [
      ...form.workExperience,
      {
        company: "",
        role: "",
        employmentType: "",
        startDate: "",
        endDate: "",
        currentlyWorking: false,
        description: ""
      }
    ]);
  };

  const addProject = () => {
    updateRoot("projects", [
      ...form.projects,
      {
        title: "",
        description: "",
        technologies: [],
        projectUrl: "",
        githubUrl: ""
      }
    ]);
  };

  const addAchievement = () => {
    updateRoot("achievements", [
      ...form.achievements,
      {
        title: "",
        issuer: "",
        date: "",
        description: "",
        credentialUrl: ""
      }
    ]);
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={36} />
      </div>
    );
  }

  const currentSection = sections.find(
    section => section.id === activeSection
  );

  const profileImage = previewImage || user?.profileImage;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

      {/* PAGE HEADER */}

      <div className="mx-auto mb-7 max-w-7xl">
        <p className="text-sm font-bold text-indigo-600">
          ACCOUNT SETTINGS
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Build your student profile and showcase your skills,
          education and achievements.
        </p>
      </div>

      {/* MESSAGE */}

      {message && (
        <div className={`mx-auto mb-5 flex max-w-7xl items-center gap-3 rounded-xl p-4 text-sm ${
          message.type === "success"
            ? "bg-green-50 text-green-700"
            : "bg-red-50 text-red-700"
        }`}>
          {message.type === "success"
            ? <CheckCircle2 size={19} />
            : <AlertCircle size={19} />
          }
          <span>{message.text}</span>
          <button
            type="button"
            className="ml-auto"
            onClick={() => setMessage(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* FULL-WIDTH PROFILE COMPLETION */}

<div className="mx-auto mb-6 max-w-7xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h3 className="text-lg font-bold text-slate-900">
        Profile Completion
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        Complete your essential details to build a stronger student profile.
      </p>
    </div>

    <span className="text-2xl font-bold text-indigo-600">
      {completion}%
    </span>
  </div>

  <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
    <div
      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
      style={{ width: `${completion}%` }}
    />
  </div>
</div>

      {/* MOBILE-ONLY PROFILE SECTION LIST */}
      {mobileView === "sections" && (
        <div className="mx-auto mb-6 max-w-2xl space-y-5 lg:hidden">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <div className="relative mx-auto h-24 w-24">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-indigo-100 bg-indigo-50">
                {profileImage ? (
                  <img src={profileImage} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <UserCircle size={64} className="text-indigo-400" />
                )}
              </div>
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={imageLoading}
                className="absolute bottom-0 right-0 rounded-full bg-indigo-600 p-2.5 text-white shadow-lg disabled:opacity-50"
              >
                {imageLoading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>
            <h2 className="mt-3 text-lg font-bold text-slate-900">{user?.name || "Student"}</h2>
            <p className="mt-1 break-all text-xs text-slate-500">{user?.email}</p>
            <span className="mt-3 inline-block rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-semibold capitalize text-indigo-700">
              {user?.role || "Student"}
            </span>
            <p className="mt-2 text-xs text-slate-400">JPG, PNG or WEBP · Maximum 2 MB</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Profile Sections</h2>
            <p className="mb-4 mt-1 text-xs text-slate-500">Select a section to view or update your details.</p>
            <div className="space-y-2">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(section.id);
                      setMessage(null);
                      setMobileView("form");
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-100 px-3 py-4 text-left transition active:bg-indigo-50"
                  >
                    <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Icon size={18} /></span>
                    <span className="flex-1 text-sm font-semibold text-slate-700">{section.title}</span>
                    <ChevronRight size={18} className="text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">


        {/* LEFT SIDEBAR */}

        <aside className="sticky top-5 hidden self-start space-y-5 lg:block">

          {/* PROFILE CARD */}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">

            <div className="relative mx-auto h-28 w-28">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-indigo-100 bg-indigo-50">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserCircle size={75} className="text-indigo-400" />
                )}
              </div>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={imageLoading}
                className="absolute bottom-0 right-0 rounded-full bg-indigo-600 p-2.5 text-white shadow-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {imageLoading
                  ? <Loader2 size={17} className="animate-spin" />
                  : <Camera size={17} />
                }
              </button>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              {user?.name || "Student"}
            </h2>

            <p className="mt-1 break-all text-xs text-slate-500">
              {user?.email}
            </p>

            <span className="mt-3 inline-block rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-semibold capitalize text-indigo-700">
              {user?.role || "Student"}
            </span>

            <p className="mt-3 text-xs text-slate-400">
              JPG, PNG or WEBP · Maximum 2 MB
            </p>
          </div>

          

          {/* SECTION NAVIGATION */}

          <nav className="max-h-[calc(100vh-230px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">

            <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Profile Sections
            </p>

            {sections.map((section, index) => {
              const Icon = section.icon;
              const selected = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(section.id);
                    setMessage(null);
                  }}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                    selected
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={18} />
                  <span className="flex-1">{section.title}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* RIGHT CONTENT */}

        <main className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8 ${mobileView === "sections" ? "hidden lg:block" : ""}`}>

          <button
            type="button"
            onClick={() => {
              setMobileView("sections");
              setMessage(null);
            }}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 lg:hidden"
          >
            <ArrowLeft size={18} /> Back to Profile Sections
          </button>

          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Student Information
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {currentSection?.title}
              </h2>
            </div>

            <ChevronDown className="text-slate-400" />
          </div>

          {/* ------------------------------------------ */}
          {/* 1. BASIC DETAILS */}
          {/* ------------------------------------------ */}

          {activeSection === "basic" && (
            <div>
              <SectionHeading
                title="Basic Details"
                description="Enter your personal information and professional profile links."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <Field
                  label="Full Name"
                  value={form.name}
                  onChange={e => updateRoot("name", e.target.value)}
                  required
                />

                <Field
                  label="Date of Birth"
                  type="date"
                  value={form.personalDetails.dateOfBirth}
                  onChange={e => updateNested("personalDetails", "dateOfBirth", e.target.value)}
                />

                <SelectField
                  label="Gender"
                  name="gender"
                  value={form.personalDetails.gender}
                  onChange={e => updateNested("personalDetails", "gender", e.target.value)}
                  options={["Male", "Female", "Other", "Prefer not to say"]}
                />

                <Field
                  label="LinkedIn Profile"
                  value={form.personalDetails.linkedin}
                  onChange={e => updateNested("personalDetails", "linkedin", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />

                <Field
                  label="GitHub Profile"
                  value={form.personalDetails.github}
                  onChange={e => updateNested("personalDetails", "github", e.target.value)}
                  placeholder="https://github.com/..."
                />

                <Field
                  label="Portfolio Website"
                  value={form.personalDetails.portfolio}
                  onChange={e => updateNested("personalDetails", "portfolio", e.target.value)}
                  placeholder="https://..."
                />

                <Field
                  label="LeetCode Profile"
                  value={form.personalDetails.leetcode}
                  onChange={e => updateNested("personalDetails", "leetcode", e.target.value)}
                />

                <Field
                  label="CodeChef Profile"
                  value={form.personalDetails.codechef}
                  onChange={e => updateNested("personalDetails", "codechef", e.target.value)}
                />
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("basic")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 2. CONTACT DETAILS */}
          {/* ------------------------------------------ */}

          {activeSection === "contact" && (
            <div>
              <SectionHeading
                title="Contact Details"
                description="Provide contact information through which recruiters and institutions can reach you."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <Field
                  label="Email Address"
                  value={user?.email || ""}
                  disabled
                />

                <Field
                  label="Phone Number"
                  value={form.personalDetails.phone}
                  onChange={e => updateNested("personalDetails", "phone", e.target.value)}
                  type="tel"
                />

                <Field
                  label="Alternate Phone Number"
                  value={form.personalDetails.alternatePhone}
                  onChange={e => updateNested("personalDetails", "alternatePhone", e.target.value)}
                  type="tel"
                />

                <Field
                  label="WhatsApp Number"
                  value={form.whatsappNumber}
                  onChange={e => updateRoot("whatsappNumber", e.target.value)}
                  type="tel"
                />
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("contact")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 3. GUARDIAN DETAILS */}
          {/* ------------------------------------------ */}

          {activeSection === "guardian" && (
            <div>
              <SectionHeading
                title="Parent / Guardian Details"
                description="Add parent or guardian contact information."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <Field
                  label="Parent / Guardian Name"
                  value={form.guardianDetails.name}
                  onChange={e => updateNested("guardianDetails", "name", e.target.value)}
                />

                <SelectField
                  label="Relationship"
                  value={form.guardianDetails.relationship}
                  onChange={e => updateNested("guardianDetails", "relationship", e.target.value)}
                  options={["Father", "Mother", "Brother", "Sister", "Guardian", "Other"]}
                />

                <Field
                  label="Guardian Phone Number"
                  value={form.guardianDetails.phone}
                  onChange={e => updateNested("guardianDetails", "phone", e.target.value)}
                  type="tel"
                />
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("guardian")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 4. ADDRESS */}
          {/* ------------------------------------------ */}

          {activeSection === "address" && (
            <div>
              <SectionHeading
                title="Current Address"
                description="Enter your current residential address."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <div className="sm:col-span-2">
                  <Field
                    label="Address Line 1"
                    value={form.address.addressLine1}
                    onChange={e => updateNested("address", "addressLine1", e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Field
                    label="Address Line 2"
                    value={form.address.addressLine2}
                    onChange={e => updateNested("address", "addressLine2", e.target.value)}
                  />
                </div>

                <Field
                  label="Country"
                  value={form.address.country}
                  onChange={e => updateNested("address", "country", e.target.value)}
                />

                <Field
                  label="State"
                  value={form.address.state}
                  onChange={e => updateNested("address", "state", e.target.value)}
                />

                <Field
                  label="District"
                  value={form.address.district}
                  onChange={e => updateNested("address", "district", e.target.value)}
                />

                <Field
                  label="City / Town"
                  value={form.address.city}
                  onChange={e => updateNested("address", "city", e.target.value)}
                />

                <Field
                  label="PIN Code"
                  value={form.address.pincode}
                  onChange={e => updateNested("address", "pincode", e.target.value)}
                />
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("address")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 5. EXPERTISE */}
          {/* ------------------------------------------ */}

          {activeSection === "expertise" && (
            <div>
              <SectionHeading
                title="Current Expertise"
                description="Tell us about your technical knowledge and coding experience."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <SelectField
                  label="Coding Level"
                  value={form.expertise.codingLevel}
                  onChange={e => updateNested("expertise", "codingLevel", e.target.value)}
                  options={[
                    "Beginner",
                    "Intermediate",
                    "Advanced",
                    "Expert"
                  ]}
                />

                <SelectField
                  label="Do you have a laptop?"
                  value={form.expertise.laptopAvailable}
                  onChange={e => updateNested("expertise", "laptopAvailable", e.target.value)}
                  options={["Yes", "No"]}
                />
              </div>

              <div className="mt-7 border-t border-slate-100 pt-6">
                <h3 className="mb-4 font-bold text-slate-800">
                  Technical Skills
                </h3>

                <div className="flex flex-wrap gap-2">
                  {form.skills.map(skill => (
                    <span
                      key={skill}
                      className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex gap-2">
                  <input
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="Add a skill (React, Python, SQL...)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />

                  <button
                    type="button"
                    onClick={addSkill}
                    className="flex items-center gap-2 rounded-xl bg-indigo-50 px-4 text-sm font-semibold text-indigo-700"
                  >
                    <Plus size={17} /> Add
                  </button>
                </div>
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("expertise")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 6. PREFERENCES */}
          {/* ------------------------------------------ */}

          {activeSection === "preferences" && (
            <div>
              <SectionHeading
                title="Your Preferences"
                description="Help us understand your career goals and job preferences."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <SelectField
                  label="Job Search Status"
                  value={form.preferences.jobSearchStatus}
                  onChange={e => updateNested("preferences", "jobSearchStatus", e.target.value)}
                  options={[
                    "Actively looking",
                    "Open to opportunities",
                    "Not looking currently",
                    "Currently employed"
                  ]}
                />

                <Field
                  label="Expected CTC (LPA)"
                  value={form.preferences.expectedCTC}
                  onChange={e => updateNested("preferences", "expectedCTC", e.target.value)}
                  placeholder="Example: 5 LPA"
                />
              </div>

              <div className="mt-7">
                <h3 className="mb-3 font-bold text-slate-800">
                  Preferred Job Locations
                </h3>

                <div className="flex gap-2">
                  <input
                    value={newLocation}
                    onChange={e => setNewLocation(e.target.value)}
                    placeholder="Enter city or location"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />

                  <button
                    type="button"
                    onClick={() => addArrayValue("preferredLocations", newLocation, setNewLocation)}
                    className="rounded-xl bg-indigo-50 px-4 text-sm font-semibold text-indigo-700"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {form.preferences.preferredLocations.map(item => (
                    <span key={item} className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700">
                      {item}
                      <button
                        type="button"
                        onClick={() => updateNested(
                          "preferences",
                          "preferredLocations",
                          form.preferences.preferredLocations.filter(x => x !== item)
                        )}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-7">
                <h3 className="mb-3 font-bold text-slate-800">
                  Preferred Job Roles
                </h3>

                <div className="flex gap-2">
                  <input
                    value={newRole}
                    onChange={e => setNewRole(e.target.value)}
                    placeholder="Example: Software Developer"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />

                  <button
                    type="button"
                    onClick={() => addArrayValue("preferredRoles", newRole, setNewRole)}
                    className="rounded-xl bg-indigo-50 px-4 text-sm font-semibold text-indigo-700"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {form.preferences.preferredRoles.map(item => (
                    <span key={item} className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700">
                      {item}
                      <button
                        type="button"
                        onClick={() => updateNested(
                          "preferences",
                          "preferredRoles",
                          form.preferences.preferredRoles.filter(x => x !== item)
                        )}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("preferences")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 7. EDUCATION */}
          {/* ------------------------------------------ */}

          {activeSection === "education" && (
            <div>
              <SectionHeading
                title="Education Details"
                description="Add your academic qualifications."
              />

              {[
                ["tenth", "10th / SSC"],
                ["intermediate", "Intermediate / Diploma"],
                ["bachelors", "Bachelor's Degree"],
                ["masters", "Master's Degree"]
              ].map(([key, title]) => (
                <div
                  key={key}
                  className="mb-6 rounded-xl border border-slate-200 p-4 sm:p-5"
                >
                  <h3 className="mb-5 font-bold text-slate-800">
                    {title}
                    {key === "masters" && (
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        Optional
                      </span>
                    )}
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field
                      label="Institution / College"
                      value={form.education[key].institution}
                      onChange={e => updateEducation(key, "institution", e.target.value)}
                    />

                    <Field
                      label="Board / University"
                      value={form.education[key].board}
                      onChange={e => updateEducation(key, "board", e.target.value)}
                    />

                    {key !== "tenth" && key !== "intermediate" && (
                      <Field
                        label="Degree"
                        value={form.education[key].degree}
                        onChange={e =>
                          updateEducation(key, "degree", e.target.value)
                        }
                      />
                    )}

                    <Field
                      label="Branch / Stream"
                      value={form.education[key].branch}
                      onChange={e =>
                        updateEducation(key, "branch", e.target.value)
                      }
                    />

                    <Field
                      label="Year of Passing"
                      value={form.education[key].yearOfPassing}
                      onChange={e =>
                        updateEducation(key, "yearOfPassing", e.target.value)
                      }
                    />

                    <SelectField
                      label="Result Type"
                      value={educationResultTypes[key]}
                      onChange={e => {
                        const selectedType = e.target.value;

                        setEducationResultTypes(prev => ({
                          ...prev,
                          [key]: selectedType
                        }));

                        if (selectedType === "Percentage") {
                          updateEducation(key, "cgpa", "");
                        } else if (selectedType === "CGPA") {
                          updateEducation(key, "percentage", "");
                        } else {
                          updateEducation(key, "percentage", "");
                          updateEducation(key, "cgpa", "");
                        }
                      }}
                      options={["Percentage", "CGPA"]}
                    />

                    {educationResultTypes[key] === "Percentage" && (
                      <Field
                        label="Percentage (%)"
                        type="number"
                        value={form.education[key].percentage}
                        onChange={e =>
                          updateEducation(key, "percentage", e.target.value)
                        }
                        placeholder="Example: 85.4"
                      />
                    )}

                    {educationResultTypes[key] === "CGPA" && (
                      <Field
                        label="CGPA"
                        type="number"
                        value={form.education[key].cgpa}
                        onChange={e =>
                          updateEducation(key, "cgpa", e.target.value)
                        }
                        placeholder="Example: 9.2"
                      />
                    )}
                  </div>
                </div>
              ))}

              <SaveButton saving={saving} onClick={() => saveSection("education")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 8. EXPERIENCE */}
          {/* ------------------------------------------ */}

          {activeSection === "experience" && (
            <div>
              <SectionHeading
                title="Work Experience"
                description="Add internships and employment history. This section is optional for freshers."
                optional
              />

              <SelectField
                label="Current Experience Status"
                value={form.experienceStatus}
                onChange={e => updateRoot("experienceStatus", e.target.value)}
                options={["Fresher", "Experienced"]}
              />

              {form.workExperience.map((item, index) => (
                <div key={index} className="mt-6 rounded-xl border border-slate-200 p-5">

                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">
                      Experience {index + 1}
                    </h3>

                    <button
                      type="button"
                      onClick={() => updateRoot(
                        "workExperience",
                        form.workExperience.filter((_, i) => i !== index)
                      )}
                      className="text-red-500"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field
                      label="Company"
                      value={item.company}
                      onChange={e => updateListItem("workExperience", index, "company", e.target.value)}
                    />

                    <Field
                      label="Job Role"
                      value={item.role}
                      onChange={e => updateListItem("workExperience", index, "role", e.target.value)}
                    />

                    <Field
                      label="Employment Type"
                      value={item.employmentType}
                      onChange={e => updateListItem("workExperience", index, "employmentType", e.target.value)}
                      placeholder="Internship / Full-time"
                    />

                    <Field
                      label="Start Date"
                      type="date"
                      value={item.startDate}
                      onChange={e => updateListItem("workExperience", index, "startDate", e.target.value)}
                    />

                    <Field
                      label="End Date"
                      type="date"
                      value={item.endDate}
                      onChange={e => updateListItem("workExperience", index, "endDate", e.target.value)}
                    />

                    <div className="flex items-center gap-2 pt-7">
                      <input
                        type="checkbox"
                        checked={Boolean(item.currentlyWorking)}
                        onChange={e => updateListItem("workExperience", index, "currentlyWorking", e.target.checked)}
                      />
                      <label className="text-sm text-slate-700">
                        Currently working here
                      </label>
                    </div>

                    <div className="sm:col-span-2">
                      <TextAreaField
                        label="Description"
                        value={item.description}
                        onChange={e => updateListItem("workExperience", index, "description", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addExperience}
                className="mt-5 flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                <Plus size={17} /> Add Experience
              </button>

              <SaveButton saving={saving} onClick={() => saveSection("experience")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 9. PROJECTS AND ACHIEVEMENTS */}
          {/* ------------------------------------------ */}

          {activeSection === "projects" && (
            <div>
              <SectionHeading
                title="Projects & Achievements"
                description="Showcase your projects, hackathons, certifications and achievements."
                optional
              />

              <div className="mb-8">
                <h3 className="mb-4 font-bold text-slate-800">
                  Projects
                </h3>

                {form.projects.map((item, index) => (
                  <div key={index} className="mb-5 rounded-xl border border-slate-200 p-5">

                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="font-semibold text-slate-800">
                        Project {index + 1}
                      </h4>

                      <button
                        type="button"
                        onClick={() => updateRoot(
                          "projects",
                          form.projects.filter((_, i) => i !== index)
                        )}
                        className="text-red-500"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Project Title"
                        value={item.title}
                        onChange={e => updateListItem("projects", index, "title", e.target.value)}
                      />

                      <Field
                        label="Technologies (comma separated)"
                        value={(item.technologies || []).join(", ")}
                        onChange={e => updateListItem(
                          "projects",
                          index,
                          "technologies",
                          e.target.value.split(",").map(x => x.trim()).filter(Boolean)
                        )}
                      />

                      <Field
                        label="Project URL"
                        value={item.projectUrl}
                        onChange={e => updateListItem("projects", index, "projectUrl", e.target.value)}
                      />

                      <Field
                        label="GitHub URL"
                        value={item.githubUrl}
                        onChange={e => updateListItem("projects", index, "githubUrl", e.target.value)}
                      />

                      <div className="sm:col-span-2">
                        <TextAreaField
                          label="Project Description"
                          value={item.description}
                          onChange={e => updateListItem("projects", index, "description", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addProject}
                  className="flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  <Plus size={17} /> Add Project
                </button>
              </div>

              <div className="border-t border-slate-100 pt-7">
                <h3 className="mb-4 font-bold text-slate-800">
                  Achievements & Certifications
                </h3>

                {form.achievements.map((item, index) => (
                  <div key={index} className="mb-5 rounded-xl border border-slate-200 p-5">

                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="font-semibold text-slate-800">
                        Achievement {index + 1}
                      </h4>

                      <button
                        type="button"
                        onClick={() => updateRoot(
                          "achievements",
                          form.achievements.filter((_, i) => i !== index)
                        )}
                        className="text-red-500"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Achievement / Certification"
                        value={item.title}
                        onChange={e => updateListItem("achievements", index, "title", e.target.value)}
                      />

                      <Field
                        label="Issuer / Organization"
                        value={item.issuer}
                        onChange={e => updateListItem("achievements", index, "issuer", e.target.value)}
                      />

                      <Field
                        label="Date"
                        type="date"
                        value={item.date}
                        onChange={e => updateListItem("achievements", index, "date", e.target.value)}
                      />

                      <Field
                        label="Credential URL"
                        value={item.credentialUrl}
                        onChange={e => updateListItem("achievements", index, "credentialUrl", e.target.value)}
                      />

                      <div className="sm:col-span-2">
                        <TextAreaField
                          label="Description"
                          value={item.description}
                          onChange={e => updateListItem("achievements", index, "description", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addAchievement}
                  className="flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  <Plus size={17} /> Add Achievement
                </button>
              </div>

              <SaveButton saving={saving} onClick={() => saveSection("projects")} />
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 10. RESUME */}
          {/* ------------------------------------------ */}

          {activeSection === "resume" && (
            <div>
              <SectionHeading
                title="Resume"
                description="Upload your latest resume to help recruiters understand your qualifications and experience."
                optional
              />

              <input
                ref={resumeInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={handleResumeUpload}
              />

              {hasResume ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                        <FileText size={26} />
                      </div>

                      <div className="min-w-0">
                        <p className="break-all font-semibold text-slate-800">
                          {user.resume.fileName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Uploaded: {
                            user.resume.uploadedAt
                              ? new Date(user.resume.uploadedAt).toLocaleDateString()
                              : "Date unavailable"
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleResumeDownload}
                        disabled={resumeLoading}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Download size={16} /> Download
                      </button>

                      <button
                        type="button"
                        onClick={() => resumeInputRef.current?.click()}
                        disabled={resumeLoading}
                        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Upload size={16} /> Replace
                      </button>

                      <button
                        type="button"
                        onClick={handleResumeDelete}
                        disabled={resumeLoading}
                        className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                    <Upload size={28} />
                  </div>

                  <h3 className="mt-4 font-bold text-slate-800">
                    Upload your resume
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Select your latest resume from your device.
                  </p>

                  <button
                    type="button"
                    onClick={() => resumeInputRef.current?.click()}
                    disabled={resumeLoading}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {resumeLoading
                      ? <Loader2 size={17} className="animate-spin" />
                      : <Upload size={17} />
                    }
                    Choose Resume
                  </button>
                </div>
              )}

              <p className="mt-4 text-xs text-slate-400">
                Accepted formats: PDF, DOC and DOCX. Maximum file size: 5 MB.
              </p>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

// --------------------------------------------------
// SAVE BUTTON
// --------------------------------------------------

const SaveButton = ({ saving, onClick }) => (
  <div className="mt-8 flex justify-stretch border-t border-slate-100 pt-6 sm:justify-end">
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
    >
      {saving
        ? <Loader2 size={17} className="animate-spin" />
        : <Save size={17} />
      }
      {saving ? "Saving..." : "Save Changes"}
    </button>
  </div>
);

export default Profile;
