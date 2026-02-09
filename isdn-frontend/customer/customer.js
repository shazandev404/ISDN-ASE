(async () => {
    try {
        await requirePortal("customer");
        await boot();
    } catch { }
})();

// ===== UI refs =====
const navItems = document.querySelectorAll(".nav-item");
const views = ["dashboard", "products", "orders", "tracking", "notifications"];

const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");
const btnLogout = document.getElementById("btnLogout");

const whoName = document.getElementById("whoName");
const whoEmail = document.getElementById("whoEmail");

const badgeUnread = document.getElementById("badgeUnread");
const unreadCount = document.getElementById("unreadCount");
let lastUnreadCount = 0;

const subtitles = {
    dashboard: "Your activity at a glance.",
    products: "Browse products and place orders.",
    orders: "View your order history and invoice status.",
    tracking: "Track delivery status and GPS updates.",
    notifications: "Messages and updates from the platform."
};

// ===== Dashboard refs =====
const kpiActiveOrders = document.getElementById("kpiActiveOrders");
const kpiInTransit = document.getElementById("kpiInTransit");
const kpiPaidInvoices = document.getElementById("kpiPaidInvoices");

const btnDashReloadOrders = document.getElementById("btnDashReloadOrders");
const btnDashReloadNotifs = document.getElementById("btnDashReloadNotifs");

const dashOrders = document.getElementById("dashOrders");
const dashOrdersEmpty = document.getElementById("dashOrdersEmpty");

const dashNotifs = document.getElementById("dashNotifs");
const dashNotifsEmpty = document.getElementById("dashNotifsEmpty");

// ===== Orders/Tracking/Notifications refs already in index =====
const btnReloadOrders = document.getElementById("btnReloadOrders");
const ordersList = document.getElementById("ordersList");
const ordersEmpty = document.getElementById("ordersEmpty");

const trackOrderId = document.getElementById("trackOrderId");
const btnTrack = document.getElementById("btnTrack");
const btnReloadNotifications = document.getElementById("btnReloadNotifications");
const btnMarkAllRead = document.getElementById("btnMarkAllRead");
const notificationsList = document.getElementById("notificationsList");

// ===== Tracking UI Refs =====
const trackingResult = document.getElementById("trackingResult");
const trackStatusHead = document.getElementById("trackStatusHead");
const trackScheduledVal = document.getElementById("trackScheduledVal");
const trackLastUpdate = document.getElementById("trackLastUpdate");
const trackCoords = document.getElementById("trackCoords");
const trackHistoryList = document.getElementById("trackHistoryList");
let map, marker, polyline;

// ===== Products refs =====
const categorySelect = document.getElementById("categorySelect");
const searchBox = document.getElementById("searchBox");
const btnReloadProducts = document.getElementById("btnReloadProducts");
const productsList = document.getElementById("productsList");
const rdcSelect = document.getElementById("rdcSelect");
const btnPlaceOrder = document.getElementById("btnPlaceOrder");
const cartList = document.getElementById("cartList");
const orderMsg = document.getElementById("orderMsg");

// New Cart Refs
const cartCountBadge = document.getElementById("cartCountBadge");
const cartSubtotal = document.getElementById("cartSubtotal");
const cartTotalVal = document.getElementById("cartTotalVal");

const SERVER_URL = "http://localhost:4000";

// ===== Cart state =====
const cart = new Map(); // productId -> {product, qty}
let lastNotifications = [];
let productsCache = [];

// ===== Helpers =====
function showView(name) {
    views.forEach(v => {
        document.getElementById(`view-${v}`).classList.toggle("hidden", v !== name);
    });

    navItems.forEach(b => b.classList.toggle("active", b.dataset.view === name));
    pageTitle.textContent = name[0].toUpperCase() + name.slice(1);
    pageSubtitle.textContent = subtitles[name] || "";

    // lazy loads
    if (name === "orders") btnReloadOrders.click();
    if (name === "notifications") btnReloadNotifications.click();
}

function badgeForStatus(status) {
    const s = String(status || "").toUpperCase();
    if (["DELIVERED", "PAID", "ACCEPTED"].includes(s)) return "badge ok";
    if (["SUBMITTED", "ISSUED", "OUT_FOR_DELIVERY"].includes(s)) return "badge info";
    if (["DELAYED"].includes(s)) return "badge warn";
    if (["REJECTED", "FAILED"].includes(s)) return "badge bad";
    return "badge";
}

function money(x) {
    const n = Number(x || 0);
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getPlaceholder(w, h, text) {
    const t = text || `${w}x${h}`;
    // Simple SVG placeholder
    const svg = `
    <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#eee"/>
        <text x="50%" y="50%" font-family="Arial" font-size="14" fill="#888" dominant-baseline="middle" text-anchor="middle">
            ${t}
        </text>
    </svg>`;
    // Encode properly
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

function setMsg(el, text, ok = false) {
    if (!el) return;
    el.textContent = text || "";
    el.style.color = ok ? "green" : "#b00020";
}

// ===== Navigation events =====
// ===== Navigation events =====
const sidebar = document.querySelector(".sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const btnMobileNav = document.getElementById("btnMobileNav");

function toggleSidebar(show) {
    if (show) {
        sidebar.classList.add("open");
        sidebarOverlay.classList.add("active");
    } else {
        sidebar.classList.remove("open");
        sidebarOverlay.classList.remove("active");
    }
}

if (btnMobileNav) {
    btnMobileNav.addEventListener("click", () => toggleSidebar(true));
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", () => toggleSidebar(false));
}

navItems.forEach(btn => {
    btn.addEventListener("click", () => {
        showView(btn.dataset.view);
        // On mobile, close sidebar after selection
        if (window.innerWidth < 1024) toggleSidebar(false);
    });
});

btnLogout.addEventListener("click", () => {
    clearToken();
    location.href = "../index.html";
});

// ===== Load current user info =====
async function loadMe() {
    const res = await apiFetch("/me");
    whoName.textContent = res.data.name || "Customer";
    whoEmail.textContent = res.data.email || "";
}

// ===== Dashboard loader =====
async function loadDashboard() {
    // Orders for KPIs + recent list
    const ordersRes = await apiFetch("/orders");
    const orders = ordersRes.data || [];

    const active = orders.filter(o => ["SUBMITTED", "ACCEPTED"].includes(o.status)).length;
    kpiActiveOrders.textContent = active;

    const paidInvoices = orders.filter(o => (o.invoice_status || "") === "PAID").length;
    kpiPaidInvoices.textContent = paidInvoices;

    // Delivery in progress: only those with OUT_FOR_DELIVERY
    const inTransit = orders.filter(o => o.delivery_status === "OUT_FOR_DELIVERY").length;
    // If your /orders does not include delivery_status, keep as 0 (we can enhance later)
    kpiInTransit.textContent = Number.isFinite(inTransit) ? inTransit : 0;

    // Recent orders (top 5)
    const recent = orders.slice(0, 5);
    dashOrders.innerHTML = "";
    dashOrdersEmpty.textContent = "";

    if (recent.length === 0) {
        dashOrdersEmpty.textContent = "No orders yet. Browse products and place your first order.";
    } else {
        recent.forEach(o => {
            const el = document.createElement("div");
            el.className = "item";
            el.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
          <div>
            <b>Order ${o.order_id.slice(0, 8)}</b>
            <div class="muted" style="font-size:12px;">${new Date(o.created_at).toLocaleString()}</div>
          </div>
          <span class="${badgeForStatus(o.status)}">${o.status}</span>
        </div>
        <div class="muted" style="margin-top:6px;">
          Total: <b>${money(o.total_amount)}</b> |
          Invoice: ${o.invoice_no || "-"} (${o.invoice_status || "-"})
        </div>
        <div class="row" style="margin-top:8px;">
          <button class="btn btn-secondary" data-track="${o.order_id}">Track</button>
        </div>
      `;
            dashOrders.appendChild(el);
        });

        dashOrders.querySelectorAll("[data-track]").forEach(btn => {
            btn.addEventListener("click", () => {
                showView("tracking");
                trackOrderId.value = btn.dataset.track;
                btnTrack.click();
            });
        });
    }

    // Notifications for unread badge + recent list
    const notRes = await apiFetch("/notifications");
    const nots = notRes.data || [];
    const unread = nots.filter(n => !n.is_read).length;

    badgeUnread.textContent = unread;
    unreadCount.textContent = unread;

    // Badge animation: pulse when unread > 0
    badgeUnread.classList.toggle("pulse-badge", unread > 0);

    // Shake only when unread increases (new notifications)
    if (unread > lastUnreadCount) {
        badgeUnread.classList.remove("shake");
        // force reflow so animation re-triggers
        void badgeUnread.offsetWidth;
        badgeUnread.classList.add("shake");
    }
    lastUnreadCount = unread;

    dashNotifs.innerHTML = "";
    dashNotifsEmpty.textContent = "";

    const recentNot = nots.slice(0, 5);
    if (recentNot.length === 0) {
        dashNotifsEmpty.textContent = "No notifications yet.";
    } else {
        recentNot.forEach(n => {
            const el = document.createElement("div");
            el.className = "item";
            el.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:10px;">
          <b>${n.title}</b>
          ${n.is_read ? "" : `<span class="badge info">NEW</span>`}
        </div>
        <div class="muted" style="font-size:12px;">
          ${n.event_type} • ${new Date(n.created_at).toLocaleString()}
        </div>
        <p style="margin:8px 0 0;">${n.message}</p>
      `;
            dashNotifs.appendChild(el);
        });
    }
}

btnDashReloadOrders.addEventListener("click", loadDashboard);
btnDashReloadNotifs.addEventListener("click", loadDashboard);

// ===== Products =====
async function loadCategories() {
    const res = await apiFetch("/categories");
    categorySelect.innerHTML =
        `<option value="">All Categories</option>` +
        res.data.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
}

async function loadRDCs() {
    const res = await apiFetch("/rdcs");
    rdcSelect.innerHTML =
        `<option value="">Select RDC</option>` +
        res.data.map(r => `<option value="${r.id}">${r.code} - ${r.name}</option>`).join("");
}

async function loadProducts() {
    const categoryId = categorySelect.value;
    const q = searchBox.value.trim();

    const params = new URLSearchParams();
    if (categoryId) params.set("categoryId", categoryId);
    if (q) params.set("q", q);

    // Only show ACTIVE products to customers
    params.set("status", "ACTIVE");

    const res = await apiFetch(`/products?${params.toString()}`);
    productsCache = res.data || [];

    productsList.innerHTML = "";
    productsCache.forEach(p => {
        const imgUrl = p.image_url ? `${SERVER_URL}${p.image_url}` : getPlaceholder(300, 200, p.name);

        const el = document.createElement("div");
        el.className = "product-card";
        el.innerHTML = `
      <div class="prod-img-box">
          <img src="${imgUrl}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="prod-info">
          <div class="prod-cat">${p.category_name || "GENERAL"}</div>
          <h4 class="prod-title">${p.name}</h4>
          <div class="prod-foot">
              <div class="prod-price">LKR ${money(p.unit_price)}</div>
              <button class="btn-add" data-add="${p.id}">+</button>
          </div>
      </div>
    `;
        productsList.appendChild(el);
    });

    productsList.querySelectorAll("[data-add]").forEach(btn => {
        btn.addEventListener("click", () => addToCart(btn.dataset.add));
    });
}

function addToCart(productId) {
    const product = productsCache.find(p => p.id === productId);
    const current = cart.get(productId);
    cart.set(productId, { product, qty: (current?.qty || 0) + 1 });
    renderCart();
}

function renderCart() {
    cartList.innerHTML = "";
    let total = 0;
    let count = 0;

    if (cart.size === 0) {
        cartList.innerHTML = `<div class="muted" style="text-align:center;padding:20px;">Cart is empty.</div>`;
        btnPlaceOrder.disabled = true;
        cartCountBadge.textContent = "0 Items";
        cartSubtotal.textContent = "LKR 0.00";
        cartTotalVal.textContent = "LKR 0.00";
        return;
    }

    for (const [productId, item] of cart.entries()) {
        const lineTotal = item.qty * Number(item.product.unit_price);
        total += lineTotal;
        count += item.qty;

        const imgUrl = item.product.image_url ? `${SERVER_URL}${item.product.image_url}` : getPlaceholder(100, 100, "IMG");

        const el = document.createElement("div");
        el.className = "cart-item";
        el.innerHTML = `
          <img src="${imgUrl}" class="cart-thumb" />
          <div class="cart-details">
              <h4>${item.product.name}</h4>
              <div class="muted">LKR ${money(item.product.unit_price)}</div>
          </div>
          <div class="cart-ctrl">
              <button class="btn-qty" data-dec="${productId}">−</button>
              <span style="font-size:13px;font-weight:600;min-width:16px;text-align:center;">${item.qty}</span>
              <button class="btn-qty" data-inc="${productId}">+</button>
              <button class="btn-qty" data-remove="${productId}" style="margin-left:4px;color:#ef4444;">✕</button>
          </div>
        `;
        cartList.appendChild(el);
    }

    cartCountBadge.textContent = `${count} Items`;
    cartSubtotal.textContent = `LKR ${money(total)}`;
    cartTotalVal.textContent = `LKR ${money(total)}`;
    btnPlaceOrder.disabled = !rdcSelect.value;
}

cartList.addEventListener("click", e => {
    const inc = e.target.dataset.inc;
    const dec = e.target.dataset.dec;
    const rem = e.target.dataset.remove;

    if (inc && cart.has(inc)) {
        cart.get(inc).qty++;
    }

    if (dec && cart.has(dec)) {
        const item = cart.get(dec);
        item.qty--;
        if (item.qty <= 0) cart.delete(dec);
    }

    if (rem && cart.has(rem)) {
        cart.delete(rem);
    }

    renderCart();
});

btnReloadProducts.addEventListener("click", loadProducts);
categorySelect.addEventListener("change", loadProducts);
searchBox.addEventListener("input", () => {
    // debounce could be better but simple input is fine
    clearTimeout(window.__searchTimer);
    window.__searchTimer = setTimeout(loadProducts, 400);
});
rdcSelect.addEventListener("change", renderCart);

btnPlaceOrder.addEventListener("click", async () => {
    setMsg(orderMsg, "");
    btnPlaceOrder.disabled = true;
    try {
        const rdcId = rdcSelect.value;
        if (!rdcId) throw new Error("Select an RDC");
        if (cart.size === 0) throw new Error("Cart is empty");

        const items = Array.from(cart.values()).map(x => ({
            productId: x.product.id,
            qty: x.qty
        }));

        const res = await apiFetch("/orders", { method: "POST", body: { rdcId, items } });

        setMsg(orderMsg, `Order created: ${res.data.orderId}`, true);
        cart.clear();
        renderCart();

        // refresh dashboard KPIs
        await loadDashboard();
    } catch (err) {
        setMsg(orderMsg, err.message, false);
    } finally {
        btnPlaceOrder.disabled = false;
    }
});

// ===== Orders list (full) =====
// ===== Orders list (step renderer) =====
const STATUS_MAP = {
    SUBMITTED: { step: 1, label: "Placed", style: "pending" },
    ACCEPTED: { step: 2, label: "Processing", style: "accepted" },
    ISSUED: { step: 2, label: "Processing", style: "accepted" },
    PAID: { step: 2, label: "Processing", style: "accepted" },
    OUT_FOR_DELIVERY: { step: 3, label: "Shipped", style: "shipped" },
    DELIVERED: { step: 4, label: "Delivered", style: "delivered" },
    COMPLETED: { step: 4, label: "Delivered", style: "delivered" },
    REJECTED: { step: 1, label: "Rejected", style: "rejected" },
    FAILED: { step: 1, label: "Failed", style: "rejected" }
};

let currentOrderFilter = "ALL";
const filters = document.querySelectorAll(".filter-pill");

filters.forEach(f => {
    f.addEventListener("click", () => {
        filters.forEach(b => b.classList.remove("active"));
        f.classList.add("active");
        currentOrderFilter = f.dataset.filter;
        renderOrdersList();
    });
});

let ordersCache = [];

async function loadOrders() {
    const res = await apiFetch("/orders");
    ordersCache = res.data || [];
    renderOrdersList();
}

function renderStepper(status) {
    const s = STATUS_MAP[status] || STATUS_MAP.SUBMITTED;
    const currentStep = s.step;

    const steps = [
        { label: "Placed", icon: "📝" },
        { label: "Processing", icon: "📦" },
        { label: "Shipped", icon: "🚚" },
        { label: "Delivered", icon: "🏠" }
    ];

    let html = `<div class="order-stepper">`;
    steps.forEach((step, idx) => {
        const stepNum = idx + 1;
        let cls = "step-item";
        if (stepNum < currentStep) cls += " completed";
        if (stepNum === currentStep) cls += " current";

        // Special handling for rejected
        if (status === "REJECTED" || status === "FAILED") {
            if (stepNum === 1) cls = "step-item current"; // Only first step active, red color handled by CSS override if needed
        }

        html += `
            <div class="${cls}">
                <div class="step-icon">
                    ${stepNum < currentStep ? "✔" : step.icon}
                </div>
                <div class="step-label">${step.label}</div>
            </div>
        `;
    });
    html += `</div>`;
    return html;
}

function renderOrdersList() {
    ordersList.innerHTML = "";
    ordersEmpty.textContent = "";

    const filtered = ordersCache.filter(o => {
        if (currentOrderFilter === "ALL") return true;

        const s = o.status;
        if (currentOrderFilter === "PENDING") return ["SUBMITTED", "ACCEPTED", "ISSUED", "PAID"].includes(s);
        if (currentOrderFilter === "COMPLETED") return ["DELIVERED", "COMPLETED"].includes(s);
        if (currentOrderFilter === "REJECTED") return ["REJECTED", "FAILED"].includes(s);
        return true;
    });

    if (filtered.length === 0) {
        ordersEmpty.innerHTML = `No orders found for '<b>${currentOrderFilter}</b>'.`;
        return;
    }

    filtered.forEach(o => {
        const st = STATUS_MAP[o.status] || STATUS_MAP.SUBMITTED;
        const dateStr = new Date(o.created_at).toLocaleString();

        const el = document.createElement("div");
        el.className = "order-card";
        el.innerHTML = `
            <div class="order-head">
                <div class="order-identity">
                    <div>
                        <div class="order-id">Order ${o.order_id.slice(0, 8)}</div>
                        <div class="order-date">📅 ${dateStr}</div>
                    </div>
                    <span class="status-pill ${st.style}">${o.status}</span>
                </div>
                <div class="order-actions">
                    <button class="btn-track" data-track="${o.order_id}">Track Order</button>
                </div>
            </div>

            <div class="order-meta-grid">
                <div class="meta-group">
                    <h4>Total</h4>
                    <div class="value">LKR ${money(o.total_amount)}</div>
                </div>
                <div class="meta-group">
                    <h4>Invoice</h4>
                    ${o.invoice_no
                ? `<a href="#" class="invoice-link" data-invoice="${o.invoice_no}">📄 ${o.invoice_no} (${o.invoice_status})</a>`
                : `<span style="color:#94a3b8; font-style:italic;">Not issued</span>`
            }
                </div>
            </div>

            
        `;
        ordersList.appendChild(el);
    });

    // Re-attach track listeners
    ordersList.querySelectorAll("[data-track]").forEach(btn => {
        btn.addEventListener("click", () => {
            // jump to track tab
            showView("tracking");
            trackOrderId.value = btn.dataset.track;
            btnTrack.click();
        });
    });
}

btnReloadOrders.addEventListener("click", loadOrders);

// ===== Tracking =====
// ===== Tracking =====
btnTrack.addEventListener("click", async () => {
    trackingMsg.textContent = "";
    trackingResult.classList.add("hidden");

    try {
        const id = trackOrderId.value.trim();
        if (!id) throw new Error("Enter an order ID");

        const res = await apiFetch(`/deliveries/${id}`);
        const data = res.data;

        // Render Status Panel
        trackStatusHead.innerHTML = `${data.delivery.status} <span class="status-dot"></span>`;
        trackScheduledVal.textContent = data.delivery.scheduled_date
            ? new Date(data.delivery.scheduled_date).toLocaleDateString()
            : "Pending";

        trackLastUpdate.textContent = new Date(data.delivery.updated_at).toLocaleString();

        const last = data.gpsPoints[0]; // sorted DESC
        if (last) {
            trackCoords.textContent = `${Number(last.latitude).toFixed(4)}, ${Number(last.longitude).toFixed(4)}`;
        } else {
            trackCoords.textContent = "—, —";
        }

        // Stepper
        document.querySelectorAll(".ts-step").forEach(step => {
            step.classList.remove("active");
        });
        const orderFlow = ["CREATED", "SCHEDULED", "OUT_FOR_DELIVERY", "DELIVERED"];
        const current = data.delivery.status.replace(/_/g, "_"); // Ensure match (no change needed for valid enums)
        const idx = orderFlow.indexOf(current);

        orderFlow.forEach((s, i) => {
            const el = document.querySelector(`.ts-step[data-step="${s}"]`);
            if (!el) return;
            if (i <= idx) el.classList.add("active");
        });

        // Progress Bar
        const ratio = (Math.max(0, idx) / (orderFlow.length - 1));
        const stepperEl = document.querySelector(".track-stepper");
        if (stepperEl) stepperEl.style.setProperty('--prog-width', ratio);

        // History
        trackHistoryList.innerHTML = "";
        data.gpsPoints.forEach((p, i) => {
            const el = document.createElement("div");
            el.className = `hist-item ${i === 0 ? "latest" : ""}`;
            el.innerHTML = `
                <div class="hist-time">${new Date(p.created_at).toLocaleTimeString()} • ${new Date(p.created_at).toLocaleDateString()}</div>
                <div class="hist-desc">
                    ${i === 0 ? `Latest Location Update (${Number(p.latitude).toFixed(4)}, ${Number(p.longitude).toFixed(4)})` : `Location pinged at ${Number(p.latitude).toFixed(4)}, ${Number(p.longitude).toFixed(4)}`}
                </div>
            `;
            trackHistoryList.appendChild(el);
        });

        if (data.gpsPoints.length === 0) {
            trackHistoryList.innerHTML = `<div class="muted">No tracking history available yet.</div>`;
        }

        // Show result
        trackingResult.classList.remove("hidden");

        // Init Map
        if (!map) {
            map = L.map('map').setView([6.9271, 79.8612], 13); // Default Colombo
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);
        }

        // Update Map Markers
        if (marker) map.removeLayer(marker);
        if (polyline) map.removeLayer(polyline);

        if (data.gpsPoints.length > 0) {
            const latlngs = data.gpsPoints.map(p => [Number(p.latitude), Number(p.longitude)]);
            const latest = latlngs[0]; // first is latest

            marker = L.marker(latest).addTo(map)
                .bindPopup(`<b>Current Location</b><br>${latest[0]}, ${latest[1]}`)
                .openPopup();

            polyline = L.polyline(latlngs, { color: 'blue' }).addTo(map);

            // fit bounds
            const group = new L.featureGroup([marker, polyline]);
            map.fitBounds(group.getBounds(), { padding: [50, 50] });
        } else {
            // Reset to default
            map.setView([6.9271, 79.8612], 13);
        }

        // Fix map size after unhiding (Leaflet quirk)
        setTimeout(() => { map.invalidateSize(); }, 300);

    } catch (err) {
        if (err.message.includes("Delivery not found") || err.message.includes("404")) {
            // Graceful fallback for orders not yet processed into deliveries
            trackStatusHead.innerHTML = `PENDING <span class="status-dot" style="background:#cbd5e1; box-shadow:none;"></span>`;
            trackScheduledVal.textContent = "Waiting for confirmation";
            trackLastUpdate.textContent = "—";
            trackCoords.textContent = "—, —";

            // Clear Stepper
            document.querySelectorAll(".ts-step").forEach(step => step.classList.remove("active"));
            const first = document.querySelector(`.ts-step[data-step="CREATED"]`);
            if (first) first.classList.add("active");

            // Clear history list
            trackHistoryList.innerHTML = `<div class="muted">Order placed. Tracking will be available once accepted.</div>`;

            // Show result anyway so user sees "Pending"
            trackingResult.classList.remove("hidden");

            // Reset map to default
            if (!map) {
                map = L.map('map').setView([6.9271, 79.8612], 13);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(map);
            } else {
                map.setView([6.9271, 79.8612], 13);
            }
            if (marker) map.removeLayer(marker);
            if (polyline) map.removeLayer(polyline);
            setTimeout(() => { map.invalidateSize(); }, 300);
            return;
        }

        trackingMsg.textContent = err.message || "Unable to track order.";
    }
});

// ===== Notifications =====
// ===== Notifications =====
const pageUnreadCount = document.getElementById("pageUnreadCount");

btnReloadNotifications.addEventListener("click", loadNotifications);

async function loadNotifications() {
    const res = await apiFetch("/notifications");
    let nots = res.data || [];

    // Sort DESC
    nots.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    lastNotifications = nots;

    const unread = nots.filter(n => !n.is_read).length;
    badgeUnread.textContent = unread;
    if (pageUnreadCount) pageUnreadCount.textContent = unread;

    notificationsList.innerHTML = "";

    if (nots.length === 0) {
        notificationsList.innerHTML = `<div class="muted" style="text-align:center; padding:40px;">No notifications.</div>`;
        return;
    }

    // Group by Date
    const grouped = {};
    nots.forEach(n => {
        const d = new Date(n.created_at);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        let key = d.toLocaleDateString();
        if (d.toDateString() === today.toDateString()) key = "TODAY";
        else if (d.toDateString() === yesterday.toDateString()) key = "YESTERDAY";
        else key = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();

        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(n);
    });

    // Render Groups
    Object.keys(grouped).forEach(dateKey => {
        // Divider
        const div = document.createElement("div");
        div.className = "date-divider";
        div.innerHTML = `<span>${dateKey}</span>`;
        notificationsList.appendChild(div);

        // Cards
        grouped[dateKey].forEach(n => {
            const el = document.createElement("div");
            el.className = "notif-card";

            // Icon & Style Logic
            let icon = "🔔";
            let typeClass = "info";
            let tagStyle = "info";

            if (n.event_type === "DELIVERY_STATUS" || n.title.includes("Delivery")) {
                icon = "🚚";
                typeClass = "delivery";
                tagStyle = "success";
            } else if (n.title.includes("Accepted")) {
                icon = "✔";
                typeClass = "accepted";
                tagStyle = "info";
            } else if (n.title.includes("Rejected") || n.title.includes("Failed")) {
                icon = "✖";
                typeClass = "rejected";
                tagStyle = "error";
            }

            // Status match from message content (heuristic)
            let statusTag = "";
            if (n.message.includes("OUT_FOR_DELIVERY")) statusTag = `<span class="tag-pill success">OUT FOR DELIVERY</span>`;
            if (n.message.includes("ACCEPTED")) statusTag = `<span class="tag-pill info">ACCEPTED</span>`;
            if (n.message.includes("REJECTED")) statusTag = `<span class="tag-pill error">REJECTED</span>`;

            el.innerHTML = `
                ${!n.is_read ? `<div class="notif-unread-dot"></div>` : ""}
                <div class="notif-icon ${typeClass}">${icon}</div>
                <div class="notif-content">
                    <div class="notif-top">
                        <div class="notif-title-text">${n.title}</div>
                        <div class="notif-time">${new Date(n.created_at).toLocaleString()}</div>
                    </div>
                    
                    <div class="notif-tags">
                        <span class="tag-pill ${tagStyle}">${n.event_type.replace(/_/g, " ")}</span>
                        ${statusTag}
                    </div>

                    <div class="notif-body">
                        ${n.message}
                    </div>
                </div>
            `;

            // Mark read on hover/click interaction could be added here
            // For now, we'll keep the manual "Mark all read" or rely on the dot visualization

            notificationsList.appendChild(el);
        });
    });
}

// Mark all read
if (btnMarkAllRead) {
    btnMarkAllRead.addEventListener("click", async () => {
        const unread = lastNotifications.filter(n => !n.is_read);
        if (unread.length === 0) return;

        // Parallel requests (or bulk endpoint if available)
        await Promise.all(unread.map(n => apiFetch(`/notifications/${n.id}/read`, { method: "PATCH" })));

        loadNotifications();
        loadDashboard(); // update global badge
    });
}

// ===== Boot =====
async function boot() {
    await loadMe();
    await loadCategories();
    await loadRDCs();
    await loadProducts();
    renderCart();

    showView("dashboard");
    await loadDashboard();

    setInterval(() => {
        // lightweight: only notifications count + badge
        apiFetch("/notifications")
            .then(res => {
                const nots = res.data || [];
                const unread = nots.filter(n => !n.is_read).length;

                badgeUnread.textContent = unread;


                unreadCount.textContent = unread;

                badgeUnread.classList.toggle("pulse-badge", unread > 0);
                if (unread > lastUnreadCount) {
                    badgeUnread.classList.remove("shake");
                    void badgeUnread.offsetWidth;
                    badgeUnread.classList.add("shake");
                }
                lastUnreadCount = unread;
            })
            .catch(() => { });
    }, 30000);
}

// ===== Invoice Modal Logic =====
// Ensure this runs after DOM load or within module so elements exist
const invoiceModal = document.getElementById("invoiceModal");
const closeInvoice = document.getElementById("closeInvoice");
const invoiceInfo = document.getElementById("invoiceInfo");
const invoiceMsg = document.getElementById("invoiceMsg");
const payMethod = document.getElementById("payMethod");
const payRef = document.getElementById("payRef");
const btnPayNow = document.getElementById("btnPayNow");

let currentInvoiceNo = null;

function openInvoiceModal(invoiceNo) {
    currentInvoiceNo = invoiceNo;
    if (invoiceMsg) invoiceMsg.textContent = "";
    if (invoiceInfo) invoiceInfo.textContent = `Invoice: ${invoiceNo}`;
    if (payRef) payRef.value = `SANDBOX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    invoiceModal?.classList.remove("hidden");
}

function closeInvoiceModal() {
    currentInvoiceNo = null;
    invoiceModal?.classList.add("hidden");
}

closeInvoice?.addEventListener("click", closeInvoiceModal);
invoiceModal?.addEventListener("click", (e) => {
    if (e.target === invoiceModal) closeInvoiceModal();
});

// Attach click handler (event delegation)
document.addEventListener("click", (e) => {
    const a = e.target.closest(".invoice-link");
    if (!a) return;
    e.preventDefault();
    const inv = a.dataset.invoice;
    if (!inv) return;
    openInvoiceModal(inv);
});

btnPayNow?.addEventListener("click", async () => {
    if (!currentInvoiceNo) return;

    try {
        btnPayNow.disabled = true;
        setMsg(invoiceMsg, "Processing payment...", true);
        invoiceMsg.style.color = "blue";

        const body = {
            method: payMethod.value,
            transactionRef: payRef.value.trim() || null
        };

        const res = await apiFetch(`/invoices/${encodeURIComponent(currentInvoiceNo)}/pay`, {
            method: "POST",
            body
        });

        const data = res.data || {};
        const successText = `✅ Paid: ${data.status || 'PAID'} at ${data.paidAt ? new Date(data.paidAt).toLocaleTimeString() : 'Just now'}`;
        setMsg(invoiceMsg, successText, true);

        // Refresh orders 
        setTimeout(() => {
            closeInvoiceModal();
            loadOrders();
            loadDashboard();
        }, 2000);

    } catch (err) {
        setMsg(invoiceMsg, "❌ " + (err.message || "Payment failed"), false);
    } finally {
        btnPayNow.disabled = false;
    }
});
