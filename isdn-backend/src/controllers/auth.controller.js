const bcrypt = require("bcrypt");
const { z } = require("zod");
const pool = require("../db");
const { signToken } = require("../utils/jwt");

const registerSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),

    outletName: z.string().min(2),
    phone: z.string().optional(),
    addressLine1: z.string().min(3),
    addressLine2: z.string().optional(),
    district: z.string().optional(),
});

async function registerCustomer(req, res, next) {
    try {
        const body = registerSchema.parse(req.body);

        // Get CUSTOMER role id
        const roleResult = await pool.query(
            "SELECT id FROM isdn.roles WHERE name = 'CUSTOMER' LIMIT 1"
        );
        const customerRoleId = roleResult.rows[0]?.id;
        if (!customerRoleId) {
            return res.status(500).json({
                success: false,
                error: { code: "CONFIG_ERROR", message: "CUSTOMER role not found" },
            });
        }

        const passwordHash = await bcrypt.hash(body.password, 10);

        await pool.query("BEGIN");

        const userInsert = await pool.query(
            `INSERT INTO isdn.users (name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email`,
            [body.name, body.email, passwordHash, customerRoleId]
        );

        const user = userInsert.rows[0];

        await pool.query(
            `INSERT INTO isdn.customers (user_id, outlet_name, phone, address_line1, address_line2, district)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                user.id,
                body.outletName,
                body.phone || null,
                body.addressLine1,
                body.addressLine2 || null,
                body.district || null,
            ]
        );

        await pool.query("COMMIT");

        return res.status(201).json({
            success: true,
            data: {
                user: { id: user.id, name: user.name, email: user.email, role: "CUSTOMER" },
            },
        });
    } catch (err) {
        await pool.query("ROLLBACK").catch(() => { });

        // duplicate email unique violation
        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                error: { code: "DUPLICATE", message: "Email already registered" },
            });
        }

        // zod validation errors
        if (err?.name === "ZodError") {
            return res.status(400).json({
                success: false,
                error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.errors },
            });
        }

        next(err);
    }
}

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

async function login(req, res, next) {
    try {
        const body = loginSchema.parse(req.body);

        const q = `
          SELECT
            u.id,
            u.email,
            u.password_hash,
            r.name AS role,
            u.rdc_id
          FROM isdn.users u
          JOIN isdn.roles r ON r.id = u.role_id
          WHERE u.email = $1
          LIMIT 1
        `;
        const result = await pool.query(q, [body.email]);

        if (result.rowCount === 0) {
            return res.status(401).json({
                success: false,
                error: { code: "UNAUTHORIZED", message: "Invalid credentials" },
            });
        }

        const user = result.rows[0];
        const ok = await bcrypt.compare(body.password, user.password_hash);

        if (!ok) {
            return res.status(401).json({
                success: false,
                error: { code: "UNAUTHORIZED", message: "Invalid credentials" },
            });
        }

        // Ensure role is present
        if (!user.role) {
            console.error("Login failed: User has no role assigned", user);
            return res.status(500).json({ success: false, error: "Misconfigured user account" });
        }

        const token = signToken({
            userId: user.id,
            role: user.role,
            rdcId: user.rdc_id || null,
        });

        return res.json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    rdcId: user.rdc_id || null,
                },
            },
        });
    } catch (err) {
        if (err?.name === "ZodError") {
            return res.status(400).json({
                success: false,
                error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.errors },
            });
        }
        next(err);
    }
}

async function getMe(req, res, next) {
    try {
        return res.json({
            success: true,
            data: {
                user: {
                    id: req.user.userId,
                    role: req.user.role,
                    rdcId: req.user.rdcId || null
                }
            }
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { registerCustomer, login, getMe };
