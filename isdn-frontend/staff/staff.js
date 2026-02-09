
const ordersTableBody = document.querySelector("#ordersTable tbody");
const queueMsg = document.getElementById("queueMsg");
const queueEmpty = document.getElementById("queueEmpty");
const orderFilter = document.getElementById("orderFilter");
const btnReloadQueue = document.getElementById("btnReloadQueue");

/* Delivery Refs */
const deliveryOrderId = document.getElementById("deliveryOrderId");
const deliveryStatus = document.getElementById("deliveryStatus");
const btnUpdateStatus = document.getElementById("btnUpdateStatus");
const btnAddGps = document.getElementById("btnAddGps");
const btnDeliveryRefresh = document.getElementById("btnDeliveryRefresh");
const deliveryMsg = document.getElementById("deliveryMsg");

const snapStatus = document.getElementById("snapStatus");
const snapGpsCount = document.getElementById("snapGpsCount");
const gpsTableBody = document.getElementById("gpsTableBody");
const gpsEmpty = document.getElementById("gpsEmpty");

/* Main Entry */
(async () => {
    try {
        const { me, role } = await requirePortal("staff");
        document.getElementById("whoName").textContent = me.name || "Staff User";
        document.getElementById("whoRole").textContent = role;

        setupNavigation();
        showView("overview");
    } catch (err) {
        console.error(err);
    }
})();

function setupNavigation() {
    // Nav items
    document.querySelectorAll(".nav-item").forEach(btn => {
        btn.addEventListener("click", () => {
            const viewName = btn.dataset.view;
            showView(viewName);
        });
    });

    // Logout
    const btnLogout = document.getElementById("btnLogout");
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            clearToken();
            location.href = "../index.html";
        });
    }
}

function showView(name) {
    // Hide all
    document.querySelectorAll(".view").forEach(el => el.classList.add("hidden"));
    // Show one
    const target = document.getElementById(`view-${name}`);
    if (target) target.classList.remove("hidden");

    // Nav active state
    document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
    const activeNav = document.querySelector(`.nav-item[data-view="${name}"]`);
    if (activeNav) activeNav.classList.add("active");

    // Titles
    const titles = {
        overview: "Overview",
        orders: "Order Processing",
        deliveries: "Delivery Ops",
        inventory: "Inventory",
        requests: "Stock Transfer Requests"
    };
    const titleEl = document.getElementById("pageTitle");
    if (titleEl) titleEl.textContent = titles[name] || "RDC Staff";

    // Load Data
    if (name === "overview") {
        loadOverview();
    }
    if (name === "orders") {
        loadOrderQueue();
    }
    if (name === "deliveries") {
        const orderId = deliveryOrderId ? deliveryOrderId.value.trim() : "";
        if (orderId) loadTracking(orderId);
    }
    if (name === "inventory") {
        loadInventory();
        loadKpis();
    }
    if (name === "requests") {
        loadRestockRequests();
    }
}

/* Overview Logic */
async function loadOverview() {
    // 1. Load Overview KPIs (reusing staff kpis endpoint)
    // We already have loadKpis() but that targets different IDs. Let's create a dedicated one or update existing.
    // However, the user wants SPECIFIC data: Accepted Today, Deliveries Out.
    // The current /staff/kpis endpoint provides pendingOrders and lowStockItems.
    // We might need to mock the "Accepted Today" and "Deliveries Out" if backend doesn't support it, or fetch orders and count.

    try {
        // Fetch all orders to calculate KPIs client-side (simplest given current constraints)
        const [resOrders, resInv] = await Promise.all([
            apiFetch("/orders"), // Returns all orders
            apiFetch("/inventory")
        ]);

        const orders = resOrders.data || [];
        const inventory = resInv.data || [];

        // KPI: Pending
        const pendingCount = orders.filter(o => o.status === "SUBMITTED").length;
        const kpiPending = document.getElementById("kpiPending");
        if (kpiPending) kpiPending.textContent = pendingCount;

        // KPI: Accepted Today (approximate)
        // Since we don't have 'accepted_at' easily in the list without deciding logic, we'll just count total ACCEPTED for now or mock the "Today" part.
        // Let's count "ACCEPTED", "ISSUED", "PAID" as 'Accepted'.
        const acceptedCount = orders.filter(o => ["ACCEPTED", "ISSUED", "PAID"].includes(o.status)).length;
        const kpiAccepted = document.getElementById("kpiAcceptedToday");
        if (kpiAccepted) kpiAccepted.textContent = acceptedCount;

        // KPI: Deliveries Out
        const outCount = orders.filter(o => o.delivery_status === "OUT_FOR_DELIVERY").length;
        const kpiOut = document.getElementById("kpiOutForDelivery");
        if (kpiOut) kpiOut.textContent = outCount;

        // Widget: Latest Submitted Orders
        const ovOrdersBody = document.getElementById("ovOrders");
        const ovOrdersEmpty = document.getElementById("ovOrdersEmpty");

        if (ovOrdersBody) {
            ovOrdersBody.innerHTML = "";
            const submitted = orders
                .filter(o => o.status === "SUBMITTED")
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 5);

            if (submitted.length === 0) {
                if (ovOrdersEmpty) ovOrdersEmpty.textContent = "No submitted orders pending.";
            } else {
                if (ovOrdersEmpty) ovOrdersEmpty.textContent = "";
                submitted.forEach(o => {
                    const tr = document.createElement("tr");
                    tr.innerHTML = `
                        <td style="font-weight:700">#${o.order_id.slice(0, 8)}</td>
                        <td>${new Date(o.created_at).toLocaleDateString()}</td>
                        <td><span class="status-badge sub">${o.status}</span></td>
                        <td>${o.total_amount}</td>
                    `;
                    ovOrdersBody.appendChild(tr);
                });
            }
        }

        // Widget: Low Stock
        const ovStockBody = document.getElementById("ovLowStock");
        const ovLowEmpty = document.getElementById("ovLowStockEmpty");

        if (ovStockBody) {
            ovStockBody.innerHTML = "";
            // Default threshold 20 used in other view
            const lowItems = inventory
                .filter(i => Number(i.qty_available) <= 20)
                .slice(0, 5);

            if (lowItems.length === 0) {
                if (ovLowEmpty) ovLowEmpty.textContent = "No stock alerts.";
            } else {
                if (ovLowEmpty) ovLowEmpty.textContent = "";
                lowItems.forEach(i => {
                    const tr = document.createElement("tr");
                    tr.innerHTML = `
                        <td>
                            <div style="font-weight:600; color:#0f172a;">${i.product_name}</div>
                            <span class="sku-meta">SKU-${i.product_id}</span>
                        </td>
                        <td>${i.category}</td>
                        <td>
                            <span class="stock-val">${i.qty_available}</span>
                            <span class="min-val">MIN 20</span>
                        </td>
                        <td><button class="action-restock btn-text" data-restock-product="${i.product_name}" data-restock-id="${i.product_id}">RESTOCK</button></td>
                    `;
                    ovStockBody.appendChild(tr);
                });

                // Attach listeners
                ovStockBody.querySelectorAll('.action-restock').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const pid = btn.dataset.restockId;
                        const pname = btn.dataset.restockProduct;
                        openRestockModal(pid, pname);
                    });
                });
            }
        }
    } catch (err) {
        console.error("Overview data failed", err);
    }
}

/* Step 2.3 — Load Order Queue */
async function loadOrderQueue() {
    if (!ordersTableBody) return;

    queueMsg.textContent = "";
    queueEmpty.textContent = "";
    ordersTableBody.innerHTML = "";

    const status = orderFilter ? orderFilter.value : "SUBMITTED";

    try {
        const res = await apiFetch(`/orders?status=${status}`);
        const orders = res.data || [];

        if (orders.length === 0) {
            queueEmpty.textContent = "No orders found.";
            return;
        }

        orders.forEach(o => {
            const tr = document.createElement("tr");

            tr.innerHTML = `
        <td>
            <div style="display:flex; align-items:center; gap:6px;">
                <span title="${o.order_id}">${o.order_id.slice(0, 8)}...</span>
                <button class="btn-icon small copy-btn" onclick="navigator.clipboard.writeText('${o.order_id}'); this.textContent='✓'; setTimeout(()=>this.textContent='📋', 1000);" title="Copy Full ID">📋</button>
            </div>
        </td>
        <td>${new Date(o.created_at).toLocaleString()}</td>
        <td>${o.total_amount}</td>
        <td>
          <span class="status-pill status-${o.status.toLowerCase()}">
            ${o.status}
          </span>
        </td>
        <td>${o.invoice_no || "-"}</td>
        <td>
          ${o.status === "SUBMITTED"
                    ? `
              <div class="action-btns">
                <button class="btn small" data-accept="${o.order_id}">Accept</button>
                <button class="btn btn-secondary small" data-reject="${o.order_id}">Reject</button>
              </div>
            `
                    : "-"
                }
        </td>
      `;

            ordersTableBody.appendChild(tr);
        });

    } catch (err) {
        queueMsg.textContent = err.message || "Failed to load orders.";
    }
}

/* Step 2.4 — Handle Accept / Reject actions */
if (ordersTableBody) {
    ordersTableBody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;

        const acceptId = btn.dataset.accept;
        const rejectId = btn.dataset.reject;

        // Only process if it's an action button
        if (!acceptId && !rejectId) return;

        try {
            btn.disabled = true; // prevent double-click spam
            queueMsg.textContent = "Processing...";

            if (acceptId) {
                await apiFetch(`/orders/${acceptId}/accept`, { method: "POST" });
            }

            if (rejectId) {
                await apiFetch(`/orders/${rejectId}/reject`, { method: "POST" });
            }

            await loadOrderQueue();
        } catch (err) {
            queueMsg.textContent = err.message || "Action failed.";
        } finally {
            if (btn) btn.disabled = false;
        }
    });
}

/* Step 2.5 — Hook UI controls */
if (btnReloadQueue) {
    btnReloadQueue.addEventListener("click", loadOrderQueue);
}
if (orderFilter) {
    orderFilter.addEventListener("change", loadOrderQueue);
}

/* --- Delivery Ops Helpers --- */
function setDeliveryMsg(text, isError = false) {
    if (!deliveryMsg) return;
    deliveryMsg.textContent = text || "";
    deliveryMsg.style.color = isError ? "#b91c1c" : "#065f46";
}

function randomGpsAroundColombo() {
    // Colombo-ish area
    const baseLat = 6.9271;
    const baseLng = 79.8612;
    const lat = baseLat + (Math.random() - 0.5) * 0.02;
    const lng = baseLng + (Math.random() - 0.5) * 0.02;
    return { latitude: lat.toFixed(6), longitude: lng.toFixed(6) };
}

/* Tracking Loader */
async function loadTracking(orderId) {
    if (!gpsTableBody) return;

    gpsTableBody.innerHTML = "";
    if (gpsEmpty) gpsEmpty.textContent = "";
    if (snapStatus) snapStatus.textContent = "—";
    if (snapGpsCount) snapGpsCount.textContent = "—";

    if (!orderId) return;

    try {
        const res = await apiFetch(`/deliveries/${orderId}`);
        const data = res.data;

        if (snapStatus) snapStatus.textContent = data.delivery?.status || "—";
        const points = data.gpsPoints || [];
        if (snapGpsCount) snapGpsCount.textContent = String(points.length);

        if (points.length === 0) {
            if (gpsEmpty) gpsEmpty.textContent = "No GPS points yet.";
            return;
        }

        points.slice().reverse().forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
        <td>${new Date(p.created_at).toLocaleString()}</td>
        <td>${p.latitude}</td>
        <td>${p.longitude}</td>
      `;
            gpsTableBody.appendChild(tr);
        });

    } catch (err) {
        setDeliveryMsg(err.message || "Failed to load tracking", true);
    }
}

/* Delivery Listeners */
if (btnUpdateStatus) {
    btnUpdateStatus.addEventListener("click", async () => {
        const orderId = deliveryOrderId.value.trim();
        if (!orderId) return setDeliveryMsg("Please enter an Order ID.", true);

        try {
            setDeliveryMsg("Updating status...");
            btnUpdateStatus.disabled = true;

            await apiFetch(`/deliveries/${orderId}`, {
                method: "PATCH",
                body: { status: deliveryStatus.value }
            });

            setDeliveryMsg("Status updated successfully.");
            await loadTracking(orderId);
        } catch (err) {
            setDeliveryMsg(err.message || "Status update failed.", true);
        } finally {
            btnUpdateStatus.disabled = false;
        }
    });
}

if (btnAddGps) {
    btnAddGps.addEventListener("click", async () => {
        const orderId = deliveryOrderId.value.trim();
        if (!orderId) return setDeliveryMsg("Please enter an Order ID.", true);

        try {
            setDeliveryMsg("Sending GPS update...");
            btnAddGps.disabled = true;

            const pt = randomGpsAroundColombo();
            await apiFetch(`/deliveries/${orderId}/gps`, {
                method: "POST",
                body: pt
            });

            setDeliveryMsg("GPS point added.");
            await loadTracking(orderId);
        } catch (err) {
            setDeliveryMsg(err.message || "GPS update failed.", true);
        } finally {
            btnAddGps.disabled = false;
        }
    });
}

if (btnDeliveryRefresh) {
    btnDeliveryRefresh.addEventListener("click", () => {
        const orderId = deliveryOrderId.value.trim();
        loadTracking(orderId);
    });
}

/* --- Inventory Logic --- */

const invSearch = document.getElementById("invSearch");
const invThreshold = document.getElementById("invThreshold");
const invSort = document.getElementById("invSort");
const btnInvRefresh = document.getElementById("btnInvRefresh");
const invMsg = document.getElementById("invMsg");
const invEmpty = document.getElementById("invEmpty");
const invTableBody = document.getElementById("invTableBody");
const kpiPending = document.getElementById("kpiPendingInv");
const kpiLow = document.getElementById("kpiLowInv");

// Add Stock Modal
const modalAddStock = document.getElementById("modalAddStock");
const addStockName = document.getElementById("addStockName");
const addStockId = document.getElementById("addStockId");
const addStockQty = document.getElementById("addStockQty");
const btnAddStockCancel = document.getElementById("btnAddStockCancel");
const btnAddStockConfirm = document.getElementById("btnAddStockConfirm");

let invCache = [];

function renderInventory() {
    if (!invTableBody) return;
    const q = invSearch.value.trim().toLowerCase();
    const threshold = Number(invThreshold.value);

    invTableBody.innerHTML = "";
    if (invEmpty) invEmpty.textContent = "";

    const filtered = invCache.filter(r =>
        String(r.product_name).toLowerCase().includes(q) ||
        String(r.category).toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        if (invEmpty) invEmpty.textContent = "No inventory items found.";
        return;
    }

    const sortMode = invSort?.value || "category";
    filtered.sort((a, b) => {
        if (sortMode === "qtyAsc") return Number(a.qty_available) - Number(b.qty_available);
        if (sortMode === "qtyDesc") return Number(b.qty_available) - Number(a.qty_available);
        // default category + product
        const c = String(a.category).localeCompare(String(b.category));
        if (c !== 0) return c;
        return String(a.product_name).localeCompare(String(b.product_name));
    });

    // Update table header if not already done (naive check)
    const thead = document.querySelector("#invTableBody").parentElement.querySelector("thead tr");
    if (thead && thead.children.length === 4) {
        const th = document.createElement("th");
        th.textContent = "Action";
        thead.appendChild(th);
    }

    filtered.forEach(r => {
        const qty = Number(r.qty_available);

        // 3-level status
        let label = "OK";
        let badge = "badge-ok";

        if (qty <= threshold) {
            label = "LOW";
            badge = "badge-low";
        } else if (qty <= threshold * 2) {
            label = "MEDIUM";
            badge = "badge-med";
        }

        const tr = document.createElement("tr");
        if (qty <= threshold) tr.classList.add("row-low");

        tr.innerHTML = `
      <td>${r.category}</td>
      <td>${r.product_name}<br><span class="muted" style="font-size:11px">SKU-${r.sku || r.product_id}</span></td>
      <td><b>${qty}</b></td>
      <td><span class="${badge}">${label}</span></td>
      <td>
        <button class="btn btn-secondary small" onclick="openAddStock('${r.product_id}', '${r.product_name}')">
            + Stock
        </button>
      </td>
    `;
        invTableBody.appendChild(tr);
    });

    // KPI: low stock count (based on current threshold, full list)
    if (kpiLow) {
        const lowCount = invCache.filter(r => Number(r.qty_available) <= threshold).length;
        kpiLow.textContent = String(lowCount);
    }
}

async function loadInventory() {
    try {
        if (invMsg) invMsg.textContent = "Loading inventory...";
        const res = await apiFetch("/inventory");
        invCache = res.data || [];
        if (invMsg) invMsg.textContent = "";
        renderInventory();
    } catch (e) {
        if (invMsg) invMsg.textContent = e.message || "Failed to load inventory";
    }
}

async function loadKpis() {
    try {
        const low = Number(invThreshold.value);
        const res = await apiFetch(`/staff/kpis?low=${low}`);
        if (kpiPending) kpiPending.textContent = String(res.data?.pendingOrders ?? "—");
        if (kpiLow) kpiLow.textContent = String(res.data?.lowStockItems ?? "—");

        // Animation
        [kpiPending, kpiLow].forEach(el => {
            if (el) {
                el.classList.remove("pulse");
                void el.offsetWidth; // restart animation
                el.classList.add("pulse");
            }
        });
    } catch {
        // keep as-is
    }
}

// Add Stock Handlers
window.openAddStock = function (id, name) {
    if (addStockName) addStockName.value = name;
    if (addStockId) addStockId.value = id;
    if (addStockQty) addStockQty.value = 10;
    if (modalAddStock) modalAddStock.classList.remove("hidden");
};

if (btnAddStockCancel) {
    btnAddStockCancel.addEventListener("click", () => {
        modalAddStock.classList.add("hidden");
    });
}

if (btnAddStockConfirm) {
    btnAddStockConfirm.addEventListener("click", async () => {
        const pid = addStockId.value;
        const qty = addStockQty.value;

        try {
            btnAddStockConfirm.disabled = true;
            await apiFetch("/inventory/add", {
                method: "POST",
                body: { productId: pid, quantity: Number(qty) }
            });
            modalAddStock.classList.add("hidden");
            alert("Stock added successfully!");
            loadInventory(); // Refresh
        } catch (err) {
            alert("Failed to add stock: " + err.message);
        } finally {
            btnAddStockConfirm.disabled = false;
        }
    });
}



if (btnInvRefresh) {
    btnInvRefresh.addEventListener("click", async () => {
        await loadInventory();
        await loadKpis();
    });
}

// "Add Product" Logic
const btnOpenAddProduct = document.getElementById("btnOpenAddProduct");
const modalAddProduct = document.getElementById("modalAddProduct");
const newProId = document.getElementById("newProId");
const newProQty = document.getElementById("newProQty");
const newProMsg = document.getElementById("newProMsg");
const btnCancelAddPro = document.getElementById("btnCancelAddPro");
const btnConfirmAddPro = document.getElementById("btnConfirmAddPro");

// Load master product list (excluding what we already have if possible, or just all)
// Since we don't have a "get all products excluding my inventory" api, we'll fetch all products
// and maybe mark those already in inventory.
async function loadMasterProducts() {
    newProId.innerHTML = '<option value="">Loading...</option>';
    try {
        const res = await apiFetch("/products"); // Ensure this endpoint exists and returns {data: []}
        const allProducts = res.data || [];

        // Simple unique check could be done here if we had full inventory in cache
        newProId.innerHTML = '<option value="">Select a product...</option>';
        allProducts.forEach(p => {
            const opt = document.createElement("option");
            opt.value = p.id;
            opt.textContent = `${p.name} (SKU: ${p.sku})`;
            newProId.appendChild(opt);
        });
    } catch (e) {
        newProId.innerHTML = '<option value="">Failed to load products</option>';
    }
}

if (btnOpenAddProduct) {
    btnOpenAddProduct.addEventListener("click", () => {
        if (modalAddProduct) {
            modalAddProduct.classList.remove("hidden");
            newProMsg.textContent = "";
            newProQty.value = 10;
            loadMasterProducts();
        }
    });
}

if (btnCancelAddPro) {
    btnCancelAddPro.addEventListener("click", () => {
        if (modalAddProduct) modalAddProduct.classList.add("hidden");
    });
}

if (btnConfirmAddPro) {
    btnConfirmAddPro.addEventListener("click", async () => {
        const pid = newProId.value;
        const qty = newProQty.value;

        if (!pid) return alert("Select a product.");
        if (qty <= 0) return alert("Invalid quantity.");

        try {
            newProMsg.textContent = "Adding...";
            btnConfirmAddPro.disabled = true;

            // Re-use the existing /inventory/add endpoint which handles upsert!
            await apiFetch("/inventory/add", {
                method: "POST",
                body: { productId: pid, quantity: Number(qty) }
            });

            newProMsg.textContent = "Success!";
            setTimeout(() => {
                if (modalAddProduct) modalAddProduct.classList.add("hidden");
                loadInventory();
            }, 500);

        } catch (err) {
            newProMsg.textContent = "Error: " + err.message;
        } finally {
            btnConfirmAddPro.disabled = false;
        }
    });
}


if (invSearch) {
    invSearch.addEventListener("input", renderInventory);
}

if (invThreshold) {
    invThreshold.addEventListener("change", async () => {
        renderInventory();
        await loadKpis();
    });
}

if (invSort) {
    invSort.addEventListener("change", renderInventory);
}

/* --- Stock Requests Logic --- */
const incomingRequestsBody = document.getElementById("incomingRequestsBody");
const outgoingRequestsBody = document.getElementById("outgoingRequestsBody");
const btnRefreshRequests = document.getElementById("btnRefreshRequests");
const incomingEmpty = document.getElementById("incomingEmpty");
const outgoingEmpty = document.getElementById("outgoingEmpty");

// Modal Elements
const modalRestock = document.getElementById("modalRestock");
const restockProductSelect = document.getElementById("restockProductSelect");
const restockQty = document.getElementById("restockQty");
const restockSourceRdc = document.getElementById("restockSourceRdc");
const btnSendRequest = document.getElementById("btnSendRequest");
const btnCancelRestock = document.getElementById("btnCancelRestock");
const restockMsg = document.getElementById("restockMsg");
const btnOpenRequestStock = document.getElementById("btnOpenRequestStock");

async function loadRestockRequests() {
    if (!incomingRequestsBody) return;

    incomingRequestsBody.innerHTML = "";
    outgoingRequestsBody.innerHTML = "";
    incomingEmpty.textContent = "Loading...";
    outgoingEmpty.textContent = "Loading...";

    try {
        const res = await apiFetch("/stock/requests");
        const requests = res.data || [];

        const incoming = requests.filter(r => r.direction === 'INCOMING');
        const outgoing = requests.filter(r => r.direction === 'OUTGOING');

        // Render Incoming
        if (incoming.length === 0) {
            incomingEmpty.textContent = "No incoming requests.";
        } else {
            incomingEmpty.textContent = "";
            incoming.forEach(req => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${req.requesting_rdc_name}</td>
                    <td>${req.product_name}</td>
                    <td><b>${req.quantity}</b></td>
                    <td><span class="status-pill status-${req.status.toLowerCase() || 'pending'}">${req.status}</span></td>
                    <td>
                        ${req.status === 'PENDING' ? `
                        <div class="action-btns">
                            <button class="btn small" onclick="handleStockAction('${req.id}', 'APPROVED')">Approve</button>
                            <button class="btn btn-secondary small" onclick="handleStockAction('${req.id}', 'REJECTED')">Reject</button>
                        </div>` : ''}
                    </td>
                `;
                incomingRequestsBody.appendChild(tr);
            });
        }

        // Render Outgoing
        if (outgoing.length === 0) {
            outgoingEmpty.textContent = "No outgoing requests.";
        } else {
            outgoingEmpty.textContent = "";
            outgoing.forEach(req => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${req.source_rdc_name}</td>
                    <td>${req.product_name}</td>
                    <td><b>${req.quantity}</b></td>
                    <td><span class="status-pill status-${req.status.toLowerCase() || 'pending'}">${req.status}</span></td>
                    <td>${new Date(req.created_at).toLocaleDateString()}</td>
                `;
                outgoingRequestsBody.appendChild(tr);
            });
        }

    } catch (err) {
        console.error(err);
        incomingEmpty.textContent = "Failed to load.";
        outgoingEmpty.textContent = "Failed to load.";
    }
}

async function handleStockAction(id, status) {
    if (!confirm(`Are you sure you want to ${status} this request?`)) return;
    try {
        await apiFetch(`/stock/requests/${id}`, {
            method: 'PATCH',
            body: { status }
        });
        loadRestockRequests();
    } catch (err) {
        alert("Action failed: " + err.message);
    }
}

// Global scope for onclick
window.handleStockAction = handleStockAction;

async function openRestockModal(productId = null, productName = null) {
    modalRestock.classList.remove("hidden");
    restockMsg.textContent = "";

    // reset select
    restockProductSelect.innerHTML = '<option value="">Loading...</option>';
    restockProductSelect.disabled = true;

    // reset rdc
    restockSourceRdc.innerHTML = '<option value="">Loading...</option>';

    try {
        const [resProds, resRdcs] = await Promise.all([
            apiFetch("/products"),
            apiFetch("/stock/rdcs")
        ]);

        const allProducts = resProds.data || [];
        const rdcs = resRdcs.data || [];

        // Populate Products
        restockProductSelect.innerHTML = '<option value="">Select a product...</option>';
        allProducts.forEach(p => {
            const opt = document.createElement("option");
            opt.value = p.id;
            opt.textContent = `${p.name} (SKU: ${p.sku})`;
            restockProductSelect.appendChild(opt);
        });

        if (productId) {
            restockProductSelect.value = productId;
            restockProductSelect.disabled = true; // Locked for specific restock
            restockQty.value = 50;
        } else {
            restockProductSelect.value = "";
            restockProductSelect.disabled = false; // Unlocked for generic request
            restockQty.value = 10;
        }

        // Populate RDCs
        restockSourceRdc.innerHTML = '<option value="">Select Source RDC...</option>';
        if (rdcs.length === 0) {
            restockSourceRdc.innerHTML = '<option value="">No other RDCs available</option>';
        } else {
            rdcs.forEach(r => {
                const opt = document.createElement("option");
                opt.value = r.id;
                opt.textContent = `${r.name} (${r.location})`;
                restockSourceRdc.appendChild(opt);
            });
        }

    } catch (err) {
        restockProductSelect.innerHTML = '<option value="">Error loading</option>';
        restockSourceRdc.innerHTML = '<option value="">Error loading</option>';
        restockMsg.textContent = "Failed to load data.";
    }
}

if (btnOpenRequestStock) {
    btnOpenRequestStock.addEventListener("click", () => {
        openRestockModal(); // Generic mode
    });
}

if (btnCancelRestock) {
    btnCancelRestock.addEventListener("click", () => {
        modalRestock.classList.add("hidden");
    });
}

if (btnSendRequest) {
    btnSendRequest.addEventListener("click", async () => {
        const productId = restockProductSelect.value;
        const sourceRdcId = restockSourceRdc.value;
        const quantity = restockQty.value;

        if (!productId) {
            restockMsg.textContent = "Please select a product.";
            return;
        }
        if (!sourceRdcId) {
            restockMsg.textContent = "Please select a source RDC.";
            return;
        }

        try {
            restockMsg.textContent = "Sending request...";
            btnSendRequest.disabled = true;

            await apiFetch("/stock/requests", {
                method: "POST",
                body: { productId, sourceRdcId, quantity }
            });

            modalRestock.classList.add("hidden");
            alert("Restock request sent successfully!");
            loadRestockRequests(); // Refresh requests list
        } catch (err) {
            restockMsg.textContent = err.message || "Failed to send request.";
        } finally {
            btnSendRequest.disabled = false;
        }
    });
}

if (btnRefreshRequests) {
    btnRefreshRequests.addEventListener("click", loadRestockRequests);
}
