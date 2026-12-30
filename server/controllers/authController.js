
const fs = require("fs");
const path = require("path");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// ========================================
// CONFIGURATION
// ========================================

const RESUME_DIRECTORY = path.resolve(
    __dirname,
    "../private_uploads/resumes"
);

// ========================================
// GENERATE JWT
// ========================================

const generateToken = (userId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured.");
    }

    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};

// ========================================
// SAFE USER RESPONSE
// ========================================

const userResponse = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    whatsappNumber: user.whatsappNumber || "",
    college: user.college || "",
    branch: user.branch || "",
    semester: user.semester,
    skills: user.skills || [],
    role: user.role,
    profileImage: user.profileImage || "",

    personalDetails: user.personalDetails || {},
    guardianDetails: user.guardianDetails || {},
    address: user.address || {},
    expertise: user.expertise || {},
    preferences: user.preferences || {},

    education: user.education || {},

    experienceStatus: user.experienceStatus || "",
    workExperience: user.workExperience || [],

    projects: user.projects || [],
    achievements: user.achievements || [],

    // Never expose the physical server filename.
    resume: {
        fileName: user.resume?.fileName || "",
        uploadedAt: user.resume?.uploadedAt || null,
        available: Boolean(user.resume?.storedFileName)
    }
});

// ========================================
// VALIDATION HELPERS
// ========================================

const isPlainObject = (value) => {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
};

const updateStringFields = (target, source, allowedFields) => {
    if (!isPlainObject(source)) {
        throw new Error("Invalid profile section format.");
    }

    for (const field of allowedFields) {
        if (source[field] !== undefined) {
            if (typeof source[field] !== "string") {
                throw new Error(`Invalid value for ${field}.`);
            }

            target[field] = source[field].trim();
        }
    }
};

const cleanStringArray = (value, fieldName) => {
    if (
        !Array.isArray(value) ||
        !value.every(
            (item) =>
                typeof item === "string" &&
                item.trim().length > 0
        )
    ) {
        throw new Error(`Invalid ${fieldName}.`);
    }

    return [...new Set(value.map((item) => item.trim()))];
};

// ========================================
// REGISTER STUDENT
// ========================================

const registerUser = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            college,
            branch,
            semester,
            skills
        } = req.body;

        if (
            !name ||
            !email ||
            !password ||
            !college ||
            !branch ||
            semester === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const semesterNumber = Number(semester);

        if (
            !Number.isInteger(semesterNumber) ||
            semesterNumber < 1 ||
            semesterNumber > 12
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid semester."
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            college: college.trim(),
            branch: branch.trim(),
            semester: semesterNumber,
            skills: Array.isArray(skills)
                ? skills
                : [],
            role: "student"
        });

        const token = generateToken(user._id);

        return res.status(201).json({
            success: true,
            message: "Student registered successfully.",
            token,
            user: userResponse(user)
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
};

// ========================================
// STUDENT LOGIN
// ========================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (
            !user ||
            !(await user.comparePassword(password))
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Account is inactive."
            });
        }

        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: userResponse(user)
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
};

// ========================================
// GET STUDENT PROFILE
// ========================================

const getMe = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            user: userResponse(req.user)
        });

    } catch (error) {
        console.error("Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile."
        });
    }
};

// ========================================
// UPDATE STUDENT PROFILE
// ========================================

const updateProfile = async (req, res) => {
    try {
        const {
            name,
            college,
            branch,
            semester,
            skills,
            whatsappNumber,

            personalDetails,
            guardianDetails,
            address,
            expertise,
            preferences,

            education,

            experienceStatus,
            workExperience,

            projects,
            achievements
        } = req.body;

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        // Basic account fields

        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                !name.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid name."
                });
            }

            user.name = name.trim();
        }

        if (college !== undefined) {
            if (
                typeof college !== "string" ||
                !college.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid college."
                });
            }

            user.college = college.trim();
        }

        if (branch !== undefined) {
            if (
                typeof branch !== "string" ||
                !branch.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid branch."
                });
            }

            user.branch = branch.trim();
        }

        if (semester !== undefined) {
            const semesterNumber = Number(semester);

            if (
                !Number.isInteger(semesterNumber) ||
                semesterNumber < 1 ||
                semesterNumber > 12
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid semester."
                });
            }

            user.semester = semesterNumber;
        }

        if (skills !== undefined) {
            user.skills = cleanStringArray(
                skills,
                "skills"
            );
        }

        if (whatsappNumber !== undefined) {
            if (typeof whatsappNumber !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid WhatsApp number."
                });
            }

            user.whatsappNumber = whatsappNumber.trim();
        }

        // Personal details

        if (personalDetails !== undefined) {
            updateStringFields(
                user.personalDetails,
                personalDetails,
                [
                    "dateOfBirth",
                    "gender",
                    "phone",
                    "alternatePhone",
                    "linkedin",
                    "github",
                    "portfolio",
                    "leetcode",
                    "codechef"
                ]
            );
        }

        // Guardian details

        if (guardianDetails !== undefined) {
            updateStringFields(
                user.guardianDetails,
                guardianDetails,
                [
                    "name",
                    "relationship",
                    "phone"
                ]
            );
        }

        // Address

        if (address !== undefined) {
            updateStringFields(
                user.address,
                address,
                [
                    "addressLine1",
                    "addressLine2",
                    "country",
                    "state",
                    "district",
                    "city",
                    "pincode"
                ]
            );
        }

        // Expertise

        if (expertise !== undefined) {
            updateStringFields(
                user.expertise,
                expertise,
                [
                    "codingLevel",
                    "laptopAvailable"
                ]
            );
        }

        // Job preferences

        if (preferences !== undefined) {
            if (!isPlainObject(preferences)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid preferences."
                });
            }

            updateStringFields(
                user.preferences,
                preferences,
                [
                    "jobSearchStatus",
                    "expectedCTC"
                ]
            );

            if (preferences.preferredLocations !== undefined) {
                user.preferences.preferredLocations =
                    cleanStringArray(
                        preferences.preferredLocations,
                        "preferred locations"
                    );
            }

            if (preferences.preferredRoles !== undefined) {
                user.preferences.preferredRoles =
                    cleanStringArray(
                        preferences.preferredRoles,
                        "preferred roles"
                    );
            }
        }

        // Education details

        if (education !== undefined) {
            if (!isPlainObject(education)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid education details."
                });
            }

            const educationSections = [
                "tenth",
                "intermediate",
                "bachelors",
                "masters"
            ];

            const educationFields = [
                "institution",
                "board",
                "degree",
                "branch",
                "yearOfPassing",
                "percentage",
                "cgpa"
            ];

            for (const section of educationSections) {
                if (education[section] !== undefined) {
                    updateStringFields(
                        user.education[section],
                        education[section],
                        educationFields
                    );
                }
            }
        }

        // Work experience

        if (experienceStatus !== undefined) {
            if (
                !["", "Fresher", "Experienced"].includes(
                    experienceStatus
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid experience status."
                });
            }

            user.experienceStatus = experienceStatus;
        }

        if (workExperience !== undefined) {
            if (!Array.isArray(workExperience)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid work experience."
                });
            }

            user.workExperience = workExperience.map((item) => {
                if (!isPlainObject(item)) {
                    throw new Error(
                        "Invalid work experience entry."
                    );
                }

                const cleanItem = {};

                updateStringFields(
                    cleanItem,
                    item,
                    [
                        "company",
                        "role",
                        "employmentType",
                        "startDate",
                        "endDate",
                        "description"
                    ]
                );

                if (item.currentlyWorking !== undefined) {
                    if (typeof item.currentlyWorking !== "boolean") {
                        throw new Error(
                            "Invalid currentlyWorking value."
                        );
                    }

                    cleanItem.currentlyWorking =
                        item.currentlyWorking;
                }

                return cleanItem;
            });
        }

        // Projects

        if (projects !== undefined) {
            if (!Array.isArray(projects)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid projects."
                });
            }

            user.projects = projects.map((item) => {
                if (!isPlainObject(item)) {
                    throw new Error("Invalid project entry.");
                }

                const cleanItem = {};

                updateStringFields(
                    cleanItem,
                    item,
                    [
                        "title",
                        "description",
                        "projectUrl",
                        "githubUrl"
                    ]
                );

                if (item.technologies !== undefined) {
                    cleanItem.technologies =
                        cleanStringArray(
                            item.technologies,
                            "project technologies"
                        );
                }

                return cleanItem;
            });
        }

        // Achievements and certifications

        if (achievements !== undefined) {
            if (!Array.isArray(achievements)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid achievements."
                });
            }

            user.achievements = achievements.map((item) => {
                if (!isPlainObject(item)) {
                    throw new Error(
                        "Invalid achievement entry."
                    );
                }

                const cleanItem = {};

                updateStringFields(
                    cleanItem,
                    item,
                    [
                        "title",
                        "issuer",
                        "date",
                        "description",
                        "credentialUrl"
                    ]
                );

                return cleanItem;
            });
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: userResponse(user)
        });

    } catch (error) {
        console.error("Profile Update Error:", error);

        if (
            error.name === "ValidationError" ||
            (
                typeof error.message === "string" &&
                error.message.startsWith("Invalid")
            )
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update profile."
        });
    }
};

// ========================================
// UPLOAD / UPDATE PROFILE IMAGE
// ========================================

const updateProfileImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile image."
            });
        }

        const uploadResult = await new Promise(
            (resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        folder: "campusconnect/profile-images",
                        resource_type: "image",
                        allowed_formats: [
                            "jpg",
                            "jpeg",
                            "png",
                            "webp"
                        ]
                    },
                    (error, result) => {
                        if (error) {
                            return reject(error);
                        }

                        resolve(result);
                    }
                );

                streamifier
                    .createReadStream(req.file.buffer)
                    .pipe(stream);
            }
        );

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            {
                $set: {
                    profileImage: uploadResult.secure_url
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile image updated successfully.",
            user: userResponse(updatedUser)
        });

    } catch (error) {
        console.error(
            "Profile Image Upload Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to upload profile image."
        });
    }
};

// ========================================
// UPLOAD / REPLACE STUDENT RESUME
// ========================================

const uploadStudentResume = async (req, res) => {
    let newFilePath = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a resume file."
            });
        }

        newFilePath = req.file.path;

        const user = await User.findById(req.user._id);

        if (!user) {
            await fs.promises
                .unlink(newFilePath)
                .catch(() => {});

            newFilePath = null;

            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const oldStoredFileName =
            user.resume?.storedFileName;

        // Save new resume information

        user.resume = {
            url: "/api/auth/resume/download",
            publicId: "",
            fileName: req.file.originalname,
            storedFileName: req.file.filename,
            uploadedAt: new Date()
        };

        await user.save();

        // Database update succeeded; keep the new file.
        newFilePath = null;

        // Delete previous resume only after successful save.

        if (oldStoredFileName) {
            const oldFilePath = path.join(
                RESUME_DIRECTORY,
                path.basename(oldStoredFileName)
            );

            await fs.promises
                .unlink(oldFilePath)
                .catch((error) => {
                    if (error.code !== "ENOENT") {
                        console.error(
                            "Old resume deletion error:",
                            error
                        );
                    }
                });
        }

        return res.status(200).json({
            success: true,
            message: "Resume uploaded successfully.",
            user: userResponse(user)
        });

    } catch (error) {
        console.error("Resume Upload Error:", error);

        // Clean up newly uploaded file if DB update failed.

        if (newFilePath) {
            await fs.promises
                .unlink(newFilePath)
                .catch(() => {});
        }

        return res.status(500).json({
            success: false,
            message: "Unable to upload resume."
        });
    }
};

// ========================================
// DOWNLOAD STUDENT RESUME
// ========================================

const downloadStudentResume = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user || !user.resume?.storedFileName) {
            return res.status(404).json({
                success: false,
                message: "Resume not found."
            });
        }

        const safeFileName = path.basename(
            user.resume.storedFileName
        );

        const filePath = path.join(
            RESUME_DIRECTORY,
            safeFileName
        );

        try {
            await fs.promises.access(filePath);
        } catch {
            return res.status(404).json({
                success: false,
                message: "Resume file is missing from the server."
            });
        }

        return res.download(
            filePath,
            user.resume.fileName || safeFileName,
            (error) => {
                if (error && !res.headersSent) {
                    console.error(
                        "Resume Download Error:",
                        error
                    );

                    res.status(500).json({
                        success: false,
                        message: "Unable to download resume."
                    });
                }
            }
        );

    } catch (error) {
        console.error("Resume Download Error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Unable to download resume."
            });
        }
    }
};

// ========================================
// DELETE STUDENT RESUME
// ========================================

const deleteStudentResume = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const storedFileName =
            user.resume?.storedFileName;

        if (!storedFileName) {
            return res.status(404).json({
                success: false,
                message: "No resume is currently uploaded."
            });
        }

        const filePath = path.join(
            RESUME_DIRECTORY,
            path.basename(storedFileName)
        );

        // Clear database information first.

        user.resume = {
            url: "",
            publicId: "",
            fileName: "",
            storedFileName: "",
            uploadedAt: null
        };

        await user.save();

        // Delete physical file after successful DB update.

        await fs.promises
            .unlink(filePath)
            .catch((error) => {
                if (error.code !== "ENOENT") {
                    console.error(
                        "Resume deletion error:",
                        error
                    );
                }
            });

        return res.status(200).json({
            success: true,
            message: "Resume deleted successfully.",
            user: userResponse(user)
        });

    } catch (error) {
        console.error("Resume Delete Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete resume."
        });
    }
};

// ========================================
// EXPORT ALL CONTROLLERS
// ========================================

module.exports = {
    registerUser,
    loginUser,
    getMe,
    updateProfile,
    updateProfileImage,
    uploadStudentResume,
    downloadStudentResume,
    deleteStudentResume
};
