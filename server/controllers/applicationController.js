// ========================================
// 1. STUDENT: APPLY FOR AN OPPORTUNITY
// ========================================
const path = require("path");
const fsSync = require("fs");
const fs = require("fs/promises");
const Application = require("../models/Application");
const Opportunity = require("../models/Opportunity");

const createApplication = async (req, res) => {
  let uploadedFilePath = req.file?.path;

  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can apply."
      });
    }

    const { opportunityId, coverLetter = "" } = req.body;

    if (!opportunityId) {
      return res.status(400).json({
        success: false,
        message: "Opportunity ID is required."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your resume."
      });
    }

    const opportunity = await Opportunity.findById(opportunityId);

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        message: "Opportunity not found."
      });
    }

    if (opportunity.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "This opportunity is closed."
      });
    }

    if (new Date(opportunity.deadline) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Application deadline has passed."
      });
    }

    const existing = await Application.findOne({
      applicant: req.user._id,
      opportunity: opportunityId
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "You have already applied."
      });
    }

    const application = await Application.create({
      applicant: req.user._id,
      opportunity: opportunityId,
      coverLetter,

      resume: {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });

    const populated = await Application.findById(application._id)
      .populate("applicant", "name email college branch")
      .populate("opportunity", "title organization category deadline");

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      application: populated
    });

  } catch (error) {
    // Remove uploaded file if saving the application failed.
    if (uploadedFilePath) {
      await fs.unlink(uploadedFilePath).catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied."
      });
    }

    console.error("Create Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit application."
    });
  }
};


// ========================================
// 2. STUDENT: VIEW MY APPLICATIONS
// ========================================
const getMyApplications = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can access their application history."
      });
    }

    const applications = await Application.find({
      applicant: req.user._id
    })
      .populate(
        "opportunity",
        "title organization category mode location stipend duration deadline status"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: applications.length,
      applications
    });

  } catch (error) {
    console.error("Get My Applications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your applications."
    });
  }
};


// ========================================
// 3. ORGANIZER / ADMIN: VIEW APPLICANTS
// ========================================
const getOpportunityApplicants = async (req, res) => {
  try {
    const { opportunityId } = req.params;

    if (!["organizer", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view applicants."
      });
    }

    const opportunity = await Opportunity.findById(opportunityId);

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        message: "Opportunity not found."
      });
    }

    // Organizers can only view applicants for their own listings.
    if (
      req.user.role === "organizer" &&
      opportunity.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only view applicants for your own opportunities."
      });
    }

    const applications = await Application.find({
      opportunity: opportunityId
    })
      .populate(
        "applicant",
        "name email college branch semester skills profileImage"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      opportunity: {
        id: opportunity._id,
        title: opportunity.title,
        organization: opportunity.organization
      },
      total: applications.length,
      applications
    });

  } catch (error) {
    console.error("Get Opportunity Applicants Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch applicants."
    });
  }
};


// ========================================
// 4. ORGANIZER / ADMIN: UPDATE STATUS
// ========================================
const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Shortlisted",
      "Rejected",
      "Selected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status."
      });
    }

    if (!["organizer", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update application status."
      });
    }

    const application = await Application.findById(
      req.params.applicationId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const opportunity = await Opportunity.findById(
      application.opportunity
    );

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        message: "Associated opportunity not found."
      });
    }

    if (
      req.user.role === "organizer" &&
      opportunity.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only update applications for your own opportunities."
      });
    }

    application.status = status;
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();

    await application.save();

    const updatedApplication = await Application.findById(
      application._id
    )
      .populate("applicant", "name email college branch")
      .populate("opportunity", "title organization");

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      application: updatedApplication
    });

  } catch (error) {
    console.error("Update Application Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update application status."
    });
  }
};

// ========================================
// 5. ORGANIZER / ADMIN: DOWNLOAD RESUME
// ========================================
const downloadApplicantResume = async (req, res) => {
  try {
    if (!["organizer", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to download resumes."
      });
    }

    const application = await Application.findById(
      req.params.applicationId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const opportunity = await Opportunity.findById(
      application.opportunity
    );

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        message: "Associated opportunity not found."
      });
    }

    // Organizer can only download resumes for their own opportunities.
    if (
      req.user.role === "organizer" &&
      opportunity.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot access resumes for this opportunity."
      });
    }

    if (!application.resume?.storedName) {
      return res.status(404).json({
        success: false,
        message: "Resume information not found."
      });
    }

    const safeFilename = path.basename(application.resume.storedName);

    const resumePath = path.join(
      __dirname,
      "../private_uploads/resumes",
      safeFilename
    );

    if (!fsSync.existsSync(resumePath)) {
      return res.status(404).json({
        success: false,
        message: "Resume file not found on the server."
      });
    }

    return res.download(
      resumePath,
      application.resume.originalName || "Applicant_Resume",
      (error) => {
        if (error) {
          console.error("Resume Download Error:", error);
        }
      }
    );

  } catch (error) {
    console.error("Download Applicant Resume Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to download applicant resume."
    });
  }
};

module.exports = {
  createApplication,
  getMyApplications,
  getOpportunityApplicants,
  updateApplicationStatus,
  downloadApplicantResume
};
