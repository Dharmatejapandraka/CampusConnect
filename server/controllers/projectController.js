
const mongoose = require("mongoose");
const Project = require("../models/Project");
const Notification = require("../models/Notification");

const PROJECT_STAGES = ["Idea", "In Progress", "Completed"];

const isValidId = (id) => mongoose.isValidObjectId(id);

const getId = (value) => {
    if (!value) return null;
    return String(value._id || value);
};

const isOwner = (project, userId) =>
    getId(project.owner) === getId(userId);

const isMember = (project, userId) =>
    project.members.some(
        (member) => getId(member.user) === getId(userId)
    );

const canViewProject = (project, user) => {
    if (project.visibility === "Global") return true;

    return (
        project.visibility === "College" &&
        (project.college || "").trim().toLowerCase() ===
            (user.college || "").trim().toLowerCase()
    );
};

const getProjectStage = (project) =>
    PROJECT_STAGES.includes(project.projectStage)
        ? project.projectStage
        : "In Progress";

const isCollaborationEnabled = (project) => {
    if (typeof project.isLookingForCollaborators === "boolean") {
        return project.isLookingForCollaborators;
    }
    return project.status === "Open";
};

const getUserName = (user) =>
    user?.name || user?.fullName || "A student";

// CREATE PROJECT
const createProject = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            techStack,
            requiredSkills,
            lookingFor,
            maxTeamSize,
            visibility,
            deadline,
            githubLink,
            demoLink,
            projectStage = "In Progress",
            isLookingForCollaborators
        } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Project title and description are required."
            });
        }

        if (!req.user.college) {
            return res.status(400).json({
                success: false,
                message: "Please complete your college profile first."
            });
        }

        if (!PROJECT_STAGES.includes(projectStage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project stage."
            });
        }

        if (
            isLookingForCollaborators !== undefined &&
            typeof isLookingForCollaborators !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Collaboration setting must be true or false."
            });
        }

        const collaborationEnabled =
            isLookingForCollaborators !== undefined
                ? isLookingForCollaborators
                : projectStage !== "Completed";

        const teamSize = Number(maxTeamSize ?? 4);

        if (
            !Number.isInteger(teamSize) ||
            teamSize < 1 ||
            teamSize > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Team size must be between 1 and 20."
            });
        }

        const allowedCategories = [
            "Web Development",
            "App Development",
            "AI / Machine Learning",
            "Data Science",
            "Cybersecurity",
            "IoT",
            "Cloud Computing",
            "Other"
        ];

        const selectedCategory = category || "Other";

        if (!allowedCategories.includes(selectedCategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project category."
            });
        }

        const selectedVisibility = visibility || "College";

        if (!["College", "Global"].includes(selectedVisibility)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project visibility."
            });
        }

        let projectDeadline = null;

        if (deadline) {
            projectDeadline = new Date(deadline);

            if (Number.isNaN(projectDeadline.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project deadline."
                });
            }
        }

        const project = await Project.create({
            title: title.trim(),
            description: description.trim(),
            category: selectedCategory,
            techStack: Array.isArray(techStack) ? techStack : [],
            requiredSkills: Array.isArray(requiredSkills)
                ? requiredSkills
                : [],
            lookingFor: Array.isArray(lookingFor) ? lookingFor : [],
            college: req.user.college,
            owner: req.user._id,
            members: [
                {
                    user: req.user._id,
                    teamRole: "Owner"
                }
            ],
            maxTeamSize: teamSize,
            projectStage,
            isLookingForCollaborators: collaborationEnabled,
            visibility: selectedVisibility,
            deadline: projectDeadline,
            githubLink: githubLink || "",
            demoLink: demoLink || ""
        });

        const populatedProject = await Project.findById(project._id)
            .populate("owner", "name email profileImage branch skills")
            .populate("members.user", "name email profileImage branch skills");

        return res.status(201).json({
            success: true,
            message: "Project created successfully.",
            project: populatedProject
        });
    } catch (error) {
        console.error("Create Project Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create project."
        });
    }
};

// GET ALL ACCESSIBLE PROJECTS
const getProjects = async (req, res) => {
    try {
        const {
            search = "",
            category,
            status,
            visibility,
            projectStage,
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
            visibility: "College",
            college: {
                $regex: `^${escapedCollege}$`,
                $options: "i"
            }
        };

        const query = {
            $or: [{ visibility: "Global" }, collegeFilter]
        };

        if (visibility === "Global") {
            query.$or = [{ visibility: "Global" }];
        } else if (visibility === "College") {
            query.$or = [collegeFilter];
        } else if (visibility && visibility !== "all") {
            return res.status(400).json({
                success: false,
                message: "Invalid visibility filter."
            });
        }

        if (typeof search === "string" && search.trim()) {
            query.$text = { $search: search.trim() };
        }

        if (category) query.category = category;
        if (status) query.status = status;

        if (projectStage) {
            if (!PROJECT_STAGES.includes(projectStage)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project stage filter."
                });
            }
            query.projectStage = projectStage;
        }

        const [projects, total] = await Promise.all([
            Project.find(query)
                .populate("owner", "name email profileImage branch skills")
                .populate("members.user", "name profileImage branch")
                .sort({ createdAt: -1 })
                .skip((pageNumber - 1) * pageSize)
                .limit(pageSize)
                .lean(),
            Project.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            total,
            page: pageNumber,
            totalPages: Math.ceil(total / pageSize),
            projects: projects.map((project) => ({
                ...project,
                projectStage: getProjectStage(project),
                isLookingForCollaborators:
                    isCollaborationEnabled(project),
                memberCount: (project.members || []).length,
                isOwner: getId(project.owner) === getId(req.user._id),
                isMember: (project.members || []).some(
                    (member) => getId(member.user) === getId(req.user._id)
                ),
                hasRequested: (project.joinRequests || []).some(
                    (request) =>
                        getId(request.user) === getId(req.user._id) &&
                        request.status === "Pending"
                )
            }))
        });
    } catch (error) {
        console.error("Get Projects Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch projects."
        });
    }
};

// GET SINGLE PROJECT
const getProjectById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findById(id)
            .populate(
                "owner",
                "name email profileImage branch skills college"
            )
            .populate(
                "members.user",
                "name email profileImage branch skills"
            )
            .populate(
                "joinRequests.user",
                "name email profileImage branch skills"
            );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (!canViewProject(project, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot access this project."
            });
        }

        const result = project.toObject();

        result.projectStage = getProjectStage(project);
        result.isLookingForCollaborators =
            isCollaborationEnabled(project);
        result.isOwner = isOwner(project, req.user._id);
        result.isMember = isMember(project, req.user._id);
        result.hasRequested = project.joinRequests.some(
            (request) =>
                getId(request.user) === getId(req.user._id) &&
                request.status === "Pending"
        );

        if (!result.isOwner) {
            result.joinRequests = [];
        }

        return res.status(200).json({
            success: true,
            project: result
        });
    } catch (error) {
        console.error("Get Project Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch project."
        });
    }
};

// UPDATE OWN PROJECT
const updateProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (!isOwner(project, req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the project owner can update this project."
            });
        }

        if (
            req.body.projectStage !== undefined &&
            !PROJECT_STAGES.includes(req.body.projectStage)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid project stage."
            });
        }

        if (
            req.body.isLookingForCollaborators !== undefined &&
            typeof req.body.isLookingForCollaborators !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Collaboration setting must be true or false."
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "techStack",
            "requiredSkills",
            "lookingFor",
            "maxTeamSize",
            "status",
            "projectStage",
            "isLookingForCollaborators",
            "visibility",
            "deadline",
            "githubLink",
            "demoLink"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                project[field] = req.body[field];
            }
        }

        if (
            typeof project.title !== "string" ||
            !project.title.trim() ||
            typeof project.description !== "string" ||
            !project.description.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Project title and description are required."
            });
        }

        const teamSize = Number(project.maxTeamSize);

        if (
            !Number.isInteger(teamSize) ||
            teamSize < project.members.length ||
            teamSize < 1 ||
            teamSize > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Team size cannot be smaller than the current team and must be between 1 and 20."
            });
        }

        await project.save();

        return res.status(200).json({
            success: true,
            message: "Project updated successfully.",
            project
        });
    } catch (error) {
        console.error("Update Project Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update project."
        });
    }
};

// DELETE OWN PROJECT
const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (!isOwner(project, req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the project owner can delete this project."
            });
        }

        await Notification.deleteMany({ project: project._id });
        await project.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Project deleted successfully."
        });
    } catch (error) {
        console.error("Delete Project Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to delete project."
        });
    }
};

// REQUEST TO JOIN PROJECT
const requestToJoin = async (req, res) => {
    try {
        const { id } = req.params;
        const message = req.body.message ?? "";

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        if (typeof message !== "string" || message.length > 500) {
            return res.status(400).json({
                success: false,
                message: "Join request message must be text and cannot exceed 500 characters."
            });
        }

        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (!canViewProject(project, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot access this project."
            });
        }

        if (
            isOwner(project, req.user._id) ||
            isMember(project, req.user._id)
        ) {
            return res.status(400).json({
                success: false,
                message: "You are already part of this project."
            });
        }

        if (
            project.status === "Cancelled" ||
            !isCollaborationEnabled(project)
        ) {
            return res.status(400).json({
                success: false,
                message: "This project is not accepting collaborators."
            });
        }

        if (project.members.length >= project.maxTeamSize) {
            return res.status(400).json({
                success: false,
                message: "This project team is already full."
            });
        }

        const existingRequest = project.joinRequests.find(
            (request) => getId(request.user) === getId(req.user._id)
        );

        if (existingRequest?.status === "Pending") {
            return res.status(400).json({
                success: false,
                message: "You already have a pending join request."
            });
        }

        if (existingRequest) {
            existingRequest.message = message.trim();
            existingRequest.status = "Pending";
            existingRequest.requestedAt = new Date();
        } else {
            project.joinRequests.push({
                user: req.user._id,
                message: message.trim()
            });
        }

        await project.save();

        await Notification.create({
            recipient: project.owner,
            sender: req.user._id,
            type: "PROJECT_JOIN_REQUEST",
            project: project._id,
            title: "New project join request",
            message: `${getUserName(req.user)} requested to join "${project.title}".`
        });

        return res.status(200).json({
            success: true,
            message: "Join request sent successfully."
        });
    } catch (error) {
        console.error("Join Request Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to send join request."
        });
    }
};

// ACCEPT OR REJECT JOIN REQUEST
const manageJoinRequest = async (req, res) => {
    try {
        const { id, requestId } = req.params;
        const { action } = req.body;

        if (!isValidId(id) || !isValidId(requestId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project or request ID."
            });
        }

        if (!["accept", "reject"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Action must be accept or reject."
            });
        }

        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (!isOwner(project, req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "Only the project owner can manage join requests."
            });
        }

        const joinRequest = project.joinRequests.id(requestId);

        if (!joinRequest || joinRequest.status !== "Pending") {
            return res.status(404).json({
                success: false,
                message: "Pending join request not found."
            });
        }

        if (action === "accept") {
            if (
                project.status === "Cancelled" ||
                !isCollaborationEnabled(project)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "This project is not accepting collaborators."
                });
            }

            if (project.members.length >= project.maxTeamSize) {
                return res.status(400).json({
                    success: false,
                    message: "Your project team is already full."
                });
            }

            if (!isMember(project, joinRequest.user)) {
                project.members.push({
                    user: joinRequest.user,
                    teamRole: "Member"
                });
            }

            joinRequest.status = "Accepted";
        } else {
            joinRequest.status = "Rejected";
        }

        await project.save();

        await Notification.create({
            recipient: joinRequest.user,
            sender: req.user._id,
            type:
                action === "accept"
                    ? "PROJECT_JOIN_ACCEPTED"
                    : "PROJECT_JOIN_REJECTED",
            project: project._id,
            title:
                action === "accept"
                    ? "Your join request was accepted"
                    : "Your join request was rejected",
            message:
                action === "accept"
                    ? `You have been accepted into "${project.title}".`
                    : `Your request to join "${project.title}" was rejected.`
        });

        return res.status(200).json({
            success: true,
            message:
                action === "accept"
                    ? "Member added to your project."
                    : "Join request rejected."
        });
    } catch (error) {
        console.error("Manage Join Request Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to manage join request."
        });
    }
};

// LEAVE PROJECT - REASON REQUIRED
const leaveProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        if (
            typeof reason !== "string" ||
            !reason.trim() ||
            reason.trim().length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a reason for leaving (maximum 500 characters)."
            });
        }

        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        if (isOwner(project, req.user._id)) {
            return res.status(400).json({
                success: false,
                message: "The project owner cannot leave. Transfer ownership or delete the project."
            });
        }

        if (!isMember(project, req.user._id)) {
            return res.status(400).json({
                success: false,
                message: "You are not a member of this project."
            });
        }

        project.members = project.members.filter(
            (member) => getId(member.user) !== getId(req.user._id)
        );

        await project.save();

        await Notification.create({
            recipient: project.owner,
            sender: req.user._id,
            type: "PROJECT_MEMBER_LEFT",
            project: project._id,
            title: "A team member left your project",
            message: `${getUserName(req.user)} left "${project.title}".`,
            reason: reason.trim()
        });

        return res.status(200).json({
            success: true,
            message: "You left the project successfully."
        });
    } catch (error) {
        console.error("Leave Project Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to leave project."
        });
    }
};

module.exports = {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
    requestToJoin,
    manageJoinRequest,
    leaveProject
};
