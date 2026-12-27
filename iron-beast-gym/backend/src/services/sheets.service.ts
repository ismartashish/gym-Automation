import { google, sheets_v4 } from 'googleapis';
import { env } from '../config/env';

export const SHEET_SCHEMAS = {
  Settings: ['key', 'value', 'description', 'updated_at', 'updated_by'],
  Plans: [
    'plan_id',
    'plan_name',
    'duration_months',
    'fee_inr',
    'joining_fee_inr',
    'description',
    'active',
    'created_at',
    'updated_at',
  ],
  Members: [
    'member_id',
    'member_code',
    'full_name',
    'phone_e164',
    'email',
    'joining_date',
    'plan_id',
    'custom_fee_inr',
    'membership_start',
    'membership_end',
    'member_status',
    'whatsapp_opt_in',
    'whatsapp_opt_in_at',
    'marketing_opt_in',
    'marketing_opt_in_at',
    'reference_selfie_drive_file_id',
    'face_provider_customer_id',
    'biometric_consent',
    'biometric_consent_at',
    'consent_version',
    'created_at',
    'updated_at',
  ],
  Users: [
    'user_id',
    'phone_e164',
    'role',
    'member_id',
    'auth_provider',
    'auth_subject_id',
    'is_active',
    'failed_login_count',
    'locked_until',
    'last_login_at',
    'created_at',
    'updated_at',
  ],
  Invoices: [
    'invoice_id',
    'member_id',
    'billing_period',
    'billing_start',
    'billing_end',
    'due_date',
    'plan_id',
    'base_amount_paise',
    'discount_paise',
    'final_amount_paise',
    'amount_paid_paise',
    'balance_paise',
    'invoice_status',
    'generated_at',
    'created_at',
    'updated_at',
  ],
  Payments: [
    'payment_id',
    'invoice_id',
    'member_id',
    'amount_paise',
    'payment_method',
    'payment_provider',
    'provider_order_id',
    'provider_payment_id',
    'transaction_reference',
    'payment_status',
    'received_at',
    'entered_by_user_id',
    'receipt_drive_file_id',
    'notes',
    'idempotency_key',
    'created_at',
  ],
  Attendance: [
    'attendance_id',
    'member_id',
    'checkin_at',
    'checkout_at',
    'local_date',
    'qr_session_id',
    'gps_verified',
    'gps_distance_m',
    'gps_accuracy_m',
    'selfie_drive_file_id',
    'liveness_status',
    'face_match_status',
    'verification_provider',
    'verification_reference',
    'verification_status',
    'rejection_reason',
    'created_at',
  ],
  QR_Sessions: [
    'qr_session_id',
    'token_hash',
    'issued_by_user_id',
    'issued_at',
    'expires_at',
    'session_status',
    'branch_id',
    'scans_count',
    'created_at',
  ],
  Offers: [
    'offer_id',
    'title',
    'description',
    'coupon_code',
    'discount_type',
    'discount_value',
    'starts_at',
    'ends_at',
    'target_segment',
    'drive_file_id',
    'whatsapp_template_name',
    'offer_status',
    'usage_limit',
    'created_by',
    'created_at',
    'updated_at',
  ],
  Offer_Distribution: [
    'distribution_id',
    'offer_id',
    'member_id',
    'channel',
    'template_name',
    'provider_message_id',
    'sent_at',
    'delivery_status',
    'read_at',
    'clicked_at',
    'redeemed_at',
    'redemption_payment_id',
    'created_at',
  ],
  WhatsApp_Logs: [
    'log_id',
    'member_id',
    'phone_e164',
    'message_type',
    'template_name',
    'provider_message_id',
    'delivery_status',
    'error_code',
    'sent_at',
    'delivered_at',
    'read_at',
    'created_at',
  ],
  Webhook_Events: [
    'event_id',
    'provider',
    'event_type',
    'provider_event_id',
    'signature_verified',
    'processing_status',
    'processed_at',
    'payload_hash',
    'error_message',
  ],
  Audit_Log: [
    'audit_id',
    'actor_user_id',
    'action',
    'entity_type',
    'entity_id',
    'before_json',
    'after_json',
    'created_at',
    'request_id',
  ],
} as const;

export type SheetName = keyof typeof SHEET_SCHEMAS;
export type RowRecord = Record<string, string>;

// Serialized write mutex to prevent race conditions on concurrent sheet writes
let writeQueue: Promise<unknown> = Promise.resolve();
function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

class SheetsService {
  private client: sheets_v4.Sheets | null = null;
  private cache = new Map<SheetName, { data: RowRecord[]; expiresAt: number }>();
  private mockStore = new Map<SheetName, RowRecord[]>();

  constructor() {
    if (env.MOCK_MODE) {
      this.seedMockData();
    }
  }

  private getClient(): sheets_v4.Sheets {
    if (this.client) return this.client;
    if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not configured');
    }
    const credentials = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    this.client = google.sheets({ version: 'v4', auth });
    return this.client;
  }

  async getRows(sheet: SheetName, bypassCache = false): Promise<RowRecord[]> {
    if (env.MOCK_MODE) {
      return [...(this.mockStore.get(sheet) || [])];
    }

    const cached = this.cache.get(sheet);
    if (!bypassCache && cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const client = this.getClient();
    const res = await client.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SHEET_ID,
      range: `${sheet}!A1:Z`,
    });

    const rows = res.data.values || [];
    if (rows.length <= 1) return [];

    const headers = SHEET_SCHEMAS[sheet];
    const records: RowRecord[] = rows.slice(1).map((row) => {
      const obj: RowRecord = {};
      headers.forEach((h, idx) => {
        obj[h] = row[idx] !== undefined ? String(row[idx]) : '';
      });
      return obj;
    });

    this.cache.set(sheet, { data: records, expiresAt: Date.now() + 10_000 });
    return records;
  }

  async appendRow(sheet: SheetName, record: Partial<RowRecord>): Promise<RowRecord> {
    return enqueueWrite(async () => {
      const headers = SHEET_SCHEMAS[sheet];
      const fullRecord: RowRecord = {};
      const values = headers.map((h) => {
        const val = record[h] !== undefined ? String(record[h]) : '';
        fullRecord[h] = val;
        return val;
      });
      if (record.gym_id) {
        fullRecord.gym_id = String(record.gym_id);
      }

      if (env.MOCK_MODE) {
        const list = this.mockStore.get(sheet) || [];
        list.push(fullRecord);
        this.mockStore.set(sheet, list);
        return fullRecord;
      }

      const client = this.getClient();
      await client.spreadsheets.values.append({
        spreadsheetId: env.GOOGLE_SHEET_ID,
        range: `${sheet}!A1`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [values] },
      });
      this.cache.delete(sheet);
      return fullRecord;
    });
  }

  async updateRowByKey(
    sheet: SheetName,
    keyColumn: string,
    keyValue: string,
    updates: Partial<RowRecord>
  ): Promise<RowRecord | null> {
    return enqueueWrite(async () => {
      const rows = await this.getRows(sheet, true);
      const idx = rows.findIndex((r) => r[keyColumn] === keyValue);
      if (idx === -1) return null;

      const updated: RowRecord = { ...rows[idx], ...updates } as RowRecord;

      if (env.MOCK_MODE) {
        rows[idx] = updated;
        this.mockStore.set(sheet, rows);
        return updated;
      }

      const headers = SHEET_SCHEMAS[sheet];
      const values = headers.map((h) => updated[h] ?? '');
      const rowNumber = idx + 2; // 1-indexed + header row

      const client = this.getClient();
      await client.spreadsheets.values.update({
        spreadsheetId: env.GOOGLE_SHEET_ID,
        range: `${sheet}!A${rowNumber}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [values] },
      });
      this.cache.delete(sheet);
      return updated;
    });
  }

  private seedMockData(): void {
    const now = new Date().toISOString();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

    this.mockStore.set('Settings', [
      { key: 'gym_name', value: env.GYM_NAME, description: 'Gym display name', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'branch_location', value: 'Contai, West Bengal, India', description: 'Branch address', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'gym_lat', value: String(env.GYM_LAT), description: 'Gym latitude', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'gym_lng', value: String(env.GYM_LNG), description: 'Gym longitude', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'geofence_radius_m', value: String(env.GEOFENCE_RADIUS_METERS), description: 'Geofence radius in meters', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'gps_accuracy_threshold_m', value: String(env.GPS_MAX_ACCURACY_METERS), description: 'Max GPS accuracy in meters', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'qr_expiration_seconds', value: String(env.QR_TTL_SECONDS), description: 'QR token TTL', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'timezone', value: 'Asia/Kolkata', description: 'Gym timezone', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'payment_currency', value: 'INR', description: 'Currency', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'grace_period_days', value: '3', description: 'Membership grace period days', updated_at: now, updated_by: 'SYSTEM' },
      { key: 'allow_multiple_daily_checkins', value: 'false', description: 'Attendance duplicate policy', updated_at: now, updated_by: 'SYSTEM' },
    ]);

    this.mockStore.set('Plans', [
      { plan_id: 'PLAN_MONTHLY', plan_name: 'Monthly', duration_months: '1', fee_inr: '1000', joining_fee_inr: '500', description: 'Standard monthly strength & conditioning access', active: 'true', created_at: now, updated_at: now },
      { plan_id: 'PLAN_QUARTERLY', plan_name: 'Quarterly', duration_months: '3', fee_inr: '2700', joining_fee_inr: '300', description: '3-month transformation package', active: 'true', created_at: now, updated_at: now },
      { plan_id: 'PLAN_HALF_YEARLY', plan_name: 'Half-Yearly', duration_months: '6', fee_inr: '5000', joining_fee_inr: '0', description: '6-month commitment plan', active: 'true', created_at: now, updated_at: now },
      { plan_id: 'PLAN_YEARLY', plan_name: 'Yearly', duration_months: '12', fee_inr: '9000', joining_fee_inr: '0', description: 'Full-year Iron Beast membership', active: 'true', created_at: now, updated_at: now },
    ]);

    this.mockStore.set('Users', [
      { user_id: 'USR_OWNER_1', phone_e164: '+919000000001', role: 'OWNER', member_id: '', auth_provider: 'OTP', auth_subject_id: '', is_active: 'true', failed_login_count: '0', locked_until: '', last_login_at: now, created_at: now, updated_at: now },
      { user_id: 'USR_STAFF_1', phone_e164: '+919000000002', role: 'STAFF', member_id: '', auth_provider: 'OTP', auth_subject_id: '', is_active: 'true', failed_login_count: '0', locked_until: '', last_login_at: now, created_at: now, updated_at: now },
      { user_id: 'USR_MEM_1', phone_e164: '+919876543210', role: 'MEMBER', member_id: 'MEM_001', auth_provider: 'OTP', auth_subject_id: '', is_active: 'true', failed_login_count: '0', locked_until: '', last_login_at: now, created_at: now, updated_at: now },
    ]);

    this.mockStore.set('Members', [
      {
        member_id: 'MEM_001', member_code: 'IB-0001', full_name: 'Arjun Mondal', phone_e164: '+919876543210',
        email: 'arjun@example.com', joining_date: '2026-10-01', plan_id: 'PLAN_MONTHLY', custom_fee_inr: '',
        membership_start: '2026-12-01', membership_end: '2026-12-31', member_status: 'ACTIVE',
        whatsapp_opt_in: 'true', whatsapp_opt_in_at: now, marketing_opt_in: 'true', marketing_opt_in_at: now,
        reference_selfie_drive_file_id: 'MOCK_SELFIE_001', face_provider_customer_id: 'FACE_001',
        biometric_consent: 'true', biometric_consent_at: now, consent_version: 'v1.0', created_at: now, updated_at: now,
      },
      {
        member_id: 'MEM_002', member_code: 'IB-0002', full_name: 'Subham Jana', phone_e164: '+919876543211',
        email: 'subham@example.com', joining_date: '2026-11-01', plan_id: 'PLAN_QUARTERLY', custom_fee_inr: '',
        membership_start: '2026-11-01', membership_end: '2027-01-31', member_status: 'ACTIVE',
        whatsapp_opt_in: 'true', whatsapp_opt_in_at: now, marketing_opt_in: 'true', marketing_opt_in_at: now,
        reference_selfie_drive_file_id: 'MOCK_SELFIE_002', face_provider_customer_id: 'FACE_002',
        biometric_consent: 'true', biometric_consent_at: now, consent_version: 'v1.0', created_at: now, updated_at: now,
      },
      {
        member_id: 'MEM_003', member_code: 'IB-0003', full_name: 'Rohan Maity', phone_e164: '+919876543212',
        email: 'rohan@example.com', joining_date: '2026-09-15', plan_id: 'PLAN_MONTHLY', custom_fee_inr: '',
        membership_start: '2026-11-01', membership_end: '2026-11-30', member_status: 'EXPIRED',
        whatsapp_opt_in: 'true', whatsapp_opt_in_at: now, marketing_opt_in: 'false', marketing_opt_in_at: '',
        reference_selfie_drive_file_id: '', face_provider_customer_id: '',
        biometric_consent: 'false', biometric_consent_at: '', consent_version: '', created_at: now, updated_at: now,
      },
    ]);

    this.mockStore.set('Invoices', [
      {
        invoice_id: 'INV_202612_001', member_id: 'MEM_001', billing_period: '2026-12', billing_start: '2026-12-01',
        billing_end: '2026-12-31', due_date: '2026-12-05', plan_id: 'PLAN_MONTHLY',
        base_amount_paise: '100000', discount_paise: '0', final_amount_paise: '100000',
        amount_paid_paise: '100000', balance_paise: '0', invoice_status: 'PAID',
        generated_at: now, created_at: now, updated_at: now,
      },
      {
        invoice_id: 'INV_202611_002', member_id: 'MEM_002', billing_period: '2026-11', billing_start: '2026-11-01',
        billing_end: '2027-01-31', due_date: '2026-11-05', plan_id: 'PLAN_QUARTERLY',
        base_amount_paise: '270000', discount_paise: '0', final_amount_paise: '270000',
        amount_paid_paise: '150000', balance_paise: '120000', invoice_status: 'PARTIAL',
        generated_at: now, created_at: now, updated_at: now,
      },
      {
        invoice_id: 'INV_202612_003', member_id: 'MEM_003', billing_period: '2026-12', billing_start: '2026-12-01',
        billing_end: '2026-12-31', due_date: '2026-12-05', plan_id: 'PLAN_MONTHLY',
        base_amount_paise: '100000', discount_paise: '0', final_amount_paise: '100000',
        amount_paid_paise: '0', balance_paise: '100000', invoice_status: 'OVERDUE',
        generated_at: now, created_at: now, updated_at: now,
      },
    ]);

    this.mockStore.set('Payments', [
      {
        payment_id: 'PAY_001', invoice_id: 'INV_202612_001', member_id: 'MEM_001', amount_paise: '100000',
        payment_method: 'UPI', payment_provider: 'RAZORPAY', provider_order_id: 'order_mock_001',
        provider_payment_id: 'pay_mock_001', transaction_reference: 'RZP_001', payment_status: 'CAPTURED',
        received_at: now, entered_by_user_id: 'USR_MEM_1', receipt_drive_file_id: '', notes: 'Online UPI',
        idempotency_key: 'IDEM_001', created_at: now,
      },
      {
        payment_id: 'PAY_002', invoice_id: 'INV_202611_002', member_id: 'MEM_002', amount_paise: '150000',
        payment_method: 'CASH', payment_provider: 'MANUAL', provider_order_id: '',
        provider_payment_id: '', transaction_reference: 'CASH_REC_002', payment_status: 'CAPTURED',
        received_at: now, entered_by_user_id: 'USR_OWNER_1', receipt_drive_file_id: '', notes: 'Partial cash advance',
        idempotency_key: 'IDEM_002', created_at: now,
      },
    ]);

    this.mockStore.set('Attendance', [
      {
        attendance_id: 'ATT_001', member_id: 'MEM_001', checkin_at: now, checkout_at: '', local_date: today,
        qr_session_id: 'QR_SEED_1', gps_verified: 'true', gps_distance_m: '14.5', gps_accuracy_m: '12',
        selfie_drive_file_id: 'MOCK_ATT_SELFIE_1', liveness_status: 'PASSED', face_match_status: 'MATCHED',
        verification_provider: 'mock', verification_reference: 'VER_001', verification_status: 'VERIFIED',
        rejection_reason: '', created_at: now,
      },
    ]);

    this.mockStore.set('Offers', [
      {
        offer_id: 'OFF_001', title: 'New Year Beast Mode', description: '20% off on Quarterly & Half-Yearly renewals before Dec 31.',
        coupon_code: 'BEAST20', discount_type: 'PERCENTAGE', discount_value: '20',
        starts_at: '2026-12-20', ends_at: '2026-12-31', target_segment: 'ALL_ACTIVE',
        drive_file_id: 'MOCK_POSTER_001', whatsapp_template_name: 'iron_beast_promo_v1',
        offer_status: 'ACTIVE', usage_limit: '100', created_by: 'USR_OWNER_1', created_at: now, updated_at: now,
      },
    ]);

    (['QR_Sessions', 'Offer_Distribution', 'WhatsApp_Logs', 'Webhook_Events', 'Audit_Log'] as SheetName[]).forEach(
      (s) => this.mockStore.set(s, [])
    );
  }
}

export const sheetsService = new SheetsService();

export function filterByGym(rows: RowRecord[], gymId?: string): RowRecord[] {
  const target = gymId || 'GYM_IRON_BEAST';
  return rows.filter((r) => (r.gym_id || 'GYM_IRON_BEAST') === target);
}
