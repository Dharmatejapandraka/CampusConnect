
const Application = require("../models/Application");
const Opportunity = require("../models/Opportunity");

// GET STUDENT DASHBOARD ANALYTICS
const getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user._id;
    const currentDate = new Date();

    // Count applications by status
    const applicationStats = await Application.aggregate([
      {
        $match: {
          applicant: studentId
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Initialize application statistics
    const applications = {
      total: 0,
      pending: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0
    };

    // Populate actual database counts
    applicationStats.forEach((item) => {
      applications.total += item.count;

      const status = item._id.toLowerCase();

      if (Object.prototype.hasOwnProperty.call(applications, status)) {
        applications[status] = item.count;
      }
    });

    // Count active opportunities
    const activeOpportunities = await Opportunity.countDocuments({
      status: "Active",
      deadline: { $gte: currentDate }
    });

    // Count opportunities by category
    const opportunityCategories = await Opportunity.aggregate([
      {
        $match: {
          status: "Active",
          deadline: { $gte: currentDate }
        }
      },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent student applications
    const recentApplications = await Application.find({
      applicant: studentId
    })
      .populate(
        "opportunity",
        "title organization category mode status deadline"
      )
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return res.status(200).json({
      success: true,
      message: "Student dashboard analytics fetched successfully",

      analytics: {
        applications,
        activeOpportunities,
        opportunityCategories,
        recentApplications
      }
    });

  } catch (error) {
    console.error("Student Dashboard Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard analytics"
    });
  }
};

module.exports = {
  getStudentDashboard
};
