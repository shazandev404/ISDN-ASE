(async () => {
    try {
        const { me, role } = await requirePortal("staff");
        document.getElementById("whoName").textContent = me.name || "Staff User";
        document.getElementById("whoRole").textContent = role;
        showView("overview");
    } catch { }
})();
