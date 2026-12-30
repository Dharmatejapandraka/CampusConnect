
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    deleteAllNotifications
} = require("../controllers/notificationController");

router.use(protect);

router.get("/", getNotifications);

router.put("/read-all", markAllNotificationsRead);

router.put("/:id/read", markNotificationRead);

// Delete all notifications
router.delete("/clear-all", deleteAllNotifications);

// Delete one notification
router.delete("/:id", deleteNotification);

module.exports = router;
