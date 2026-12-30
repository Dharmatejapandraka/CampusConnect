const express = require("express");
const dotenv = require("dotenv");

dotenv.config();

const mongoose = require("mongoose");
const { createCors } = require("./config/cors");
const connectDB = require("./config/db");

const {
    startReminderScheduler
} = require("./services/reminderScheduler");

const app = express();

// CORS configuration
app.use(createCors());

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        success: connected,
        message: "Welcome to CampusConnect API",
        status: "Server is running",
        database: connected
            ? "Connected"
            : "Not connected"
    });
});

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));

app.use(
    "/api/resources",
    require("./routes/resourceRoutes")
);

app.use(
    "/api/opportunities",
    require("./routes/opportunityRoutes")
);

app.use(
    "/api/applications",
    require("./routes/applicationRoutes")
);

app.use(
    "/api/dashboard",
    require("./routes/dashboardRoutes")
);

app.use(
    "/api/projects",
    require("./routes/projectRoutes")
);

app.use(
    "/api/notifications",
    require("./routes/notificationRoutes")
);

app.use(
    "/api/study-plans",
    require("./routes/studyPlanRoutes")
);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// CORS error handler
app.use((error, req, res, next) => {
    if (error.code !== "CORS_ORIGIN_DENIED") {
        return next(error);
    }

    console.warn("CORS rejected origin:", req.get("Origin"));

    return res.status(403).json({
        success: false,
        message: error.message
    });
});

// Start application
const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        await connectDB();

        startReminderScheduler();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, "0.0.0.0", () => {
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

if (require.main === module) {
    startServer();
}

module.exports = app;