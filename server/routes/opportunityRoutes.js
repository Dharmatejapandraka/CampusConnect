
const express = require("express");
const router = express.Router();

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    createOpportunity,
    getOpportunities,
    getOpportunityById,
    updateOpportunity,
    deleteOpportunity
} = require("../controllers/opportunityController");

// View opportunities
router.get("/", protect, getOpportunities);
router.get("/:id", protect, getOpportunityById);

// Create opportunities
router.post(
    "/",
    protect,
    authorize("organizer", "admin"),
    createOpportunity
);

// Update opportunities
router.put(
    "/:id",
    protect,
    authorize("organizer", "admin"),
    updateOpportunity
);

// Delete opportunities
router.delete(
    "/:id",
    protect,
    authorize("organizer", "admin"),
    deleteOpportunity
);

module.exports = router;
