
const mongoose = require("mongoose");
const StudyPlan = require("../models/StudyPlan");

// Allowed values
const ALLOWED_CATEGORIES = [
    "Study Session",
    "Assignment",
    "Exam",
    "Revision",
    "Personal Task"
];

const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];

const isValidId = (id) => mongoose.isValidObjectId(id);

// CREATE STUDY PLAN
// POST /api/study-plans
const createStudyPlan = async (req, res) => {
    try {
        const {
            title,
            description,
            subject,
            category,
            scheduledDate,
            startTime,
            durationMinutes,
            priority,
            reminder
        } = req.body;

        // Required field validation
        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof subject !== "string" ||
            !subject.trim() ||
            !scheduledDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Title, subject and scheduled date are required."
            });
        }

        if (title.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Title cannot exceed 150 characters."
            });
        }

        if (
            description !== undefined &&
            (typeof description !== "string" ||
                description.length > 1000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Description cannot exceed 1000 characters."
            });
        }

        const date = new Date(scheduledDate);

        if (Number.isNaN(date.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid scheduled date."
            });
        }

        const selectedCategory = category || "Study Session";

        if (!ALLOWED_CATEGORIES.includes(selectedCategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid study plan category."
            });
        }

        const selectedPriority = priority || "Medium";

        if (!ALLOWED_PRIORITIES.includes(selectedPriority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority."
            });
        }

        const duration = Number(durationMinutes ?? 60);

        if (
            !Number.isInteger(duration) ||
            duration < 1 ||
            duration > 1440
        ) {
            return res.status(400).json({
                success: false,
                message: "Duration must be between 1 and 1440 minutes."
            });
        }

        if (
            startTime !== undefined &&
            startTime !== "" &&
            (typeof startTime !== "string" ||
                !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime))
        ) {
            return res.status(400).json({
                success: false,
                message: "Start time must use HH:MM format."
            });
        }

        if (
            reminder !== undefined &&
            typeof reminder !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Reminder must be true or false."
            });
        }

        const studyPlan = await StudyPlan.create({
            user: req.user._id,
            title: title.trim(),
            description: description?.trim() || "",
            subject: subject.trim(),
            category: selectedCategory,
            scheduledDate: date,
            startTime: startTime || "",
            durationMinutes: duration,
            priority: selectedPriority,
            reminder: reminder ?? false,
            visibility: "Private"
        });

        return res.status(201).json({
            success: true,
            message: "Study plan created successfully.",
            studyPlan
        });

    } catch (error) {
        console.error("Create Study Plan Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create study plan."
        });
    }
};

// GET ALL STUDY PLANS FOR LOGGED-IN USER
// GET /api/study-plans
const getStudyPlans = async (req, res) => {
    try {
        const {
            category,
            status,
            priority,
            from,
            to,
            search
        } = req.query;

        const query = {
            user: req.user._id
        };

        if (category) {
            if (!ALLOWED_CATEGORIES.includes(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category filter."
                });
            }

            query.category = category;
        }

        if (status) {
            if (!["Pending", "Completed"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter."
                });
            }

            query.status = status;
        }

        if (priority) {
            if (!ALLOWED_PRIORITIES.includes(priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid priority filter."
                });
            }

            query.priority = priority;
        }

        if (from || to) {
            query.scheduledDate = {};

            if (from) {
                const fromDate = new Date(from);

                if (Number.isNaN(fromDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date filter."
                    });
                }

                fromDate.setHours(0, 0, 0, 0);
                query.scheduledDate.$gte = fromDate;
            }

            if (to) {
                const toDate = new Date(to);

                if (Number.isNaN(toDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date filter."
                    });
                }

                toDate.setHours(23, 59, 59, 999);
                query.scheduledDate.$lte = toDate;
            }
        }

        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            query.$or = [
                { title: { $regex: escapedSearch, $options: "i" } },
                { subject: { $regex: escapedSearch, $options: "i" } },
                { description: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        const studyPlans = await StudyPlan.find(query)
            .sort({ scheduledDate: 1, startTime: 1, createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            total: studyPlans.length,
            studyPlans
        });

    } catch (error) {
        console.error("Get Study Plans Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch study plans."
        });
    }
};

// GET ONE STUDY PLAN
// GET /api/study-plans/:id
const getStudyPlanById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid study plan ID."
            });
        }

        const studyPlan = await StudyPlan.findOne({
            _id: id,
            user: req.user._id
        });

        if (!studyPlan) {
            return res.status(404).json({
                success: false,
                message: "Study plan not found."
            });
        }

        return res.status(200).json({
            success: true,
            studyPlan
        });

    } catch (error) {
        console.error("Get Study Plan Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch study plan."
        });
    }
};

// UPDATE STUDY PLAN
// PUT /api/study-plans/:id
const updateStudyPlan = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid study plan ID."
            });
        }

        const studyPlan = await StudyPlan.findOne({
            _id: id,
            user: req.user._id
        });

        if (!studyPlan) {
            return res.status(404).json({
                success: false,
                message: "Study plan not found."
            });
        }

        const allowedFields = [
            "title",
            "description",
            "subject",
            "category",
            "scheduledDate",
            "startTime",
            "durationMinutes",
            "priority",
            "reminder"
        ];

        for (const field of allowedFields) {
            if (req.body[field] === undefined) continue;

            const value = req.body[field];

            if (field === "title") {
                if (
                    typeof value !== "string" ||
                    !value.trim() ||
                    value.trim().length > 150
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Title is required and cannot exceed 150 characters."
                    });
                }

                studyPlan.title = value.trim();
            }

            if (field === "description") {
                if (
                    typeof value !== "string" ||
                    value.length > 1000
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Description cannot exceed 1000 characters."
                    });
                }

                studyPlan.description = value.trim();
            }

            if (field === "subject") {
                if (typeof value !== "string" || !value.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: "Subject is required."
                    });
                }

                studyPlan.subject = value.trim();
            }

            if (field === "category") {
                if (!ALLOWED_CATEGORIES.includes(value)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid category."
                    });
                }

                studyPlan.category = value;
            }

            if (field === "scheduledDate") {
                const date = new Date(value);

                if (Number.isNaN(date.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid scheduled date."
                    });
                }

                studyPlan.scheduledDate = date;
            }

            if (field === "startTime") {
                if (
                    typeof value !== "string" ||
                    (value !== "" &&
                        !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Start time must use HH:MM format."
                    });
                }

                studyPlan.startTime = value;
            }

            if (field === "durationMinutes") {
                const duration = Number(value);

                if (
                    !Number.isInteger(duration) ||
                    duration < 1 ||
                    duration > 1440
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Duration must be between 1 and 1440 minutes."
                    });
                }

                studyPlan.durationMinutes = duration;
            }

            if (field === "priority") {
                if (!ALLOWED_PRIORITIES.includes(value)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid priority."
                    });
                }

                studyPlan.priority = value;
            }

            if (field === "reminder") {
                if (typeof value !== "boolean") {
                    return res.status(400).json({
                        success: false,
                        message: "Reminder must be true or false."
                    });
                }

                studyPlan.reminder = value;
            }
        }

        await studyPlan.save();

        return res.status(200).json({
            success: true,
            message: "Study plan updated successfully.",
            studyPlan
        });

    } catch (error) {
        console.error("Update Study Plan Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update study plan."
        });
    }
};

// MARK STUDY PLAN AS COMPLETED OR PENDING
// PATCH /api/study-plans/:id/status
const updateStudyPlanStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid study plan ID."
            });
        }

        if (!["Pending", "Completed"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Pending or Completed."
            });
        }

        const studyPlan = await StudyPlan.findOne({
            _id: id,
            user: req.user._id
        });

        if (!studyPlan) {
            return res.status(404).json({
                success: false,
                message: "Study plan not found."
            });
        }

        studyPlan.status = status;
        studyPlan.completedAt =
            status === "Completed" ? new Date() : null;

        await studyPlan.save();

        return res.status(200).json({
            success: true,
            message: `Study plan marked as ${status.toLowerCase()}.`,
            studyPlan
        });

    } catch (error) {
        console.error("Update Study Plan Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update study plan status."
        });
    }
};

// DELETE STUDY PLAN
// DELETE /api/study-plans/:id
const deleteStudyPlan = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid study plan ID."
            });
        }

        const studyPlan = await StudyPlan.findOneAndDelete({
            _id: id,
            user: req.user._id
        });

        if (!studyPlan) {
            return res.status(404).json({
                success: false,
                message: "Study plan not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Study plan deleted successfully."
        });

    } catch (error) {
        console.error("Delete Study Plan Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete study plan."
        });
    }
};

// GET STUDY PLAN STATISTICS
// GET /api/study-plans/stats/summary
const getStudyPlanStats = async (req, res) => {
    try {
        const userId = req.user._id;

        const [total, completed, pending, durationResult, categoryStats] =
            await Promise.all([
                StudyPlan.countDocuments({ user: userId }),

                StudyPlan.countDocuments({
                    user: userId,
                    status: "Completed"
                }),

                StudyPlan.countDocuments({
                    user: userId,
                    status: "Pending"
                }),

                StudyPlan.aggregate([
                    {
                        $match: {
                            user: new mongoose.Types.ObjectId(userId),
                            status: "Completed"
                        }
                    },
                    {
                        $group: {
                            _id: null,
                            totalMinutes: {
                                $sum: "$durationMinutes"
                            }
                        }
                    }
                ]),

                StudyPlan.aggregate([
                    {
                        $match: {
                            user: new mongoose.Types.ObjectId(userId)
                        }
                    },
                    {
                        $group: {
                            _id: "$category",
                            count: { $sum: 1 }
                        }
                    }
                ])
            ]);

        const totalMinutes = durationResult[0]?.totalMinutes || 0;

        const completionPercentage =
            total === 0
                ? 0
                : Math.round((completed / total) * 100);

        return res.status(200).json({
            success: true,
            stats: {
                total,
                completed,
                pending,
                totalStudyMinutes: totalMinutes,
                totalStudyHours: Number(
                    (totalMinutes / 60).toFixed(2)
                ),
                completionPercentage,
                categoryStats
            }
        });

    } catch (error) {
        console.error("Study Plan Stats Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch study plan statistics."
        });
    }
};

module.exports = {
    createStudyPlan,
    getStudyPlans,
    getStudyPlanById,
    updateStudyPlan,
    updateStudyPlanStatus,
    deleteStudyPlan,
    getStudyPlanStats
};
