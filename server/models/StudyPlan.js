
const mongoose = require("mongoose");

const studyPlanSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        subject: {
            type: String,
            trim: true,
            required: true
        },

        category: {
            type: String,
            enum: [
                "Study Session",
                "Assignment",
                "Exam",
                "Revision",
                "Personal Task"
            ],
            default: "Study Session"
        },

        scheduledDate: {
            type: Date,
            required: true
        },

        startTime: {
            type: String,
            default: ""
        },

        durationMinutes: {
            type: Number,
            min: 1,
            default: 60
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },

        status: {
            type: String,
            enum: ["Pending", "Completed"],
            default: "Pending"
        },

        completedAt: {
            type: Date,
            default: null
        },

        reminder: {
            type: Boolean,
            default: false
        },

        // Email reminder tracking
        emailReminderSentAt: {
            type: Date,
            default: null
        },

        emailReminderClaimedAt: {
    type: Date,
    default: null
},

        // WhatsApp reminder tracking
        whatsappReminderSentAt: {
            type: Date,
            default: null
        },

        visibility: {
            type: String,
            enum: ["Private", "Shared"],
            default: "Private"
        }
    },
    {
        timestamps: true
    }
);

// Efficiently retrieve a student's plans by date.
studyPlanSchema.index({
    user: 1,
    scheduledDate: 1
});

// Efficiently find pending tasks with reminders enabled.
studyPlanSchema.index({
    category: 1,
    status: 1,
    reminder: 1,
    scheduledDate: 1,
    startTime: 1
});

module.exports = mongoose.model("StudyPlan", studyPlanSchema);
