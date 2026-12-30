export function resolveApiBaseUrl(
    value,
    { production = false } = {}
) {
    const configured = value?.trim();

    // Local development fallback
    if (!configured) {
        if (production) {
            throw new Error(
                "VITE_API_URL is missing. Set your Render backend URL in Vercel."
            );
        }

        return "http://localhost:5000/api";
    }

    let url;

    try {
        url = new URL(configured);
    } catch {
        throw new Error(
            "VITE_API_URL must be a valid HTTP or HTTPS URL."
        );
    }

    // Validate URL
    if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
    ) {
        throw new Error(
            "VITE_API_URL must be a plain HTTP or HTTPS backend URL."
        );
    }

    // Prevent localhost in production
    if (
        production &&
        (
            url.protocol !== "https:" ||
            /^(localhost|127(?:\.\d+){3}|\[::1\]|0\.0\.0\.0)$/i.test(
                url.hostname
            )
        )
    ) {
        throw new Error(
            "Production VITE_API_URL must use the public HTTPS Render backend."
        );
    }

    // Remove trailing slashes
    const pathname = url.pathname.replace(/\/+$/, "");

    if (pathname !== "" && pathname !== "/api") {
        throw new Error(
            "VITE_API_URL must end in /api or be the backend origin."
        );
    }

    return `${url.origin}/api`;
}