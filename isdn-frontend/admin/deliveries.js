(function () {
    const msg = document.getElementById("msg");
    const prodMsg = document.getElementById("prodMsg");

    const btnLogout = document.getElementById("btnLogout");
    const btnRefresh = document.getElementById("btnRefresh");

    const tabDeliveries = document.getElementById("tabDeliveries");
    const tabProducts = document.getElementById("tabProducts");
    const tabHint = document.getElementById("tabHint");

    const viewDeliveries = document.getElementById("viewDeliveries");
    const viewProducts = document.getElementById("viewProducts");

    // Deliveries UI
    const delMsg = document.getElementById("delMsg");
    const dStatus = document.getElementById("dStatus");
    const dRdc = document.getElementById("dRdc");
    const dSearch = document.getElementById("dSearch");
    const delBody = document.getElementById("delBody");
    const btnExportDel = document.getElementById("btnExportDel");

    // Product form fields
    const pSku = document.getElementById("pSku");
    const pName = document.getElementById("pName");
    const pCategory = document.getElementById("pCategory");
    const pPrice = document.getElementById("pPrice");
    const pStatus = document.getElementById("pStatus");

    const btnCreateProduct = document.getElementById("btnCreateProduct");
    const btnLoadAll = document.getElementById("btnLoadAll");
    const btnLoadActive = document.getElementById("btnLoadActive");

    const prodBody = document.getElementById("prodBody");

    let categories = [];
    let products = [];
    let deliveries = [];
    let rdcs = [];
    let currentShow = "active"; // active | all

    function setMsg(t, isErr = false) {
        msg.textContent = t || "";
        msg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setProdMsg(t, isErr = false) {
        prodMsg.textContent = t || "";
        prodMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
    }
    function setDelMsg(t, isErr = false) {
        delMsg.textContent = t || "";
        delMsg.style.color = isErr ? "#fca5a5" : "#a7f3d0";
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

    async function guardAdmin() {
        const token = getToken();
        if (!token) { location.href = "../index.html"; return false; }
        const me = await apiFetch("/me").catch(() => null);
        const role = me?.data?.user?.role;
        if (role !== "ADMIN") { clearToken(); location.href = "../index.html"; return false; }
        return true;
    }

    function showTab(which) {
        const isDeliveries = which === "deliveries";
        viewDeliveries.classList.toggle("hidden", !isDeliveries);
        viewProducts.classList.toggle("hidden", isDeliveries);
        tabHint.textContent = isDeliveries ? "Delivery Monitor" : "Products";
    }

    tabDeliveries.addEventListener("click", async () => {
        showTab("deliveries");
        if (!rdcs.length) await loadRdcsForDeliveries();
        await loadDeliveries();
    });
    tabProducts.addEventListener("click", async () => {
        showTab("products");
        // lazy-load on first open
        if (!categories.length) await loadCategories();
        await loadProducts(currentShow);
    });

    btnLogout.addEventListener("click", () => { clearToken(); location.href = "../index.html"; });
    btnRefresh.addEventListener("click", async () => {
        if (!viewProducts.classList.contains("hidden")) await loadProducts(currentShow);
        if (!viewDeliveries.classList.contains("hidden")) await loadDeliveries();
    });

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

    function categoryName(id) {
        const c = categories.find(x => x.id === id);
        return c ? c.name : (id ? id.slice(0, 8) + "…" : "-");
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


    // --- Delivery Logic ---

    async function loadRdcsForDeliveries() {
        const res = await apiFetch("/rdcs");
        rdcs = res.data || [];
        dRdc.innerHTML = `<option value="">All RDCs</option>` +
            rdcs.map(r => `<option value="${r.id}">${r.code} - ${r.name}</option>`).join("");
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
        <td>${d.status}</td>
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

    // Filters
    [dStatus, dRdc].forEach(el => el.addEventListener("change", loadDeliveries));
    dSearch.addEventListener("input", () => {
        clearTimeout(window.__delTimer);
        window.__delTimer = setTimeout(loadDeliveries, 350);
    });

    // Status update actions
    delBody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        if (btn.dataset.act !== "set") return;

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
            const body = {
                sku: pSku.value.trim() || null,
                name: pName.value.trim(),
                categoryId: pCategory.value,
                unitPrice: Number(pPrice.value),
                status: pStatus.value
            };
            if (!body.name) return setProdMsg("Product name is required", true);
            if (!Number.isFinite(body.unitPrice)) return setProdMsg("Unit price must be a number", true);

            setProdMsg("Creating product...");
            await apiFetch("/admin/products", { method: "POST", body });
            setProdMsg("Product created.");
            pSku.value = ""; pName.value = ""; pPrice.value = "";
            await loadProducts(currentShow);
        } catch (e) {
            setProdMsg(e.message || "Create failed", true);
        }
    });

    // Save/Disable actions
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
                // Collect row inputs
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

    // Boot
    (async function () {
        const ok = await guardAdmin();
        if (!ok) return;
        showTab("deliveries"); // default
        if (!rdcs.length) await loadRdcsForDeliveries();
        await loadDeliveries();
    })();
})();
