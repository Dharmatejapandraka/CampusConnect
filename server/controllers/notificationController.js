
const Notification = require("../models/Notification");

// GET /api/notifications
// Get notifications belonging to the logged-in user.
const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id
        })
            .populate("sender", "name profileImage")
            .populate("project", "title projectStage")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            total: notifications.length,
            unreadCount,
            notifications
        });
    } catch (error) {
        console.error("Get notifications error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });
    }
};

// PUT /api/notifications/:id/read
// Mark one notification as read.
const markNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            recipient: req.user._id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        notification.isRead = true;
        await notification.save();

        res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });
    } catch (error) {
        console.error("Mark notification read error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
};

// PUT /api/notifications/read-all
// Mark all notifications belonging to the user as read.
const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read."
        });
    } catch (error) {
        console.error("Mark all notifications read error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
};


// DELETE ONE NOTIFICATION
const deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            recipient: req.user._id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully."
        });
    } catch (error) {
        console.error("Delete notification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete notification."
        });
    }
};

// DELETE ALL NOTIFICATIONS
const deleteAllNotifications = async (req, res) => {
    try {
        await Notification.deleteMany({
            recipient: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "All notifications cleared."
        });
    } catch (error) {
        console.error("Clear all notifications error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to clear notifications."
        });
    }
};


module.exports = {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    deleteAllNotifications
};