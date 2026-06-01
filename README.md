# 📦 StockFlow — Inventory & Order Management System

A full-stack Inventory & Order Management System built with **FastAPI**, **React**, and **PostgreSQL**, fully containerized with **Docker** and ready to deploy free on **Railway** (backend + DB) and **Vercel** (frontend).

> Manage products, customers and orders with real-time inventory tracking, automatic stock reduction, low-stock alerts and an analytics dashboard.

---

## ✨ Features

- **Products** — full CRUD with a unique SKU constraint, category, price and live stock badges.
- **Customers** — full CRUD with a unique email constraint.
- **Orders** — multi-item order builder with automatic, atomic stock reduction. Orders are **rejected if stock is insufficient**; a status workflow (**pending → completed / cancelled**) with filtering; cancelling an order **restocks** the inventory.
- **Premium analytics dashboard:**
  - KPI cards with **% change vs the previous 30 days** (revenue, orders, customers, products)
  - **Revenue Trend** area chart and **Orders Trend** bar chart (last 14 days)
  - **Order-status** donut (pending / completed / cancelled)
  - **Top-selling products**, **Recent Orders** table, **Recent Activity** feed, and **Low-stock alerts**
- **Light + Dark themes** — a header toggle switches between a clean light SaaS theme and a vibrant dark theme; the choice is remembered and respects the OS preference.
- **Modern UI** — responsive, gradient accents, glassy panels, toast notifications, modals, search and loading skeletons (Tailwind + lucide + recharts).
- **Production-ready** — env-var configuration (no hardcoded secrets), Dockerfiles, Docker Compose, healthchecks, seed data (incl. demo order history) and automated tests.

## 🧱 Tech Stack

| Layer     | Technology                                            |
|-----------|-------------------------------------------------------|
| Backend   | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic v2       |
| Frontend  | React 18, Vite, Tailwind CSS, React Router, Recharts  |
| Database  | PostgreSQL 16                                          |
| DevOps    | Docker, Docker Compose, Nginx                          |
| Hosting   | Railway (API + Postgres), Vercel (frontend)           |

## 📐 Business Rules (enforced server-side)

1. **Unique SKU** — creating a product with a duplicate SKU returns `409 Conflict`.
2. **Unique email** — creating a customer with a duplicate email returns `409 Conflict`.
3. **Inventory validation** — an order cannot be placed if any product's stock is insufficient (`409 Conflict`), checked *before* anything is written.
4. **Automatic stock reduction** — placing an order atomically decrements each product's stock.
5. **No negative stock** — enforced both in code and with a database `CHECK (stock >= 0)` constraint.
6. **Restock on cancel** — cancelling an order returns the quantities to inventory.

---

## 🚀 Run locally (one command)

You only need **Docker Desktop** installed.

```bash
# 1. copy the env template
cp .env.example .env

# 2. build & start everything (Postgres + API + frontend)
docker compose up --build
```

Then open:

- **Frontend:** http://localhost:5173
- **API docs (Swagger):** http://localhost:8000/docs
- **Health check:** http://localhost:8000/health

The database is auto-created and seeded with sample products and customers on first run.

To stop: `Ctrl+C`, then `docker compose down` (add `-v` to also wipe the database volume).

---

## 🛠️ Run without Docker (dev mode)

**Backend**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
# Uses a local SQLite file by default — no Postgres needed for quick dev.
uvicorn app.main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL defaults to http://localhost:8000
npm run dev
```

## ✅ Tests

```bash
cd backend
pip install -r requirements.txt
pytest -q
```

All business rules (unique SKU, unique email, stock reduction, insufficient-stock rejection, cancel/restock, dashboard) are covered.

---

## 📁 Project structure

```
inventory-order-system/
├── docker-compose.yml          # runs db + backend + frontend together
├── .env.example                # root env for compose
├── README.md                   # this file
├── DEPLOYMENT.md               # step-by-step free deployment guide
├── backend/
│   ├── Dockerfile
│   ├── railway.json            # Railway build config
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py             # app entry, CORS, table create + seed
│       ├── config.py           # env-var settings
│       ├── database.py         # SQLAlchemy engine/session
│       ├── models.py           # Product, Customer, Order, OrderItem
│       ├── schemas.py          # Pydantic request/response models
│       ├── seed.py             # sample data
│       └── routers/            # products, customers, orders, dashboard
│   └── tests/test_api.py
└── frontend/
    ├── Dockerfile              # multi-stage build → nginx
    ├── nginx.conf              # SPA fallback
    ├── vercel.json             # SPA rewrites for Vercel
    ├── .env.example
    └── src/
        ├── api/client.js       # axios client (reads VITE_API_URL)
        ├── components/         # Layout, Modal, EmptyState
        └── pages/              # Dashboard, Products, Customers, Orders
```

## 🔌 API reference (summary)

| Method | Endpoint                     | Description                       |
|--------|------------------------------|-----------------------------------|
| GET    | `/api/products`              | List / search products            |
| POST   | `/api/products`              | Create product (unique SKU)       |
| PUT    | `/api/products/{id}`         | Update product                    |
| DELETE | `/api/products/{id}`         | Delete product                    |
| GET    | `/api/customers`             | List / search customers           |
| POST   | `/api/customers`             | Create customer (unique email)    |
| DELETE | `/api/customers/{id}`        | Delete customer                   |
| GET    | `/api/orders`                | List orders (with items)          |
| POST   | `/api/orders`                | Create order (validates stock)    |
| PATCH  | `/api/orders/{id}/status`    | Set status (pending/completed/cancelled) |
| PATCH  | `/api/orders/{id}/cancel`    | Cancel order & restock            |
| GET    | `/api/dashboard`             | Aggregated analytics (KPIs, trends, top products, activity) |

Full interactive docs are auto-generated at **`/docs`**.

---

## 🌐 Deploying for free

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the complete walkthrough:
GitHub → Railway (Postgres + API) → Docker Hub image → Vercel (frontend).
