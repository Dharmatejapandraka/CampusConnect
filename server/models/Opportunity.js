
const mongoose = require("mongoose");

const opportunitySchema = new mongoose.Schema(
    {
        // Basic opportunity information
        title: {
            type: String,
            required: [true, "Opportunity title is required"],
            trim: true
        },

        organization: {
            type: String,
            required: [true, "Organization name is required"],
            trim: true
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Internship",
                "Hackathon",
                "Workshop",
                "Coding Contest",
                "Full-time Job",
                "Part-time Job",
                "Graduate Trainee"
            ]
        },

        // Company classification
        companyType: {
            type: String,
            enum: ["MNC", "Startup", "Other"],
            default: "Other",
            index: true
        },

        businessType: {
            type: String,
            enum: ["Product-Based", "Service-Based", "Other"],
            default: "Other",
            index: true
        },

        country: {
            type: String,
            default: "India",
            trim: true,
            index: true
        },

        // Job details
        jobRole: {
            type: String,
            trim: true,
            default: ""
        },

        experienceLevel: {
            type: String,
            enum: [
                "Fresher",
                "0-1 Years",
                "1-3 Years",
                "3-5 Years",
                "5+ Years",
                "Not Specified"
            ],
            default: "Not Specified"
        },

        mode: {
            type: String,
            required: true,
            enum: ["Remote", "Online", "Hybrid", "Offline"]
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        stipend: {
            type: String,
            default: "Not specified",
            trim: true
        },

        duration: {
            type: String,
            default: "Not specified",
            trim: true
        },

        deadline: {
            type: Date,
            default: null
        },

        skills: {
            type: [String],
            default: []
        },

        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true
        },

        applyLink: {
            type: String,
            default: "",
            trim: true
        },

        // Opportunity display settings
        featured: {
            type: Boolean,
            default: false
        },

        status: {
            type: String,
            enum: ["Active", "Closed"],
            default: "Active"
        },

        // All manually created opportunities are published
        publicationStatus: {
            type: String,
            enum: ["Published"],
            default: "Published"
        },

        // User who created the opportunity
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Text search
opportunitySchema.index({
    title: "text",
    organization: "text",
    description: "text",
    skills: "text",
    jobRole: "text"
});

// Opportunity filters
opportunitySchema.index({
    category: 1,
    mode: 1,
    status: 1,
    deadline: 1
});

// Company classification filters
opportunitySchema.index({
    companyType: 1,
    businessType: 1,
    country: 1
});

const Opportunity = mongoose.model(
    "Opportunity",
    opportunitySchema
);

module.exports = Opportunity;
