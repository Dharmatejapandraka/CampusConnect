
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Reusable education schema
const educationSchema = new mongoose.Schema(
    {
        institution: { type: String, trim: true, default: "" },
        board: { type: String, trim: true, default: "" },
        degree: { type: String, trim: true, default: "" },
        branch: { type: String, trim: true, default: "" },
        yearOfPassing: { type: String, trim: true, default: "" },
        percentage: { type: String, trim: true, default: "" },
        cgpa: { type: String, trim: true, default: "" }
    },
    { _id: false }
);

// Work experience schema
const experienceSchema = new mongoose.Schema(
    {
        company: { type: String, trim: true, default: "" },
        role: { type: String, trim: true, default: "" },
        employmentType: { type: String, trim: true, default: "" },
        startDate: { type: String, default: "" },
        endDate: { type: String, default: "" },
        currentlyWorking: { type: Boolean, default: false },
        description: { type: String, trim: true, default: "" }
    }
);

// Project schema
const projectSchema = new mongoose.Schema(
    {
        title: { type: String, trim: true, default: "" },
        description: { type: String, trim: true, default: "" },
        technologies: { type: [String], default: [] },
        projectUrl: { type: String, trim: true, default: "" },
        githubUrl: { type: String, trim: true, default: "" }
    }
);

// Achievement and certification schema
const achievementSchema = new mongoose.Schema(
    {
        title: { type: String, trim: true, default: "" },
        issuer: { type: String, trim: true, default: "" },
        date: { type: String, default: "" },
        description: { type: String, trim: true, default: "" },
        credentialUrl: { type: String, trim: true, default: "" }
    }
);

const userSchema = new mongoose.Schema(
    {
        // Existing account details
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        },

        whatsappNumber: {
            type: String,
            trim: true,
            default: "",
            validate: {
                validator: function (value) {
                    return value === "" || /^\+[1-9]\d{7,14}$/.test(value);
                },
                message: "WhatsApp number must include country code, e.g. +919876543210"
            }
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false
        },

        college: {
            type: String,
            required: [true, "College name is required"],
            trim: true
        },

        branch: {
            type: String,
            required: [true, "Branch is required"],
            trim: true
        },

        semester: {
            type: Number,
            required: [true, "Semester is required"],
            min: 1,
            max: 12
        },

        skills: {
            type: [String],
            default: []
        },

        role: {
            type: String,
            enum: ["student", "mentor", "organizer", "admin"],
            default: "student"
        },

        profileImage: {
            type: String,
            default: ""
        },

        // 1. Basic details
        personalDetails: {
            dateOfBirth: { type: String, default: "" },
            gender: { type: String, default: "" },
            phone: { type: String, default: "" },
            alternatePhone: { type: String, default: "" },
            linkedin: { type: String, default: "" },
            github: { type: String, default: "" },
            portfolio: { type: String, default: "" },
            leetcode: { type: String, default: "" },
            codechef: { type: String, default: "" }
        },

        // 2. Parent / guardian details
        guardianDetails: {
            name: { type: String, default: "" },
            relationship: { type: String, default: "" },
            phone: { type: String, default: "" }
        },

        // 3. Current address
        address: {
            addressLine1: { type: String, default: "" },
            addressLine2: { type: String, default: "" },
            country: { type: String, default: "India" },
            state: { type: String, default: "" },
            district: { type: String, default: "" },
            city: { type: String, default: "" },
            pincode: { type: String, default: "" }
        },

        // 4. Current expertise
        expertise: {
            codingLevel: { type: String, default: "" },
            laptopAvailable: { type: String, default: "" }
        },

        // 5. Job preferences
        preferences: {
            jobSearchStatus: { type: String, default: "" },
            expectedCTC: { type: String, default: "" },
            preferredLocations: { type: [String], default: [] },
            preferredRoles: { type: [String], default: [] }
        },

        // 6. Education details
        education: {
            tenth: {
                type: educationSchema,
                default: () => ({})
            },
            intermediate: {
                type: educationSchema,
                default: () => ({})
            },
            bachelors: {
                type: educationSchema,
                default: () => ({})
            },
            masters: {
                type: educationSchema,
                default: () => ({})
            }
        },

        // 7. Work experience (optional)
        experienceStatus: {
            type: String,
            enum: ["Fresher", "Experienced", ""],
            default: ""
        },

        workExperience: {
            type: [experienceSchema],
            default: []
        },

        // 8. Projects (optional)
        projects: {
            type: [projectSchema],
            default: []
        },

        // 9. Achievements and certifications (optional)
        achievements: {
            type: [achievementSchema],
            default: []
        },

        // 10. Resume (optional)
        // 10. Resume (optional)
resume: {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
    fileName: { type: String, default: "" },
    storedFileName: { type: String, default: "" },
    uploadedAt: { type: Date, default: null }
},

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare password during login
userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
