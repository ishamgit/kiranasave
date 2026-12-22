# KiranaSave – Hyperlocal E-Commerce Platform for Affordable Grocery Shopping

KiranaSave connects neighborhood kirana shopkeepers with local customers to reduce grocery wastage and make daily essentials more affordable. Shopkeepers list eligible near-expiry, surplus, and slow-moving products at cost or discounted prices, while customers browse nearby verified stores, compare prices, and reserve items for direct in-store pickup.

## Tech Stack

- **Frontend:** React.js (Vite + React Router) + Tailwind CSS + Lucide Icons
- **Backend:** Python Flask + Flask-SQLAlchemy + Flask-JWT-Extended + Flask-CORS
- **Database:** MySQL (with `schema.sql` & `PyMySQL`; automatic local SQLite fallback for instant zero-config development)
- **Media Storage:** Cloudinary (with automatic local `/uploads` fallback when Cloudinary credentials are omitted)
- **Testing & Deployment:** Pytest, Postman collection (`postman/KiranaSave.postman_collection.json`), Vercel (`frontend/vercel.json`), Render (`render.yaml`)

## Core Modules

1. **Customer Module**
   - Browse active deals filtered by local area/pincode, category, deal type (`near_expiry`, `surplus`, `slow_moving`), and urgency.
   - Discover verified neighborhood kirana stores and inspect store-specific inventories.
   - Compare prices of identical products side-by-side across local shops.
   - Reserve items into a store-grouped cart and place **Direct In-Store Collection** orders with a 6-digit pickup code.
   - Track order status, cancel pending orders (restoring stock), and file complaints.

2. **Shopkeeper Module**
   - Register store profile (requires Admin verification before public listing).
   - Add/edit/remove product listings with cost price, MRP, selling price, stock quantity, expiry date, and image upload.
   - Automatic expiry-date validation rejects past expiry dates and automatically hides expired or out-of-stock products.
   - Manage customer pickup orders (`pending` → `confirmed` → `ready_for_pickup` → `collected` or `cancelled`).

3. **Admin Module**
   - Verify, reject, or suspend registered kirana stores.
   - Activate or deactivate user accounts.
   - Monitor product listings and trigger expiry-date validation sweeps.
   - Review and resolve customer complaints.

## Quick Start (Local Development)

### 1. Backend (Flask)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python run.py
```

By default, `USE_SQLITE_FALLBACK=true` in `.env.example` starts immediately with a seeded local SQLite database.

#### Using MySQL

1. Run `backend/schema.sql` on your MySQL server (or create database `kiranasave`).
2. Update `backend/.env` with `USE_SQLITE_FALLBACK=false` and your `MYSQL_*` credentials (or `DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/kiranasave`).
3. Start `python run.py`.

### 2. Frontend (React + Tailwind — Separate Domains)

```powershell
cd frontend
npm install
npm run dev
```

KiranaSave serves **three isolated domain portals** (supported automatically on `*.localhost` in modern browsers, or via custom domains / `VITE_PORTAL_MODE` in production):

| Portal | Local Domain | Production Example | Allowed Role |
| :--- | :--- | :--- | :--- |
| **Customer Marketplace** | `http://localhost:5173` | `https://kiranasave.in` | `customer` |
| **Store Partner Portal** | `http://stores.localhost:5173` | `https://stores.kiranasave.in` | `shopkeeper` |
| **Admin Governance Console** | `http://admin.localhost:5173` | `https://admin.kiranasave.in` | `admin` |

> **Store & Product Integrity:** Only registered shops that have been **verified by Admin** can add or edit products. Customers discover and order from verified stores within a **2 km** pickup radius using GPS or street address geocoding.

## Demo Accounts (Seeded Automatically)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `priya@kiranasave.in` | `cust123` |
| **Shopkeeper (Verified)** | `ramesh@kiranasave.in` | `shop123` |
| **Shopkeeper (Pending Approval)** | `suresh@kiranasave.in` | `shop123` |
| **Admin** | `admin@kiranasave.in` | `admin123` |

## Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
