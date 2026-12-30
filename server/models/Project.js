
const mongoose = require("mongoose");

const teamMemberSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        teamRole: {
            type: String,
            enum: ["Owner", "Member"],
            default: "Member"
        },

        joinedAt: {
            type: Date,
            default: Date.now
        }
    },
    { _id: false }
);

const joinRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        status: {
            type: String,
            enum: ["Pending", "Accepted", "Rejected"],
            default: "Pending"
        },

        requestedAt: {
            type: Date,
            default: Date.now
        }
    }
);

const projectSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 3000
        },


        // Project lifecycle stage
        projectStage: {
            type: String,
            enum: ["Idea", "In Progress", "Completed"],
            default: "In Progress"
        },

        // Allows the owner to enable or disable collaboration.
        isLookingForCollaborators: {
            type: Boolean,
            default: true
        },


        category: {
            type: String,
            enum: [
                "Web Development",
                "App Development",
                "AI / Machine Learning",
                "Data Science",
                "Cybersecurity",
                "IoT",
                "Cloud Computing",
                "Other"
            ],
            default: "Other"
        },

        techStack: {
            type: [String],
            default: []
        },

        requiredSkills: {
            type: [String],
            default: []
        },

        lookingFor: {
            type: [String],
            default: []
        },

        college: {
            type: String,
            required: true,
            trim: true
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        members: {
            type: [teamMemberSchema],
            default: []
        },

        joinRequests: {
            type: [joinRequestSchema],
            default: []
        },

        maxTeamSize: {
            type: Number,
            default: 4,
            min: 1,
            max: 20
        },

        status: {
            type: String,
            enum: [
                "Open",
                "In Progress",
                "Completed",
                "Cancelled"
            ],
            default: "Open"
        },

        visibility: {
            type: String,
            enum: ["College", "Global"],
            default: "College"
        },

        deadline: {
            type: Date,
            default: null
        },

        githubLink: {
            type: String,
            trim: true,
            default: ""
        },

        demoLink: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Search and filtering indexes
projectSchema.index({
    title: "text",
    description: "text",
    techStack: "text",
    requiredSkills: "text"
});

projectSchema.index({
    college: 1,
    visibility: 1,
    status: 1,
    createdAt: -1
});

projectSchema.index({
    owner: 1,
    createdAt: -1
});

module.exports = mongoose.model("Project", projectSchema);
