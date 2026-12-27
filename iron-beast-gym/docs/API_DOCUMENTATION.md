# API Documentation

- `POST /api/auth/send-otp` — Send OTP to registered E.164 phone.
- `POST /api/auth/verify-otp` — Verify OTP and receive JWT.
- `GET /api/members`, `POST /api/members`, `GET /api/members/:id`, `PUT /api/members/:id`
- `GET /api/plans`, `POST /api/plans`
- `GET /api/qr/current`, `POST /api/qr/session`, `POST /api/qr/revoke`
- `POST /api/attendance/verify-qr`, `/verify-location`, `/verify-selfie`, `/finalize`, `GET /api/attendance`, `POST /api/attendance/override`
- `GET /api/invoices`, `GET /api/payments`, `POST /api/payments/cash`, `POST /api/payments/manual-upi`, `POST /api/payments/create-order`, `POST /api/payments/verify-checkout`
- `POST /api/webhooks/razorpay` — Raw-body HMAC-SHA256 verified webhook.
- `GET /api/offers`, `POST /api/offers`, `POST /api/offers/:id/distribute`, `GET /api/offers/poster/:fileId`
- `GET /api/reports/overview`, `GET /api/reports/monthly`
- `GET /api/admin/settings`, `PUT /api/admin/settings`, `POST /api/internal/jobs/daily`
