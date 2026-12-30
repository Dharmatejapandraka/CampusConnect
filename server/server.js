
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");
const { startReminderScheduler } = require("./services/reminderScheduler");

dotenv.config();

const app = express();

// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    process.env.CLIENT_URL
].filter(Boolean);

// Middleware
app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests without an Origin header (health checks, etc.)
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to CampusConnect API",
        status: "Server is running",
        database: "Connected"
    });
});

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/resources", require("./routes/resourceRoutes"));
app.use("/api/opportunities", require("./routes/opportunityRoutes"));
app.use("/api/applications", require("./routes/applicationRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/projects", require("./routes/projectRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/study-plans", require("./routes/studyPlanRoutes"));

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Start application
const startServer = async () => {
    try {
        await connectDB();
        startReminderScheduler();

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log("----------------------------------");
            console.log("CampusConnect Backend Started");
            console.log(`Server listening on port ${PORT}`);
            console.log("MongoDB: Connected");
            console.log("Authentication API: Ready");
            console.log("Resources API: Ready");
            console.log("Opportunities API: Ready");
            console.log("----------------------------------");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
