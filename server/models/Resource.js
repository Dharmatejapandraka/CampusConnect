
const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
    {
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
            required: true,
            trim: true
        },

        department: {
            type: String,
            required: true,
            trim: true
        },

        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },

        category: {
            type: String,
            enum: [
                "Notes",
                "Question Papers",
                "Lab Manuals",
                "Assignments",
                "Books",
                "Interview Preparation",
                "Other"
            ],
            default: "Other"
        },

        visibility: {
            type: String,
            enum: ["college", "global"],
            default: "college"
        },

        college: {
            type: String,
            required: true,
            trim: true
        },

        // New resources use private local storage.
        // Existing Cloudinary resources remain supported.
        storageType: {
            type: String,
            enum: ["local", "cloudinary"],
            default: "cloudinary"
        },

        // Generated filename used for private local storage.
        storedName: {
            type: String,
            default: ""
        },

        // Legacy Cloudinary fields.
        fileUrl: {
            type: String,
            default: ""
        },

        cloudinaryPublicId: {
            type: String,
            default: ""
        },

        fileName: {
            type: String,
            required: true
        },

        fileSize: {
            type: Number,
            required: true
        },

        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        uploaderName: {
            type: String,
            required: true
        },

        bookmarks: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],

        downloads: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

resourceSchema.index({
    title: "text",
    subject: "text",
    description: "text"
});

resourceSchema.index({
    visibility: 1,
    college: 1,
    department: 1,
    semester: 1,
    createdAt: -1
});

module.exports = mongoose.model("Resource", resourceSchema);
