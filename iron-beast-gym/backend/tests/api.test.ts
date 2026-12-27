import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';

let ownerToken = '';
let staffToken = '';
let memberToken = '';
let qrToken = '';
let qrSessionId = '';

describe('IRON BEAST Gym Platform Acceptance Tests', () => {
  beforeAll(async () => {
    // Login Owner
    await request(app).post('/api/auth/send-otp').send({ phone_e164: '+919000000001' });
    const ownerRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone_e164: '+919000000001', otp: '123456' });
    ownerToken = ownerRes.body.token;

    // Login Staff
    await request(app).post('/api/auth/send-otp').send({ phone_e164: '+919000000002' });
    const staffRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone_e164: '+919000000002', otp: '123456' });
    staffToken = staffRes.body.token;

    // Login Member (MEM_002)
    await request(app).post('/api/auth/send-otp').send({ phone_e164: '+919876543210' });
    const memRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone_e164: '+919876543210', otp: '123456' });
    memberToken = memRes.body.token;
  });

  it('1. Owner can log in and access dashboard overview', async () => {
    const res = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.total_members).toBeGreaterThanOrEqual(3);
  });

  it('2. Staff cannot access owner-only settings', async () => {
    const res = await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(res.status).toBe(403);
  });

  it('3. Owner can register a new member', async () => {
    const res = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        full_name: 'Test Beast',
        phone_e164: '+919876549999',
        plan_id: 'PLAN_MONTHLY',
        whatsapp_opt_in: true,
      });
    expect(res.status).toBe(201);
    expect(res.body.member.member_code).toMatch(/^IB-/);
  });

  it('4. Member cannot view another member profile', async () => {
    const res = await request(app)
      .get('/api/members/MEM_002')
      .set('Authorization', `Bearer ${memberToken}`);
    expect(res.status).toBe(403);
  });

  it('5. Owner can display rotating QR and member can verify it', async () => {
    const qrRes = await request(app)
      .get('/api/qr/current')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(qrRes.status).toBe(200);
    qrToken = qrRes.body.session.token;

    const verifyRes = await request(app)
      .post('/api/attendance/verify-qr')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ token: qrToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.valid).toBe(true);
    qrSessionId = verifyRes.body.qr_session_id;
  });

  it('6. Out-of-range GPS location is rejected', async () => {
    const res = await request(app)
      .post('/api/attendance/verify-location')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ lat: 22.5726, lng: 88.3639, accuracy_m: 15 }); // Kolkata (~120km away)
    expect(res.status).toBe(400);
    expect(res.body.verified).toBe(false);
  });

  it('7. In-range GPS location succeeds', async () => {
    const res = await request(app)
      .post('/api/attendance/verify-location')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ lat: 21.7787802, lng: 87.7458968, accuracy_m: 15 });
    expect(res.status).toBe(200);
    expect(res.body.verified).toBe(true);
  });

  it('8. Owner can record cash payment & partial payment updates invoice', async () => {
    const res = await request(app)
      .post('/api/payments/cash')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        invoice_id: 'INV_202611_002',
        member_id: 'MEM_002',
        amount_inr: 200,
        notes: 'Installment 2',
      });
    expect(res.status).toBe(201);
    expect(res.body.invoice_status).toBe('PARTIAL');
  });

  it('9. Owner can distribute offer campaign to opted-in members', async () => {
    const res = await request(app)
      .post('/api/offers/OFF_001/distribute')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.sentCount).toBeGreaterThanOrEqual(1);
  });
});
