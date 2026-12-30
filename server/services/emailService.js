
const nodemailer = require("nodemailer");

// Create Gmail SMTP transporter
const createTransporter = () => {
    const emailUser = process.env.EMAIL_USER;
    const emailPassword = process.env.EMAIL_APP_PASSWORD;

    if (!emailUser || !emailPassword) {
        throw new Error(
            "EMAIL_USER or EMAIL_APP_PASSWORD is missing in .env"
        );
    }

    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: emailUser,
            pass: emailPassword
        }
    });
};

// Send exam reminder email
const sendExamReminder = async (user, studyPlan) => {
    try {
        if (!user?.email) {
            throw new Error("Student email address is missing.");
        }

        const transporter = createTransporter();

        const examDate = new Date(studyPlan.scheduledDate);

        const formattedDate = examDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata"
        });

        const [hours, minutes] = studyPlan.startTime.split(":");

        const formattedTime = new Date(
            2000,
            0,
            1,
            Number(hours),
            Number(minutes)
        ).toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        });

        const mailOptions = {
            from: `"CampusConnect" <${process.env.EMAIL_USER}>`,
            to: user.email,
            subject: `Exam Reminder: ${studyPlan.title}`,

            text: `
Hello ${user.name},

This is a reminder from CampusConnect!

Your exam starts in 5 minutes.

Exam: ${studyPlan.title}
Subject: ${studyPlan.subject}
Date: ${formattedDate}
Time: ${formattedTime}

Please get ready for your examination.

All the best!

Regards,
CampusConnect Team
            `,

            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #334155;">
                    <h2 style="color: #4f46e5;">CampusConnect Exam Reminder</h2>

                    <p>Hello ${user.name},</p>

                    <p>Your exam starts in <strong>5 minutes!</strong></p>

                    <div style="background: #f1f5f9; padding: 16px; border-radius: 10px;">
                        <h3>${studyPlan.title}</h3>
                        <p><strong>Subject:</strong> ${studyPlan.subject}</p>
                        <p><strong>Date:</strong> ${formattedDate}</p>
                        <p><strong>Time:</strong> ${formattedTime}</p>
                    </div>

                    <p>All the best for your examination!</p>

                    <p>Regards,<br/><strong>CampusConnect Team</strong></p>
                </div>
            `
        };

        const result = await transporter.sendMail(mailOptions);

        console.log("Exam reminder email sent successfully:", result.messageId);

        return {
            success: true,
            messageId: result.messageId
        };

    } catch (error) {
        console.error("Exam reminder email error:", error.message);
        throw error;
    }
};

module.exports = {
    sendExamReminder
};
