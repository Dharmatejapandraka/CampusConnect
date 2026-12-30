
const Resource = require("../models/Resource");
const cloudinary = require("../config/cloudinary");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const RESOURCE_DIRECTORY = path.resolve(
    __dirname,
    "..",
    "private_uploads",
    "resources"
);

const isValidId = (id) => mongoose.isValidObjectId(id);

const removeLocalFile = async (filePath) => {
    if (!filePath) return;

    try {
        await fs.promises.unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Local file cleanup error:", error);
        }
    }
};

const canAccessResource = (resource, user) => {
    if (resource.visibility === "global") {
        return true;
    }

    return (
        resource.visibility === "college" &&
        (resource.college || "").trim().toLowerCase() ===
        (user.college || "").trim().toLowerCase()
    );
};

// UPLOAD RESOURCE - PRIVATE LOCAL STORAGE
const uploadResource = async (req, res) => {
    let createdFilePath = req.file?.path || null;

    try {
        const {
            title,
            description,
            subject,
            department,
            semester,
            category,
            visibility
        } = req.body;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a PDF file"
            });
        }

        if (
            !title?.trim() ||
            !subject?.trim() ||
            !department?.trim()
        ) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Title, subject and department are required"
            });
        }

        const semesterNumber = Number(semester);

        if (
            !Number.isInteger(semesterNumber) ||
            semesterNumber < 1 ||
            semesterNumber > 12
        ) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Invalid semester"
            });
        }

        if (!["college", "global"].includes(visibility)) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Invalid resource visibility"
            });
        }

        if (!req.user.college) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Please complete your college profile first"
            });
        }

        const allowedCategories = [
            "Notes",
            "Question Papers",
            "Lab Manuals",
            "Assignments",
            "Books",
            "Interview Preparation",
            "Other"
        ];

        const selectedCategory = category || "Other";

        if (!allowedCategories.includes(selectedCategory)) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Invalid resource category"
            });
        }

        // Ensure uploaded file is inside our private storage directory.
        const resolvedFilePath = path.resolve(req.file.path);

        if (
            !resolvedFilePath.startsWith(RESOURCE_DIRECTORY + path.sep) ||
            path.extname(req.file.originalname).toLowerCase() !== ".pdf" ||
            req.file.mimetype !== "application/pdf"
        ) {
            await removeLocalFile(createdFilePath);

            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        const resource = await Resource.create({
            title: title.trim(),
            description: description?.trim() || "",
            subject: subject.trim(),
            department: department.trim(),
            semester: semesterNumber,
            category: selectedCategory,
            visibility,
            college: req.user.college,

            storageType: "local",
            storedName: req.file.filename,

            fileUrl: "",
            cloudinaryPublicId: "",

            fileName: path.basename(req.file.originalname),
            fileSize: req.file.size,
            uploadedBy: req.user._id,
            uploaderName: req.user.name
        });

        createdFilePath = null;

        return res.status(201).json({
            success: true,
            message: "Resource uploaded successfully",
            resource
        });

    } catch (error) {
        console.error("Resource Upload Error:", error);

        await removeLocalFile(createdFilePath);

        return res.status(500).json({
            success: false,
            message: "Unable to upload resource"
        });
    }
};

// GET ALL ACCESSIBLE RESOURCES
const getResources = async (req, res) => {
    try {
        const {
            search = "",
            subject,
            department,
            semester,
            category,
            visibility = "all",
            page = 1,
            limit = 12
        } = req.query;

        const pageNumber = Math.max(1, Number(page) || 1);
        const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));

        const escapedCollege = (req.user.college || "").replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        const collegeFilter = {
            visibility: "college",
            college: {
                $regex: `^${escapedCollege}$`,
                $options: "i"
            }
        };

        const query = {
            $or: [
                { visibility: "global" },
                collegeFilter
            ]
        };

        if (visibility === "global") {
            query.$or = [{ visibility: "global" }];
        } else if (visibility === "college") {
            query.$or = [collegeFilter];
        } else if (visibility !== "all") {
            return res.status(400).json({
                success: false,
                message: "Invalid visibility filter"
            });
        }

        if (search.trim()) {
            query.$text = { $search: search.trim() };
        }

        if (subject) query.subject = subject;
        if (department) query.department = department;

        if (semester) {
            const semesterNumber = Number(semester);

            if (
                !Number.isInteger(semesterNumber) ||
                semesterNumber < 1 ||
                semesterNumber > 12
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid semester filter"
                });
            }

            query.semester = semesterNumber;
        }

        if (category) query.category = category;

        const [resources, total] = await Promise.all([
            Resource.find(query)
                .populate("uploadedBy", "name")
                .sort({ createdAt: -1 })
                .skip((pageNumber - 1) * pageSize)
                .limit(pageSize)
                .lean(),

            Resource.countDocuments(query)
        ]);

        const formattedResources = resources.map(resource => ({
            ...resource,
            isBookmarked: (resource.bookmarks || []).some(
                id => id.toString() === req.user._id.toString()
            ),
            bookmarks: undefined
        }));

        return res.status(200).json({
            success: true,
            total,
            page: pageNumber,
            totalPages: Math.ceil(total / pageSize),
            resources: formattedResources
        });

    } catch (error) {
        console.error("Get Resources Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch resources"
        });
    }
};

// BOOKMARK / REMOVE BOOKMARK
const toggleBookmark = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await Resource.findById(id);

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        if (!canAccessResource(resource, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot access this resource"
            });
        }

        const alreadyBookmarked = resource.bookmarks.some(
            userId => userId.toString() === req.user._id.toString()
        );

        if (alreadyBookmarked) {
            resource.bookmarks.pull(req.user._id);
        } else {
            resource.bookmarks.addToSet(req.user._id);
        }

        await resource.save();

        return res.status(200).json({
            success: true,
            message: alreadyBookmarked
                ? "Bookmark removed"
                : "Resource bookmarked",
            isBookmarked: !alreadyBookmarked
        });

    } catch (error) {
        console.error("Bookmark Error:", error);

        return res.status(500).json({
            success: false,
            message: "Bookmark operation failed"
        });
    }
};

// GET BOOKMARKED RESOURCES
const getBookmarks = async (req, res) => {
    try {
        const resources = await Resource.find({
            bookmarks: req.user._id,
            $or: [
                { visibility: "global" },
                {
                    visibility: "college",
                    college: {
                        $regex: `^${(req.user.college || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                        $options: "i"
                    }
                }
            ]
        })
            .populate("uploadedBy", "name")
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            resources
        });

    } catch (error) {
        console.error("Bookmarks Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch bookmarks"
        });
    }
};

// GET MY UPLOADS
const getMyUploads = async (req, res) => {
    try {
        const resources = await Resource.find({
            uploadedBy: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            resources
        });

    } catch (error) {
        console.error("My Uploads Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch your uploads"
        });
    }
};

// DOWNLOAD RESOURCE
const downloadResource = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await Resource.findById(id);

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        if (!canAccessResource(resource, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot download this resource"
            });
        }

        // Legacy Cloudinary resource.
        if (resource.storageType === "cloudinary") {
            if (!resource.fileUrl) {
                return res.status(404).json({
                    success: false,
                    message: "Cloudinary file URL is unavailable"
                });
            }

            resource.downloads += 1;
            await resource.save();

            return res.status(200).json({
                success: true,
                message: "Download link generated",
                fileUrl: resource.fileUrl,
                fileName: resource.fileName
            });
        }

        // New private local resource.
        if (resource.storageType !== "local" || !resource.storedName) {
            return res.status(404).json({
                success: false,
                message: "Resource file is unavailable"
            });
        }

        const safeStoredName = path.basename(resource.storedName);

        if (safeStoredName !== resource.storedName) {
            return res.status(400).json({
                success: false,
                message: "Invalid stored file name"
            });
        }

        const filePath = path.resolve(
            RESOURCE_DIRECTORY,
            safeStoredName
        );

        if (!filePath.startsWith(RESOURCE_DIRECTORY + path.sep)) {
            return res.status(400).json({
                success: false,
                message: "Invalid file path"
            });
        }

        try {
            await fs.promises.access(filePath, fs.constants.R_OK);
        } catch {
            return res.status(404).json({
                success: false,
                message: "PDF file not found on the server"
            });
        }

        resource.downloads += 1;
        await resource.save();

        return res.download(
            filePath,
            path.basename(resource.fileName),
            (error) => {
                if (error && !res.headersSent) {
                    console.error("File Download Error:", error);

                    res.status(500).json({
                        success: false,
                        message: "Unable to send PDF file"
                    });
                }
            }
        );

    } catch (error) {
        console.error("Download Error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Unable to download resource"
            });
        }
    }
};

// DELETE MY RESOURCE
const deleteResource = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await Resource.findById(id);

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        if (
            resource.uploadedBy.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only delete your own resources"
            });
        }

        if (resource.storageType === "local" && resource.storedName) {
            const safeStoredName = path.basename(resource.storedName);

            if (safeStoredName !== resource.storedName) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid stored file name"
                });
            }

            const filePath = path.resolve(
                RESOURCE_DIRECTORY,
                safeStoredName
            );

            if (!filePath.startsWith(RESOURCE_DIRECTORY + path.sep)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid file path"
                });
            }

            await removeLocalFile(filePath);

        } else if (
            resource.storageType === "cloudinary" &&
            resource.cloudinaryPublicId
        ) {
            await cloudinary.uploader.destroy(
                resource.cloudinaryPublicId,
                { resource_type: "raw" }
            );
        }

        await resource.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Resource deleted successfully"
        });

    } catch (error) {
        console.error("Delete Resource Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete resource"
        });
    }
};

module.exports = {
    uploadResource,
    getResources,
    toggleBookmark,
    getBookmarks,
    getMyUploads,
    downloadResource,
    deleteResource
};
