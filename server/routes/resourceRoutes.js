
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

// New private local PDF upload middleware
const upload = require("../middleware/resourceUploadMiddleware");

const {
    uploadResource,
    getResources,
    toggleBookmark,
    getBookmarks,
    getMyUploads,
    downloadResource,
    deleteResource
} = require("../controllers/resourceController");

// All resource routes require authentication.
router.use(protect);

// Resource library
router.get("/", getResources);

// Upload PDF to private local storage.
router.post(
    "/upload",
    upload.single("file"),
    uploadResource
);

// Student uploads and bookmarks
router.get("/my-uploads", getMyUploads);
router.get("/bookmarks", getBookmarks);

// Individual resource actions
router.put("/:id/bookmark", toggleBookmark);
router.get("/:id/download", downloadResource);
router.delete("/:id", deleteResource);

module.exports = router;
