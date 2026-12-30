
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
  getStudentDashboard
} = require("../controllers/dashboardController");

// Student dashboard analytics
router.get(
  "/student",
  protect,
  authorize("student"),
  getStudentDashboard
);

module.exports = router;
