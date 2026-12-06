# Planora — SaaS Subscription Management Platform

Planora is a full-stack **SaaS Subscription Management Platform** built with **React**, **Vite**, **Tailwind CSS**, **Spring Boot**, **MySQL 8**, **JWT authentication**, **OpenPDF invoice generation**, and **Razorpay Test Mode / Sandbox Checkout** integration. It covers the entire SaaS lifecycle from public marketing & interactive pricing tiers to customer subscription self-service, verified payment checkout, PDF invoicing, and role-protected platform administration.

---

## Key Features

### Public Storefront & Catalog
- Responsive SaaS landing page, **Features**, **Pricing**, **About**, **FAQ**, and **Contact** pages.
- Interactive Monthly / Yearly (`Save 25%`) billing toggle and responsive feature comparison matrix powered by live catalog APIs (`/api/plans`).
- Accessible public navigation bar with responsive mobile drawer and keyboard (`Escape`) support.

### Customer Authentication & Dashboard (`/dashboard`)
- Secure registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) backed by BCrypt password hashing and stateless JWT bearer authentication.
- Role-based route guards (`ProtectedRoute`) separating customer (`USER`) and administrator (`ADMIN`) portals.
- **Dashboard Overview**: Live active plan summary, status, start/end/renewal dates, monthly cost, recent subscription activity, and quick actions.
- **Subscription Management (`/dashboard/subscription`)**: Inspect all owned subscriptions, filter by status, open subscription details, activate the free Starter tier, initiate paid upgrades, downgrade plans, and cancel active subscriptions with confirmation.
- **Billing History & Invoices (`/dashboard/billing`, `/dashboard/invoices`)**: Filter transactions by payment status and date range, inspect transaction metadata, and download itemized **PDF invoices** (`/api/invoices/{id}/download`).
- **Profile & Security (`/dashboard/profile`)**: Update full name, company, job title, and rotate passwords.

### Payment Gateway & Verification (Test Mode Only)
- Backend order creation (`POST /api/payments/create-order`) computes authoritative **INR** / paise amounts server-side and rejects live `rzp_live_*` keys.
- Signature verification (`POST /api/payments/verify`) validates HMAC-SHA256 signatures via `com.razorpay.Utils.verifyPaymentSignature`, enforces transactional row locks (`PESSIMISTIC_WRITE`), blocks duplicate/replayed `gatewayPaymentId`s, supersedes stale open orders, activates subscriptions **only** after verified payment, and generates `PAID` invoices atomically.
- Automatic fallback to a clearly labelled **Sandbox Payment Simulator** when `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are unset during offline development or CI tests.

### Admin Portal (`/admin`)
- Protected end-to-end by Spring Security (`/api/admin/**` requires `ROLE_ADMIN`) and `@PreAuthorize("hasRole('ADMIN')")`.
- **Control Center (`/admin`)**: Real-time totals for users, active/pending/cancelled subscriptions, payment counts, verified revenue, MRR run-rate, and recent platform transactions.
- **User Management (`/admin/users`)**: Search by name or email, filter by `ACTIVE`/`SUSPENDED` status, inspect customer subscriptions and payments, and suspend/reactivate accounts (while blocking self-suspension or suspending the sole remaining admin).
- **Plans, Subscriptions & Analytics (`/admin/plans`)**: Create/edit pricing tiers, toggle plan catalog availability, monitor all customer subscriptions, and inspect plan revenue and payment status analytics (`/api/admin/analytics`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 7, React Router 7, Tailwind CSS 3, Axios, Lucide React |
| **Frontend Testing** | Vitest, React Testing Library, `@testing-library/user-event`, JSDOM |
| **Backend** | Java 17, Spring Boot 3.4.5 (Web, Security, Data JPA, Validation), Springdoc OpenAPI |
| **Payments & PDF** | Razorpay Java SDK (`1.4.8`), OpenPDF (`2.0.3`), JJWT (`0.12.6`) |
| **Database** | MySQL 8 (Production/Dev), H2 in `MODE=MySQL` (`test` profile for automated tests) |
| **Containers** | Docker (multi-stage builds), Nginx SPA + API proxy, Docker Compose |

---

## Project Architecture

```text
PLANORA/
├── backend/                     # Spring Boot 3 REST API
│   ├── src/main/java/com/planora/
│   │   ├── config/              # CORS, DataSeeder, OpenAPI, PasswordEncoder
│   │   ├── controller/          # Auth, Plans, Subscriptions, Payments, Invoices, Users, Admin
│   │   ├── dto/                 # Validated request & response payloads
│   │   ├── entity/              # JPA entities (User, Role, Plan, Subscription, Payment, Invoice)
│   │   ├── exception/           # GlobalExceptionHandler & custom HTTP exceptions
│   │   ├── repository/          # Spring Data JPA repositories & locked queries
│   │   ├── security/            # SecurityConfig, JwtAuthenticationFilter, JwtService
│   │   └── service/             # Business logic, Razorpay gateway client, PDF builder
│   ├── src/main/resources/      # application.properties & application-test.properties
│   └── Dockerfile
├── frontend/                    # React + Vite SPA
│   ├── src/
│   │   ├── components/          # UI primitives, Pricing cards, CheckoutModal, Modals
│   │   ├── context/             # AuthContext (JWT storage & session hydration)
│   │   ├── layouts/             # PublicLayout, DashboardLayout, AdminLayout
│   │   ├── pages/               # Storefront, Auth, Customer Dashboard, Admin Portal
│   │   ├── services/            # Axios API client & modular domain services
│   │   └── test/                # Vitest component & integration test suites
│   ├── nginx.conf               # SPA routing + /api proxy config for container runs
│   └── Dockerfile
├── database/                    # SQL reference schema & seed scripts
├── .env.example                 # Root environment template (copy to .env)
└── docker-compose.yml           # MySQL 8 + Spring Boot API + Nginx Frontend
```

---

## Environment Configuration

Copy `.env.example` to `.env` (never commit `.env` or real secrets):

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `DB_URL` | JDBC URL for MySQL 8 | `jdbc:mysql://localhost:3306/planora?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | MySQL database user | `root` |
| `DB_PASSWORD` | MySQL password | `your_mysql_password_here` |
| `JWT_SECRET` | 256-bit+ HMAC signing secret | Random base64/hex string (min 32 chars) |
| `JWT_EXPIRATION_MS` | JWT access token TTL in ms | `86400000` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173,http://localhost:3000` |
| `RAZORPAY_KEY_ID` | Razorpay **Test Mode** key ID (`rzp_test_*`). Leave blank for Sandbox Simulator | `rzp_test_your_key_id_here` |
| `RAZORPAY_KEY_SECRET` | Razorpay **Test Mode** secret. Server-side only | `your_razorpay_test_key_secret_here` |
| `PAYMENT_SIMULATOR_SECRET` | Local HMAC secret used by Sandbox Simulator | `planora-sandbox-simulator-hmac-secret-dev` |
| `PLANORA_SEED_ADMIN_EMAIL` | Seeded development admin email | `admin@planora.in` |
| `PLANORA_SEED_ADMIN_PASSWORD` | Seeded development admin password | `ChangeMeAdmin@2026` |
| `VITE_API_BASE_URL` | Frontend API base URL (`frontend/.env`) | `http://localhost:8080/api` |

> **Important Security Note**: Live Razorpay keys (`rzp_live_*`) are explicitly blocked in code by `DefaultRazorpayGatewayClient`. Never expose `RAZORPAY_KEY_SECRET` or real database/JWT secrets in client code or Git commits.

---

## Local Development Setup

### Prerequisites
- **Java 17+** and **Maven 3.9+**
- **Node.js 20+** and **npm**
- **MySQL 8+** (optional when running tests, which use H2 in `MODE=MySQL`)

### 1. Database Setup
Start MySQL 8 locally (or use Docker Compose below). Hibernate `ddl-auto=update` plus `DataSeeder` automatically creates tables, seeds `ROLE_USER` and `ROLE_ADMIN`, creates the seeded admin account, and seeds the `STARTER`, `PROFESSIONAL`, and `BUSINESS` plans on startup. Reference SQL scripts are also available in `database/schema.sql` and `database/seed.sql`.

### 2. Backend Startup (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```
API docs are available when running at:
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### 3. Frontend Startup (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server proxies `/api` requests automatically to `http://localhost:8080`.

### 4. Razorpay Test Mode Configuration
1. Create free **Test Mode** API keys (`rzp_test_...`) in the Razorpay Dashboard.
2. Export `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in your backend runtime environment (or `.env` for Docker Compose).
3. Restart the backend. When checking out on `/pricing` or `/dashboard/subscription`, `CheckoutModal` opens the official Razorpay Test Checkout modal and verifies signatures against your server-side `RAZORPAY_KEY_SECRET`.
4. If both Razorpay variables are left blank, Planora runs the built-in **Sandbox Payment Simulator** with real HMAC-SHA256 verification.

---

## API Overview

| Domain | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Application health probe |
| **Auth** | `POST /api/auth/register` | Public | Register user account and issue JWT |
| **Auth** | `POST /api/auth/login` | Public | Authenticate user (`ACTIVE` only) and issue JWT |
| **Auth** | `GET /api/auth/me` | Authenticated | Fetch current user profile |
| **Users** | `PUT /api/users/me`, `PUT /api/users/me/password` | Authenticated | Update profile details or rotate password |
| **Plans** | `GET /api/plans`, `GET /api/plans/{id}` | Public | List active pricing plans |
| **Subscriptions** | `POST /api/subscriptions` | Authenticated | Create free/pending subscription |
| **Subscriptions** | `GET /api/subscriptions/my`, `GET /api/subscriptions/{id}` | Authenticated | View owned subscriptions & history |
| **Subscriptions** | `PUT /api/subscriptions/{id}/upgrade`, `/downgrade`, `/cancel` | Authenticated | Manage plan lifecycle transitions |
| **Payments** | `POST /api/payments/create-order` | Authenticated | Create Razorpay/Sandbox test order |
| **Payments** | `POST /api/payments/verify` | Authenticated | Verify signature, activate subscription, issue invoice |
| **Payments** | `POST /api/payments/fail` | Authenticated | Record gateway failure or checkout cancellation |
| **Payments** | `GET /api/payments/my`, `GET /api/payments/{id}` | Authenticated | Filter and inspect user payment transactions |
| **Invoices** | `GET /api/invoices/my`, `GET /api/invoices/{id}/download` | Authenticated | List invoices and download PDF documents |
| **Admin** | `GET /api/admin/dashboard` | `ROLE_ADMIN` | Platform KPIs, revenue summary, recent transactions |
| **Admin** | `GET /api/admin/users`, `/{id}`, `PUT /api/admin/users/{id}/status` | `ROLE_ADMIN` | Search, inspect, and suspend/activate users |
| **Admin** | `GET /api/admin/plans`, `POST`, `PUT /{id}`, `PATCH /{id}/availability` | `ROLE_ADMIN` | Manage SaaS plans and catalog availability |
| **Admin** | `GET /api/admin/subscriptions`, `GET /api/admin/analytics` | `ROLE_ADMIN` | Browse subscriptions and revenue/plan analytics |

---

## Testing

### Backend (JUnit 5 + Spring MockMvc + H2 `MODE=MySQL`)
```bash
cd backend
mvn -B test
```

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
npm run build
```

---

## Docker Setup

Run the complete stack (`mysql` + `backend` + `frontend` Nginx SPA) cleanly with Docker Compose:

```bash
cp .env.example .env
# Edit .env with your preferred passwords/keys (use rzp_test_* for Razorpay Test Mode)
docker compose up --build -d
```

- Frontend SPA: `http://localhost:3000`
- Backend API & Swagger: `http://localhost:8080/api/health` (`http://localhost:8080/swagger-ui.html`)
- Stop containers cleanly with:
```bash
docker compose down
```

---

## Vercel Deployment (Frontend + External Backend & MySQL)

Planora uses a **React + Vite SPA** in `frontend/` and a **Java 17 Spring Boot API + MySQL 8 database** in `backend/`. Vercel hosts the `frontend/` SPA, while the Java backend and MySQL database run on dedicated backend/database hosting (for example Render, Railway, Fly.io, AWS, or Aiven).

### Step 1: Deploy MySQL 8 & Spring Boot Backend First
1. Provision a managed **MySQL 8** database (for example Railway MySQL, Aiven, or Amazon RDS).
2. Deploy `./backend` (via Maven or `backend/Dockerfile`) to a Java/Docker host (Render, Railway, Fly.io, etc.) with these environment variables:
   - `DB_URL` — JDBC connection string for your managed MySQL instance
   - `DB_USERNAME` / `DB_PASSWORD` — Database credentials
   - `JWT_SECRET` — Long random 256-bit+ signing key (never use the dev fallback)
   - `CORS_ALLOWED_ORIGINS` — Your Vercel production and preview origins (e.g. `https://your-app.vercel.app,https://*.vercel.app`)
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Optional Razorpay **Test Mode** (`rzp_test_*`) keys (leave unset to use Sandbox Simulator)
   - `PLANORA_SEED_ADMIN_EMAIL` / `PLANORA_SEED_ADMIN_PASSWORD` — Custom initial admin credentials
3. Confirm your backend responds `UP` at `https://<your-backend-domain>/api/health`.

### Step 2: Deploy Frontend to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) and import `https://github.com/preethi1918/PLANORA`.
2. Configure **Build & Development Settings**:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the Vercel Environment Variable (Production & Preview):
   - `VITE_API_BASE_URL` = `https://<your-backend-domain>/api` *(trailing slashes are stripped automatically by `frontend/src/services/api.js`)*
4. Deploy. `frontend/vercel.json` automatically configures SPA fallback rewrites (`/(.*) -> /index.html`) so direct visits and browser refreshes on `/pricing`, `/login`, `/dashboard/*`, and `/admin/*` never 404, along with strict security response headers.

---

## Screenshots (Placeholders)

> Add captured UI screenshots to `docs/screenshots/` when running the local/Docker stack.

- _Landing & Interactive Pricing Tiers_ (`docs/screenshots/pricing-page.png`)
- _Customer Subscription Management & Razorpay Test Checkout_ (`docs/screenshots/checkout-modal.png`)
- _Customer Billing History & OpenPDF Invoice Download_ (`docs/screenshots/billing-invoices.png`)
- _Admin Control Center, User Management & Plan Analytics_ (`docs/screenshots/admin-portal.png`)

*Live Link:*https://planora-git-main-preethiravi981-8484s-projects.vercel.app/
