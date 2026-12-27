# WhatsApp Business Cloud API Setup

1. Create a Meta Developer App with WhatsApp Business Cloud API enabled.
2. Set `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, and `WHATSAPP_ACCESS_TOKEN` in `backend/.env`.
3. Register approved templates (`iron_beast_payment_receipt`, `iron_beast_expiry_notice`, `iron_beast_promo_v1`).
4. Promotional campaigns are only sent to members with `whatsapp_opt_in = true` and `marketing_opt_in = true`.
