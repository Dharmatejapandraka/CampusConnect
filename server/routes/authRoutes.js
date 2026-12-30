
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getMe,
    updateProfile,
    updateProfileImage,
    uploadStudentResume,
    downloadStudentResume,
    deleteStudentResume
} = require("../controllers/authController");

const uploadProfileImage = require("../middleware/profileUploadMiddleware");
const uploadResume = require("../middleware/resumeUploadMiddleware");

const { protect } = require("../middleware/authMiddleware");

// Authentication
router.post("/register", registerUser);
router.post("/login", loginUser);

// Student profile
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

// Profile image
router.put(
    "/profile/image",
    protect,
    uploadProfileImage.single("profileImage"),
    updateProfileImage
);

// Resume upload / replacement
router.put(
    "/resume",
    protect,
    uploadResume.single("resume"),
    uploadStudentResume
);

// Resume download
router.get(
    "/resume/download",
    protect,
    downloadStudentResume
);

// Resume deletion
router.delete(
    "/resume",
    protect,
    deleteStudentResume
);

console.log("AUTH ROUTES LOADED");
console.log("PROFILE IMAGE ROUTE REGISTERED");
console.log("RESUME ROUTES REGISTERED");

module.exports = router;
