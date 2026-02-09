const API_BASE = "http://localhost:4000/api/v1";

function getToken() {
    return localStorage.getItem("token");
}
function setToken(t) {
    localStorage.setItem("token", t);
}
function clearToken() {
    localStorage.removeItem("token");
}

async function apiFetch(path, options = {}) {
    const token = getToken();

    const headers = {
        ...(options.headers || {}),
    };

    if (!(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        body: (options.body && !(options.body instanceof FormData)) ? JSON.stringify(options.body) : options.body,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const msg = data?.error?.message || `Request failed (${res.status})`;
        throw new Error(msg);
    }

    return data;
}
