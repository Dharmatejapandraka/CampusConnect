
const cron = require("node-cron");
const StudyPlan = require("../models/StudyPlan");
const User = require("../models/User");
const { sendExamReminder } = require("./emailService");

const TIME_ZONE = "Asia/Kolkata";
const REMINDER_MINUTES = 5;
const CHECK_WINDOW_MS = 2 * 60 * 1000;

// Convert the scheduled exam date and time into an actual instant.
// scheduledDate represents the calendar date selected by the student.
const getExamDateTime = (scheduledDate, startTime) => {
    if (!scheduledDate || !startTime) return null;

    const date = new Date(scheduledDate);

    if (Number.isNaN(date.getTime())) return null;

    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();

    const [hours, minutes] = startTime.split(":").map(Number);

    if (
        !Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 ||
        hours > 23 ||
        minutes < 0 ||
        minutes > 59
    ) {
        return null;
    }

    // India is UTC+05:30.
    return new Date(
        Date.UTC(year, month, day, hours, minutes) - (5.5 * 60 * 60 * 1000)
    );
};

const processExamReminders = async () => {
    const now = new Date();

    try {
        const plans = await StudyPlan.find({
            category: "Exam",
            status: "Pending",
            reminder: true,
            startTime: { $ne: "" },
            emailReminderSentAt: null,
            emailReminderClaimedAt: null
        }).lean();

        for (const plan of plans) {
            const examDateTime = getExamDateTime(
                plan.scheduledDate,
                plan.startTime
            );

            if (!examDateTime) continue;

            const reminderTime = new Date(
                examDateTime.getTime() -
                REMINDER_MINUTES * 60 * 1000
            );

            const difference = now.getTime() - reminderTime.getTime();

            // Process reminders that became due within the last two minutes.
            // This also tolerates a slightly delayed scheduler execution.
            if (difference < 0 || difference > CHECK_WINDOW_MS) {
                continue;
            }

            // Atomically claim this reminder to prevent duplicate sends.
            const claimedPlan = await StudyPlan.findOneAndUpdate(
                {
                    _id: plan._id,
                    status: "Pending",
                    reminder: true,
                    emailReminderSentAt: null,
                    emailReminderClaimedAt: null
                },
                {
                    $set: {
                        emailReminderClaimedAt: new Date()
                    }
                },
                { returnDocument: "after" }
            );

            if (!claimedPlan) continue;

            try {
                const user = await User.findById(plan.user)
                    .select("name email")
                    .lean();

                if (!user?.email) {
                    throw new Error("Student email address not found.");
                }

                await sendExamReminder(user, plan);

                await StudyPlan.updateOne(
                    { _id: plan._id },
                    {
                        $set: {
                            emailReminderSentAt: new Date()
                        },
                        $unset: {
                            emailReminderClaimedAt: 1
                        }
                    }
                );

                console.log(
                    `[Reminder] Email sent for "${plan.title}" to ${user.email}`
                );
            } catch (error) {
                // Release the claim so a later check can retry.
                await StudyPlan.updateOne(
                    { _id: plan._id },
                    {
                        $unset: {
                            emailReminderClaimedAt: 1
                        }
                    }
                );

                console.error(
                    `[Reminder] Failed for "${plan.title}":`,
                    error.message
                );
            }
        }
    } catch (error) {
        console.error("[Reminder Scheduler] Error:", error.message);
    }
};

const startReminderScheduler = () => {
    console.log(
        `[Reminder Scheduler] Started (${TIME_ZONE}), checking every minute.`
    );

    // Check once when the server starts.
    processExamReminders();

    // Check automatically every minute.
    cron.schedule("* * * * *", processExamReminders, {
        timezone: TIME_ZONE
    });
};

module.exports = {
    startReminderScheduler,
    processExamReminders
};
