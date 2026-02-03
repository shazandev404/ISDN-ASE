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
const trackingCard = document.getElementById("trackingCard");
const trackStatus = document.getElementById("trackStatus");
const trackScheduled = document.getElementById("trackScheduled");
const trackUpdated = document.getElementById("trackUpdated");
const trackLatest = document.getElementById("trackLatest");
const trackPoints = document.getElementById("trackPoints");
const trackingMsg = document.getElementById("trackingMsg");

const btnReloadNotifications = document.getElementById("btnReloadNotifications");
const btnMarkAllRead = document.getElementById("btnMarkAllRead");
const notificationsList = document.getElementById("notificationsList");

// ===== Products refs =====
const categorySelect = document.getElementById("categorySelect");
const searchBox = document.getElementById("searchBox");
const btnReloadProducts = document.getElementById("btnReloadProducts");
const productsList = document.getElementById("productsList");
const rdcSelect = document.getElementById("rdcSelect");
const btnPlaceOrder = document.getElementById("btnPlaceOrder");
const cartList = document.getElementById("cartList");
const orderMsg = document.getElementById("orderMsg");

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

function setMsg(el, text, ok = false) {
    el.textContent = text || "";
    el.style.color = ok ? "green" : "#b00020";
}

// ===== Navigation events =====
navItems.forEach(btn => btn.addEventListener("click", () => showView(btn.dataset.view)));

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

    const res = await apiFetch(`/products?${params.toString()}`);
    productsCache = res.data || [];

    productsList.innerHTML = "";
    productsCache.forEach(p => {
        const el = document.createElement("div");
        el.className = "card product-card";
        el.innerHTML = `
      <h4>${p.name}</h4>
      <div class="meta">SKU: ${p.sku || "-"} • ${p.category || "-"}</div>
      <div class="price">LKR ${money(p.unit_price)}</div>
      <div class="row" style="margin-top:10px;">
        <button class="btn btn-secondary" data-add="${p.id}">Add</button>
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

    if (cart.size === 0) {
        cartList.innerHTML = `<div class="muted">Cart is empty.</div>`;
        btnPlaceOrder.disabled = true;
        return;
    }

    let total = 0;

    for (const [productId, item] of cart.entries()) {
        const lineTotal = item.qty * Number(item.product.unit_price);
        total += lineTotal;

        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
        <div>
          <b>${item.product.name}</b>
          <div class="muted" style="font-size:12px;">
            LKR ${money(item.product.unit_price)} × ${item.qty}
          </div>
        </div>

        <div class="row">
          <button class="btn btn-secondary" data-dec="${productId}">−</button>
          <span class="badge info">${item.qty}</span>
          <button class="btn btn-secondary" data-inc="${productId}">+</button>
          <button class="btn btn-secondary" data-remove="${productId}">✕</button>
        </div>
      </div>
    `;
        cartList.appendChild(el);
    }

    const totalEl = document.createElement("div");
    totalEl.className = "item";
    totalEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <b>Total</b>
      <b>LKR ${money(total)}</b>
    </div>
  `;
    cartList.appendChild(totalEl);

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
btnReloadOrders.addEventListener("click", async () => {
    const res = await apiFetch("/orders");
    const orders = res.data || [];

    ordersList.innerHTML = "";
    ordersEmpty.textContent = "";

    if (orders.length === 0) {
        ordersEmpty.textContent = "No orders yet — browse products to place your first order.";
        return;
    }

    orders.forEach(o => {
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
        ordersList.appendChild(el);
    });

    ordersList.querySelectorAll("[data-track]").forEach(btn => {
        btn.addEventListener("click", () => {
            showView("tracking");
            trackOrderId.value = btn.dataset.track;
            btnTrack.click();
        });
    });
});

// ===== Tracking =====
btnTrack.addEventListener("click", async () => {
    trackingMsg.textContent = "";
    trackingCard.classList.add("hidden");
    trackPoints.innerHTML = "";

    try {
        const id = trackOrderId.value.trim();
        if (!id) throw new Error("Enter an order ID");

        const res = await apiFetch(`/deliveries/${id}`);
        const data = res.data;

        trackStatus.textContent = data.delivery.status;

        // Timeline update
        document.querySelectorAll("#trackTimeline .step").forEach(step => {
            step.classList.remove("active", "done");
        });

        const orderFlow = ["CREATED", "SCHEDULED", "OUT_FOR_DELIVERY", "DELIVERED"];
        const current = data.delivery.status;
        const idx = orderFlow.indexOf(current);

        orderFlow.forEach((s, i) => {
            const el = document.querySelector(`#trackTimeline .step[data-step="${s}"]`);
            if (!el) return;
            if (i < idx) el.classList.add("done");
            if (i === idx) el.classList.add("active");
        });
        trackScheduled.textContent = new Date(data.delivery.scheduled_date).toLocaleString();
        trackUpdated.textContent = new Date(data.delivery.updated_at).toLocaleString();

        const last = data.gpsPoints[data.gpsPoints.length - 1];
        trackLatest.textContent = last
            ? `${last.latitude}, ${last.longitude} @ ${new Date(last.created_at).toLocaleString()}`
            : "No GPS points yet";

        data.gpsPoints.forEach(p => {
            const el = document.createElement("div");
            el.className = "item";
            el.innerHTML = `
        <small class="muted">${new Date(p.created_at).toLocaleString()}</small><br/>
        <b>${p.latitude}, ${p.longitude}</b>
      `;
            trackPoints.appendChild(el);
        });

        trackingCard.classList.remove("hidden");
    } catch (err) {
        trackingMsg.textContent = err.message;
    }
});

// ===== Notifications =====
btnReloadNotifications.addEventListener("click", async () => {
    const res = await apiFetch("/notifications");
    lastNotifications = res.data || [];

    const unread = lastNotifications.filter(n => !n.is_read).length;
    badgeUnread.textContent = unread;
    unreadCount.textContent = unread;

    notificationsList.innerHTML = "";
    lastNotifications.forEach(n => {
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
      ${n.is_read ? "" : `<div class="row" style="margin-top:8px;"><button class="btn btn-secondary" data-read="${n.id}">Mark read</button></div>`}
    `;
        notificationsList.appendChild(el);
    });

    notificationsList.querySelectorAll("[data-read]").forEach(btn => {
        btn.addEventListener("click", async () => {
            await apiFetch(`/notifications/${btn.dataset.read}/read`, { method: "PATCH" });
            btnReloadNotifications.click();
            loadDashboard(); // keep badge updated
        });
    });
});

btnMarkAllRead.addEventListener("click", async () => {
    const unread = lastNotifications.filter(n => !n.is_read);
    for (const n of unread) {
        await apiFetch(`/notifications/${n.id}/read`, { method: "PATCH" });
    }
    btnReloadNotifications.click();
    loadDashboard();
});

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
