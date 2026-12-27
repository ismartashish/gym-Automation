/**
 * IRON BEAST Fitness & Gym - Idempotent Google Sheets & Drive Initializer
 */
function setupIronBeastDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.create('IRON_BEAST_GYM_DATABASE');
  }

  var schemas = {
    Settings: ['key', 'value', 'description', 'updated_at', 'updated_by'],
    Plans: ['plan_id', 'plan_name', 'duration_months', 'fee_inr', 'joining_fee_inr', 'description', 'active', 'created_at', 'updated_at'],
    Members: ['member_id', 'member_code', 'full_name', 'phone_e164', 'email', 'joining_date', 'plan_id', 'custom_fee_inr', 'membership_start', 'membership_end', 'member_status', 'whatsapp_opt_in', 'whatsapp_opt_in_at', 'marketing_opt_in', 'marketing_opt_in_at', 'reference_selfie_drive_file_id', 'face_provider_customer_id', 'biometric_consent', 'biometric_consent_at', 'consent_version', 'created_at', 'updated_at'],
    Users: ['user_id', 'phone_e164', 'role', 'member_id', 'auth_provider', 'auth_subject_id', 'is_active', 'failed_login_count', 'locked_until', 'last_login_at', 'created_at', 'updated_at'],
    Invoices: ['invoice_id', 'member_id', 'billing_period', 'billing_start', 'billing_end', 'due_date', 'plan_id', 'base_amount_paise', 'discount_paise', 'final_amount_paise', 'amount_paid_paise', 'balance_paise', 'invoice_status', 'generated_at', 'created_at', 'updated_at'],
    Payments: ['payment_id', 'invoice_id', 'member_id', 'amount_paise', 'payment_method', 'payment_provider', 'provider_order_id', 'provider_payment_id', 'transaction_reference', 'payment_status', 'received_at', 'entered_by_user_id', 'receipt_drive_file_id', 'notes', 'idempotency_key', 'created_at'],
    Attendance: ['attendance_id', 'member_id', 'checkin_at', 'checkout_at', 'local_date', 'qr_session_id', 'gps_verified', 'gps_distance_m', 'gps_accuracy_m', 'selfie_drive_file_id', 'liveness_status', 'face_match_status', 'verification_provider', 'verification_reference', 'verification_status', 'rejection_reason', 'created_at'],
    QR_Sessions: ['qr_session_id', 'token_hash', 'issued_by_user_id', 'issued_at', 'expires_at', 'session_status', 'branch_id', 'scans_count', 'created_at'],
    Offers: ['offer_id', 'title', 'description', 'coupon_code', 'discount_type', 'discount_value', 'starts_at', 'ends_at', 'target_segment', 'drive_file_id', 'whatsapp_template_name', 'offer_status', 'usage_limit', 'created_by', 'created_at', 'updated_at'],
    Offer_Distribution: ['distribution_id', 'offer_id', 'member_id', 'channel', 'template_name', 'provider_message_id', 'sent_at', 'delivery_status', 'read_at', 'clicked_at', 'redeemed_at', 'redemption_payment_id', 'created_at'],
    WhatsApp_Logs: ['log_id', 'member_id', 'phone_e164', 'message_type', 'template_name', 'provider_message_id', 'delivery_status', 'error_code', 'sent_at', 'delivered_at', 'read_at', 'created_at'],
    Webhook_Events: ['event_id', 'provider', 'event_type', 'provider_event_id', 'signature_verified', 'processing_status', 'processed_at', 'payload_hash', 'error_message'],
    Audit_Log: ['audit_id', 'actor_user_id', 'action', 'entity_type', 'entity_id', 'before_json', 'after_json', 'created_at', 'request_id']
  };

  Object.keys(schemas).forEach(function(tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
      sheet.appendRow(schemas[tabName]);
      sheet.setFrozenRows(1);
    }
  });

  // Create Drive folder structure idempotently
  var rootName = 'IRON_BEAST_GYM';
  var roots = DriveApp.getFoldersByName(rootName);
  var rootFolder = roots.hasNext() ? roots.next() : DriveApp.createFolder(rootName);

  var subFolders = [
    '01_MEMBER_SELFIES',
    '02_MEMBER_DOCUMENTS',
    '03_OFFER_POSTERS',
    '04_PAYMENT_RECEIPTS',
    '05_MONTHLY_REPORTS',
    '06_DATABASE_BACKUPS',
    '07_GYM_BRANDING'
  ];

  subFolders.forEach(function(name) {
    var existing = rootFolder.getFoldersByName(name);
    if (!existing.hasNext()) {
      rootFolder.createFolder(name);
    }
  });

  Logger.log('IRON BEAST setup complete. Spreadsheet ID: ' + ss.getId() + ', Root Folder ID: ' + rootFolder.getId());
}
