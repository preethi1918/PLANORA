# Planora v1.0.0 — Release Verification Checklist

## Verified Platform Capabilities

- **Public Storefront**: `/`, `/features`, `/pricing`, `/about`, `/contact`, `/faq`
- **Authentication & Authorization**:
  - `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
  - Stateless JWT bearer authentication with suspended-account blocking (`UserStatus.SUSPENDED`)
  - Protected customer routes (`/dashboard/**`) and admin routes (`/admin/**`, `/api/admin/**`)
- **Customer Self-Service (`/dashboard`)**:
  - Overview (`GET /api/subscriptions/my`)
  - Subscription lifecycle management (`POST /api/subscriptions`, `PUT /api/subscriptions/{id}/upgrade`, `/downgrade`, `/cancel`)
  - Billing history (`GET /api/payments/my`, `GET /api/payments/{id}`) and OpenPDF invoice downloads (`GET /api/invoices/{id}/download`)
  - Profile & password updates (`PUT /api/users/me`, `PUT /api/users/me/password`)
- **Payments (Razorpay Test Mode / Sandbox Simulator)**:
  - Server-side price & INR currency enforcement (`POST /api/payments/create-order`)
  - HMAC-SHA256 verification (`POST /api/payments/verify`), pessimistic locking, duplicate replay protection, failure/cancellation tracking (`POST /api/payments/fail`), and atomic activation + invoicing
  - Live `rzp_live_*` credentials blocked in test environments
- **Admin Portal (`/admin`)**:
  - Control Center telemetry (`GET /api/admin/dashboard`)
  - User directory, detail inspection & status management (`GET /api/admin/users`, `GET /api/admin/users/{id}`, `PUT /api/admin/users/{id}/status`)
  - Plan catalog CRUD, availability toggles, customer subscription search & revenue analytics (`GET /api/admin/plans`, `POST`, `PUT`, `PATCH`, `GET /api/admin/subscriptions`, `GET /api/admin/analytics`)
- **Security & Error Handling**:
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`
  - Structured `ApiResponse` error payloads (`400`, `401`, `403`, `404`, `405`, `409`, safe `500`)
- **Deployment Artifacts**:
  - `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.dockerignore`, `.env.example`
