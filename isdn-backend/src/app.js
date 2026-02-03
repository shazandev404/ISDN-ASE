require("dotenv").config();
const express = require("express");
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
const { requireAuth } = require("./middleware/auth");


const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/v1/health", (req, res) => {
    res.json({ success: true, data: { status: "ok" } });
});

app.get("/api/v1/me", requireAuth, (req, res) => {
    res.json({ success: true, data: { user: req.user } });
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

app.get("/", (req, res) => {
    res.send("ISDN API is running");
});



module.exports = app;
