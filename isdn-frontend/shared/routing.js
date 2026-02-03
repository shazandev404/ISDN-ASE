function normRole(r) {
    return String(r || "").trim().toUpperCase().replace(/\s+/g, "_");
}

function extractRole(meData) {
    const r =
        meData?.role ??
        meData?.user?.role ??
        meData?.role_name ??
        meData?.roleName ??
        meData?.role?.name ??
        meData?.role?.code ??
        "";

    return String(r).trim().toUpperCase().replace(/\s+/g, "_");
}

function portalForRole(role) {
    if (role === "ADMIN") return "admin";
    if (role === "CUSTOMER") return "customer";

    // staff-like roles (based on your DB)
    if (["RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "STAFF"].includes(role)) return "staff";

    return null;
}

function gotoPortal(portal) {
    if (portal === "customer") location.href = "./customer/";
    else if (portal === "staff") location.href = "./staff/";
    else if (portal === "admin") location.href = "./admin/";
    else location.href = "./index.html";
}

/**
 * Auto-route user if token exists.
 * If token invalid, clear it and stay on login.
 */
async function autoRouteIfLoggedIn() {
    if (!getToken()) return;
    try {
        const me = await apiFetch("/me");
        const role = extractRole(me.data);
        const portal = portalForRole(role);
        if (!portal) {
            clearToken();
            return;
        }
        gotoPortal(portal);
    } catch (e) {
        clearToken();
    }
}

/**
 * Enforce that current portal matches token role.
 * If mismatch, redirect to correct portal.
 */
async function requirePortal(expectedPortal) {
    if (!getToken()) {
        location.href = "../index.html";
        throw new Error("NO_TOKEN");
    }
    try {
        const me = await apiFetch("/me");
        const role = extractRole(me.data);
        const portal = portalForRole(role);

        if (!portal) {
            clearToken();
            location.href = "../index.html";
            throw new Error("UNKNOWN_ROLE");
        }

        if (portal !== expectedPortal) {
            location.href = `../${portal}/`;
            throw new Error("WRONG_PORTAL");
        }

        return { me: me.data, role };
    } catch (e) {
        clearToken();
        location.href = "../index.html";
        throw e;
    }
}
