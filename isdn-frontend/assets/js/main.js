const viewLogin = document.getElementById("viewLogin");
const viewApp = document.getElementById("viewApp");
const btnLogout = document.getElementById("btnLogout");
const loginForm = document.getElementById("loginForm");
const loginMsg = document.getElementById("loginMsg");

const tabs = document.querySelectorAll(".tab");
const tabProducts = document.getElementById("tabProducts");
const tabOrders = document.getElementById("tabOrders");
const tabTracking = document.getElementById("tabTracking");
const tabNotifications = document.getElementById("tabNotifications");

const categorySelect = document.getElementById("categorySelect");
const searchBox = document.getElementById("searchBox");
const btnReloadProducts = document.getElementById("btnReloadProducts");
const productsList = document.getElementById("productsList");

const cartList = document.getElementById("cartList");
const btnPlaceOrder = document.getElementById("btnPlaceOrder");
const rdcSelect = document.getElementById("rdcSelect");
const orderMsg = document.getElementById("orderMsg");

const btnReloadOrders = document.getElementById("btnReloadOrders");
const ordersList = document.getElementById("ordersList");

const trackOrderId = document.getElementById("trackOrderId");
const btnTrack = document.getElementById("btnTrack");
const trackingResult = document.getElementById("trackingResult");

const btnReloadNotifications = document.getElementById("btnReloadNotifications");
const notificationsList = document.getElementById("notificationsList");

const cart = new Map(); // productId -> {product, qty}

function showApp() {
    viewLogin.classList.add("hidden");
    viewApp.classList.remove("hidden");
    btnLogout.classList.remove("hidden");
}

function showLogin() {
    viewApp.classList.add("hidden");
    viewLogin.classList.remove("hidden");
    btnLogout.classList.add("hidden");
}

function switchTab(name) {
    tabProducts.classList.add("hidden");
    tabOrders.classList.add("hidden");
    tabTracking.classList.add("hidden");
    tabNotifications.classList.add("hidden");

    document.getElementById(`tab${name[0].toUpperCase()}${name.slice(1)}`).classList.remove("hidden");
    tabs.forEach(t => t.classList.toggle("active", t.dataset.tab === name));
}

tabs.forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));

btnLogout.addEventListener("click", () => {
    clearToken();
    showLogin();
});

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginMsg.textContent = "";
    try {
        await login(
            document.getElementById("loginEmail").value,
            document.getElementById("loginPassword").value
        );
        showApp();
        await loadCategories();
        await loadRDCs();
        await loadProducts();
    } catch (err) {
        loginMsg.textContent = err.message;
    }
});

async function loadCategories() {
    const res = await apiFetch("/categories");
    categorySelect.innerHTML = `<option value="">All Categories</option>` +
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
    productsList.innerHTML = "";

    res.data.forEach(p => {
        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
      <h4>${p.name}</h4>
      <small>SKU: ${p.sku || "-"} | Category: ${p.category || "-"}</small><br/>
      <small>Price: ${p.unit_price}</small><br/>
      <div class="row">
        <button class="btn btn-secondary" data-add="${p.id}">Add to cart</button>
      </div>
    `;
        productsList.appendChild(el);
    });

    productsList.querySelectorAll("[data-add]").forEach(btn => {
        btn.addEventListener("click", () => addToCart(btn.dataset.add, res.data));
    });
}

function addToCart(productId, products) {
    const product = products.find(p => p.id === productId);
    const current = cart.get(productId);
    cart.set(productId, { product, qty: (current?.qty || 0) + 1 });
    renderCart();
}

function renderCart() {
    cartList.innerHTML = "";
    for (const [productId, item] of cart.entries()) {
        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
      <h4>${item.product.name}</h4>
      <small>Qty: ${item.qty}</small>
    `;
        cartList.appendChild(el);
    }
}

btnReloadProducts.addEventListener("click", loadProducts);
categorySelect.addEventListener("change", loadProducts);

btnPlaceOrder.addEventListener("click", async () => {
    orderMsg.textContent = "";
    try {
        const rdcId = rdcSelect.value;
        if (!rdcId) throw new Error("Select an RDC");

        const items = Array.from(cart.values()).map(x => ({
            productId: x.product.id,
            qty: x.qty
        }));

        if (items.length === 0) throw new Error("Cart is empty");

        const res = await apiFetch("/orders", { method: "POST", body: { rdcId, items } });
        orderMsg.style.color = "green";
        orderMsg.textContent = `Order created: ${res.data.orderId}`;
        cart.clear();
        renderCart();
    } catch (err) {
        orderMsg.style.color = "#b00020";
        orderMsg.textContent = err.message;
    }
});

btnReloadOrders.addEventListener("click", async () => {
    const res = await apiFetch("/orders");
    ordersList.innerHTML = "";

    res.data.forEach(o => {
        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
      <h4>Order ${o.order_id.slice(0, 8)}</h4>
      <small>Status: ${o.status} | Total: ${o.total_amount}</small><br/>
      <small>Invoice: ${o.invoice_no || "-"} (${o.invoice_status || "-"})</small>
      <div class="row">
        <button class="btn btn-secondary" data-track="${o.order_id}">Track</button>
      </div>
    `;
        ordersList.appendChild(el);
    });

    ordersList.querySelectorAll("[data-track]").forEach(btn => {
        btn.addEventListener("click", async () => {
            // switch UI to Tracking tab
            switchTab("tracking");

            // fill order id and trigger tracking
            trackOrderId.value = btn.dataset.track;
            btnTrack.click();
        });
    });
});

const trackingCard = document.getElementById("trackingCard");
const trackStatus = document.getElementById("trackStatus");
const trackScheduled = document.getElementById("trackScheduled");
const trackUpdated = document.getElementById("trackUpdated");
const trackLatest = document.getElementById("trackLatest");
const trackPoints = document.getElementById("trackPoints");
const trackingMsg = document.getElementById("trackingMsg");

btnTrack.addEventListener("click", async () => {
    trackingMsg.textContent = "";
    trackingCard.classList.add("hidden");
    trackPoints.innerHTML = "";

    try {
        const id = trackOrderId.value.trim();
        if (!id) throw new Error("Paste an order ID");

        const res = await apiFetch(`/deliveries/${id}`);
        const data = res.data;

        trackStatus.textContent = data.delivery.status;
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
        <small>${new Date(p.created_at).toLocaleString()}</small><br/>
        <b>${p.latitude}, ${p.longitude}</b>
      `;
            trackPoints.appendChild(el);
        });

        trackingCard.classList.remove("hidden");
    } catch (err) {
        trackingMsg.textContent = err.message;
    }
});

const unreadCount = document.getElementById("unreadCount");
const btnMarkAllRead = document.getElementById("btnMarkAllRead");

let lastNotifications = [];

btnReloadNotifications.addEventListener("click", async () => {
    const res = await apiFetch("/notifications");
    lastNotifications = res.data;

    // unread count
    const unread = lastNotifications.filter(n => !n.is_read).length;
    unreadCount.textContent = unread;

    notificationsList.innerHTML = "";

    lastNotifications.forEach(n => {
        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
      <h4>${n.title} ${n.is_read ? "" : "(new)"}</h4>
      <small>${n.event_type} | ${new Date(n.created_at).toLocaleString()}</small>
      <p>${n.message}</p>
      ${n.is_read ? "" : `<button class="btn btn-secondary" data-read="${n.id}">Mark read</button>`}
    `;
        notificationsList.appendChild(el);
    });

    notificationsList.querySelectorAll("[data-read]").forEach(btn => {
        btn.addEventListener("click", async () => {
            await apiFetch(`/notifications/${btn.dataset.read}/read`, { method: "PATCH" });
            btnReloadNotifications.click();
        });
    });
});

btnMarkAllRead.addEventListener("click", async () => {
    const unread = lastNotifications.filter(n => !n.is_read);
    for (const n of unread) {
        await apiFetch(`/notifications/${n.id}/read`, { method: "PATCH" });
    }
    btnReloadNotifications.click();
});

// Initial boot
if (getToken()) {
    showApp();
    loadCategories()
        .then(loadRDCs)
        .then(loadProducts)
        .catch(showLogin);
} else {
    showLogin();
}
