require("dotenv").config();
const express = require("express");
const path = require("path");
const cors = require("cors");
const authRoutes = require("./routes/auth.routes");
const productRoutes = require("./routes/products.routes");
const categoryRoutes = require("./routes/categories.routes");
const orderRoutes = require("./routes/orders.routes");
const invoiceRoutes = require("./routes/invoices.routes");
const deliveryRoutes = require("./routes/deliveries.routes");
const notificationRoutes = require("./routes/notifications.routes");
const rdcRoutes = require("./routes/rdcs.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const inventoryRoutes = require("./routes/inventory.routes");
const staffRoutes = require("./routes/staff.routes");
const { requireAuth } = require("./middleware/auth");


const app = express();
app.use(cors());
app.use(express.json());

// Remove Permissions-Policy header to fix console warnings
app.use((req, res, next) => {
    res.removeHeader("Permissions-Policy");
    next();
});

const uploadsPath = path.resolve(__dirname, '../uploads');
console.log(`Serving static files from: ${uploadsPath}`);
app.use('/uploads', express.static(uploadsPath));

app.get("/api/v1/health", (req, res) => {
    res.json({ success: true, data: { status: "ok" } });
});

app.get("/api/v1/me", requireAuth, (req, res) => {
    res.json({
        success: true,
        data: {
            user: {
                id: req.user.userId,
                role: req.user.role,
                rdcId: req.user.rdcId,
            },
        },
    });
});


app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/invoices", invoiceRoutes);
app.use("/api/v1/deliveries", deliveryRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/rdcs", rdcRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/staff", staffRoutes);
app.use("/api/v1", require("./routes/admin.routes"));
app.use("/api/v1", require("./routes/admin.users.routes"));
app.use("/api/v1", require("./routes/analytics.routes"));
app.use("/api/v1", require("./routes/admin.products.routes"));
app.use("/api/v1", require("./routes/admin.deliveries.routes"));
app.use("/api/v1/billing", require("./routes/billing.routes"));
app.use("/api/v1/stock", require("./routes/stock.routes"));

app.get("/", (req, res) => {
    res.send("ISDN API is running");
});



app.use((err, req, res, next) => {
    const fs = require('fs');
    console.error("API ERROR:", err); // shows real stack in terminal
    try {
        fs.appendFileSync(require('path').join(__dirname, '../error.log'), `[${new Date().toISOString()}] ${err.stack}\n`);
    } catch (e) { console.error("Failed to write to error log", e); }

    res.status(500).json({
        success: false,
        error: {
            code: "SERVER_ERROR",
            message: err.message || "Internal Server Error"
        }
    });
});

module.exports = app;
