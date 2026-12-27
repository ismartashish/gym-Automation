# Google Sheets Database Schema (`IRON_BEAST_GYM_DATABASE`)

The operational database consists of 13 tabs:
1. `Settings` — Gym coordinates, geofence radius, QR TTL, timezone (`Asia/Kolkata`), grace period.
2. `Plans` — Membership plans (Monthly, Quarterly, Half-Yearly, Yearly, Custom).
3. `Members` — Member profiles, status, WhatsApp/marketing opt-in, biometric consent.
4. `Users` — Role-based accounts (`OWNER`, `STAFF`, `MEMBER`).
5. `Invoices` — Billing cycle dues register (`PAID`, `PARTIAL`, `UNPAID`, `OVERDUE`, `CANCELLED`).
6. `Payments` — Razorpay and manual Cash/UPI transactions with `idempotency_key`.
7. `Attendance` — Verified check-ins with QR session ID, GPS distance/accuracy, and liveness/face-match status.
8. `QR_Sessions` — Rotating 45-second QR session hashes.
9. `Offers` — Promotional offers and Drive poster file IDs.
10. `Offer_Distribution` — Per-member campaign delivery and redemption tracking.
11. `WhatsApp_Logs` — Cloud API message delivery logs.
12. `Webhook_Events` — Razorpay webhook idempotency log.
13. `Audit_Log` — Immutable audit trail for all sensitive actions.
