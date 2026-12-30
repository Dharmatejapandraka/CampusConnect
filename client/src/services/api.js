import axios from "axios";

import {
    resolveApiBaseUrl
} from "./apiConfig.js";

// Central API URL configuration
export const API_BASE_URL = resolveApiBaseUrl(
    import.meta.env.VITE_API_URL,
    {
        production: import.meta.env.PROD
    }
);

// Create Axios instance
const api = axios.create({
    baseURL: API_BASE_URL
});

// Attach JWT token to protected requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem(
        "campusconnect_token"
    );

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;