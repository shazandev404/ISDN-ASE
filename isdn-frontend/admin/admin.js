(async function start() {
    try {
        const { me, role } = await guardPortal("admin");
        console.log("Admin: Access granted.");
        // boot admin logic
    } catch (e) {
        console.error("Admin routing error:", e);
    }
})();
