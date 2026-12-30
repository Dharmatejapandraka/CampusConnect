
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    createStudyPlan,
    getStudyPlans,
    getStudyPlanById,
    updateStudyPlan,
    updateStudyPlanStatus,
    deleteStudyPlan,
    getStudyPlanStats
} = require("../controllers/studyPlanController");

// All Study Planner routes require authentication
router.use(protect);

// Create a study plan
router.post("/", createStudyPlan);

// Get all study plans
router.get("/", getStudyPlans);

// Get study statistics
// Keep this route before /:id
router.get("/stats/summary", getStudyPlanStats);

// Get one study plan
router.get("/:id", getStudyPlanById);

// Update a study plan
router.put("/:id", updateStudyPlan);

// Update task status
router.patch("/:id/status", updateStudyPlanStatus);

// Delete a study plan
router.delete("/:id", deleteStudyPlan);

module.exports = router;
