# IRON BEAST — Multi-Tenant Gym SaaS Architecture & Roadmap

## 1. Multi-Tenant SaaS Model
- **Tenant Isolation:** Every record in `Members`, `Plans`, `Invoices`, `Payments`, `Attendance`, `QR_Sessions`, `Offers`, and `Settings` is scoped by `gym_id` (e.g., `GYM_IRON_BEAST`).
- **JWT Claims:** Authenticated tokens carry `{ user_id, phone_e164, role, member_id, gym_id }`.
- **SaaS Tiers:**
  - **Starter:** Up to 300 members, QR+GPS attendance, Google Sheets DB.
  - **Pro:** Up to 1,000 members, Razorpay + WhatsApp Business Cloud API, Offer Campaigns.
  - **Enterprise:** Unlimited members, multi-branch, dedicated liveness/face-match provider.

## 2. End-to-End Authentication Flows
- **Gym Owner Onboarding:** `/login` → **Register New Gym** → creates `gym_id`, Owner `Users` record, and default `Plans` → redirects to `/owner/dashboard`.
- **Member Login:** `/login` → Phone E.164 + OTP → verifies `Users` (`role = MEMBER`) → redirects to `/member/home` (PWA).
- **Staff Login:** `/login` → Phone E.164 + OTP → verifies `Users` (`role = STAFF`) → redirects to `/owner/dashboard` with restricted permissions.
