(function () {
    const msg = document.getElementById("msg");
    const btnRefresh = document.getElementById("btnRefresh");
    const btnLogout = document.getElementById("btnLogout");

    // Header controls
    const pageTitle = document.getElementById("pageTitle");
    const pageDesc = document.getElementById("pageDesc");
    const analyticsDays = document.getElementById("analyticsDays");

    // Dashboard Refs
    const viewDashboard = document.getElementById("view-dashboard");
    const kpiRevenue = document.getElementById("kpiRevenue");
    const kpiPaid = document.getElementById("kpiPaid");
    const kpiOrders = document.getElementById("kpiOrders");
    const kpiCustomers = document.getElementById("kpiCustomers");
    const alertsBox = document.getElementById("alertsBox");
    const usersBody = document.getElementById("usersBody");
    const usersMsg = document.getElementById("usersMsg");

    const btnExportInvoices = document.getElementById("btnExportInvoices");
    const btnExportDeliveries = document.getElementById("btnExportDeliveries");
    const staffBody = document.getElementById("staffBody");
    const deliveryBody = document.getElementById("deliveryBody");
    const invBody = document.getElementById("invBody");
    const delRecentBody = document.getElementById("delRecentBody");

    // User Management Refs
    const viewUsers = document.getElementById("view-users");
    const uName = document.getElementById("uName");
    const uEmail = document.getElementById("uEmail");
    const uPass = document.getElementById("uPass");
    const uRole = document.getElementById("uRole");
    const uRdc = document.getElementById("uRdc");
    const btnCreateUser = document.getElementById("btnCreateUser");
    const userCreateForm = document.getElementById("userCreateForm");

    // Analytics Refs
    const viewAnalytics = document.getElementById("view-analytics");
    const anaKpiOrders = document.getElementById("anaKpiOrders");
    const anaKpiOrderValue = document.getElementById("anaKpiOrderValue");
    const anaKpiPaid = document.getElementById("anaKpiPaid");
    const anaKpiRevenue = document.getElementById("anaKpiRevenue");
    const anaChartOrders = document.getElementById("anaChartOrders");
    const anaChartRevenue = document.getElementById("anaChartRevenue");
    const anaDeliverySummary = document.getElementById("anaDeliverySummary");
    const anaDeliveryBody = document.getElementById("anaDeliveryBody");
    const anaInvByRdc = document.getElementById("anaInvByRdc");
    const anaInvTop = document.getElementById("anaInvTop");

    const anaExpOrders = document.getElementById("anaExpOrders");
    const anaExpRevenue = document.getElementById("anaExpRevenue");
    const anaExpDelivery = document.getElementById("anaExpDelivery");
    const anaExpInv = document.getElementById("anaExpInv");

    // Deliveries View Refs
    const viewDeliveries = document.getElementById("view-deliveries");
    const subviewDeliveries = document.getElementById("subview-deliveries");
    const subviewProducts = document.getElementById("subview-products");
    const tabDeliveries = document.getElementById("tabDeliveries");
    const tabProducts = document.getElementById("tabProducts");
    const tabHint = document.getElementById("tabHint");

    const delMsg = document.getElementById("delMsg");
    const dStatus = document.getElementById("dStatus");
    const dRdc = document.getElementById("dRdc");
    const dSearch = document.getElementById("dSearch");
    const delBody = document.getElementById("delBody");
    const btnExportDel = document.getElementById("btnExportDel");

    // Product View Refs
    const prodMsg = document.getElementById("prodMsg");
    const pSku = document.getElementById("pSku");
    const pName = document.getElementById("pName");
    const pCategory = document.getElementById("pCategory");
    const pPrice = document.getElementById("pPrice");
    const pStatus = document.getElementById("pStatus");
    const pImg = document.getElementById("pImg");
    const btnCreateProduct = document.getElementById("btnCreateProduct");
    const btnLoadAll = document.getElementById("btnLoadAll");
    const btnLoadActive = document.getElementById("btnLoadActive");
    const prodBody = document.getElementById("prodBody");

    // Billing Refs - NEW
    const viewBilling = document.getElementById("view-billing");
    const tabBilInv = document.getElementById("tabBilInv");
    const tabBilPay = document.getElementById("tabBilPay");
    const bilTabHint = document.getElementById("bilTabHint");
    const viewBilInv = document.getElementById("viewBilInv");
    const viewBilPay = document.getElementById("viewBilPay");

    const bilIssued = document.getElementById("bilIssued");
    const bilPaid = document.getElementById("bilPaid");
    const bilOut = document.getElementById("bilOut");
    const bilRev = document.getElementById("bilRev");

    const invStatus = document.getElementById("invStatus");
    const invFrom = document.getElementById("invFrom");
    const invTo = document.getElementById("invTo");
    const bilInvMsg = document.getElementById("bilInvMsg");
    const bilInvBody = document.getElementById("bilInvBody");
    const expBilInv = document.getElementById("expBilInv");

    const bilDetailHint = document.getElementById("bilDetailHint");
    const bilDetailJson = document.getElementById("bilDetailJson");
    const bilDetailPays = document.getElementById("bilDetailPays");

    const payStatus = document.getElementById("payStatus");
    const payMethod = document.getElementById("payMethod");
    const payFrom = document.getElementById("payFrom");
    const bilPayMsg = document.getElementById("bilPayMsg");
    const bilPayBody = document.getElementById("bilPayBody");
    const expBilPay = document.getElementById("expBilPay");

    const navLinks = document.querySelectorAll(".nav");

    // Data State
    let dashboardData = null;
    let cachedRdcs = [];
    let anaCacheOrders = [];
    let anaCacheRevenue = [];
    let anaCacheDelivery = [];
    let anaCacheInvRdc = [];

    let anaCacheInvTop = [];

    // Deliveries State
    let categories = [];
    let products = [];
    let deliveries = [];
    let delRdcs = [];
    let currentShow = "active"; // active | all

    // Billing State
    let billingInvoices = [];
    let billingPayments = [];

    // --- Helpers ---
    function setMsg(t, isErr = false) {
        msg.textContent = t || "";
        msg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setDelMsg(t, isErr = false) {
        delMsg.textContent = t || "";
        delMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setProdMsg(t, isErr = false) {
        prodMsg.textContent = t || "";
        prodMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setBilInvMsg(t, isErr = false) {
        bilInvMsg.textContent = t || "";
        bilInvMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setBilPayMsg(t, isErr = false) {
        bilPayMsg.textContent = t || "";
        bilPayMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }

    function money(n) {
        const x = Number(n || 0);
        return x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function dt(v) {
        return v ? new Date(v).toLocaleString() : "-";
    }

    function td(text) { return `<td>${text ?? ""}</td>`; }

    function statusChip(s) {
        const t = String(s || "").toUpperCase();
        if (t === "DELIVERED") return `<span class="chip chip-green">${t}</span>`;
        if (t === "DELAYED") return `<span class="chip chip-amber">${t}</span>`;
        if (t === "FAILED") return `<span class="chip chip-red">${t}</span>`;
        return `<span class="chip">${t}</span>`;
    }

    function alertRow(label, value, severity) {
        const cls = severity === "red" ? "chip-red" : severity === "amber" ? "chip-amber" : "chip-green";
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.06)">
          <div>${label}</div>
          <div><span class="chip ${cls}">${value}</span></div>
        </div>`;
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
        const title = `<text x="${pad}" y="16" font-size="12" opacity="0.75" fill="currentColor">Last: ${last}</text>`;

        container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:220px;display:block;">
        ${title}
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" opacity="0.25" stroke="currentColor"></line>
        ${bars}
      </svg>
    `;
    }

    // --- Loading Functions ---

    async function loadDashboard() {
        try {
            setMsg("Loading dashboard...");
            const res = await apiFetch("/admin/dashboard");
            const d = res.data;
            dashboardData = d;

            kpiRevenue.textContent = "LKR " + money(d.revenue.total_revenue);
            kpiPaid.textContent = String(d.revenue.paid_invoices);
            kpiOrders.textContent = String(d.system.total_orders);
            kpiCustomers.textContent = String(d.system.customers);

            [kpiRevenue, kpiPaid, kpiOrders, kpiCustomers].forEach(el => {
                el.classList.remove("pulse");
                void el.offsetWidth;
                el.classList.add("pulse");
            });

            if (alertsBox && d.alerts) {
                const delayed = Number(d.alerts.delayed_deliveries || 0);
                const low = Number(d.alerts.low_stock_items || 0);
                alertsBox.innerHTML =
                    alertRow("Delayed Deliveries", delayed, delayed > 0 ? "amber" : "green") +
                    alertRow("Low Stock Items (≤ 20)", low, low > 0 ? "red" : "green");
            }

            staffBody.innerHTML = d.staffByRole.map(r => `<tr>${td(r.role)}${td(r.count)}</tr>`).join("");
            deliveryBody.innerHTML = d.deliveryByStatus
                .map(r => `<tr>${td(statusChip(r.status))}${td(r.count)}</tr>`)
                .join("");

            invBody.innerHTML = d.recentPaidInvoices.map(r => `
        <tr>
          ${td(r.invoice_no)}
          ${td("LKR " + money(r.total_amount))}
          ${td(r.status)}
          ${td(r.paid_at ? new Date(r.paid_at).toLocaleString() : "-")}
        </tr>
      `).join("");

            delRecentBody.innerHTML = d.recentDeliveries.map(r => `
        <tr>
          ${td(r.order_id?.slice(0, 8) + "…")}
          ${td(r.status)}
          ${td(r.scheduled_date ? new Date(r.scheduled_date).toLocaleDateString() : "-")}
          ${td(r.updated_at ? new Date(r.updated_at).toLocaleString() : "-")}
        </tr>
      `).join("");

            setMsg("");
        } catch (e) {
            setMsg(e.message || "Failed to load dashboard", true);
        }
    }

    // --- User Management ---
    function setUsersMsg(t, isErr = false) {
        usersMsg.textContent = t || "";
        usersMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }

    const ROLES = ["ADMIN", "HO_STAFF", "RDC_STAFF", "LOGISTICS_OFFICER", "CUSTOMER"];

    async function loadRdcsIntoSelect() {
        const res = await apiFetch("/rdcs");
        uRdc.innerHTML = `<option value="">RDC (optional)</option>` +
            res.data.map(r => `<option value="${r.id}">${r.code} - ${r.name}</option>`).join("");
    }

    function loadRoles() {
        uRole.innerHTML = ROLES.map(r => `<option value="${r}">${r}</option>`).join("");
        uRole.value = "RDC_STAFF";
    }

    function rdcLabel(rdcs, id) {
        const x = rdcs.find(r => r.id === id);
        return x ? `${x.code}` : (id ? id.slice(0, 8) + "…" : "-");
    }

    async function loadUsers(scope) {
        setUsersMsg("Loading " + scope + "...");
        const [uRes, rRes] = await Promise.all([
            apiFetch("/admin/users?scope=" + scope),
            apiFetch("/rdcs")
        ]);

        cachedRdcs = rRes.data || [];

        usersBody.innerHTML = (uRes.data || []).map(u => {
            // For customers, we might not want to show "Assign RDC" button, but sticking to simple scope logic
            const isStaff = scope === "staff";
            const assignBtn = isStaff ? `<button class="btn-mini" data-act="assign" data-id="${u.id}">Assign RDC</button>` : "";

            return `
            <tr>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>${rdcLabel(cachedRdcs, u.rdc_id)}</td>
                <td>${u.status}</td>
                <td>
                ${assignBtn}
                <button class="btn-mini btn-danger" data-act="reset" data-id="${u.id}">Reset PW</button>
                </td>
            </tr>
            `;
        }).join("");

        setUsersMsg("");
    }

    // --- Analytics ---
    async function loadAnalytics() {
        const days = Number(analyticsDays.value || 30);
        try {
            setMsg("Loading analytics...");

            const [ov, sales, del, inv] = await Promise.all([
                apiFetch(`/analytics/overview?days=${days}`),
                apiFetch(`/analytics/sales?days=${days}`),
                apiFetch(`/analytics/deliveries?days=${days}`),
                apiFetch(`/analytics/inventory?low=20`)
            ]);

            // KPIs
            anaKpiOrders.textContent = String(ov.data.orders_last_n_days);
            anaKpiOrderValue.textContent = "LKR " + money(ov.data.order_value_last_n_days);
            anaKpiPaid.textContent = String(ov.data.paid_invoices_last_n_days);
            anaKpiRevenue.textContent = "LKR " + money(ov.data.revenue_last_n_days);

            // Charts
            anaCacheOrders = sales.data.orders || [];
            anaCacheRevenue = sales.data.revenue || [];
            renderBarChart(anaChartOrders, anaCacheOrders, "orders", "day");
            renderBarChart(anaChartRevenue, anaCacheRevenue, "revenue", "day");

            // Delivery
            anaCacheDelivery = del.data.status || [];
            const t = del.data.totals || {};
            const total = Number(t.total || 0);
            const delivered = Number(t.delivered || 0);
            const rate = total ? Math.round((delivered / total) * 100) : 0;
            anaDeliverySummary.textContent = `Delivered rate: ${rate}% (Delivered ${delivered}/${total}, Delayed ${t.delayed || 0}, Failed ${t.failed || 0})`;

            anaDeliveryBody.innerHTML = anaCacheDelivery
                .map(r => `<tr><td>${r.status}</td><td>${r.count}</td></tr>`).join("");

            // Inventory
            anaCacheInvRdc = inv.data.lowByRdc || [];
            anaCacheInvTop = inv.data.topLowItems || [];

            anaInvByRdc.innerHTML = anaCacheInvRdc
                .map(r => `<tr><td>${r.rdc_code}</td><td>${r.low_items}</td></tr>`).join("");

            anaInvTop.innerHTML = anaCacheInvTop
                .map(r => `<tr><td>${r.rdc_code}</td><td>${r.product_name}</td><td>${r.qty_available}</td></tr>`).join("");

            setMsg("");
        } catch (e) {
            setMsg(e.message || "Failed to load analytics", true);
        }
    }

    // --- Deliveries & Products ---

    function showSubTab(which) {
        const isDeliveries = which === "deliveries";
        subviewDeliveries.classList.toggle("hidden", !isDeliveries);
        subviewProducts.classList.toggle("hidden", isDeliveries);
        tabHint.textContent = isDeliveries ? "Delivery Monitor" : "Products";
    }

    async function loadRdcsForDeliveries() {
        if (delRdcs.length) return; // cache
        const res = await apiFetch("/rdcs");
        delRdcs = res.data || [];
        dRdc.innerHTML = `<option value="">All RDCs</option>` +
            delRdcs.map(r => `<option value="${r.id}">${r.code} - ${r.name}</option>`).join("");
    }

    async function loadDeliveries() {
        const qs = new URLSearchParams();
        if (dStatus.value) qs.set("status", dStatus.value);
        if (dRdc.value) qs.set("rdcId", dRdc.value);
        if (dSearch.value.trim()) qs.set("q", dSearch.value.trim());
        qs.set("limit", "50");

        setDelMsg("Loading deliveries...");
        const res = await apiFetch(`/admin/deliveries?${qs.toString()}`);
        deliveries = res.data || [];
        renderDeliveries();
        setDelMsg("");
    }

    function renderDeliveries() {
        delBody.innerHTML = deliveries.map(d => `
      <tr>
        <td>${String(d.order_id).slice(0, 8)}…</td>
        <td>${statusChip(d.status)}</td>
        <td>${d.rdc_code || "-"} </td>
        <td>${d.scheduled_date ? new Date(d.scheduled_date).toLocaleDateString() : "-"}</td>
        <td>${d.updated_at ? new Date(d.updated_at).toLocaleString() : "-"}</td>
        <td style="display:flex; gap:8px;">
          <button class="btn-mini" data-act="set" data-id="${d.order_id}" data-st="OUT_FOR_DELIVERY">Out</button>
          <button class="btn-mini" data-act="set" data-id="${d.order_id}" data-st="DELIVERED">Done</button>
          <button class="btn-mini btn-danger" data-act="set" data-id="${d.order_id}" data-st="DELAYED">Delay</button>
        </td>
      </tr>
    `).join("");
    }

    async function loadCategories() {
        setProdMsg("Loading categories...");
        const res = await apiFetch("/categories");
        categories = res.data || [];
        pCategory.innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
        setProdMsg("");
    }

    async function loadProducts(show) {
        currentShow = show;
        setProdMsg("Loading products...");
        const res = await apiFetch(`/admin/products?show=${show}`);
        products = res.data || [];
        renderProducts();
        setProdMsg("");
    }

    function renderProducts() {
        prodBody.innerHTML = products.map(p => {
            return `
        <tr>
          <td><input data-k="sku" data-id="${p.id}" value="${p.sku ?? ""}" style="width:120px"/></td>
          <td><input data-k="name" data-id="${p.id}" value="${p.name ?? ""}" style="width:260px"/></td>
          <td>
            <select data-k="category_id" data-id="${p.id}">
              ${categories.map(c => `<option value="${c.id}" ${c.id === p.category_id ? "selected" : ""}>${c.name}</option>`).join("")}
            </select>
          </td>
          <td><input data-k="unit_price" data-id="${p.id}" value="${Number(p.unit_price).toFixed(2)}" style="width:120px"/></td>
          <td>
            <select data-k="status" data-id="${p.id}">
              <option value="ACTIVE" ${p.status === "ACTIVE" ? "selected" : ""}>ACTIVE</option>
              <option value="INACTIVE" ${p.status === "INACTIVE" ? "selected" : ""}>INACTIVE</option>
            </select>
          </td>
          <td style="display:flex; gap:8px;">
            <button class="btn-mini" data-act="save" data-id="${p.id}">Save</button>
            <button class="btn-mini btn-danger" data-act="disable" data-id="${p.id}">Disable</button>
          </td>
        </tr>
      `;
        }).join("");
    }

    // --- Billing Functions ---
    function showBilTab(which) {
        const inv = which === "inv";
        viewBilInv.classList.toggle("hidden", !inv);
        viewBilPay.classList.toggle("hidden", inv);
        bilTabHint.textContent = inv ? "Invoices" : "Payments";
    }

    async function loadBillingSummary() {
        // Only load if visible for performance? or just load it.
        const res = await apiFetch("/billing/summary?days=30");
        bilIssued.textContent = String(res.data.invoices_issued);
        bilPaid.textContent = String(res.data.invoices_paid);
        bilOut.textContent = String(res.data.invoices_outstanding);
        bilRev.textContent = "LKR " + money(res.data.revenue);
    }

    async function loadBillingInvoices() {
        try {
            const qs = new URLSearchParams();
            if (invStatus.value) qs.set("status", invStatus.value);
            if (invFrom.value.trim()) qs.set("from", invFrom.value.trim());
            if (invTo.value.trim()) qs.set("to", invTo.value.trim());
            qs.set("limit", "50");

            setBilInvMsg("Loading invoices...");
            const res = await apiFetch(`/billing/invoices?${qs.toString()}`);
            billingInvoices = res.data || [];

            bilInvBody.innerHTML = billingInvoices.map(x => `
            <tr>
              <td>${x.invoice_no}</td>
              <td>${String(x.order_id).slice(0, 8)}…</td>
              <td>${x.status}</td>
              <td>LKR ${money(x.total_amount)}</td>
              <td>${dt(x.issued_at)}</td>
              <td>${dt(x.paid_at)}</td>
              <td><button class="btn-mini" data-inv="${x.invoice_no}">View</button></td>
            </tr>
          `).join("");

            setBilInvMsg("");
        } catch (e) {
            setBilInvMsg(e.message || "Failed to load invoices", true);
        }
    }

    async function loadBillingPayments() {
        try {
            const qs = new URLSearchParams();
            if (payStatus.value) qs.set("status", payStatus.value);
            if (payMethod.value) qs.set("method", payMethod.value);
            if (payFrom.value.trim()) qs.set("from", payFrom.value.trim());
            qs.set("limit", "50");

            setBilPayMsg("Loading payments...");
            const res = await apiFetch(`/billing/payments?${qs.toString()}`);
            billingPayments = res.data || [];

            bilPayBody.innerHTML = billingPayments.map(p => `
            <tr>
              <td>${p.invoice_no}</td>
              <td>${p.method}</td>
              <td>${p.status}</td>
              <td>${money(p.amount)}</td>
              <td>${p.transaction_ref || "-"}</td>
              <td>${dt(p.initiated_at)}</td>
              <td>${dt(p.completed_at)}</td>
            </tr>
          `).join("");

            setBilPayMsg("");
        } catch (e) {
            setBilPayMsg(e.message || "Failed to load payments", true);
        }
    }


    // --- Event Listeners ---

    // Dashboard Refresh & Exports
    btnRefresh.addEventListener("click", () => {
        // Decide what to refresh based on visibility
        if (!viewDashboard.classList.contains("hidden")) return loadDashboard();
        if (!viewUsers.classList.contains("hidden")) return loadUsers();
        if (!viewAnalytics.classList.contains("hidden")) return loadAnalytics();
        if (!viewDeliveries.classList.contains("hidden")) {
            // refresh whichever subview is open
            if (!subviewProducts.classList.contains("hidden")) return loadProducts(currentShow);
            return loadDeliveries();
        }
        if (!viewBilling.classList.contains("hidden")) {
            loadBillingSummary();
            if (!viewBilInv.classList.contains("hidden")) loadBillingInvoices();
            if (!viewBilPay.classList.contains("hidden")) loadBillingPayments();
        }
    });

    // Also auto-refresh analytics when days changes
    analyticsDays.addEventListener("change", loadAnalytics);

    btnLogout.addEventListener("click", () => { clearToken(); location.href = "../index.html"; });

    btnExportInvoices?.addEventListener("click", () => {
        if (!dashboardData) return;
        const rows = [
            ["invoice_no", "amount", "status", "paid_at"],
            ...dashboardData.recentPaidInvoices.map(x => [x.invoice_no, x.total_amount, x.status, x.paid_at])
        ];
        downloadCSV("paid_invoices.csv", rows);
    });

    btnExportDeliveries?.addEventListener("click", () => {
        if (!dashboardData) return;
        const rows = [
            ["order_id", "status", "scheduled_date", "updated_at"],
            ...dashboardData.recentDeliveries.map(x => [x.order_id, x.status, x.scheduled_date, x.updated_at])
        ];
        downloadCSV("recent_deliveries.csv", rows);
    });

    // Analytics Exports
    anaExpOrders?.addEventListener("click", () => {
        downloadCSV("orders_trend.csv", [["day", "orders", "order_value"], ...anaCacheOrders.map(x => [x.day, x.orders, x.order_value])]);
    });
    anaExpRevenue?.addEventListener("click", () => {
        downloadCSV("revenue_trend.csv", [["day", "paid_invoices", "revenue"], ...anaCacheRevenue.map(x => [x.day, x.paid_invoices, x.revenue])]);
    });
    anaExpDelivery?.addEventListener("click", () => {
        downloadCSV("delivery_status.csv", [["status", "count"], ...anaCacheDelivery.map(x => [x.status, x.count])]);
    });
    anaExpInv?.addEventListener("click", () => {
        const rows = [
            ["RDC", "low_items"],
            ...anaCacheInvRdc.map(x => [x.rdc_code, x.low_items]),
            [],
            ["RDC", "product", "qty_available"],
            ...anaCacheInvTop.map(x => [x.rdc_code, x.product_name, x.qty_available])
        ];
        downloadCSV("inventory_low_stock.csv", rows);
    });

    // User Management Events
    btnCreateUser.addEventListener("click", async () => {
        try {
            setUsersMsg("Creating user...");
            const body = {
                name: uName.value.trim(),
                email: uEmail.value.trim(),
                password: uPass.value,
                role: uRole.value,
                rdcId: uRdc.value || null
            };
            const res = await apiFetch("/admin/users", { method: "POST", body });
            setUsersMsg(`Created: ${res.data.user.email}`);
            await loadUsers();
            uName.value = ""; uEmail.value = ""; uPass.value = "";
        } catch (e) {
            setUsersMsg(e.message || "Create failed", true);
        }
    });

    usersBody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        try {
            if (act === "assign") {
                const rdcId = prompt("Paste RDC ID (from RDC list) to assign:");
                if (!rdcId) return;
                await apiFetch(`/admin/users/${id}/rdc`, { method: "PATCH", body: { rdcId } });
                setUsersMsg("RDC assigned.");
                await loadUsers();
            }
            if (act === "reset") {
                const np = prompt("Enter new temporary password (min 8 chars):");
                if (!np) return;
                await apiFetch(`/admin/users/${id}/reset-password`, { method: "POST", body: { newPassword: np } });
                setUsersMsg("Password reset complete.");
            }
        } catch (e) {
            setUsersMsg(e.message || "Action failed", true);
        }
    });

    // Deliveries & Products Events
    tabDeliveries.addEventListener("click", async () => {
        showSubTab("deliveries");
        if (!delRdcs.length) await loadRdcsForDeliveries();
        await loadDeliveries();
    });
    tabProducts.addEventListener("click", async () => {
        showSubTab("products");
        if (!categories.length) await loadCategories();
        await loadProducts(currentShow);
    });

    [dStatus, dRdc].forEach(el => el.addEventListener("change", loadDeliveries));
    dSearch.addEventListener("input", () => {
        clearTimeout(window.__delTimer);
        window.__delTimer = setTimeout(loadDeliveries, 350);
    });

    delBody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button");
        if (!btn || btn.dataset.act !== "set") return;

        const orderId = btn.dataset.id;
        const st = btn.dataset.st;

        try {
            setDelMsg(`Updating to ${st}...`);
            await apiFetch(`/admin/deliveries/${orderId}/status`, {
                method: "PATCH",
                body: { status: st, notes: "Admin update" }
            });
            setDelMsg("Updated.");
            await loadDeliveries();
        } catch (err) {
            setDelMsg(err.message || "Update failed", true);
        }
    });

    btnExportDel.addEventListener("click", () => {
        const rows = [
            ["order_id", "status", "rdc_code", "scheduled_date", "updated_at"],
            ...deliveries.map(d => [d.order_id, d.status, d.rdc_code, d.scheduled_date, d.updated_at])
        ];
        downloadCSV("deliveries.csv", rows);
    });

    btnLoadAll.addEventListener("click", () => loadProducts("all"));
    btnLoadActive.addEventListener("click", () => loadProducts("active"));

    btnCreateProduct.addEventListener("click", async () => {
        try {
            const formData = new FormData();
            const skuVal = pSku.value.trim();
            if (skuVal) formData.append("sku", skuVal);

            formData.append("name", pName.value.trim());
            formData.append("categoryId", pCategory.value);
            formData.append("unitPrice", pPrice.value);
            formData.append("status", pStatus.value);

            if (pImg.files[0]) {
                formData.append("image", pImg.files[0]);
            }

            if (!pName.value.trim()) return setProdMsg("Product name is required", true);
            if (!Number.isFinite(Number(pPrice.value))) return setProdMsg("Unit price must be a number", true);

            setProdMsg("Creating product...");
            await apiFetch("/admin/products", { method: "POST", body: formData });
            setProdMsg("Product created.");
            pSku.value = ""; pName.value = ""; pPrice.value = ""; pImg.value = "";
            await loadProducts(currentShow);
        } catch (e) {
            setProdMsg(e.message || "Create failed", true);
        }
    });

    prodBody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;

        const id = btn.dataset.id;
        const act = btn.dataset.act;

        try {
            if (act === "disable") {
                setProdMsg("Disabling product...");
                await apiFetch(`/admin/products/${id}`, { method: "DELETE" });
                setProdMsg("Product disabled.");
                await loadProducts(currentShow);
                return;
            }
            if (act === "save") {
                const rowInputs = prodBody.querySelectorAll(`[data-id="${id}"]`);
                const patch = {};
                rowInputs.forEach(el => {
                    const k = el.dataset.k;
                    const v = el.value;
                    if (k === "category_id") patch.categoryId = v;
                    else if (k === "unit_price") patch.unitPrice = Number(v);
                    else if (k === "sku") patch.sku = v.trim() || null;
                    else if (k === "name") patch.name = v.trim() || null;
                    else if (k === "status") patch.status = v;
                });

                if (patch.unitPrice != null && !Number.isFinite(patch.unitPrice)) {
                    return setProdMsg("Unit price must be a number", true);
                }

                setProdMsg("Saving...");
                await apiFetch(`/admin/products/${id}`, { method: "PATCH", body: patch });
                setProdMsg("Saved.");
                await loadProducts(currentShow);
            }
        } catch (e) {
            setProdMsg(e.message || "Action failed", true);
        }
    });

    // Billing Events
    tabBilInv.addEventListener("click", async () => { showBilTab("inv"); await loadBillingInvoices(); });
    tabBilPay.addEventListener("click", async () => { showBilTab("pay"); await loadBillingPayments(); });

    bilInvBody.addEventListener("click", async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const invoiceNo = b.dataset.inv;
        if (!invoiceNo) return;

        try {
            bilDetailHint.textContent = `Loading ${invoiceNo}...`;
            const res = await apiFetch(`/billing/invoices/${encodeURIComponent(invoiceNo)}`);
            const inv = res.data.invoice;
            const pays = res.data.payments || [];

            bilDetailJson.textContent = JSON.stringify(inv, null, 2);
            bilDetailPays.innerHTML = pays.map(p => `
          <tr>
            <td>${p.method}</td>
            <td>${p.status}</td>
            <td>${money(p.amount)}</td>
            <td>${p.transaction_ref || "-"}</td>
            <td>${dt(p.initiated_at)}</td>
            <td>${dt(p.completed_at)}</td>
          </tr>
        `).join("");

            bilDetailHint.textContent = `Invoice: ${invoiceNo}`;
        } catch (err) {
            bilDetailHint.textContent = "Select an invoice";
            bilDetailJson.textContent = "";
            bilDetailPays.innerHTML = "";
            setBilInvMsg(err.message || "Failed to load invoice detail", true);
        }
    });

    [invStatus].forEach(el => el.addEventListener("change", loadBillingInvoices));
    [payStatus, payMethod].forEach(el => el.addEventListener("change", loadBillingPayments));

    expBilInv.addEventListener("click", () => {
        const rows = [
            ["invoice_no", "order_id", "status", "total_amount", "issued_at", "paid_at"],
            ...billingInvoices.map(i => [i.invoice_no, i.order_id, i.status, i.total_amount, i.issued_at, i.paid_at])
        ];
        downloadCSV("invoices.csv", rows);
    });

    expBilPay.addEventListener("click", () => {
        const rows = [
            ["invoice_no", "method", "status", "amount", "transaction_ref", "initiated_at", "completed_at", "failure_reason"],
            ...billingPayments.map(p => [p.invoice_no, p.method, p.status, p.amount, p.transaction_ref, p.initiated_at, p.completed_at, p.failure_reason])
        ];
        downloadCSV("payments.csv", rows);
    });

    // Nav Logic
    navLinks.forEach(link => {
        link.addEventListener("click", async (e) => {
            const view = link.dataset.view;
            if (!view) return; // Allow normal links if any remain

            e.preventDefault();
            navLinks.forEach(n => n.classList.remove("active"));
            link.classList.add("active");

            // Hide all views
            viewDashboard.classList.add("hidden");
            viewUsers.classList.add("hidden");
            viewAnalytics.classList.add("hidden");
            viewDeliveries.classList.add("hidden");
            analyticsDays.classList.add("hidden");
            viewBilling.classList.add("hidden");

            if (view === "dashboard") {
                viewDashboard.classList.remove("hidden");
                pageTitle.textContent = "Dashboard";
                pageDesc.textContent = "System overview and performance.";
                await loadDashboard();
            } else if (view === "users") {
                viewUsers.classList.remove("hidden");
                userCreateForm.classList.add("hidden"); // Hide create form for customers
                pageTitle.textContent = "Customers";
                pageDesc.textContent = "View registered customers.";
                await loadUsers("customers");
            } else if (view === "staff") {
                viewUsers.classList.remove("hidden");
                userCreateForm.classList.remove("hidden"); // Show create form for staff
                pageTitle.textContent = "Staff Management";
                pageDesc.textContent = "Manage staff, assign RDCs, and permissions.";
                await loadUsers("staff");
            } else if (view === "analytics") {
                viewAnalytics.classList.remove("hidden");
                analyticsDays.classList.remove("hidden");
                pageTitle.textContent = "Analytics";
                pageDesc.textContent = "Trends and performance (decision support).";
                await loadAnalytics();
            } else if (view === "deliveries") {
                viewDeliveries.classList.remove("hidden");
                pageTitle.textContent = "Deliveries & Products";
                pageDesc.textContent = "Monitor deliveries and manage product catalog.";

                // Load default sub-tab (deliveries)
                showSubTab("deliveries");
                if (!delRdcs.length) await loadRdcsForDeliveries();
                await loadDeliveries();
            } else if (view === "billing") {
                viewBilling.classList.remove("hidden");
                pageTitle.textContent = "Billing";
                pageDesc.textContent = "Invoices, payments and revenue monitoring.";

                showBilTab("inv");
                await loadBillingSummary();
                await loadBillingInvoices();
            } else {
                setMsg("This view is under construction.");
            }
        });
    });

    // Guard: only ADMIN can stay here
    (async function boot() {
        const token = getToken();
        if (!token) return location.href = "../index.html";

        const me = await apiFetch("/me").catch(() => null);
        const role = me?.data?.user?.role;
        if (role !== "ADMIN") { clearToken(); return location.href = "../index.html"; }

        // Initial Load
        await loadDashboard();

        // Init User Management bits
        loadRoles();
        loadRdcsIntoSelect().catch(() => { });
    })();
})();
