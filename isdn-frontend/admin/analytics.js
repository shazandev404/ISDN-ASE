(function () {
    const msg = document.getElementById("msg");
    const daysSel = document.getElementById("days");
    const btnRefresh = document.getElementById("btnRefresh");
    const btnLogout = document.getElementById("btnLogout");

    const kpiOrders = document.getElementById("kpiOrders");
    const kpiOrderValue = document.getElementById("kpiOrderValue");
    const kpiPaid = document.getElementById("kpiPaid");
    const kpiRevenue = document.getElementById("kpiRevenue");

    const chartOrders = document.getElementById("chartOrders");
    const chartRevenue = document.getElementById("chartRevenue");

    const deliveryBody = document.getElementById("deliveryBody");
    const deliverySummary = document.getElementById("deliverySummary");

    const invByRdc = document.getElementById("invByRdc");
    const invTop = document.getElementById("invTop");

    const expOrders = document.getElementById("expOrders");
    const expRevenue = document.getElementById("expRevenue");
    const expDelivery = document.getElementById("expDelivery");
    const expInv = document.getElementById("expInv");

    let cacheOrders = [];
    let cacheRevenue = [];
    let cacheDelivery = [];
    let cacheInvRdc = [];
    let cacheInvTop = [];

    function setMsg(t, isErr = false) {
        msg.textContent = t || "";
        msg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function money(n) {
        const x = Number(n || 0);
        return x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function downloadCSV(filename, rows) {
        const esc = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
        const csv = rows.map(r => r.map(esc).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
    }

    // Simple SVG bar chart
    function renderBarChart(container, points, valueKey, labelKey) {
        const w = 900, h = 220, pad = 22;
        const vals = points.map(p => Number(p[valueKey] || 0));
        const max = Math.max(1, ...vals);

        const bars = points.map((p, i) => {
            const x = pad + (i * ((w - pad * 2) / Math.max(points.length, 1)));
            const bw = (w - pad * 2) / Math.max(points.length, 1) - 2;
            const bh = (Number(p[valueKey] || 0) / max) * (h - pad * 2);
            const y = h - pad - bh;
            return `<rect x="${x}" y="${y}" width="${Math.max(1, bw)}" height="${bh}" rx="3" ry="3"></rect>`;
        }).join("");

        const last = points[points.length - 1]?.[labelKey] || "";
        const title = `<text x="${pad}" y="16" font-size="12" opacity="0.75">Last: ${last}</text>`;

        container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${title}
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" opacity="0.25"></line>
        ${bars}
      </svg>
    `;
    }

    // ----------------------------------------------------
    // Using guardPortal from routing.js if available would be better,
    // but here I stick to the inline guard logic as requested
    // except I'll use getToken() and apiFetch() helpers.
    // ----------------------------------------------------
    async function guardAdminOrHo() {
        const token = getToken();
        if (!token) { location.href = "../index.html"; return false; }

        // We can also double check role from /me if we want strict security
        const me = await apiFetch("/me").catch(() => null);
        const role = me?.data?.user?.role;
        if (role !== "ADMIN" && role !== "HO_STAFF") {
            clearToken();
            location.href = "../index.html";
            return false;
        }
        return true;
    }

    async function loadAll() {
        const days = Number(daysSel.value || 30);

        try {
            setMsg("Loading analytics...");

            const [ov, sales, del, inv] = await Promise.all([
                apiFetch(`/analytics/overview?days=${days}`),
                apiFetch(`/analytics/sales?days=${days}`),
                apiFetch(`/analytics/deliveries?days=${days}`),
                apiFetch(`/analytics/inventory?low=20`)
            ]);

            // KPIs
            kpiOrders.textContent = String(ov.data.orders_last_n_days);
            kpiOrderValue.textContent = "LKR " + money(ov.data.order_value_last_n_days);
            kpiPaid.textContent = String(ov.data.paid_invoices_last_n_days);
            kpiRevenue.textContent = "LKR " + money(ov.data.revenue_last_n_days);

            // Charts
            cacheOrders = sales.data.orders || [];
            cacheRevenue = sales.data.revenue || [];
            renderBarChart(chartOrders, cacheOrders, "orders", "day");
            renderBarChart(chartRevenue, cacheRevenue, "revenue", "day");

            // Delivery
            cacheDelivery = del.data.status || [];
            const t = del.data.totals || {};
            const total = Number(t.total || 0);
            const delivered = Number(t.delivered || 0);
            const rate = total ? Math.round((delivered / total) * 100) : 0;
            deliverySummary.textContent = `Delivered rate: ${rate}% (Delivered ${delivered}/${total}, Delayed ${t.delayed || 0}, Failed ${t.failed || 0})`;

            deliveryBody.innerHTML = cacheDelivery
                .map(r => `<tr><td>${r.status}</td><td>${r.count}</td></tr>`).join("");

            // Inventory
            cacheInvRdc = inv.data.lowByRdc || [];
            cacheInvTop = inv.data.topLowItems || [];

            invByRdc.innerHTML = cacheInvRdc
                .map(r => `<tr><td>${r.rdc_code}</td><td>${r.low_items}</td></tr>`).join("");

            invTop.innerHTML = cacheInvTop
                .map(r => `<tr><td>${r.rdc_code}</td><td>${r.product_name}</td><td>${r.qty_available}</td></tr>`).join("");

            setMsg("");
        } catch (e) {
            setMsg(e.message || "Failed to load analytics", true);
        }
    }

    // Exports
    expOrders.addEventListener("click", () => {
        downloadCSV("orders_trend.csv", [["day", "orders", "order_value"], ...cacheOrders.map(x => [x.day, x.orders, x.order_value])]);
    });
    expRevenue.addEventListener("click", () => {
        downloadCSV("revenue_trend.csv", [["day", "paid_invoices", "revenue"], ...cacheRevenue.map(x => [x.day, x.paid_invoices, x.revenue])]);
    });
    expDelivery.addEventListener("click", () => {
        downloadCSV("delivery_status.csv", [["status", "count"], ...cacheDelivery.map(x => [x.status, x.count])]);
    });
    expInv.addEventListener("click", () => {
        const rows = [
            ["RDC", "low_items"],
            ...cacheInvRdc.map(x => [x.rdc_code, x.low_items]),
            [],
            ["RDC", "product", "qty_available"],
            ...cacheInvTop.map(x => [x.rdc_code, x.product_name, x.qty_available])
        ];
        downloadCSV("inventory_low_stock.csv", rows);
    });

    btnRefresh.addEventListener("click", loadAll);
    btnLogout.addEventListener("click", () => { clearToken(); location.href = "../index.html"; });

    (async function boot() {
        const ok = await guardAdminOrHo();
        if (!ok) return;
        await loadAll();
    })();
})();
