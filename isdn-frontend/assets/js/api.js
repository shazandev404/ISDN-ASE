const API_BASE = "http://localhost:4000/api/v1";

function getToken() {
    return localStorage.getItem("isdn_token");
}

function setToken(token) {
    localStorage.setItem("isdn_token", token);
}

function clearToken() {
    localStorage.removeItem("isdn_token");
}

async function apiFetch(path, { method = "GET", body, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth) {
        const token = getToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        throw new Error(msg);
    }

    return data;
}
