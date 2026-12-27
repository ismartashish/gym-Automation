# Attendance Security Architecture

The 6-step attendance workflow enforces:
1. **Dynamic QR (45s TTL)** — Prevents static printed QR sharing.
2. **Geofence (100m radius, 60m max accuracy)** — Haversine distance check; raw coordinates are not stored.
3. **Live Selfie & Liveness Adapter** — Uses an external liveness/face-match provider. If unconfigured in production, attempts are marked `PENDING_REVIEW` and never silently `VERIFIED`.
4. **Membership Eligibility & Duplicate Check** — Prevents expired or duplicate daily check-ins.
5. **Physical Limitation** — This is an attendance-recording system, not a physical turnstile/access-control gate.
