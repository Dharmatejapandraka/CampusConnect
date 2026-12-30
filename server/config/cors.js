const cors = require("cors");

function createCors(env = process.env) {
    const allowedOrigins = new Set();

    // Local development
    if (env.NODE_ENV !== "production") {
        allowedOrigins.add("http://localhost:5173");
        allowedOrigins.add("http://127.0.0.1:5173");
    }

    // Production and preview frontend URLs
    const configured = [
        env.CLIENT_URL,
        env.CLIENT_URLS
    ].filter(Boolean);

    for (const entry of configured.join(",").split(",")) {
        const value = entry.trim();

        if (!value) continue;

        let url;

        try {
            url = new URL(value);
        } catch {
            throw new Error(
                "Invalid CLIENT_URL or CLIENT_URLS value."
            );
        }

        if (
            !["http:", "https:"].includes(url.protocol) ||
            url.username ||
            url.password ||
            url.search ||
            url.hash ||
            url.pathname !== "/" ||
            value.includes("*")
        ) {
            throw new Error(
                "CLIENT_URL must contain an exact frontend origin without a route or wildcard."
            );
        }

        allowedOrigins.add(url.origin);
    }

    if (
        env.NODE_ENV === "production" &&
        allowedOrigins.size === 0
    ) {
        console.warn(
            "No frontend origins configured. Set CLIENT_URL on Render."
        );
    }

    return cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.has(origin)) {
                return callback(null, true);
            }

            const error = new Error(
                "Frontend origin is not allowed by CORS"
            );

            error.status = 403;
            error.code = "CORS_ORIGIN_DENIED";

            return callback(error);
        },

        credentials: true
    });
}

module.exports = { createCors };