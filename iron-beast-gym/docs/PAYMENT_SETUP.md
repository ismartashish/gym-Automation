# Razorpay Payment Setup

1. Obtain `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from Razorpay Dashboard.
2. Configure a webhook pointing to `https://<your-backend>/api/webhooks/razorpay` for `payment.captured`.
3. Set `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`.
4. All checkout signatures and webhook payloads are verified server-side; frontend status is never trusted.
