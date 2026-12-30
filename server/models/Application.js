
const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Opportunity",
      required: true
    },

    coverLetter: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: ""
    },

    resume: {
  originalName: {
    type: String,
    required: true
  },
  storedName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  }
},

    status: {
      type: String,
      enum: [
        "Pending",
        "Shortlisted",
        "Rejected",
        "Selected"
      ],
      default: "Pending"
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// A student can apply only once to an opportunity.
applicationSchema.index(
  { applicant: 1, opportunity: 1 },
  { unique: true }
);

// Useful for organizer applicant lists.
applicationSchema.index({
  opportunity: 1,
  status: 1,
  createdAt: -1
});

// Useful for student application history.
applicationSchema.index({
  applicant: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "Application",
  applicationSchema
);
