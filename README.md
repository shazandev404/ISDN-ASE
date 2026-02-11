🚚 ISDN – IslandLink Sales Distribution Management System

A full-stack distributed sales and inventory management platform built using a secure 3-Tier RESTful architecture.

Group Members:

S M Shazan - (COLO0283196)
MK Afnan Ahamed - (COL00311578)
M.A.Y Ahamed - (COL00229928)
RM Sujan - (COL00303884)

📌 Overview

ISDN (IslandLink Sales Distribution Network) is a centralized web-based distribution management system designed to digitize wholesale and retail supply chain operations across multiple Regional Distribution Centres (RDCs).

The platform replaces fragmented manual processes with a secure, real-time system supporting:

Centralized order processing

Real-time inventory synchronization

Inter-RDC stock transfers

Delivery lifecycle management

GPS tracking simulation

Automated invoice generation

Mock online payment processing

Role-based dashboards

Analytics & KPI monitoring

The system is deployed in a cloud environment and designed with scalability, security, and transactional integrity in mind.

🏗 System Architecture

ISDN follows a 3-Tier Architecture:

🔹 Presentation Layer

HTML5

CSS3

Vanilla JavaScript

Role-based dashboards

Deployed via Netlify

🔹 Business Logic Layer

Node.js

Express REST API

JWT Authentication

Role-Based Access Control (RBAC)

Transaction handling for critical operations

🔹 Data Layer

PostgreSQL

Hosted on Neon Cloud

ACID-compliant transactional operations

Normalized relational schema

🔐 Security & Access Control

Password hashing using bcrypt

Stateless authentication via JWT

Strict RBAC middleware enforcement

Protected endpoints

Parameterized SQL queries

Token expiration handling

Transactional consistency for financial operations

👥 User Roles
🛒 Customer

Register & Login

Browse products by category

Add to cart & place orders

View invoices

Make payments (mock gateway)

Track deliveries (status + GPS)

Receive notifications

🏢 RDC Staff

View & process incoming orders

Accept/Reject orders

Manage inventory

Request & approve stock transfers

Schedule deliveries

Update delivery status

Record GPS tracking points

📊 Administrator / Head Office

Manage users & assign roles

Assign RDC to staff

Manage product catalog

Monitor revenue & KPIs

View billing & payment records

Analyze stock turnover & delivery performance

📦 Core Engineering Features

✔ ACID-compliant stock transfer transactions
✔ Atomic order acceptance workflow
✔ Real-time inventory deduction
✔ Enum-enforced lifecycle states
✔ GPS tracking simulation
✔ Notification engine
✔ Secure invoice & payment flow
✔ Distributed deployment architecture

🗄 Database Design Highlights

UUID-based primary keys

Foreign key constraints

ENUM-based status enforcement

Indexed query fields

Normalized schema design

Transaction rollback handling

Entities include:

Users & Roles

Products & Categories

Orders & Order Items

Inventory & Stock Transfers

Deliveries & Tracking Points

Invoices & Payments

Notifications

🌍 Deployment

Frontend:

Netlify

Backend:

Node.js (REST API)

Database:

Neon PostgreSQL (Cloud-hosted)

🧪 Testing Strategy

Black-box functional testing

White-box transactional validation

Role-based authorization testing

Edge-case validation

API endpoint verification

Integration testing across tiers

**🛠 Local Setup
Backend
cd isdn-backend
npm install
npm run dev

Environment Variables (.env)
PORT=4000
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=
JWT_SECRET=**

📈 Project Context

Developed as part of:

Advanced Software Engineering – CS6003ES

This project demonstrates practical application of:

RESTful API design

Secure authentication systems

Transactional database operations

Distributed system deployment

Role-based system architecture

End-to-end business workflow automation

💡 Key Learning Outcomes

Designing scalable backend systems

Implementing transactional integrity

Managing role-based access in distributed applications

Deploying full-stack systems in cloud environments

Handling real-world integration challenges

📄 License

This project is developed for academic and portfolio demonstration purposes.
