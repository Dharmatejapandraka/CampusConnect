
const Opportunity = require("../models/Opportunity");

// Fields organizers/admins can update
const allowedFields = [
    "title",
    "organization",
    "category",
    "companyType",
    "businessType",
    "country",
    "jobRole",
    "experienceLevel",
    "mode",
    "location",
    "stipend",
    "duration",
    "deadline",
    "skills",
    "description",
    "applyLink",
    "status"
];

// Check whether the user owns the opportunity
const isOwner = (opportunity, user) => {
    return (
        opportunity.createdBy &&
        opportunity.createdBy.toString() === user._id.toString()
    );
};

// CREATE MANUAL OPPORTUNITY
const createOpportunity = async (req, res) => {
    try {
        const {
            title,
            organization,
            category,
            companyType,
            businessType,
            country,
            jobRole,
            experienceLevel,
            mode,
            location,
            stipend,
            duration,
            deadline,
            skills,
            description,
            applyLink
        } = req.body;

        if (
            !title ||
            !organization ||
            !category ||
            !mode ||
            !location ||
            !deadline ||
            !description
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        const opportunity = await Opportunity.create({
            title,
            organization,
            category,

            companyType: companyType || "Other",
            businessType: businessType || "Other",
            country: country || "India",
            jobRole: jobRole || "",
            experienceLevel: experienceLevel || "Not Specified",

            mode,
            location,
            stipend,
            duration,
            deadline,
            skills: Array.isArray(skills) ? skills : [],
            description,
            applyLink,

            // Manual opportunities are immediately published
            publicationStatus: "Published",
            publishedAt: new Date(),

            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Opportunity created successfully",
            opportunity
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALL OPPORTUNITIES WITH FILTERS
const getOpportunities = async (req, res) => {
    try {
        const {
            search,
            category,
            companyType,
            businessType,
            country,
            jobRole,
            experienceLevel,
            mode,
            status,
            featured,
            page = 1,
            limit = 10
        } = req.query;

        const pageNumber = Math.max(1, Number(page) || 1);

        const limitNumber = Math.min(
            50,
            Math.max(1, Number(limit) || 10)
        );

        const filter = {};

        if (req.user.role !== "admin") {
            filter.publicationStatus = "Published";
        }

        // Opportunity filters
        if (category) filter.category = category;
        if (companyType) filter.companyType = companyType;
        if (businessType) filter.businessType = businessType;
        if (country) filter.country = country;

        if (jobRole) {
            filter.jobRole = {
                $regex: jobRole,
                $options: "i"
            };
        }

        if (experienceLevel) {
            filter.experienceLevel = experienceLevel;
        }

        if (mode) filter.mode = mode;
        if (status) filter.status = status;

        if (featured === "true") filter.featured = true;
        if (featured === "false") filter.featured = false;

        // Search across title, company, description and role
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                { title: { $regex: escapedSearch, $options: "i" } },
                { organization: { $regex: escapedSearch, $options: "i" } },
                { description: { $regex: escapedSearch, $options: "i" } },
                { jobRole: { $regex: escapedSearch, $options: "i" } },
                { skills: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        const total = await Opportunity.countDocuments(filter);

        const opportunities = await Opportunity.find(filter)
            .populate("createdBy", "name college")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber);

        return res.status(200).json({
            success: true,
            total,
            page: pageNumber,
            totalPages: Math.ceil(total / limitNumber),
            opportunities
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET SINGLE OPPORTUNITY
const getOpportunityById = async (req, res) => {
    try {
        const filter = {
            _id: req.params.id
        };

        if (req.user.role !== "admin") {
            filter.publicationStatus = "Published";
        }

        const opportunity = await Opportunity.findOne(filter)
            .populate("createdBy", "name college");

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: "Opportunity not found"
            });
        }

        return res.status(200).json({
            success: true,
            opportunity
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE OPPORTUNITY
const updateOpportunity = async (req, res) => {
    try {
        const opportunity = await Opportunity.findById(req.params.id);

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: "Opportunity not found"
            });
        }

        // Organizers can update their own opportunities.
        // Admins can update any opportunity.
        if (
            req.user.role !== "admin" &&
            !isOwner(opportunity, req.user)
        ) {
            return res.status(403).json({
                success: false,
                message: "You can update only your own opportunities"
            });
        }

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (
            req.user.role === "admin" &&
            req.body.featured !== undefined
        ) {
            updates.featured = req.body.featured;
        }

        if (
            updates.skills !== undefined &&
            !Array.isArray(updates.skills)
        ) {
            return res.status(400).json({
                success: false,
                message: "Skills must be an array"
            });
        }

        Object.assign(opportunity, updates);

        await opportunity.save();

        return res.status(200).json({
            success: true,
            message: "Opportunity updated successfully",
            opportunity
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE OPPORTUNITY
const deleteOpportunity = async (req, res) => {
    try {
        const opportunity = await Opportunity.findById(req.params.id);

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: "Opportunity not found"
            });
        }

        // Organizers can delete their own opportunities.
        // Admins can delete any opportunity.
        if (
            req.user.role !== "admin" &&
            !isOwner(opportunity, req.user)
        ) {
            return res.status(403).json({
                success: false,
                message: "You can delete only your own opportunities"
            });
        }

        await opportunity.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Opportunity deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createOpportunity,
    getOpportunities,
    getOpportunityById,
    updateOpportunity,
    deleteOpportunity
};
