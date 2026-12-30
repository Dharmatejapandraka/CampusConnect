import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

import {
    resolveApiBaseUrl
} from "./src/services/apiConfig.js";

export default defineConfig(({ command, mode }) => {
    const env = loadEnv(
        mode,
        process.cwd(),
        "VITE_"
    );

    // Validate production API URL
    if (command === "build") {
        resolveApiBaseUrl(
            env.VITE_API_URL,
            {
                production: true
            }
        );
    }

    return {
        plugins: [
            react(),
            tailwindcss()
        ]
    };
});