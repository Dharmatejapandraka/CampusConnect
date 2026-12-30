
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
    requestToJoin,
    manageJoinRequest,
    leaveProject
} = require("../controllers/projectController");

// All project routes require authentication.
router.use(protect);

// Project discovery
router.get("/", getProjects);

// Create project
router.post("/", createProject);

// Project details
router.get("/:id", getProjectById);

// Update and delete project
router.put("/:id", updateProject);
router.delete("/:id", deleteProject);

// Join requests
router.post("/:id/join", requestToJoin);
router.put("/:id/requests/:requestId", manageJoinRequest);

// Leave project
router.post("/:id/leave", leaveProject);

module.exports = router;
