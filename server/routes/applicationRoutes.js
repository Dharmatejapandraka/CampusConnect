
const express = require("express");
const router = express.Router();

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const {
  createApplication,
  getMyApplications,
  getOpportunityApplicants,
  downloadApplicantResume,
  updateApplicationStatus
} = require("../controllers/applicationController");

// Student: Submit application
const uploadResume = require("../middleware/resumeUploadMiddleware");

// Student: Submit application with resume
router.post(
  "/",
  protect,
  authorize("student"),
  uploadResume.single("resume"),
  createApplication
);

// Student: View own application history
router.get(
  "/my-applications",
  protect,
  authorize("student"),
  getMyApplications
);

// Organizer/Admin: Securely download applicant resume
router.get(
  "/:applicationId/resume",
  protect,
  authorize("organizer", "admin"),
  downloadApplicantResume
);

// Organizer/Admin: View applicants for an opportunity
router.get(
  "/opportunity/:opportunityId",
  protect,
  authorize("organizer", "admin"),
  getOpportunityApplicants
);

// Organizer/Admin: Update application status
router.put(
  "/:applicationId/status",
  protect,
  authorize("organizer", "admin"),
  updateApplicationStatus
);

module.exports = router;
