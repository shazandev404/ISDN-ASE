const API_BASE = "http://localhost:4000/api/v1";

async function apiFetch(path, options = {}) {
    const token = getToken();

    const headers = {
        ...(options.headers || {}),
        "Content-Type": "application/json",
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const msg =
            data?.error?.message ||
            (res.status === 401 ? "Missing or invalid token" : `Request failed (${res.status})`);
        throw new Error(msg);
    }

    return data;
}
